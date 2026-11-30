import { execFile } from 'node:child_process';
import { watch } from 'node:fs';
import type { FSWatcher } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { COMMANDS, createHandlers } from './commands.ts';
import { readChangeDetail, readChanges } from './aspec.ts';
import { listSpecs } from './specs.ts';
import { resolveWorkspace } from './workspace.ts';
import type { ActionId } from './protocol.ts';
import type { Deps, OrcaWorkerApi } from './types.ts';

const execFileAsync = promisify(execFile);

const SKILL_BY_ACTION: Record<ActionId, string> = {
  new: '/cleto-new',
  apply: '/cleto-apply',
  verify: '/cleto-verify',
  archive: '/cleto-archive',
};

const delay = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function notify(orca: OrcaWorkerApi, title: string, body?: string): Promise<void> {
  if (!orca.host.has('notifications.show')) {
    return;
  }
  try {
    await orca.host.call('notifications.show', { title, body });
  } catch {
    /* ignore */
  }
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

export default async function activate(orca: OrcaWorkerApi): Promise<void> {
  const deps: Deps = {
    async run(bin, args, cwd) {
      const { stdout, stderr } = await execFileAsync(bin, args, { cwd, timeout: 15000 });
      return { code: 0, stdout, stderr };
    },
    async notify(title, body) {
      await notify(orca, title, body);
    },
  };

  const handlers = createHandlers(orca, deps);
  for (const id of COMMANDS) {
    orca.commands.register(id, handlers[id]);
  }

  const readAspec = async (): Promise<{
    changes: Awaited<ReturnType<typeof readChanges>>;
    specs: string[];
    present: boolean;
    workspace: boolean;
  }> => {
    const workspace = await resolveWorkspace(orca);
    if (!workspace) {
      return { changes: [], specs: [], present: false, workspace: false };
    }
    const aspecDir = join(workspace.path, 'aspec');
    const present =
      (await pathExists(join(aspecDir, 'config.yaml'))) ||
      (await pathExists(join(aspecDir, 'changes'))) ||
      (await pathExists(join(aspecDir, 'specs')));
    return {
      changes: await readChanges(aspecDir),
      specs: await listSpecs(aspecDir),
      present,
      workspace: true,
    };
  };

  const broadcast = (): void => {
    try {
      orca.panels?.post('state.changed', { at: Date.now() });
    } catch {
      /* ignore */
    }
  };

  const waitForAgent = async (terminalId: string): Promise<void> => {
    if (!orca.host.has('terminal.read')) {
      await delay(1500);
      return;
    }
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      try {
        const read = await orca.host.call<{ lines?: string[] }>('terminal.read', {
          terminalId,
          maxLines: 40,
        });
        if ((read?.lines ?? []).join('\n').trim().length > 0) {
          return;
        }
      } catch {
        /* keep waiting */
      }
      await delay(400);
    }
  };

  const performAction = async (action: ActionId, change?: string): Promise<{ ok: boolean }> => {
    const workspace = await resolveWorkspace(orca);
    if (!workspace) {
      await notify(orca, 'Ancleto', 'Necesitás un workspace enfocado.');
      return { ok: false };
    }
    if (!orca.host.has('agent.launch') || !orca.host.has('terminal.sendText')) {
      await notify(orca, 'Ancleto', 'Orca no ofrece agent.launch/terminal.sendText.');
      return { ok: false };
    }
    const settings = orca.host.has('settings.get')
      ? ((await orca.host.call<{ settings?: Record<string, unknown> }>('settings.get', {})).settings ??
        {})
      : {};
    const agent = typeof settings.agent === 'string' ? settings.agent : 'opencode';
    try {
      const launched = await orca.host.call<{ terminalId: string }>('agent.launch', {
        workspaceId: workspace.workspaceId,
        agent,
      });
      await waitForAgent(launched.terminalId);
      const text = `${SKILL_BY_ACTION[action]}${action === 'new' ? '' : ` ${change ?? ''}`}`.trim();
      await orca.host.call('terminal.sendText', {
        terminalId: launched.terminalId,
        text,
        enter: true,
      });
      await notify(orca, `Ancleto ${action}`, text);
      return { ok: true };
    } catch (error) {
      await notify(orca, `Ancleto ${action}`, `Falló: ${(error as Error).message}`);
      return { ok: false };
    }
  };

  const openBoard = async (): Promise<void> => {
    const workspace = await resolveWorkspace(orca);
    if (!workspace) {
      await notify(orca, 'Ancleto', 'Necesitás un workspace enfocado.');
      return;
    }
    if (!orca.host.has('editor.open')) {
      await notify(orca, 'Ancleto', 'Orca no ofrece editor.open en esta versión.');
      return;
    }
    const aspecDir = join(workspace.path, 'aspec');
    try {
      await mkdir(aspecDir, { recursive: true });
      await writeFile(join(aspecDir, 'board.ancleto'), 'Ancleto board\n', { flag: 'a' });
    } catch {
      /* ignore */
    }
    try {
      await orca.host.call('editor.open', {
        workspaceId: workspace.workspaceId,
        path: 'aspec/board.ancleto',
      });
    } catch (error) {
      await notify(orca, 'Ancleto board', `No pude abrir: ${(error as Error).message}`);
    }
  };

  orca.panels?.handle('changes.list', async () => (await readAspec()).changes);
  orca.panels?.handle('specs.list', async () => (await readAspec()).specs);
  orca.panels?.handle('aspec.status', async () => {
    const state = await readAspec();
    return { present: state.present, workspace: state.workspace };
  });
  orca.panels?.handle('aspec.init', async () => {
    await handlers['ancleto.init']();
    broadcast();
    return { ok: true };
  });
  orca.panels?.handle('refresh', async () => {
    broadcast();
    return { ok: true };
  });
  orca.panels?.handle('changes.action', async (input) => {
    const payload = (input ?? {}) as { action?: ActionId; change?: string };
    if (!payload.action || !(payload.action in SKILL_BY_ACTION)) {
      return { ok: false };
    }
    return performAction(payload.action, payload.change);
  });
  orca.panels?.handle('changes.detail', async (input) => {
    const payload = (input ?? {}) as { name?: string };
    const workspace = await resolveWorkspace(orca);
    if (!workspace || !payload.name) {
      return { name: payload.name ?? '', files: [] };
    }
    return readChangeDetail(join(workspace.path, 'aspec'), payload.name);
  });

  orca.commands.register('ancleto.openBoard', async () => {
    await openBoard();
  });

  let watcher: FSWatcher | null = null;
  let debounce: ReturnType<typeof setTimeout> | null = null;

  const restartWatcher = async (): Promise<void> => {
    watcher?.close();
    watcher = null;
    const workspace = await resolveWorkspace(orca);
    if (!workspace) {
      return;
    }
    try {
      watcher = watch(join(workspace.path, 'aspec'), { recursive: true }, () => {
        if (debounce) {
          clearTimeout(debounce);
        }
        debounce = setTimeout(broadcast, 300);
      });
    } catch {
      watcher = null;
    }
  };

  orca.events?.on('workspace.changed', () => {
    void restartWatcher();
    broadcast();
  });
  orca.events?.on('agent.status.changed', (payload) => {
    if ((payload as { state?: string }).state === 'done') {
      broadcast();
    }
  });

  void restartWatcher();

  orca.log(`ancleto-sdd: ${COMMANDS.length} comandos, panel + board`);
}

export async function deactivate(): Promise<void> {}
