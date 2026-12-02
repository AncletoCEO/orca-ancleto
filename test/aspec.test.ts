import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deriveStatus, parseTasks, readChanges } from '../src/aspec.ts';

test('parseTasks cuenta checkboxes y siguiente tarea', () => {
  const content = [
    '# Tasks',
    '- [x] 1.1 hecho',
    '- [ ] 1.2 pendiente',
    '  - [X] 1.3 hecho',
    '- [ ] 1.4 otra',
  ].join('\n');
  const parsed = parseTasks(content);
  assert.equal(parsed.total, 4);
  assert.equal(parsed.checked, 2);
  assert.equal(parsed.nextTask, '1.2 pendiente');
});

test('deriveStatus cubre los estados', () => {
  assert.equal(deriveStatus({ archived: true, hasTasks: true, total: 3, checked: 3 }), 'archived');
  assert.equal(deriveStatus({ archived: false, hasTasks: false, total: 0, checked: 0 }), 'planning');
  assert.equal(deriveStatus({ archived: false, hasTasks: true, total: 3, checked: 0 }), 'not-started');
  assert.equal(deriveStatus({ archived: false, hasTasks: true, total: 3, checked: 1 }), 'in-progress');
  assert.equal(deriveStatus({ archived: false, hasTasks: true, total: 3, checked: 3 }), 'ready');
});

test('readChanges lista activos y archivados', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'ancleto-aspec-'));
  try {
    const aspec = join(dir, 'aspec');
    await mkdir(join(aspec, 'changes', 'active-one'), { recursive: true });
    await writeFile(
      join(aspec, 'changes', 'active-one', 'tasks.md'),
      '- [x] a\n- [ ] b\n',
      'utf8',
    );
    await mkdir(join(aspec, 'changes', 'archive', '2026-01-01-old'), { recursive: true });
    await mkdir(join(aspec, 'changes', 'no-tasks'), { recursive: true });

    const changes = await readChanges(aspec);
    const active = changes.find((change) => change.name === 'active-one');
    const archived = changes.find((change) => change.name === '2026-01-01-old');
    const noTasks = changes.find((change) => change.name === 'no-tasks');

    assert.ok(active);
    assert.equal(active.status, 'in-progress');
    assert.equal(active.total, 2);
    assert.equal(active.checked, 1);
    assert.ok(archived);
    assert.equal(archived.status, 'archived');
    assert.ok(noTasks);
    assert.equal(noTasks.status, 'planning');
    assert.ok(!('nextTask' in noTasks));

    for (const change of changes) {
      for (const [key, value] of Object.entries(change)) {
        assert.notEqual(value, undefined, `${change.name}.${key} no debe ser undefined`);
      }
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
