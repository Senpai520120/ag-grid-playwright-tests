// "Oracle mutation" check: proves the tests can fail.
//
// Classic mutation testing (Stryker) mutates the application's source code. The application here is a
// third-party website, so instead we mutate the tests' own checks and the Page Object: each mutant
// introduces one deliberate bug, runs the test that should notice it, and expects that test to FAIL.
// A mutant that passes ("survives") means the check is too weak.
//
// Usage: npm run test:mutations
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const mutants = [
  {
    name: 'Filter check expects the wrong value',
    file: 'tests/filtering.spec.ts',
    from: "(v) => v === 'English'",
    to: "(v) => v === 'French'",
    test: 'Filtering Language: Equals',
  },
  {
    name: 'Greater-than check uses a stricter threshold',
    file: 'tests/filtering.spec.ts',
    from: '(v) => parseMoney(v) > threshold',
    to: '(v) => parseMoney(v) > threshold * 2',
    test: 'Filtering Total Winnings: Greater than',
  },
  {
    // Every row left still contains "a", so only the "no lost rows" check can catch this.
    name: 'Contains check is looser than the filter applied',
    file: 'tests/filtering.spec.ts',
    from: "(v) => v.toLowerCase().includes('an')",
    to: "(v) => v.toLowerCase().includes('a')",
    test: 'Filtering Language: Contains',
  },
  {
    name: 'Page Object ignores the filter operator (stays on the default)',
    file: 'src/pages/DataGridPage.ts',
    from: 'if ((await operator.innerText()).trim() !== type) {',
    to: 'if (false as boolean) {',
    test: 'Filtering Game Name: Equals does not match a partial value',
  },
  {
    name: 'Sort check expects the opposite direction',
    file: 'tests/sorting.spec.ts',
    from: 'findOrderViolation(after, compare, direction)',
    to: "findOrderViolation(after, compare, direction === 'ascending' ? 'descending' : 'ascending')",
    test: 'Sorting Name: ascending',
  },
  {
    name: 'Grid is grouped by a different column than the one checked',
    file: 'tests/grouping.spec.ts',
    from: 'await grid.groupBy(colId);\n      await grid.expandAllGroups();',
    to: 'await grid.groupBy(colId === Col.language ? Col.country : Col.language);\n      await grid.expandAllGroups();',
    test: 'Grouping Language: all groups expanded',
  },
  {
    name: 'Row reader scrolls too far and skips rows',
    file: 'src/pages/DataGridPage.ts',
    from: 'viewport.scrollTop += Math.floor(viewport.clientHeight * 0.6);',
    to: 'viewport.scrollTop += Math.floor(viewport.clientHeight * 3);',
    test: 'Sorting Oct: ascending',
  },
];

const PLAYWRIGHT_CLI = 'node_modules/@playwright/test/cli.js';

let survived = 0;
for (const [i, m] of mutants.entries()) {
  const original = readFileSync(m.file, 'utf8');
  const occurrences = original.split(m.from).length - 1;
  if (occurrences !== 1) {
    throw new Error(`[${i + 1}] ${m.name}: expected the code to mutate once in ${m.file}, found ${occurrences}`);
  }
  writeFileSync(m.file, original.replace(m.from, m.to));
  try {
    // Run the local Playwright CLI with the current Node binary: no shell, no lookup through PATH.
    const run = spawnSync(process.execPath, [PLAYWRIGHT_CLI, 'test', '-g', m.test, '--retries=0', '--workers=1', '--reporter=dot'], {
      encoding: 'utf8',
      env: { ...process.env, FORCE_COLOR: '0' },
    });
    const output = `${run.stdout}${run.stderr}`;
    // `throw`, not process.exit(): `finally` below must still restore the file.
    if (!/\b(passed|failed)\b/.test(output)) throw new Error(`[${i + 1}] test "${m.test}" did not run\n${output}`);
    const killed = run.status !== 0;
    if (!killed) survived++;
    const reason = (output.match(/Error: .*/) ?? [''])[0].slice(0, 110);
    console.log(`[${i + 1}] ${killed ? 'KILLED  ' : 'SURVIVED'} ${m.name}`);
    console.log(`      test: ${m.test}`);
    if (killed) console.log(`      ${reason}`);
  } finally {
    writeFileSync(m.file, original);
  }
}

console.log(`\n${mutants.length - survived}/${mutants.length} mutants killed`);
process.exit(survived ? 1 : 0);
