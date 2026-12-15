import { readFileSync } from 'node:fs';

// The reference table ships with the CLI. Its command cells use separate
// words and double-quoted literals, including an empty tool list.
const reference = readFileSync(new URL('../docs/backends.md', import.meta.url), 'utf8');
const table = reference.split(/^## Table\r?$/m)[1]?.split(/^## /m)[0];
if (!table) throw new Error('Missing backend reference table.');

export const backends = new Map();
const [header, , ...rows] = table.trim().split(/\r?\n/);
const columns = header.split('|').map(cell => cell.trim());
const idColumn = columns.indexOf('id');
const commandColumn = columns.indexOf('Headless read-only command');
for (const row of rows) {
  const cells = row.split(/(?<!\\)\|/);
  const id = cells[idColumn]?.trim().match(/^`([\w-]+)`$/)?.[1];
  const usage = cells[commandColumn]?.trim().match(/^`([^`]+)`/)?.[1];
  if (!id || !usage || backends.has(id)) throw new Error('Invalid backend reference row.');

  const words = usage.match(/"[^"]*"|[^\s"]+/g);
  if (!words || words.join(' ') !== usage) throw new Error(`Cannot parse the command for ${id}.`);
  const [command, ...args] = words.map(word => word.replace(/^"|"$/g, ''));
  const hasPair = (flag, value) => args.some((arg, i) => arg === flag && args[i + 1] === value);
  const supported = hasPair('-s', 'read-only') || hasPair('--tools', '') ||
    hasPair('--mode', 'plan') || hasPair('--approval-mode', 'plan');
  backends.set(id, {
    command, args, supported,
    fileOutput: args.includes('FILE'),
    jsonOutput: hasPair('-o', 'json') || hasPair('--output-format', 'json'),
    checkStatus: hasPair('--mode', 'plan'),
  });
}
