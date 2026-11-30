import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandlers } from '../src/commands.ts';
import type { Deps, OrcaWorkerApi, WorkspaceContext, WorkspaceSummary } from '../src/types.ts';

type Call = { method: string; params: unknown };

function makeOrca(options: {
  context?: WorkspaceContext | null;
  workspaces?: WorkspaceSummary[];
  settings?: Record<string, unknown>;
  onCall?: (call: Call) => void;
}): OrcaWorkerApi {
  return {
    api: { major: 1, minor: 10 },
    log: () => {},
    commands: { register: () => ({ dispose: () => {} }) },
    host: {
      has: (name) =>
        ['workspace.readContext', 'workspace.list', 'settings.get', 'terminal.create', 'notifications.show'].includes(
          name,
        ),
      async call<T = unknown>(name: string, params?: unknown): Promise<T> {
        options.onCall?.({ method: name, params });
        let value: unknown = {};
        if (name === 'workspace.readContext') {
          value = options.context ?? null;
        } else if (name === 'workspace.list') {
          const synthesized =
            options.context?.workspaceId && options.context.displayName
              ? [
                  {
                    id: options.context.workspaceId,
                    name: options.context.displayName,
                    path: '/repo',
                    branch: options.context.branch,
                    hostId: null,
                  },
                ]
              : [];
          value = { workspaces: options.workspaces ?? synthesized };
        } else if (name === 'settings.get') {
          value = { settings: options.settings ?? {} };
        }
        return value as T;
      },
    },
  };
}

function makeDeps(overrides: Partial<Deps> = {}): { deps: Deps; notifications: string[]; runs: unknown[][] } {
  const notifications: string[] = [];
  const runs: unknown[][] = [];
  const deps: Deps = {
    async run(bin, args, cwd) {
      runs.push([bin, args, cwd]);
      return { code: 0, stdout: '{"status":"ok"}', stderr: '' };
    },
    async notify(title, body) {
      notifications.push(`${title}: ${body ?? ''}`);
    },
    ...overrides,
  };
  return { deps, notifications, runs };
}

test('init abre una terminal con flags de settings', async () => {
  const calls: Call[] = [];
  const orca = makeOrca({
    context: { workspaceId: 'ws-1', branch: 'main', displayName: 'repo' },
    settings: { cli: 'ancleto', tier: 'gratis', lang: 'en', agent: 'claude' },
    onCall: (call) => calls.push(call),
  });
  const { deps, notifications } = makeDeps();

  await createHandlers(orca, deps)['ancleto.init']();

  const create = calls.find((call) => call.method === 'terminal.create');
  assert.ok(create, 'debe llamar terminal.create');
  const params = create.params as { workspaceId: string; command: string };
  assert.equal(params.workspaceId, 'ws-1');
  assert.equal(params.command, 'ancleto init --tier gratis --lang en --agent claude');
  assert.equal(notifications.length, 1);
});

test('status corre memory status en el path del workspace', async () => {
  const orca = makeOrca({
    context: { workspaceId: 'ws-2', branch: 'main', displayName: 'repo' },
    workspaces: [{ id: 'ws-2', name: 'repo', path: '/repo', branch: 'main', hostId: null }],
    settings: { cli: 'npx -y -p @ancleto/spec ancleto' },
  });
  const { deps, notifications, runs } = makeDeps();

  await createHandlers(orca, deps)['ancleto.status']();

  assert.equal(runs.length, 1);
  assert.deepEqual(runs[0], [
    'npx',
    ['-y', '-p', '@ancleto/spec', 'ancleto', 'memory', 'status', '--json'],
    '/repo',
  ]);
  assert.match(notifications[0] ?? '', /memoria: \{"status":"ok"\}/);
});

test('sin workspace enfocado no lanza nada', async () => {
  const calls: Call[] = [];
  const orca = makeOrca({ context: null, onCall: (call) => calls.push(call) });
  const { deps, notifications } = makeDeps();

  await createHandlers(orca, deps)['ancleto.discovery']();

  assert.equal(calls.filter((call) => call.method === 'terminal.create').length, 0);
  assert.match(notifications[0] ?? '', /workspace enfocado/);
});

test('fallo del CLI se informa sin romper', async () => {
  const orca = makeOrca({
    context: { workspaceId: 'ws-3', branch: 'main', displayName: 'repo' },
    workspaces: [{ id: 'ws-3', name: 'repo', path: '/repo', branch: 'main', hostId: null }],
    settings: { cli: 'ancleto' },
  });
  const { deps, notifications } = makeDeps({
    async run() {
      throw new Error('no such file');
    },
  });

  await createHandlers(orca, deps)['ancleto.status']();

  assert.match(notifications[0] ?? '', /Falló: no such file/);
});
