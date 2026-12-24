import type { GridRow } from './csvExport';
import { compareTexts } from './values';

/** Expected result of grouping: rows by the value of the column. The grid hides this column, so it is removed. */
export function groupRows(rows: GridRow[], column: string): Map<string, GridRow[]> {
  const groups = new Map<string, GridRow[]>();
  for (const { [column]: groupName, ...row } of rows) {
    const group = groups.get(groupName);
    if (group) group.push(row);
    else groups.set(groupName, [row]);
  }
  return groups;
}

/** Whole rows in one fixed order, to check that two lists have the same rows when their order differs. */
export function inFixedOrder(rows: GridRow[]): string[] {
  return rows.map((row) => JSON.stringify(row)).toSorted(compareTexts);
}

/** The value in the middle of a sorted number column: some rows are below it and some are above. */
export function middleValue(rows: GridRow[], column: string): number {
  const sorted = rows.map((row) => Number(row[column])).toSorted((left, right) => left - right);
  return sorted[Math.floor(sorted.length / 2)];
}
