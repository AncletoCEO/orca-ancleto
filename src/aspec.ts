import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { ChangeDetail, ChangeFile, ChangeStatus, ChangeSummary } from './protocol.ts';

export interface ParsedTasks {
  total: number;
  checked: number;
  nextTask?: string;
}

export function parseTasks(content: string): ParsedTasks {
  let total = 0;
  let checked = 0;
  let nextTask: string | undefined;
  for (const line of content.split(/\r?\n/)) {
    const match = line.match(/^\s*[-*]\s+\[( |x|X)\]\s+(.*\S)/);
    if (!match) {
      continue;
    }
    total += 1;
    if (match[1].toLowerCase() === 'x') {
      checked += 1;
    } else if (!nextTask) {
      nextTask = match[2];
    }
  }
  return { total, checked, nextTask };
}

export function deriveStatus(input: {
  archived: boolean;
  hasTasks: boolean;
  total: number;
  checked: number;
}): ChangeStatus {
  if (input.archived) {
    return 'archived';
  }
  if (!input.hasTasks || input.total === 0) {
    return 'planning';
  }
  if (input.checked === 0) {
    return 'not-started';
  }
  if (input.checked >= input.total) {
    return 'ready';
  }
  return 'in-progress';
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory();
  } catch {
    return false;
  }
}

async function readChange(dir: string, name: string, archived: boolean): Promise<ChangeSummary> {
  let content: string | null = null;
  try {
    content = await readFile(join(dir, 'tasks.md'), 'utf8');
  } catch {
    content = null;
  }
  const parsed = content ? parseTasks(content) : { total: 0, checked: 0 };
  let date: string | undefined;
  try {
    date = (await stat(dir)).mtime.toISOString();
  } catch {
    date = undefined;
  }
  const summary: ChangeSummary = {
    name,
    archived,
    status: deriveStatus({
      archived,
      hasTasks: content !== null,
      total: parsed.total,
      checked: parsed.checked,
    }),
    total: parsed.total,
    checked: parsed.checked,
  };
  if (parsed.nextTask !== undefined) {
    summary.nextTask = parsed.nextTask;
  }
  if (date !== undefined) {
    summary.date = date;
  }
  return summary;
}

export async function readChanges(aspecDir: string): Promise<ChangeSummary[]> {
  const changesDir = join(aspecDir, 'changes');
  const result: ChangeSummary[] = [];

  let active: string[] = [];
  try {
    active = await readdir(changesDir);
  } catch {
    return result;
  }
  for (const name of active) {
    if (name === 'archive') {
      continue;
    }
    const dir = join(changesDir, name);
    if (await isDirectory(dir)) {
      result.push(await readChange(dir, name, false));
    }
  }

  const archiveDir = join(changesDir, 'archive');
  let archived: string[] = [];
  try {
    archived = await readdir(archiveDir);
  } catch {
    archived = [];
  }
  for (const name of archived) {
    const dir = join(archiveDir, name);
    if (await isDirectory(dir)) {
      result.push(await readChange(dir, name, true));
    }
  }

  result.sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name));
  return result;
}

async function collectMarkdown(dir: string, prefix: string, files: ChangeFile[]): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const child = join(dir, entry.name);
    if (entry.isDirectory()) {
      await collectMarkdown(child, `${prefix}/${entry.name}`, files);
    } else if (entry.name.endsWith('.md')) {
      try {
        files.push({ path: `${prefix}/${entry.name}`, content: await readFile(child, 'utf8') });
      } catch {
        /* ignore */
      }
    }
  }
}

export async function readChangeDetail(aspecDir: string, name: string): Promise<ChangeDetail> {
  const candidates = [
    join(aspecDir, 'changes', name),
    join(aspecDir, 'changes', 'archive', name),
  ];
  let dir: string | null = null;
  for (const candidate of candidates) {
    if (await isDirectory(candidate)) {
      dir = candidate;
      break;
    }
  }
  if (!dir) {
    return { name, files: [] };
  }

  const files: ChangeFile[] = [];
  for (const file of ['proposal.md', 'design.md', 'tasks.md']) {
    try {
      files.push({ path: file, content: await readFile(join(dir, file), 'utf8') });
    } catch {
      /* missing file */
    }
  }
  await collectMarkdown(join(dir, 'specs'), 'specs', files);
  return { name, files };
}
