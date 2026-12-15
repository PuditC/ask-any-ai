#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { backends } from '../lib/backends.js';
import { ask, locate } from '../lib/run.js';

const help = `Usage:
  ask-any-ai --to ID[,ID...] [options] "question"
  ask-any-ai doctor [--json]

Install and sign in to the selected vendor CLIs first. Pipe text on stdin
to include it as context, or to supply the whole question.

  --to ID[,ID...]   Ask these backends in parallel, in one round
  --timeout MS      Time limit for each backend (default 60000)
  --json            Print results as JSON in the requested order
  --allow-secrets   Send input even if it matches a secret pattern
  -h, --help        Show this help

Doctor lists backend IDs, installation on PATH and read-only support.
An ask exits with status 1 if every selected backend fails.`;

const secretPatterns = [
  /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY(?: BLOCK)?-----/,
  /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
  /\bsk-[A-Za-z0-9_-]{12,}/,
];

async function doctor(json) {
  const rows = await Promise.all(Array.from(backends, async ([id, backend]) => ({
    backend: id,
    command: backend.command,
    installed: Boolean(await locate(backend.command)),
    supported: backend.supported,
  })));
  if (json) return console.log(JSON.stringify({ backends: rows }));
  for (const row of rows) {
    const status = row.installed ? 'installed' : 'missing';
    const support = row.supported ? 'read-only' : 'unsupported (no explicit read-only flag)';
    console.log(`${row.backend} (${row.command}): ${status}, ${support}`);
  }
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      to: { type: 'string' },
      timeout: { type: 'string', default: '60000' },
      json: { type: 'boolean' },
      'allow-secrets': { type: 'boolean' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) return console.log(help);
  if (values.to === undefined && positionals.length === 1 && positionals[0] === 'doctor') {
    return doctor(values.json);
  }
  if (!values.to) throw new Error('Choose at least one backend with --to. See --help.');
  const ids = [...new Set(values.to.split(',').map(id => id.trim()))];
  if (ids.includes('')) throw new Error('Empty backend ID in --to.');
  const timeout = Number(values.timeout);
  if (!Number.isInteger(timeout) || timeout < 1 || timeout > 2_147_483_647) {
    throw new Error('--timeout must be a positive integer in milliseconds (maximum 2147483647).');
  }
  if (positionals.length > 1) throw new Error('Pass the question as one quoted argument.');

  let context = '';
  if (!process.stdin.isTTY) {
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) context += chunk;
  }
  const prompt = [positionals[0], context].filter(Boolean).join('\n\n');
  if (!prompt.trim()) throw new Error('Provide a question as an argument or on stdin.');
  if (!values['allow-secrets'] && secretPatterns.some(pattern => pattern.test(prompt))) {
    throw new Error('Input looks like it contains a secret. Remove it or pass --allow-secrets to send it.');
  }

  const results = await Promise.all(ids.map(async backend => {
    try {
      const answer = await ask(backends.get(backend), prompt, timeout);
      return { backend, ok: true, answer };
    } catch (error) {
      return { backend, ok: false, error: error.message };
    }
  }));
  if (values.json) {
    console.log(JSON.stringify({ results }));
  } else {
    console.log(results.map(row =>
      `=== ${row.backend} ===\n${row.ok ? row.answer : 'Error: ' + row.error}`).join('\n\n'));
  }
  if (results.every(row => !row.ok)) process.exitCode = 1;
}

main().catch(error => {
  if (process.argv.slice(2).includes('--json')) console.log(JSON.stringify({ error: error.message }));
  else console.error(error.message);
  process.exitCode = 2;
});
