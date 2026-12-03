// Runs all tests with a 500 ms slow-down, records a video of each one
// and copies the videos to videos/<test name>.webm.
//
// Usage: npm run test:video            (all tests)
//        npm run test:video -- -g Sort (only tests matching "Sort")
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const PLAYWRIGHT_CLI = 'node_modules/@playwright/test/cli.js';
const RESULTS = 'test-results';
const VIDEOS = 'videos';

// Encoding full-HD video is CPU-heavy: with many parallel browsers tests slow down until they time out.
const run = spawnSync(process.execPath, [PLAYWRIGHT_CLI, 'test', '--workers=2', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, SLOWMO: process.env.SLOWMO ?? '500' },
});

rmSync(VIDEOS, { recursive: true, force: true });
mkdirSync(VIDEOS);
let copied = 0;
for (const dir of existsSync(RESULTS) ? readdirSync(RESULTS) : []) {
  const video = join(RESULTS, dir, 'video.webm');
  if (!existsSync(video)) continue;
  // Folder names look like "sorting-Sorting-Name-ascending-chromium".
  const name = dir.replace(/-chromium(-retry\d+)?$/, '');
  cpSync(video, join(VIDEOS, `${name}.webm`));
  copied++;
}
console.log(`\n${copied} videos saved to ${VIDEOS}/`);
process.exit(run.status ?? 1);
