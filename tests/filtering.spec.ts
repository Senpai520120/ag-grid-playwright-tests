import { test, expect } from '../src/fixtures';
import { Col, DEFAULT_ROW_COUNT } from '../src/pages/DataGridPage';
import { parseMoney } from '../src/utils/values';

/**
 * Compares the column before and after filtering:
 * - no extra rows: every row left matches the condition;
 * - no lost rows: every row that matched before filtering is still shown (same values, same number).
 */
function expectFiltered(before: string[], after: string[], condition: (v: string) => boolean, description: string) {
  expect(before, 'column was read in full before filtering').toHaveLength(DEFAULT_ROW_COUNT);
  expect(after.length, 'filter should leave at least one row').toBeGreaterThan(0);
  expect(after.length, 'filter should remove some rows').toBeLessThan(before.length);

  const extra = after.filter((v) => !condition(v));
  expect(extra, `rows that do not match "${description}"`).toEqual([]);

  const lost = multisetDifference(before.filter(condition), after);
  expect(lost, `rows that match "${description}" but were filtered out`).toEqual([]);
}

/** Values of `a` not covered by `b`, counting duplicates. */
function multisetDifference(a: string[], b: string[]): string[] {
  const left = new Map<string, number>();
  for (const v of b) left.set(v, (left.get(v) ?? 0) + 1);
  return a.filter((v) => {
    const n = left.get(v) ?? 0;
    if (n === 0) return true;
    left.set(v, n - 1);
    return false;
  });
}

test.describe('Filtering', () => {
  // Tags are the test case IDs from TEST_CASES.md: npx playwright test --grep @TC-F-01
  test('Name: set filter keeps only the selected name', { tag: '@TC-F-01' }, async ({ grid }) => {
    const before = await grid.getColumnValues(Col.name);
    const name = before[0];
    await grid.filterBySetValues(Col.name, [name]);
    expectFiltered(before, await grid.getColumnValues(Col.name), (v) => v === name, `Name = ${name}`);
  });

  test('Language: Contains', { tag: '@TC-F-02' }, async ({ grid }) => {
    const before = await grid.getColumnValues(Col.language);
    await grid.filterByText(Col.language, 'Contains', 'an');
    const after = await grid.getColumnValues(Col.language);
    expectFiltered(before, after, (v) => v.toLowerCase().includes('an'), 'Language contains "an"');
  });

  test('Language: Equals', { tag: '@TC-F-03' }, async ({ grid }) => {
    const before = await grid.getColumnValues(Col.language);
    await grid.filterByText(Col.language, 'Equals', 'English');
    const after = await grid.getColumnValues(Col.language);
    expectFiltered(before, after, (v) => v === 'English', 'Language = English');
  });

  // "Equals English" and "Contains English" return the same rows in this data, so the tests above
  // cannot tell the two operators apart. A partial value can: Equals must match nothing.
  for (const [title, colId, partial, tag] of [
    ['Language', Col.language, 'Engl', '@TC-F-04'],
    ['Game Name', Col.gameName, 'Ches', '@TC-F-08'],
  ] as const) {
    test(`${title}: Equals does not match a partial value`, { tag }, async ({ grid }) => {
      const before = await grid.getColumnValues(colId);
      expect(
        before.some((v) => v.includes(partial)),
        `data has values containing "${partial}"`,
      ).toBe(true);
      await grid.filterByText(colId, 'Equals', partial);
      expect(await grid.getDisplayedRowCount()).toBe(0);
      expect(await grid.getColumnValues(colId)).toEqual([]);
    });
  }

  test('Country: set filter keeps only the selected countries', { tag: '@TC-F-05' }, async ({ grid }) => {
    const countries = ['Ireland', 'France'];
    const before = await grid.getColumnValues(Col.country);
    await grid.filterBySetValues(Col.country, countries);
    const after = await grid.getColumnValues(Col.country);
    expectFiltered(before, after, (v) => countries.includes(v), `Country in ${countries.join(', ')}`);
  });

  test('Game Name: Contains', { tag: '@TC-F-06' }, async ({ grid }) => {
    const before = await grid.getColumnValues(Col.gameName);
    await grid.filterByText(Col.gameName, 'Contains', 'ch');
    const after = await grid.getColumnValues(Col.gameName);
    expectFiltered(before, after, (v) => v.toLowerCase().includes('ch'), 'Game Name contains "ch"');
  });

  test('Game Name: Equals', { tag: '@TC-F-07' }, async ({ grid }) => {
    const before = await grid.getColumnValues(Col.gameName);
    await grid.filterByText(Col.gameName, 'Equals', 'Chess');
    const after = await grid.getColumnValues(Col.gameName);
    expectFiltered(before, after, (v) => v === 'Chess', 'Game Name = Chess');
  });

  for (const [bought, tag] of [
    ['True', '@TC-F-09'],
    ['False', '@TC-F-10'],
  ] as const) {
    test(`Bought: set filter keeps only ${bought}`, { tag }, async ({ grid }) => {
      const before = await grid.getColumnValues(Col.bought);
      await grid.filterBySetValues(Col.bought, [bought]);
      const after = await grid.getColumnValues(Col.bought);
      expectFiltered(before, after, (v) => v === bought.toLowerCase(), `Bought = ${bought}`);
    });
  }

  for (const [title, colId, threshold, equalsTag, greaterTag] of [
    ['Total Winnings', Col.totalWinnings, 500_000, '@TC-F-11', '@TC-F-12'],
    ['Oct', Col.oct, 50_000, '@TC-F-13', '@TC-F-14'],
  ] as const) {
    test(`${title}: Equals (default type)`, { tag: equalsTag }, async ({ grid }) => {
      const before = await grid.getColumnValues(colId);
      const target = parseMoney(before[0]);
      await grid.filterByNumber(colId, 'Equals', target);
      const after = await grid.getColumnValues(colId);
      expectFiltered(before, after, (v) => parseMoney(v) === target, `${title} = ${target}`);
    });

    test(`${title}: Greater than`, { tag: greaterTag }, async ({ grid }) => {
      const before = await grid.getColumnValues(colId);
      await grid.filterByNumber(colId, 'Greater than', threshold);
      const after = await grid.getColumnValues(colId);
      expectFiltered(before, after, (v) => parseMoney(v) > threshold, `${title} > ${threshold}`);
    });
  }
});
