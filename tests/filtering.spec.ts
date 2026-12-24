import { test } from '../src/fixtures';
import { middleValue } from '../src/utils/rows';
import { expectRows } from './support/assertions';

// A test takes all rows, picks the ones that must stay, applies the filter and expects exactly these rows.
// So both mistakes are found: an extra row and a lost row. If nothing must stay, the grid must be empty.
// The tags are the test case IDs from TEST_CASES.md.
test.describe('Filtering', () => {
  test('Name: keeps only the selected names', { tag: '@TC-F-01' }, async ({ grid }) => {
    const allRows = await grid.exportRows();
    const names = [allRows[0].Name, allRows[1].Name];
    const expectedRows = allRows.filter((row) => names.includes(row.Name));

    await grid.filterByValues('Name', names);

    await expectRows(grid, expectedRows, 'Name');
  });

  test('Country: keeps only the selected countries', { tag: '@TC-F-05' }, async ({ grid }) => {
    const countries = ['Ireland', 'France'];
    const allRows = await grid.exportRows();
    const expectedRows = allRows.filter((row) => countries.includes(row.Country));

    await grid.filterByValues('Country', countries);

    await expectRows(grid, expectedRows, 'Country');
  });

  for (const { option, value, tag } of [
    { option: 'True', value: 'true', tag: '@TC-F-09' },
    { option: 'False', value: 'false', tag: '@TC-F-10' },
  ]) {
    test(`Bought: keeps only ${option}`, { tag }, async ({ grid }) => {
      const allRows = await grid.exportRows();
      const expectedRows = allRows.filter((row) => row.Bought === value);

      await grid.filterByValues('Bought', [option]);

      await expectRows(grid, expectedRows, 'Bought');
    });
  }

  for (const { column, part, word, partOfWord, tags } of [
    {
      column: 'Language',
      part: 'an',
      word: 'English',
      partOfWord: 'Engl',
      tags: { contains: '@TC-F-02', equals: '@TC-F-03', equalsPart: '@TC-F-04' },
    },
    {
      column: 'Game Name',
      part: 'ch',
      word: 'Chess',
      partOfWord: 'Ches',
      tags: { contains: '@TC-F-06', equals: '@TC-F-07', equalsPart: '@TC-F-08' },
    },
  ]) {
    test(`${column}: Contains (default)`, { tag: tags.contains }, async ({ grid }) => {
      const allRows = await grid.exportRows();
      // The filter ignores the case: "ch" finds "Chess".
      const expectedRows = allRows.filter((row) => row[column].toLowerCase().includes(part));

      // No operator is chosen, so this also checks that Contains is the default one.
      await grid.filterByText(column, part);

      await expectRows(grid, expectedRows, column);
    });

    test(`${column}: Equals`, { tag: tags.equals }, async ({ grid }) => {
      const allRows = await grid.exportRows();
      const expectedRows = allRows.filter((row) => row[column] === word);

      await grid.filterByText(column, word, 'Equals');

      await expectRows(grid, expectedRows, column);
    });

    // For a whole word Equals and Contains can give the same rows. Only a part of a word shows the difference.
    test(`${column}: Equals does not find a part of a word`, { tag: tags.equalsPart }, async ({ grid }) => {
      await grid.filterByText(column, partOfWord, 'Equals');

      await grid.expectNoMatchingRows();
    });
  }

  for (const { column, tags } of [
    { column: 'Total Winnings', tags: { equals: '@TC-F-11', greaterThan: '@TC-F-12' } },
    { column: 'Oct', tags: { equals: '@TC-F-13', greaterThan: '@TC-F-14' } },
  ]) {
    test(`${column}: Equals (default)`, { tag: tags.equals }, async ({ grid }) => {
      const allRows = await grid.exportRows();
      const amount = middleValue(allRows, column);
      const expectedRows = allRows.filter((row) => Number(row[column]) === amount);

      // No operator is chosen, so this also checks that Equals is the default one.
      await grid.filterByNumber(column, amount);

      await expectRows(grid, expectedRows, column);
    });

    test(`${column}: Greater than`, { tag: tags.greaterThan }, async ({ grid }) => {
      const allRows = await grid.exportRows();
      // The limit is a value from the table: its own row must disappear, or the filter works as "greater or equal".
      const limit = middleValue(allRows, column);
      const expectedRows = allRows.filter((row) => Number(row[column]) > limit);

      await grid.filterByNumber(column, limit, 'Greater than');

      await expectRows(grid, expectedRows, column);
    });
  }
});
