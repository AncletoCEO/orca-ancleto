import type { Deps, OrcaWorkerApi, WorkspaceContext, WorkspaceSummary } from './types.js';

export const COMMANDS = [
  'ancleto.init',
  'ancleto.status',
  'ancleto.discovery',
  'ancleto.memoryDoctor',
  'ancleto.specsCheck',
] as const;

export type CommandId = (typeof COMMANDS)[number];

const DEFAULT_CLI = 'npx -y -p @ancleto/spec ancleto';

function splitCli(cli: string): { bin: string; args: string[] } {
  const parts = cli.trim().split(/\s+/).filter(Boolean);
  const [bin = DEFAULT_CLI, ...args] = parts;
  return { bin, args };
}

export function createHandlers(
  orca: OrcaWorkerApi,
  deps: Deps,
): Record<CommandId, () => Promise<void>> {
  const notify = async (title: string, body?: string): Promise<void> => {
    try {
      await deps.notify(title, body);
    } catch (error) {
      orca.log(`ancleto: no pude notificar: ${(error as Error).message}`);
    }
  };

  const readSettings = async (): Promise<Record<string, unknown>> => {
    if (!orca.host.has('settings.get')) {
      return {};
    }
    const result = await orca.host.call<{ settings?: Record<string, unknown> }>('settings.get', {});
    return result?.settings ?? {};
  };

  const readCli = async (): Promise<string> => {
    const settings = await readSettings();
    const value = settings.cli;
    return typeof value === 'string' && value.trim() ? value.trim() : DEFAULT_CLI;
  };

  const focusedWorkspace = async (): Promise<string | null> => {
    if (!orca.host.has('workspace.readContext')) {
      return null;
    }
    const context = await orca.host.call<WorkspaceContext | null>('workspace.readContext', {});
    return context?.workspaceId ?? null;
  };

  const openTerminal = async (workspaceId: string, action: string, command: string): Promise<void> => {
    await orca.host.call('terminal.create', {
      workspaceId,
      title: `Ancleto · ${action}`,
      command,
    });
  };

  const interactive = (action: string, buildCommand: (cli: string) => string) => async (): Promise<void> => {
    const workspaceId = await focusedWorkspace();
    if (!workspaceId) {
      await notify('Ancleto', 'Necesitás un workspace enfocado.');
      return;
    }
    try {
      const cli = await readCli();
      await openTerminal(workspaceId, action, buildCommand(cli));
      await notify('Ancleto', `Lanzado: ${action}`);
    } catch (error) {
      await notify('Ancleto', `No pude lanzar ${action}: ${(error as Error).message}`);
    }
  };

  const init = async (): Promise<void> => {
    const workspaceId = await focusedWorkspace();
    if (!workspaceId) {
      await notify('Ancleto', 'Necesitás un workspace enfocado.');
      return;
    }
    try {
      const settings = await readSettings();
      const cli = await readCli();
      const tier = typeof settings.tier === 'string' ? settings.tier : 'minimo';
      const lang = typeof settings.lang === 'string' ? settings.lang : 'auto';
      const agent = typeof settings.agent === 'string' ? settings.agent : 'opencode';
      const command = `${cli} init --tier ${tier} --lang ${lang} --agent ${agent}`;
      await openTerminal(workspaceId, 'init', command);
      await notify('Ancleto', 'Inicializando proyecto (configura el MCP del agente).');
    } catch (error) {
      await notify('Ancleto', `No pude inicializar: ${(error as Error).message}`);
    }
  };

  const status = async (): Promise<void> => {
    const workspaceId = await focusedWorkspace();
    if (!workspaceId) {
      await notify('Ancleto', 'Necesitás un workspace enfocado.');
      return;
    }
    if (!orca.host.has('workspace.list')) {
      await notify('Ancleto', 'Orca no ofrece workspace.list en esta versión.');
      return;
    }
    try {
      const listed = await orca.host.call<{ workspaces?: WorkspaceSummary[] }>('workspace.list', {});
      const workspace = (listed?.workspaces ?? []).find((entry) => entry.id === workspaceId);
      if (!workspace) {
        await notify('Ancleto', 'No pude resolver el path del workspace.');
        return;
      }
      const cli = await readCli();
      const { bin, args } = splitCli(cli);
      const result = await deps.run(bin, [...args, 'memory', 'status', '--json'], workspace.path);
      const body = (result.stdout || result.stderr || '').trim();
      await notify('Ancleto · memoria', body || `exit ${result.code}`);
    } catch (error) {
      await notify('Ancleto · memoria', `Falló: ${(error as Error).message}`);
    }
  };

  return {
    'ancleto.init': init,
    'ancleto.status': status,
    'ancleto.discovery': interactive('discovery', (cli) => `${cli} discovery`),
    'ancleto.memoryDoctor': interactive('memory doctor', (cli) => `${cli} memory doctor`),
    'ancleto.specsCheck': interactive('specs check', (cli) => `${cli} specs check`),
  };
}
