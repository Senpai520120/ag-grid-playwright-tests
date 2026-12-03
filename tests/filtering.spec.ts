import { test, expect } from '../src/fixtures';
import { Col } from '../src/pages/DataGridPage';
import { parseMoney } from '../src/utils/values';

const TOTAL_ROWS = 1000;

/** Every value must satisfy the condition; on failure the message lists the values that do not. */
function expectAll(values: string[], condition: (v: string) => boolean, description: string) {
  expect(values.length, 'filter should leave at least one row').toBeGreaterThan(0);
  expect(values.length, 'filter should remove some rows').toBeLessThan(TOTAL_ROWS);
  const wrong = values.filter((v) => !condition(v));
  expect(wrong, `rows that do not match "${description}"`).toEqual([]);
}

test.describe('Filtering', () => {
  test('Name: set filter keeps only the selected name', async ({ grid }) => {
    const [name] = await grid.getColumnValues(Col.name);
    await grid.filterBySetValues(Col.name, [name]);
    expectAll(await grid.getColumnValues(Col.name), (v) => v === name, `Name = ${name}`);
  });

  test('Language: Contains', async ({ grid }) => {
    await grid.filterByText(Col.language, 'Contains', 'an');
    const values = await grid.getColumnValues(Col.language);
    expectAll(values, (v) => v.toLowerCase().includes('an'), 'Language contains "an"');
  });

  test('Language: Equals', async ({ grid }) => {
    await grid.filterByText(Col.language, 'Equals', 'English');
    expectAll(await grid.getColumnValues(Col.language), (v) => v === 'English', 'Language = English');
  });

  // "Equals English" and "Contains English" return the same rows in this data, so the tests above
  // cannot tell the two operators apart. A partial value can: Equals must match nothing.
  for (const [title, colId, partial] of [
    ['Language', Col.language, 'Engl'],
    ['Game Name', Col.gameName, 'Ches'],
  ] as const) {
    test(`${title}: Equals does not match a partial value`, async ({ grid }) => {
      await grid.filterByText(colId, 'Equals', partial);
      expect(await grid.getDisplayedRowCount()).toBe(0);
      expect(await grid.getColumnValues(colId)).toEqual([]);
    });
  }

  test('Country: set filter keeps only the selected countries', async ({ grid }) => {
    const countries = ['Ireland', 'France'];
    await grid.filterBySetValues(Col.country, countries);
    const values = await grid.getColumnValues(Col.country);
    expectAll(values, (v) => countries.includes(v), `Country in ${countries.join(', ')}`);
    expect(new Set(values), 'both selected countries are shown').toEqual(new Set(countries));
  });

  test('Game Name: Contains', async ({ grid }) => {
    await grid.filterByText(Col.gameName, 'Contains', 'ch');
    expectAll(await grid.getColumnValues(Col.gameName), (v) => v.toLowerCase().includes('ch'), 'Game Name contains "ch"');
  });

  test('Game Name: Equals', async ({ grid }) => {
    await grid.filterByText(Col.gameName, 'Equals', 'Chess');
    expectAll(await grid.getColumnValues(Col.gameName), (v) => v === 'Chess', 'Game Name = Chess');
  });

  for (const bought of ['True', 'False']) {
    test(`Bought: set filter keeps only ${bought}`, async ({ grid }) => {
      await grid.filterBySetValues(Col.bought, [bought]);
      expectAll(await grid.getColumnValues(Col.bought), (v) => v === bought.toLowerCase(), `Bought = ${bought}`);
    });
  }

  for (const [title, colId, threshold] of [
    ['Total Winnings', Col.totalWinnings, 500_000],
    ['Oct', Col.oct, 50_000],
  ] as const) {
    test(`${title}: Equals (default type)`, async ({ grid }) => {
      const [first] = await grid.getColumnValues(colId);
      const target = parseMoney(first);
      await grid.filterByNumber(colId, 'Equals', target);
      expectAll(await grid.getColumnValues(colId), (v) => parseMoney(v) === target, `${title} = ${target}`);
    });

    test(`${title}: Greater than`, async ({ grid }) => {
      await grid.filterByNumber(colId, 'Greater than', threshold);
      expectAll(await grid.getColumnValues(colId), (v) => parseMoney(v) > threshold, `${title} > ${threshold}`);
    });
  }
});
