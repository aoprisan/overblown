// Stamps a build identity into dist/sw.js so returning visitors always pick up
// a new deploy instead of being served the old cache forever.
//
// Uses the commit SHA in CI (stable and meaningful); falls back to the local
// HEAD, plus a timestamp when the tree is dirty so local rebuilds still bust.
//
// Run: node tools/stamp-sw.mjs

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const SW = 'dist/sw.js';

function version() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    const sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim();
    const dirty = execSync('git status --porcelain', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString().trim().length > 0;
    return dirty ? `${sha}-dev${Date.now().toString(36)}` : sha;
  } catch {
    return `dev${Date.now().toString(36)}`;
  }
}

if (!existsSync(SW)) {
  console.error(`stamp-sw: ${SW} not found — run the build first`);
  process.exit(1);
}

const v = version();
const src = readFileSync(SW, 'utf8');

if (!src.includes('__CACHE_VERSION__')) {
  console.error('stamp-sw: no __CACHE_VERSION__ placeholder in sw.js');
  process.exit(1);
}

writeFileSync(SW, src.replaceAll('__CACHE_VERSION__', v));
console.log(`stamp-sw: cache version ${v}`);
