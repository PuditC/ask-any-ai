import { execFile, spawn } from 'node:child_process';
import { constants } from 'node:fs';
import { access, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';

// Look only on PATH. Doctor can inspect an installation without starting it.
export async function locate(command) {
  const extensions = process.platform === 'win32' ? ['.exe', '.cmd'] : [''];
  for (const directory of (process.env.PATH ?? '').split(delimiter).filter(Boolean)) {
    for (const extension of extensions) {
      const path = resolve(directory, command + extension);
      try {
        await access(path, constants.X_OK);
        if ((await stat(path)).isFile()) return path;
      } catch (error) {
        if (!['ENOENT', 'ENOTDIR', 'EACCES', 'EPERM'].includes(error.code)) throw error;
      }
    }
  }
}

// For Windows npm shims, pass the JavaScript entry point directly to Node.
// A prompt must never go through a command shell.
async function executable(path) {
  if (process.platform === 'win32' && path.endsWith('.cmd')) {
    const shim = await readFile(path, 'utf8');
    const entry = shim.match(/"%(?:dp0%|~dp0)[\\/]?([^"\r\n]+)"\s+%\*/i)?.[1];
    if (!entry) throw new Error('Unrecognized Windows command shim. Use a native executable or an npm shim.');
    const target = resolve(dirname(path), entry);
    return /\.exe$/i.test(target) ? [target] : [process.execPath, target];
  }
  return [path];
}

function execute(program, args, input, timeout, fileOutput) {
  return new Promise((resolve, reject) => {
    const windows = process.platform === 'win32';
    const child = spawn(program, args, {
      windowsHide: true, detached: !windows,
      stdio: ['pipe', fileOutput ? 'ignore' : 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let failure;

    function stop(error) {
      if (failure) return;
      failure = error;
      for (const stream of child.stdio) stream?.destroy();
      if (!child.pid) return;
      // Some entry points start a worker process with inherited output pipes.
      if (windows) {
        if (child.exitCode !== null || child.signalCode !== null) return;
        const taskkill = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'taskkill.exe');
        execFile(taskkill, ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true, timeout: 2000 },
          () => child.kill('SIGKILL'));
      } else {
        try {
          process.kill(-child.pid, 'SIGKILL');
        } catch (error) {
          if (error.code !== 'ESRCH') child.kill('SIGKILL');
        }
      }
    }
    const interrupt = () => stop(new Error('Interrupted.'));
    process.once('SIGINT', interrupt);
    process.once('SIGTERM', interrupt);
    const timer = setTimeout(() => stop(new Error(`Timed out after ${timeout} ms.`)), timeout);
    child.stdout?.setEncoding('utf8').on('data', chunk => {
      stdout += chunk;
      if (stdout.length > 4 * 1024 * 1024) stop(new Error('Backend answer exceeds the output limit.'));
    });
    child.stderr.setEncoding('utf8').on('data', chunk => { stderr = (stderr + chunk).slice(-2000); });
    child.on('error', error => { failure ??= error; });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      process.off('SIGINT', interrupt);
      process.off('SIGTERM', interrupt);
      if (failure) return reject(failure);
      if (code === 0) return resolve(stdout);
      const details = stderr.trim() || stdout.trim().slice(-2000);
      reject(new Error(`Backend failed (${signal || code})${details ? ': ' + details : '.'}`));
    });
    child.stdin.on('error', error => {
      // Early exits can close the pipe. Preserve the backend's exit diagnostic.
      if (error.code !== 'EPIPE' && error.code !== 'ECONNRESET') stop(error);
    });
    child.stdin.end(input);
  });
}

export async function ask(backend, prompt, timeout) {
  if (!backend) throw new Error('Unknown backend. Run doctor to list backend IDs.');
  if (!backend.supported) throw new Error('Unsupported: no explicit read-only flag in the reference.');
  const path = await locate(backend.command);
  if (!path) throw new Error(`Command not found on PATH: ${backend.command}`);
  const [program, ...prefix] = await executable(path);
  const dir = backend.fileOutput ? await mkdtemp(join(tmpdir(), 'ask-any-ai-')) : undefined;
  try {
    const answerFile = dir && join(dir, 'answer');
    const args = backend.args.map(arg => {
      if (arg === 'PROMPT') return prompt;
      if (arg === 'FILE') return answerFile;
      return arg;
    });
    const input = backend.args.includes('PROMPT') ? undefined : prompt;
    const stdout = await execute(program, [...prefix, ...args], input, timeout, backend.fileOutput);
    let answer = answerFile ? await readFile(answerFile, 'utf8') : stdout;
    if (backend.jsonOutput) {
      let data;
      try {
        data = JSON.parse(stdout);
      } catch {
        throw new Error('Backend returned invalid JSON.');
      }
      if (data?.error) {
        const detail = data.error.message || JSON.stringify(data.error);
        throw new Error(typeof data.error === 'string' ? data.error : detail);
      }
      if (backend.checkStatus && data?.status !== 'SUCCESS') {
        throw new Error(`Backend status: ${data?.status ?? 'missing'}`);
      }
      answer = data?.response;
    }
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Backend returned an empty answer.');
    return answer.trim();
  } finally {
    if (dir) await rm(dir, { recursive: true, force: true });
  }
}
