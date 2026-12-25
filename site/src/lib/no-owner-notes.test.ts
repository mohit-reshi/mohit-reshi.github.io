import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

// The repository is public, so notes to the owner must not be committed in project pages, even though builds strip them.
describe('project pages hold no private notes', () => {
  const root = resolve(process.cwd(), '../content/projects');
  for (const slug of readdirSync(root)) {
    const f = join(root, slug, 'index.md');
    if (existsSync(f)) it(slug, () => expect(readFileSync(f, 'utf8')).not.toContain('[OWNER:'));
  }
});
