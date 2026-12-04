import { test, expect } from '../src/fixtures';
import { Col, DEFAULT_ROW_COUNT, type SortDirection } from '../src/pages/DataGridPage';
import { compareStrings, findOrderViolation, parseMoney } from '../src/utils/values';

const byMoney = (a: string, b: string) => parseMoney(a) - parseMoney(b);

// `tags` are the test case IDs from TEST_CASES.md, in the order of `directions`: [ascending, descending].
const columns = [
  { title: 'Name', colId: Col.name, compare: compareStrings, tags: ['@TC-S-01', '@TC-S-02'] },
  { title: 'Language', colId: Col.language, compare: compareStrings, tags: ['@TC-S-03', '@TC-S-04'] },
  { title: 'Total Winnings', colId: Col.totalWinnings, compare: byMoney, tags: ['@TC-S-05', '@TC-S-06'] },
  { title: 'Oct', colId: Col.oct, compare: byMoney, tags: ['@TC-S-07', '@TC-S-08'] },
];
const directions: SortDirection[] = ['ascending', 'descending'];

test.describe('Sorting', () => {
  for (const { title, colId, compare, tags } of columns) {
    for (const [i, direction] of directions.entries()) {
      test(`${title}: ${direction}`, { tag: tags[i] }, async ({ grid }) => {
        const before = await grid.getColumnValues(colId);

        await grid.sortBy(colId, direction);
        const after = await grid.getColumnValues(colId);

        // Same rows, only the order changed.
        expect(after).toHaveLength(DEFAULT_ROW_COUNT);
        const byText = (a: string, b: string) => a.localeCompare(b);
        expect([...after].sort(byText)).toEqual([...before].sort(byText));

        const broken = findOrderViolation(after, compare, direction);
        expect(
          broken,
          broken < 0 ? '' : `order breaks at row ${broken}: "${after[broken - 1]}" then "${after[broken]}"`,
        ).toBe(-1);
        // The order check above already fails on an unsorted grid. This one guards against a degenerate
        // column where all values are equal: then any order would count as "sorted".
        expect(compare(after[0], after[after.length - 1])).not.toBe(0);
      });
    }
  }
});
