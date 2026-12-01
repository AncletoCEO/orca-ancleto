#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_HELP = [
  'ancleto init',
  '--tier',
  '--lang',
  '--agent',
  'ancleto discovery',
  'ancleto specs check',
  'ancleto memory status',
  'ancleto memory doctor',
];

function readCli() {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'orca-plugin.json'), 'utf8'));
  const setting = manifest.contributes.settings.find((candidate) => candidate.key === 'cli');
  if (!setting) {
    throw new Error('orca-plugin.json no declara el setting cli');
  }
  return setting.default;
}

function run(cli, args) {
  const [bin, ...rest] = cli.trim().split(/\s+/).filter(Boolean);
  return execFileSync(bin, [...rest, ...args], { encoding: 'utf8', timeout: 120000 });
}

const cli = readCli();
if (!/@ancleto\/spec@\d+\.\d+\.\d+/.test(cli)) {
  console.error(`contract: el CLI no está pinneado a una versión exacta: ${cli}`);
  process.exit(1);
}

let help;
try {
  help = run(cli, ['--help']);
} catch (error) {
  console.error(`contract: no pude ejecutar el CLI (${cli}): ${error.message}`);
  process.exit(1);
}

const version = run(cli, ['--version']).trim();
const missing = REQUIRED_HELP.filter((token) => !help.includes(token));
if (missing.length > 0) {
  console.error(`contract: ${version} no expone ${missing.length} superficie(s) esperada(s):`);
  for (const token of missing) {
    console.error(`  - ${token}`);
  }
  process.exit(1);
}

console.log(`contract OK: ${version} expone ${REQUIRED_HELP.length} superficies esperadas`);
