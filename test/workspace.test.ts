import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveWorkspace } from '../src/workspace.ts';
import type { OrcaWorkerApi } from '../src/types.ts';

interface Row {
  id: string;
  name: string;
  path: string;
  branch: string | null;
  hostId: string | null;
}

function makeOrca(
  rows: Row[],
  context: { workspaceId?: string; displayName?: string; branch?: string } | null,
): OrcaWorkerApi {
  return {
    api: { major: 1, minor: 10 },
    log: () => {},
    commands: { register: () => ({ dispose: () => {} }) },
    host: {
      has: (name) => name === 'workspace.list' || name === 'workspace.readContext',
      async call<T = unknown>(name: string, _params?: unknown): Promise<T> {
        if (name === 'workspace.list') {
          return { workspaces: rows, truncated: false } as T;
        }
        return context as T;
      },
    },
  };
}

const rows: Row[] = [
  { id: 'ws-spec', name: 'main', path: '/repos/spec', branch: 'main', hostId: null },
  { id: 'ws-orca', name: 'main', path: '/repos/orca-ancleto', branch: 'main', hostId: null },
  { id: 'ws-coffee', name: 'main', path: '/repos/Coffee-World', branch: 'main', hostId: null },
];

test('resuelve el workspace por workspaceId aunque los nombres coincidan', async () => {
  const orca = makeOrca(rows, { workspaceId: 'ws-coffee', displayName: 'main', branch: 'main' });
  const resolved = await resolveWorkspace(orca);
  assert.deepEqual(resolved, { workspaceId: 'ws-coffee', path: '/repos/Coffee-World' });
});

test('no adivina entre workspaces homónimos sin workspaceId', async () => {
  const orca = makeOrca(rows, { displayName: 'main', branch: 'main' });
  assert.equal(await resolveWorkspace(orca), null);
});

test('usa el único workspace cuando hay uno solo', async () => {
  const orca = makeOrca([rows[2] as Row], null);
  assert.deepEqual(await resolveWorkspace(orca), {
    workspaceId: 'ws-coffee',
    path: '/repos/Coffee-World',
  });
});
