import { test, expect } from '../src/fixtures';
import { Col, DEFAULT_ROW_COUNT, type DataGridPage, type GridRow } from '../src/pages/DataGridPage';

// Tags are the test case IDs from TEST_CASES.md: allTag — all groups expanded, oneTag — one group expanded.
const columns = [
  { title: 'Language', colId: Col.language, allTag: '@TC-G-01', oneTag: '@TC-G-02' },
  { title: 'Country', colId: Col.country, allTag: '@TC-G-03', oneTag: '@TC-G-04' },
  { title: 'Game Name', colId: Col.gameName, allTag: '@TC-G-05', oneTag: '@TC-G-06' },
];

/**
 * After grouping, the grouped column is hidden, so leaf rows no longer show the value.
 * Before grouping we save "row-id -> value"; AG Grid keeps the same row-id for a record when it is grouped.
 */
async function readValuesById(grid: DataGridPage, colId: string): Promise<Map<string, string>> {
  const rows = await grid.getAllRows([colId]);
  return new Map(rows.map((r) => [r.rowId, r.values[colId]]));
}

/** Checks that each leaf row belongs to the group above it and that group counts are right. */
function checkGroups(rows: GridRow[], valueById: Map<string, string>, onlyGroup?: string) {
  const problems: string[] = [];
  const leavesPerGroup = new Map<string, number>();
  let current: GridRow | undefined;

  for (const row of rows) {
    if (row.isGroup) {
      current = row;
      continue;
    }
    if (!current) {
      problems.push(`row ${row.index} is not inside a group`);
      continue;
    }
    const key = current.groupKey!;
    leavesPerGroup.set(key, (leavesPerGroup.get(key) ?? 0) + 1);
    const actual = valueById.get(row.rowId);
    if (actual !== key) problems.push(`row-id ${row.rowId} has value "${actual}" but is in group "${key}"`);
  }

  for (const group of rows.filter((r) => r.isGroup)) {
    const leaves = leavesPerGroup.get(group.groupKey!) ?? 0;
    const expanded = onlyGroup === undefined || onlyGroup === group.groupKey;
    if (expanded && leaves !== group.groupCount) {
      problems.push(`group "${group.groupKey}" says (${group.groupCount}) but shows ${leaves} rows`);
    }
  }
  expect(problems).toEqual([]);
  return leavesPerGroup;
}

/** The first group row, or a clear error if grouping produced no groups. */
function firstGroupOf(rows: GridRow[]): GridRow & { groupKey: string } {
  const group = rows.find((r) => r.isGroup);
  if (!group?.groupKey) throw new Error('grouping produced no group rows');
  return { ...group, groupKey: group.groupKey };
}

test.describe('Grouping', () => {
  for (const { title, colId, allTag, oneTag } of columns) {
    test(`${title}: all groups expanded, every row is in the right group`, { tag: allTag }, async ({ grid }) => {
      const valueById = await readValuesById(grid, colId);
      const expectedGroups = new Set(valueById.values());

      await grid.groupBy(colId);
      await grid.expandAllGroups();
      const rows = await grid.getAllRows();

      const groups = rows.filter((r) => r.isGroup);
      expect(new Set(groups.map((g) => g.groupKey)), 'one group per distinct value').toEqual(expectedGroups);
      expect(groups, 'no duplicate groups').toHaveLength(expectedGroups.size);
      expect(groups.every((g) => g.level === 0)).toBe(true);
      expect(
        rows.filter((r) => !r.isGroup),
        'all records are shown under groups',
      ).toHaveLength(DEFAULT_ROW_COUNT);

      checkGroups(rows, valueById);
    });

    test(`${title}: expanding one group shows only its rows`, { tag: oneTag }, async ({ grid }) => {
      const valueById = await readValuesById(grid, colId);

      await grid.groupBy(colId);
      const firstGroup = firstGroupOf(await grid.getAllRows());
      await grid.expandGroup(firstGroup.groupKey);
      const rows = await grid.getAllRows();

      const leaves = checkGroups(rows, valueById, firstGroup.groupKey);
      expect([...leaves.keys()], 'only the expanded group has visible rows').toEqual([firstGroup.groupKey]);
      expect(leaves.get(firstGroup.groupKey), 'group shows the count it reports').toBe(firstGroup.groupCount);
      // The count above comes from the grid itself; compare with the data read before grouping too.
      const inData = [...valueById.values()].filter((v) => v === firstGroup.groupKey).length;
      expect(leaves.get(firstGroup.groupKey), 'group has every record with this value').toBe(inData);
    });
  }
});
