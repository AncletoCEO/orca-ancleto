import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readChangeDetail } from '../src/aspec.ts';

test('readChangeDetail devuelve proposal, tasks y specs', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ancleto-detail-'));
  try {
    const dir = join(root, 'changes', 'demo');
    await mkdir(join(dir, 'specs', 'cap'), { recursive: true });
    await writeFile(join(dir, 'proposal.md'), '# Proposal', 'utf8');
    await writeFile(join(dir, 'tasks.md'), '- [ ] a\n', 'utf8');
    await writeFile(join(dir, 'specs', 'cap', 'spec.md'), '## ADDED Requirements\n', 'utf8');

    const detail = await readChangeDetail(root, 'demo');
    const paths = detail.files.map((file) => file.path);
    assert.equal(detail.name, 'demo');
    assert.ok(paths.includes('proposal.md'));
    assert.ok(paths.includes('tasks.md'));
    assert.ok(paths.includes('specs/cap/spec.md'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('readChangeDetail encuentra changes archivados', async () => {
  const root = await mkdtemp(join(tmpdir(), 'ancleto-detail-'));
  try {
    const dir = join(root, 'changes', 'archive', '2026-01-01-old');
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, 'tasks.md'), '- [x] a\n', 'utf8');

    const detail = await readChangeDetail(root, '2026-01-01-old');
    assert.ok(detail.files.some((file) => file.path === 'tasks.md'));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
