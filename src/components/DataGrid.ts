import { readFile } from 'node:fs/promises';
import { expect, type Locator, type Page } from '@playwright/test';
import { type GridRow, parseGroupedRows, parseRows } from '../utils/csvExport';
import { RETRY_INTERVAL_MS, RETRY_TIMEOUT_MS } from '../utils/retry';
import type { SortDirection } from '../utils/values';
import { ColumnFilter, type NumberOperator, type TextOperator } from './ColumnFilter';

/** Column the grid adds to show the groups. */
const GROUP_COLUMN = 'Group';

/** The header cycles through: ascending, descending, not sorted. */
const SORT_STATES_COUNT = 3;

/** Less than the width of the grid, so no column is jumped over. */
const SCROLL_STEP_PX = 400;

/** Much more than the width of all columns: one scroll by this distance reaches the first column. */
const SCROLL_TO_START_PX = 100_000;

/** Time for one step in the export menu and for the whole download. A slow computer needs several seconds. */
const EXPORT_STEP_TIMEOUT_MS = 5000;
const EXPORT_TIMEOUT_MS = 30_000;

/**
 * An AG Grid table with a filter row and column groups. It knows nothing about the page around it.
 * Columns are addressed by the title the user sees in the header.
 */
export class DataGrid {
  private readonly page: Page;
  private readonly rows: Locator;
  private readonly firstCell: Locator;
  private readonly headerRows: Locator;
  private readonly rowCounter: Locator;
  private readonly noMatchingRowsMessage: Locator;

  constructor(private readonly root: Locator) {
    this.page = root.page();
    // Header and filter rows have no `row-index`, only rows with data do.
    this.rows = root.locator('[row-index]');
    // A place to open the right-click menu. An empty grid does not have it.
    this.firstCell = root.locator('[row-index="0"]').getByRole('gridcell').first();
    this.headerRows = root.locator('.ag-header-row');
    this.rowCounter = root.locator('[aria-rowcount]');
    this.noMatchingRowsMessage = root.locator('.ag-overlay').getByText('No Matching Rows');
  }

  // ---------- filtering ----------

  /** Keeps only the rows with the given values, using the list of checkboxes in the column filter. */
  async filterByValues(column: string, values: string[]): Promise<void> {
    const filter = await this.openFilter(column);
    await filter.selectOnly(values);
    await filter.close();
  }

  /** Without an operator the filter keeps the current one. In a new filter it is the default one. */
  async filterByText(column: string, text: string, operator?: TextOperator): Promise<void> {
    const filter = await this.openFilter(column);
    await filter.openTextFilter();
    await filter.setCondition(text, operator);
    await filter.close();
  }

  /** Without an operator the filter keeps the current one. In a new filter it is the default one. */
  async filterByNumber(column: string, value: number, operator?: NumberOperator): Promise<void> {
    const filter = await this.openFilter(column);
    await filter.setCondition(String(value), operator);
    await filter.close();
  }

  private async openFilter(column: string): Promise<ColumnFilter> {
    await this.scrollToColumn(column);
    await this.root.getByRole('button', { name: `Open ${column} Filter Menu`, exact: true }).click();
    return new ColumnFilter(this.page, column);
  }

  // ---------- sorting ----------

  /** Clicks the column header until it shows the wanted direction. */
  async sortBy(column: string, direction: SortDirection): Promise<void> {
    await this.scrollToColumn(column);
    const header = this.header(column);
    for (let click = 0; click < SORT_STATES_COUNT; click++) {
      if ((await header.getAttribute('aria-sort')) === direction) break;
      await header.click();
    }
    await expect(header).toHaveAttribute('aria-sort', direction);
  }

  // ---------- grouping ----------

  async groupBy(column: string): Promise<void> {
    await this.chooseInColumnMenu(column, `Group by ${column}`);
    await expect(this.header(GROUP_COLUMN)).toBeVisible();
  }

  /** The group must be in view: the grid does not draw the rows below the screen. */
  async expandGroup(group: string): Promise<void> {
    const groupRow = this.root
      .getByRole('row')
      .filter({ has: this.page.locator('.ag-group-value').getByText(group, { exact: true }) });
    // The arrow has no role or name, so its class is the only way to find it.
    await groupRow.locator('.ag-group-contracted').click();
    await expect(groupRow).toHaveAttribute('aria-expanded', 'true');
  }

  async expandAllGroups(): Promise<void> {
    await this.chooseInColumnMenu(GROUP_COLUMN, 'Expand All Row Groups');
  }

  private async chooseInColumnMenu(column: string, item: string): Promise<void> {
    await this.scrollToColumn(column);
    const header = this.header(column);
    await header.hover();
    await header.locator('.ag-header-cell-menu-button').click();
    await this.page.getByRole('menuitem', { name: item, exact: true }).click();
  }

  // ---------- reading all rows ----------

  /** All rows after the current filter and sort, including the ones that are not drawn on the screen. */
  async exportRows(): Promise<GridRow[]> {
    // An empty grid has no cell to open the menu on.
    if ((await this.getRowCount()) === 0) return [];
    const rows = parseRows(await this.exportCsv());
    expect(rows, 'the file has as many rows as the grid').toHaveLength(await this.getRowCount());
    return rows;
  }

  /** Rows of every group by group name. Rows of collapsed groups are included too. */
  async exportGroupedRows(): Promise<Map<string, GridRow[]>> {
    return parseGroupedRows(await this.exportCsv(), GROUP_COLUMN);
  }

  /** Downloads the grid data with "Export > CSV Export" from the right-click menu of a cell. */
  private async exportCsv(): Promise<string> {
    const exportItem = this.page.getByRole('menuitem', { name: 'Export', exact: true });
    const csvExportItem = this.page.getByRole('menuitem', { name: 'CSV Export', exact: true });
    let filePath = '';
    await expect(async () => {
      // The menu sometimes closes by itself, so everything is repeated until the file is downloaded.
      await this.firstCell.click({ button: 'right', timeout: EXPORT_STEP_TIMEOUT_MS });
      await exportItem.hover({ timeout: EXPORT_STEP_TIMEOUT_MS });
      const [download] = await Promise.all([
        this.page.waitForEvent('download'),
        csvExportItem.click({ timeout: EXPORT_STEP_TIMEOUT_MS }),
      ]);
      filePath = await download.path();
    }, 'download the file with "Export > CSV Export"').toPass({ timeout: EXPORT_TIMEOUT_MS });
    return readFile(filePath, 'utf8');
  }

  // ---------- reading the screen ----------

  /** Waits until the grid reports this number of rows (group rows are counted too). */
  async expectRowCount(expected: number): Promise<void> {
    await expect.poll(() => this.getRowCount(), { message: 'number of rows in the grid' }).toBe(expected);
  }

  async expectNoMatchingRows(): Promise<void> {
    await this.expectRowCount(0);
    await expect(this.noMatchingRowsMessage).toBeVisible();
  }

  private async getRowCount(): Promise<number> {
    const headersAndRows = Number(await this.rowCounter.getAttribute('aria-rowcount'));
    return headersAndRows - (await this.headerRows.count());
  }

  /** Texts of one column in the rows drawn on the screen, from top to bottom. A checkbox gives "true" or "false". */
  async getVisibleValues(column: string): Promise<string[]> {
    await this.scrollToColumn(column);
    const columnIndex = await this.header(column).getAttribute('aria-colindex');
    const cells = this.rows.locator(`[aria-colindex="${columnIndex}"]`);
    const drawnCells = await cells.evaluateAll((elements) =>
      elements.map((cell) => {
        const checkbox = cell.querySelector<HTMLInputElement>('input[type="checkbox"]');
        return {
          rowIndex: Number(cell.closest('[row-index]')?.getAttribute('row-index')),
          text: checkbox ? String(checkbox.checked) : (cell as HTMLElement).innerText.replace(/\s+/g, ' ').trim(),
        };
      }),
    );
    // The order of rows in the DOM is not the order on the screen.
    return drawnCells.toSorted((left, right) => left.rowIndex - right.rowIndex).map((cell) => cell.text);
  }

  // ---------- columns ----------

  private header(column: string): Locator {
    return this.root.getByRole('columnheader', { name: column, exact: true });
  }

  /**
   * The grid draws only the columns in view. The needed column can be on either side,
   * so the grid goes back to the first column and then scrolls right until the header appears.
   */
  private async scrollToColumn(column: string): Promise<void> {
    const header = this.header(column);
    if (await header.isVisible()) return;
    await this.root.hover();
    await this.page.mouse.wheel(-SCROLL_TO_START_PX, 0);
    await expect(async () => {
      if (await header.isVisible()) return;
      await this.page.mouse.wheel(SCROLL_STEP_PX, 0);
      await expect(header).toBeVisible({ timeout: RETRY_INTERVAL_MS });
    }, `scroll to the column "${column}"`).toPass({ timeout: RETRY_TIMEOUT_MS });
  }
}
