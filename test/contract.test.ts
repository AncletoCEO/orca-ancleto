import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const PINNED = /^npx -y -p @ancleto\/spec@(\d+\.\d+\.\d+) ancleto$/;

async function readCliDefaults(): Promise<{ manifest: string; fallback: string }> {
  const manifest = JSON.parse(await readFile(join(ROOT, 'orca-plugin.json'), 'utf8')) as {
    contributes: { settings: { key: string; default: string }[] };
  };
  const setting = manifest.contributes.settings.find((candidate) => candidate.key === 'cli');
  assert.ok(setting, 'orca-plugin.json debe declarar el setting cli');

  const source = await readFile(join(ROOT, 'src/commands.ts'), 'utf8');
  const match = source.match(/const DEFAULT_CLI = '([^']+)';/);
  assert.ok(match, 'src/commands.ts debe declarar DEFAULT_CLI');

  return { manifest: setting.default, fallback: match[1] };
}

test('el CLI de @ancleto/spec está pinneado a una versión exacta', async () => {
  const { manifest, fallback } = await readCliDefaults();
  assert.match(manifest, PINNED, 'el default de cli debe fijar @ancleto/spec@X.Y.Z');
  assert.match(fallback, PINNED, 'DEFAULT_CLI debe fijar @ancleto/spec@X.Y.Z');
});

test('el default del manifest y el fallback del worker coinciden', async () => {
  const { manifest, fallback } = await readCliDefaults();
  assert.equal(fallback, manifest, 'ambos deben apuntar a la misma versión pinneada');
});
