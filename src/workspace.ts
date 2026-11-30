import type { OrcaWorkerApi } from './types.ts';

export interface WorkspaceRow {
  id: string;
  name: string;
  path: string;
  branch: string | null;
}

export interface FocusedWorkspace {
  workspaceId: string;
  path: string;
}

export async function resolveWorkspace(orca: OrcaWorkerApi): Promise<FocusedWorkspace | null> {
  if (!orca.host.has('workspace.list')) {
    return null;
  }

  let rows: WorkspaceRow[] = [];
  try {
    const listed = await orca.host.call<{ workspaces?: WorkspaceRow[] }>('workspace.list', {});
    rows = listed?.workspaces ?? [];
  } catch {
    return null;
  }
  if (rows.length === 0) {
    return null;
  }

  let context: { displayName?: string; branch?: string } | null = null;
  if (orca.host.has('workspace.readContext')) {
    try {
      context = await orca.host.call<{ displayName?: string; branch?: string } | null>(
        'workspace.readContext',
        {},
      );
    } catch {
      context = null;
    }
  }

  let match: WorkspaceRow | undefined;
  if (context?.displayName) {
    match = rows.find((row) => row.name === context?.displayName);
  }
  if (!match && context?.branch) {
    match = rows.find((row) => row.branch === context?.branch);
  }
  if (!match && rows.length === 1) {
    match = rows[0];
  }

  const resolved = match ?? rows[0];
  return { workspaceId: resolved.id, path: resolved.path };
}
