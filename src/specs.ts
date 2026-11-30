import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

export async function listSpecs(aspecDir: string): Promise<string[]> {
  const specsDir = join(aspecDir, 'specs');
  const found: string[] = [];

  async function walk(dir: string, prefix: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) {
        continue;
      }
      const name = prefix ? `${prefix}/${entry.name}` : entry.name;
      found.push(name);
      await walk(join(dir, entry.name), name);
    }
  }

  await walk(specsDir, '');
  return found.sort((a, b) => a.localeCompare(b));
}
