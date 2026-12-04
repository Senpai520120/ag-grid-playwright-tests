// "Oracle mutation" check: proves the tests can fail.
//
// Classic mutation testing (Stryker) mutates the application's source code. The application here is a
// third-party website, so instead we mutate the tests' own checks and the Page Object: each mutant
// introduces one deliberate bug, runs the test that should notice it, and expects that test to FAIL
// with the expected error. A mutant that passes ("survives") means the check is too weak.
//
// Usage: npm run test:mutations
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// `test` is the test case tag (TEST_CASES.md). `expect` is the error the test must fail with: a failure for
// any other reason (timeout, network) proves nothing about the check, so it is reported as ERROR, not KILLED.
const mutants = [
  {
    name: 'Filter check expects the wrong value',
    file: 'tests/filtering.spec.ts',
    from: "(v) => v === 'English'",
    to: "(v) => v === 'French'",
    test: '@TC-F-03',
    expect: /rows that do not match/,
  },
  {
    name: 'Greater-than check uses a stricter threshold',
    file: 'tests/filtering.spec.ts',
    from: '(v) => parseMoney(v) > threshold',
    to: '(v) => parseMoney(v) > threshold * 2',
    test: '@TC-F-12',
    expect: /rows that do not match/,
  },
  {
    // Every row left still contains "a", so only the "no lost rows" check can catch this.
    name: 'Contains check is looser than the filter applied',
    file: 'tests/filtering.spec.ts',
    from: "(v) => v.toLowerCase().includes('an')",
    to: "(v) => v.toLowerCase().includes('a')",
    test: '@TC-F-02',
    expect: /but were filtered out/,
  },
  {
    name: 'Page Object ignores the filter operator (stays on the default)',
    file: 'src/pages/DataGridPage.ts',
    from: 'if ((await operator.innerText()).trim() !== type) {',
    to: 'if (false as boolean) {',
    test: '@TC-F-08',
    expect: /Expected: 0/,
  },
  {
    name: 'Sort check expects the opposite direction',
    file: 'tests/sorting.spec.ts',
    from: 'findOrderViolation(after, compare, direction)',
    to: "findOrderViolation(after, compare, direction === 'ascending' ? 'descending' : 'ascending')",
    test: '@TC-S-01',
    expect: /order breaks at row/,
  },
  {
    name: 'Grid is grouped by a different column than the one checked',
    file: 'tests/grouping.spec.ts',
    from: 'await grid.groupBy(colId);\n      await grid.expandAllGroups();',
    to: 'await grid.groupBy(colId === Col.language ? Col.country : Col.language);\n      await grid.expandAllGroups();',
    test: '@TC-G-01',
    expect: /one group per distinct value/,
  },
  {
    name: 'Row reader scrolls too far and skips rows',
    file: 'src/pages/DataGridPage.ts',
    from: 'viewport.scrollTop += Math.floor(viewport.clientHeight * 0.6);',
    to: 'viewport.scrollTop += Math.floor(viewport.clientHeight * 3);',
    test: '@TC-S-07',
    expect: /all displayed rows were read/,
  },
];

const PLAYWRIGHT_CLI = 'node_modules/@playwright/test/cli.js';

// Restores the file currently mutated. Also called on Ctrl+C, so a mutant is never left in the source.
let restore = () => {};
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    restore();
    process.exit(130);
  });
}

let survived = 0;
let errors = 0;
for (const [i, m] of mutants.entries()) {
  const original = readFileSync(m.file, 'utf8');
  // Git on Windows may check files out with CRLF; search and mutate in LF, write back in the file's own style.
  const eol = original.includes('\r\n') ? '\r\n' : '\n';
  const text = original.replaceAll('\r\n', '\n');
  const occurrences = text.split(m.from).length - 1;
  if (occurrences !== 1) {
    throw new Error(`[${i + 1}] ${m.name}: expected the code to mutate once in ${m.file}, found ${occurrences}`);
  }
  restore = () => writeFileSync(m.file, original);
  writeFileSync(m.file, text.replace(m.from, m.to).replaceAll('\n', eol));
  try {
    // Run the local Playwright CLI with the current Node binary: no shell, no lookup through PATH.
    const run = spawnSync(
      process.execPath,
      [PLAYWRIGHT_CLI, 'test', '--grep', m.test, '--retries=0', '--workers=1', '--reporter=dot'],
      {
        encoding: 'utf8',
        env: { ...process.env, FORCE_COLOR: '0' },
      },
    );
    // `throw`, not process.exit(): `finally` below must still restore the file.
    if (run.signal) throw new Error(`[${i + 1}] interrupted (${run.signal})`);
    const output = `${run.stdout}${run.stderr}`;
    if (!/\b(passed|failed)\b/.test(output)) throw new Error(`[${i + 1}] test "${m.test}" did not run\n${output}`);

    const reason = (output.match(/Error: .*/) ?? [''])[0].slice(0, 110);
    let status = 'KILLED  ';
    if (run.status === 0) {
      status = 'SURVIVED';
      survived++;
    } else if (!m.expect.test(output)) {
      status = 'ERROR   ';
      errors++;
    }
    console.log(`[${i + 1}] ${status} ${m.name}`);
    console.log(`      test: ${m.test}`);
    if (run.status !== 0) console.log(`      ${reason}`);
    if (status === 'ERROR   ') console.log(`      expected an error matching ${m.expect}`);
  } finally {
    restore();
    restore = () => {};
  }
}

const killed = mutants.length - survived - errors;
const errorNote = errors ? `, ${errors} failed for an unexpected reason` : '';
console.log(`\n${killed}/${mutants.length} mutants killed${errorNote}`);
process.exit(killed === mutants.length ? 0 : 1);
