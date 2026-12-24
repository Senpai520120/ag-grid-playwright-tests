import { expect } from '@playwright/test';
import type { DataGrid } from '../../src/components/DataGrid';
import type { GridRow } from '../../src/utils/csvExport';
import { RETRY_TIMEOUT_MS } from '../../src/utils/retry';
import { parseMoney } from '../../src/utils/values';

/** The screen has room for about 20 rows. Fewer than this number means that the grid is drawn badly. */
const MIN_ROWS_ON_SCREEN = 10;

/** Checks that the grid has exactly these rows, in this order, and shows the values of `column` on the screen. */
export async function expectRows(grid: DataGrid, expectedRows: GridRow[], column: string): Promise<void> {
  expect(expectedRows, 'the test data has rows to look for').not.toEqual([]);
  await grid.expectRowCount(expectedRows.length);
  expect(await grid.exportRows()).toEqual(expectedRows);
  await expectOnScreen(
    grid,
    column,
    expectedRows.map((row) => row[column]),
  );
}

/** Checks one column on the screen. Only the top rows are drawn, so they are compared with the top of the list. */
export async function expectOnScreen(grid: DataGrid, column: string, expectedValues: string[]): Promise<void> {
  await expect(async () => {
    const shownValues = (await grid.getVisibleValues(column)).map(toExportFormat);
    expect(shownValues.length).toBeGreaterThanOrEqual(Math.min(expectedValues.length, MIN_ROWS_ON_SCREEN));
    expect(shownValues).toEqual(expectedValues.slice(0, shownValues.length));
  }, `column "${column}" on the screen`).toPass({ timeout: RETRY_TIMEOUT_MS });
}

/** The screen shows money as "$1,624" and the exported file as "1624". */
function toExportFormat(value: string): string {
  return value.includes('$') ? String(parseMoney(value)) : value;
}
