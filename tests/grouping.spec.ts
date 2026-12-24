import { expect, test } from '../src/fixtures';
import type { GridRow } from '../src/utils/csvExport';
import { groupRows } from '../src/utils/rows';
import { expectOnScreen } from './support/assertions';

// The tags are the test case IDs from TEST_CASES.md.
const columns = [
  { column: 'Language', tags: { allGroups: '@TC-G-01', oneGroup: '@TC-G-02' } },
  { column: 'Country', tags: { allGroups: '@TC-G-03', oneGroup: '@TC-G-04' } },
  { column: 'Game Name', tags: { allGroups: '@TC-G-05', oneGroup: '@TC-G-06' } },
];

/** The group column on the screen: "English (253)" for a group and, if it is expanded, the names of its people. */
function groupColumnLines(groups: Map<string, GridRow[]>, isExpanded: (group: string) => boolean): string[] {
  return [...groups].flatMap(([group, rows]) => {
    const names = rows.map((row) => row.Name);
    return [`${group} (${rows.length})`, ...(isExpanded(group) ? names : [])];
  });
}

test.describe('Grouping', () => {
  for (const { column, tags } of columns) {
    test(`${column}: every row is in its group`, { tag: tags.allGroups }, async ({ grid }) => {
      const expectedGroups = groupRows(await grid.exportRows(), column);

      await grid.groupBy(column);
      await grid.expandAllGroups();

      const groups = await grid.exportGroupedRows();
      expect(groups).toEqual(expectedGroups);
      const expectedLines = groupColumnLines(groups, () => true);
      await grid.expectRowCount(expectedLines.length);
      await expectOnScreen(grid, 'Group', expectedLines);
    });

    test(`${column}: expanding one group shows only its rows`, { tag: tags.oneGroup }, async ({ grid }) => {
      const expectedGroups = groupRows(await grid.exportRows(), column);

      await grid.groupBy(column);
      const groups = await grid.exportGroupedRows();
      expect(groups).toEqual(expectedGroups);
      // While all groups are closed, the screen has the names and row counts of as many groups as fit.
      await expectOnScreen(
        grid,
        'Group',
        groupColumnLines(groups, () => false),
      );

      const [firstGroup] = groups.keys();
      await grid.expandGroup(firstGroup);

      const expectedLines = groupColumnLines(groups, (group) => group === firstGroup);
      await grid.expectRowCount(expectedLines.length);
      await expectOnScreen(grid, 'Group', expectedLines);
    });
  }
});
