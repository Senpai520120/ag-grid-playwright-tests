import { expect, test } from '../src/fixtures';
import { inFixedOrder } from '../src/utils/rows';
import { compareNumbers, compareTexts, sortValues } from '../src/utils/values';
import { expectOnScreen } from './support/assertions';

// The tags are the test case IDs from TEST_CASES.md.
const columns = [
  { column: 'Name', compare: compareTexts, tags: { ascending: '@TC-S-01', descending: '@TC-S-02' } },
  { column: 'Language', compare: compareTexts, tags: { ascending: '@TC-S-03', descending: '@TC-S-04' } },
  { column: 'Total Winnings', compare: compareNumbers, tags: { ascending: '@TC-S-05', descending: '@TC-S-06' } },
  { column: 'Oct', compare: compareNumbers, tags: { ascending: '@TC-S-07', descending: '@TC-S-08' } },
];

test.describe('Sorting', () => {
  for (const { column, compare, tags } of columns) {
    for (const direction of ['ascending', 'descending'] as const) {
      test(`${column}: ${direction}`, { tag: tags[direction] }, async ({ grid }) => {
        const rowsBefore = await grid.exportRows();
        const expectedValues = sortValues(
          rowsBefore.map((row) => row[column]),
          compare,
          direction,
        );

        await grid.sortBy(column, direction);

        await expectOnScreen(grid, column, expectedValues);
        const rowsAfter = await grid.exportRows();
        expect(rowsAfter.map((row) => row[column])).toEqual(expectedValues);
        // Whole rows have moved: no row is lost and no value has gone to another person.
        expect(inFixedOrder(rowsAfter)).toEqual(inFixedOrder(rowsBefore));
      });
    }
  }
});
