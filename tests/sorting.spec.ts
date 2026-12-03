import { test, expect } from '../src/fixtures';
import { Col, DEFAULT_ROW_COUNT, type SortDirection } from '../src/pages/DataGridPage';
import { compareStrings, findOrderViolation, parseMoney } from '../src/utils/values';

const columns = [
  { title: 'Name', colId: Col.name, compare: compareStrings },
  { title: 'Language', colId: Col.language, compare: compareStrings },
  { title: 'Total Winnings', colId: Col.totalWinnings, compare: (a: string, b: string) => parseMoney(a) - parseMoney(b) },
  { title: 'Oct', colId: Col.oct, compare: (a: string, b: string) => parseMoney(a) - parseMoney(b) },
];
const directions: SortDirection[] = ['ascending', 'descending'];

test.describe('Sorting', () => {
  for (const { title, colId, compare } of columns) {
    for (const direction of directions) {
      test(`${title}: ${direction}`, async ({ grid }) => {
        const before = await grid.getColumnValues(colId);

        await grid.sortBy(colId, direction);
        const after = await grid.getColumnValues(colId);

        // Same rows, only the order changed.
        expect(after).toHaveLength(DEFAULT_ROW_COUNT);
        const byText = (a: string, b: string) => a.localeCompare(b);
        expect([...after].sort(byText)).toEqual([...before].sort(byText));

        const broken = findOrderViolation(after, compare, direction);
        expect(broken, broken < 0 ? '' : `order breaks at row ${broken}: "${after[broken - 1]}" then "${after[broken]}"`).toBe(-1);
        // Guard against a no-op: the first and last values must differ.
        expect(compare(after[0], after[after.length - 1])).not.toBe(0);
      });
    }
  }
});
