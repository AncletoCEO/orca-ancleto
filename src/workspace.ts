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

  let context: { workspaceId?: string; displayName?: string; branch?: string } | null = null;
  if (orca.host.has('workspace.readContext')) {
    try {
      context = await orca.host.call<{
        workspaceId?: string;
        displayName?: string;
        branch?: string;
      } | null>('workspace.readContext', {});
    } catch {
      context = null;
    }
  }

  let match: WorkspaceRow | undefined;
  if (context?.workspaceId) {
    match = rows.find((row) => row.id === context?.workspaceId);
  }
  if (!match && context?.displayName) {
    const byName = rows.filter((row) => row.name === context?.displayName);
    if (byName.length === 1) {
      match = byName[0];
    }
  }
  if (!match && context?.branch) {
    const byBranch = rows.filter((row) => row.branch === context?.branch);
    if (byBranch.length === 1) {
      match = byBranch[0];
    }
  }
  if (!match && rows.length === 1) {
    match = rows[0];
  }
  if (!match) {
    return null;
  }

  return { workspaceId: match.id, path: match.path };
}
