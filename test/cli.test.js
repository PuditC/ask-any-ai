import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { backends } from '../lib/backends.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const cli = join(root, 'bin', 'ask-any-ai.js');

function fixture(t) {
  const dir = mkdtempSync(join(root, '.ask-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const bin = join(dir, 'bin');
  const tmp = join(dir, 'tmp');
  mkdirSync(bin);
  mkdirSync(tmp);
  if (process.platform !== 'win32') symlinkSync(process.execPath, join(bin, 'node'));

  function install(command, script) {
    const source = `#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
const args = process.argv.slice(2);
const stdin = fs.readFileSync(0, 'utf8');
fs.writeFileSync(${JSON.stringify(command + '.called')}, 'yes');
${script}
`;
    if (process.platform === 'win32') {
      writeFileSync(join(bin, command + '.mjs'), source);
      writeFileSync(join(bin, command + '.cmd'), `@"${process.execPath}" "%~dp0${command}.mjs" %*\r\n`);
    } else {
      writeFileSync(join(bin, command), source, { mode: 0o755 });
    }
  }

  function run(args, input = '') {
    const child = spawnSync(process.execPath, [cli, ...args], {
      cwd: dir, encoding: 'utf8', input, timeout: 12_000,
      env: { ...process.env, PATH: bin, TMPDIR: tmp, TEMP: tmp, TMP: tmp },
    });
    if (child.error) throw child.error;
    assert.equal(child.signal, null, child.stderr);
    return child;
  }
  return { install, run, dir, tmp };
}

test('both backends must start before either can answer; JSON stays in request order', t => {
  const { run, install } = fixture(t);
  const prompt = 'Review this\n\nบรรทัดแรก\nsecond line\n';
  const waitFor = name => `
    assert.equal(stdin, ${JSON.stringify(prompt)});
    while (!fs.existsSync('${name}.called')) await new Promise(r => setTimeout(r, 10));
  `;
  install('gemini', waitFor('qwen') + `
    assert.deepEqual(args, ['-p', 'Answer the request given on stdin.', '--approval-mode', 'plan', '-o', 'json', '--skip-trust']);
    console.log(JSON.stringify({ response: 'first answer' }));
  `);
  install('qwen', waitFor('gemini') + `
    assert.deepEqual(args, ['-p', 'Answer the request given on stdin.', '--approval-mode', 'plan']);
    console.log('second answer');
  `);
  const result = run(['--to', 'gemini,qwen', '--json', '--timeout', '5000', 'Review this'], 'บรรทัดแรก\nsecond line\n');
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { results: [
    { backend: 'gemini', ok: true, answer: 'first answer' },
    { backend: 'qwen', ok: true, answer: 'second answer' },
  ] });
});

test('file, argument and text transports use the documented arguments and answer source', t => {
  const { run, install, tmp } = fixture(t);
  const [fileId, file] = [...backends].find(([, b]) => b.fileOutput);
  const [textId, text] = [...backends].find(([, b]) => b.args.includes('--tools'));
  const question = 'Review "one & two"\n--literal';
  install(file.command, `
    assert.deepEqual(args, ['exec', '-s', 'read-only', '--skip-git-repo-check', '--ephemeral', '-o', args[6], '-']);
    assert.equal(stdin, ${JSON.stringify(question)});
    fs.writeFileSync(args[6], 'file answer');
    console.log('progress output');
  `);
  install('agy', `
    assert.deepEqual(args, ['-p', ${JSON.stringify(question)}, '--output-format', 'json', '--mode', 'plan']);
    assert.equal(stdin, '');
    console.log(JSON.stringify({ status: 'SUCCESS', response: 'argument answer' }));
  `);
  install(text.command, `
    assert.deepEqual(args, ['-p', '--output-format', 'text', '--tools', '', '--no-session-persistence']);
    assert.equal(stdin, ${JSON.stringify(question)});
    console.log('text answer');
  `);
  const result = run(['--to', [fileId, 'antigravity', textId].join(',')], question);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), `=== ${fileId} ===\nfile answer\n\n=== antigravity ===\nargument answer\n\n=== ${textId} ===\ntext answer`);
  assert.deepEqual(readdirSync(tmp), []);
});

test('one failure keeps the other answer; all failures exit 1 and never call a replacement', t => {
  const { run, install, dir } = fixture(t);
  install('gemini', "console.error('session expired'); process.exitCode = 7;");
  install('qwen', "console.log('working');");
  install('agy', "console.log('unexpected');");
  const mixed = run(['--to', 'gemini,qwen', '--json', 'question']);
  assert.equal(mixed.status, 0);
  const { results } = JSON.parse(mixed.stdout);
  assert.deepEqual(results, [
    { backend: 'gemini', ok: false, error: 'Backend failed (7): session expired' },
    { backend: 'qwen', ok: true, answer: 'working' },
  ]);
  const failed = run(['--to', 'gemini,unknown', 'question']);
  assert.equal(failed.status, 1);
  assert.match(failed.stdout, /=== gemini ===\nError: .*session expired/);
  assert.match(failed.stdout, /=== unknown ===\nError: Unknown backend/);
  assert.equal(existsSync(join(dir, 'agy.called')), false);
});

test('timeouts cover hung backends and inherited pipes while another backend answers', t => {
  const { run, install } = fixture(t);
  install('qwen', 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000);');
  install('gemini', "console.log(JSON.stringify({ response: 'done' }));");
  install('agy', `
    import { spawn } from 'node:child_process';
    const worker = "process.stdout.on('error', () => process.exit()); setInterval(() => process.stdout.write(' '), 100); setTimeout(() => process.exit(), 20000);";
    spawn(process.execPath, ['-e', worker], { stdio: 'inherit' }).unref();
    console.log(JSON.stringify({ response: 'partial', status: 'SUCCESS' }));
  `);
  const result = run(['--to', 'qwen,gemini,antigravity', '--timeout', '10000', '--json', 'question']);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).results, [
    { backend: 'qwen', ok: false, error: 'Timed out after 10000 ms.' },
    { backend: 'gemini', ok: true, answer: 'done' },
    { backend: 'antigravity', ok: false, error: 'Timed out after 10000 ms.' },
  ]);
});

test('secret checks cover the question and stdin before any backend starts', t => {
  const { run, install, dir } = fixture(t);
  install('qwen', 'console.log("received");');
  const samples = ['-----BEGIN OPENSSH PRIVATE KEY-----', 'AKIA' + 'X'.repeat(16), 'sk-' + 'x'.repeat(24)];
  for (const secret of samples) {
    for (const [question, input] of [[secret, ''], ['Check this', secret]]) {
      const result = run(['--json', '--to', 'qwen', '--', question], input);
      assert.equal(result.status, 2);
      assert.match(JSON.parse(result.stdout).error, /--allow-secrets/);
      assert.ok(!(result.stdout + result.stderr).includes(secret));
    }
  }
  assert.equal(existsSync(join(dir, 'qwen.called')), false);
  const allowed = run(['--allow-secrets', '--to', 'qwen', 'Check this'], samples[1]);
  assert.equal(allowed.status, 0);
  assert.match(allowed.stdout, /received/);
});

test('doctor reports availability and read-only support without starting any CLI', t => {
  const { run, install, dir } = fixture(t);
  install('qwen', 'process.exitCode = 99;');
  install('copilot', 'process.exitCode = 99;');
  const report = run(['doctor', '--json']);
  assert.equal(report.status, 0);
  const rows = JSON.parse(report.stdout).backends;
  assert.deepEqual(rows.filter(row => row.installed).map(row => row.backend).sort(), ['copilot', 'qwen']);
  assert.deepEqual(rows.filter(row => !row.supported).map(row => row.backend).sort(), ['amp', 'copilot', 'cursor', 'opencode']);
  assert.match(run(['doctor']).stdout, /qwen \(qwen\): installed, read-only/);
  const result = run(['--to', 'copilot,gemini', 'question']);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Unsupported: no explicit read-only flag/);
  assert.match(result.stdout, /Command not found on PATH: gemini/);
  assert.equal(existsSync(join(dir, 'copilot.called')), false);
  assert.equal(existsSync(join(dir, 'qwen.called')), false);
});

test('zero exit with bad JSON, an empty answer or a failure status is a backend failure', t => {
  const { run, install } = fixture(t);
  install('gemini', 'console.log("plain text");');
  install('qwen', 'console.log(" ");');
  install('agy', 'console.log(JSON.stringify({ status: "FAILED", response: "partial" }));');
  const result = run(['--to', 'gemini,qwen,antigravity', 'question']);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /invalid JSON/);
  assert.match(result.stdout, /empty answer/);
  assert.match(result.stdout, /Backend status: FAILED/);
});
