import { expect, type Locator, type Page } from '@playwright/test';

/** Column ids (the `col-id` attribute AG Grid puts on header cells and cells). */
export const Col = {
  name: 'name',
  language: 'language',
  country: 'country',
  gameName: 'game.name',
  bought: 'game.bought',
  totalWinnings: 'totalWinnings',
  oct: 'oct',
} as const;
/** Column AG Grid adds for the group tree when rows are grouped. */
const GROUP_COLUMN = 'ag-Grid-AutoColumn';

/** Number of records with the default "Data Size = 1,000 Rows" setting. */
export const DEFAULT_ROW_COUNT = 1000;

/**
 * Element that scrolls the rows vertically. `.ag-grid-viewport` is the current AG Grid DOM;
 * `.ag-body-viewport` is the one older AG Grid versions use, kept as a fallback in case the demo
 * site changes its grid version (not verified against an older version).
 */
const ROWS_SCROLLER = '.ag-grid-viewport, .ag-body-viewport';

export type TextFilterType = 'Contains' | 'Equals';
export type NumberFilterType = 'Equals' | 'Greater than';
export type SortDirection = 'ascending' | 'descending';

/** One rendered grid row, read from the DOM. */
export interface GridRow {
  /** Position in the displayed list (`row-index`). */
  index: number;
  /** AG Grid node id (`row-id`). For leaf rows it is the record's position in the source data, so it stays the same after sorting or grouping. */
  rowId: string;
  isGroup: boolean;
  level: number;
  /** Group rows only: the group value and the number shown in brackets. */
  groupKey?: string;
  groupCount?: number;
  /** Cell text by column id. Checkbox cells give "true" / "false". */
  values: Record<string, string>;
}

/**
 * Page Object for the main grid on https://www.ag-grid.com/example/.
 *
 * The grid virtualises both rows and columns: only what is in view exists in the DOM.
 * Every read therefore scrolls the grid (horizontally to the column, then vertically through all rows).
 */
export class DataGridPage {
  readonly page: Page;
  readonly grid: Locator;
  readonly dataSizeSelect: Locator;
  readonly themeSelect: Locator;

  constructor(page: Page) {
    this.page = page;
    this.grid = page.locator('.ag-root-wrapper').first();
    this.dataSizeSelect = page.getByRole('combobox', { name: 'Data Size' });
    this.themeSelect = page.getByRole('combobox', { name: 'Theme' });
  }

  // ---------- navigation ----------

  /** Opens the demo and checks it runs with the default settings (1,000 rows, Quartz theme). */
  async open(): Promise<void> {
    await this.page.goto('/example/');
    await expect(this.dataSizeSelect).toContainText('1,000 Rows');
    await expect(this.themeSelect).toContainText('Quartz');
    await expect(this.grid.locator('.ag-row[row-index="0"]')).toBeVisible();
    expect(await this.getDisplayedRowCount()).toBe(DEFAULT_ROW_COUNT);
  }

  // ---------- locators ----------

  headerCell(colId: string): Locator {
    return this.grid.locator(`.ag-header-row-column .ag-header-cell[col-id="${colId}"]`);
  }

  floatingFilter(colId: string): Locator {
    return this.grid.locator(`.ag-floating-filter[col-id="${colId}"]`);
  }

  groupRow(key: string): Locator {
    return this.grid
      .locator('.ag-row.ag-row-group')
      .filter({ has: this.page.locator('.ag-group-value', { hasText: new RegExp(`^\\s*${escapeRegExp(key)}\\s*$`) }) });
  }

  // ---------- state ----------

  /** Number of displayed rows (leaf rows plus group rows), from the grid's aria-rowcount. */
  async getDisplayedRowCount(): Promise<number> {
    return this.grid.evaluate((root) => {
      const viewport = root.querySelector('[aria-rowcount]');
      const total = Number(viewport?.getAttribute('aria-rowcount'));
      const headerRows = Math.max(
        0,
        ...[...root.querySelectorAll('.ag-header-row[aria-rowindex]')].map((r) =>
          Number(r.getAttribute('aria-rowindex')),
        ),
      );
      return total - headerRows;
    });
  }

  async getSortState(colId: string): Promise<string | null> {
    return this.headerCell(colId).getAttribute('aria-sort');
  }

  // ---------- columns ----------

  /** Scrolls the grid horizontally until the column's header is rendered and fully in view. */
  async scrollColumnIntoView(colId: string): Promise<void> {
    const found = await this.grid.evaluate(
      async (root, { id, rowsScroller }) => {
        const scroller = root.querySelector<HTMLElement>('.ag-body-horizontal-scroll-viewport');
        const body = root.querySelector<HTMLElement>(rowsScroller) ?? root;
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const isInView = () => {
          const header = root.querySelector(`.ag-header-row-column .ag-header-cell[col-id="${id}"]`);
          if (!header) return false;
          const h = header.getBoundingClientRect();
          const b = body.getBoundingClientRect();
          return h.left >= b.left - 1 && h.right <= b.right + 1;
        };
        if (isInView()) return true;
        if (!scroller) return false;
        const step = Math.max(100, Math.floor(scroller.clientWidth / 3));
        for (let left = 0; left <= scroller.scrollWidth; left += step) {
          scroller.scrollLeft = left;
          scroller.dispatchEvent(new Event('scroll'));
          await frame();
          if (isInView()) return true;
        }
        return isInView();
      },
      { id: colId, rowsScroller: ROWS_SCROLLER },
    );
    if (!found) throw new Error(`Column "${colId}" could not be scrolled into view`);
  }

  async getHeaderName(colId: string): Promise<string> {
    await this.scrollColumnIntoView(colId);
    return (await this.headerCell(colId).locator('.ag-header-cell-text').innerText()).trim();
  }

  // ---------- sorting ----------

  /** Clicks the column header until the grid reports the wanted sort direction. */
  async sortBy(colId: string, direction: SortDirection): Promise<void> {
    await this.scrollColumnIntoView(colId);
    const label = this.headerCell(colId).locator('.ag-header-cell-label');
    for (let i = 0; i < 3 && (await this.getSortState(colId)) !== direction; i++) {
      await label.click();
    }
    await expect(this.headerCell(colId)).toHaveAttribute('aria-sort', direction);
  }

  // ---------- filtering ----------

  /** Opens the column's filter popup from the floating filter button and returns the popup. */
  async openFilter(colId: string): Promise<Locator> {
    await this.closePopups();
    await this.scrollColumnIntoView(colId);
    await this.floatingFilter(colId).locator('.ag-floating-filter-button-button').click();
    const popup = this.page.locator('.ag-popup .ag-filter-menu').last();
    await expect(popup).toBeVisible();
    return popup;
  }

  /** Set filter (Name, Country, Bought, and the list part of Language / Game Name): keeps only the given values. */
  async filterBySetValues(colId: string, values: string[]): Promise<void> {
    const before = await this.getDisplayedRowCount();
    const popup = await this.openFilter(colId);
    const selectAll = popup
      .locator('.ag-set-filter-item')
      .filter({ hasText: '(Select All)' })
      .locator('input[type="checkbox"]');
    await selectAll.uncheck();
    const search = popup.getByPlaceholder('Search...');
    for (const value of values) {
      await search.fill(value);
      const item = popup.locator('.ag-set-filter-item').filter({ has: this.page.getByText(value, { exact: true }) });
      // Data is generated: fail fast with a clear message instead of waiting for the test timeout.
      await expect(item, `value "${value}" is not in the "${colId}" filter list`).toBeVisible({ timeout: 5_000 });
      await item.locator('input[type="checkbox"]').check();
    }
    await search.fill('');
    await this.closePopups();
    await this.waitForRowCountChange(before);
  }

  /** Text filter with an operator. For multi filters (Language, Game Name) it uses the "Text Filter" sub-menu. */
  async filterByText(colId: string, type: TextFilterType, value: string): Promise<void> {
    await this.applyConditionFilter(colId, type, value);
  }

  /** Number filter with an operator (Total Winnings, Oct). */
  async filterByNumber(colId: string, type: NumberFilterType, value: number): Promise<void> {
    await this.applyConditionFilter(colId, type, String(value));
  }

  private async applyConditionFilter(colId: string, type: string, value: string): Promise<void> {
    const before = await this.getDisplayedRowCount();
    const popup = await this.openFilter(colId);
    let panel = popup;
    const multiFilterItem = popup.locator('.ag-multi-filter-menu-item');
    if (await multiFilterItem.count()) {
      // Multi filter: the condition filter lives in a sub-menu that opens on hover.
      await multiFilterItem.first().hover();
      panel = this.page
        .locator('.ag-popup-child')
        .filter({ has: this.page.locator('.ag-filter-select') })
        .last();
      await expect(panel).toBeVisible();
    }
    const operator = panel.locator('.ag-filter-select .ag-picker-field-wrapper').first();
    if ((await operator.innerText()).trim() !== type) {
      await operator.click();
      await this.page
        .locator('.ag-select-list .ag-list-item')
        .filter({ hasText: new RegExp(`^\\s*${escapeRegExp(type)}\\s*$`) })
        .click();
      await expect(operator).toHaveText(type);
    }
    await panel.locator('.ag-filter-from input').first().fill(value);
    await this.closePopups();
    await this.waitForRowCountChange(before);
  }

  /** Closes open popups/menus with Escape. */
  async closePopups(): Promise<void> {
    const popups = this.page.locator('.ag-popup .ag-popup-child');
    for (let i = 0; i < 5 && (await popups.count()) > 0; i++) {
      await this.page.keyboard.press('Escape');
    }
    await expect(popups).toHaveCount(0);
  }

  /** Waits until the grid has applied a change that alters the number of displayed rows. */
  private async waitForRowCountChange(before: number): Promise<void> {
    await expect.poll(() => this.getDisplayedRowCount(), { message: 'filter was not applied' }).not.toBe(before);
  }

  // ---------- grouping ----------

  /** Groups rows by the column using the column menu ("Group by <Column>"). */
  async groupBy(colId: string): Promise<void> {
    const headerName = await this.getHeaderName(colId);
    await this.clickColumnMenuItem(colId, `Group by ${headerName}`);
    await expect(this.grid.locator('.ag-row.ag-row-group').first()).toBeVisible();
    await expect(this.headerCell(GROUP_COLUMN)).toBeVisible();
  }

  /** Expands one group by clicking its chevron. */
  async expandGroup(key: string): Promise<void> {
    const row = this.groupRow(key);
    await row.locator('.ag-group-contracted').click();
    await expect(row).toHaveAttribute('aria-expanded', 'true');
  }

  /** Opens a column's header menu (the ⋮ button) and clicks an item in it. */
  async clickColumnMenuItem(colId: string, item: string): Promise<void> {
    await this.closePopups();
    await this.scrollColumnIntoView(colId);
    const header = this.headerCell(colId);
    await header.hover();
    await header.locator('.ag-header-cell-menu-button').click();
    await this.page.locator('.ag-menu-option').filter({ hasText: item }).first().click();
  }

  /** Expands all groups with "Expand All Row Groups" from the Group column menu. */
  async expandAllGroups(): Promise<void> {
    // Before expanding, every displayed row is a group row; afterwards every record is shown too.
    const groupCount = await this.getDisplayedRowCount();
    await this.clickColumnMenuItem(GROUP_COLUMN, 'Expand All Row Groups');
    await expect.poll(() => this.getDisplayedRowCount()).toBe(groupCount + DEFAULT_ROW_COUNT);
  }

  // ---------- reading rows ----------

  /**
   * Reads every displayed row (scrolling through the whole grid) with the text of the given columns.
   * Also checks that the number of rows read equals the grid's own row count.
   *
   * Right after a filter the grid can already report the new row count while the removed rows are
   * still in the DOM, fading out. So a mismatch is re-read until the DOM settles.
   * A real bug — rows that are never read — fails on every attempt and still fails the test.
   * One full read of 1,000 rows takes ~10 s (scrolling), so 30 s allows 2–3 attempts.
   */
  async getAllRows(colIds: string[] = []): Promise<GridRow[]> {
    const deadline = Date.now() + 30_000;
    let attempts = 0;
    let rows: GridRow[];
    let displayed: number;
    do {
      attempts++;
      rows = await this.readAllRowsOnce(colIds);
      displayed = await this.getDisplayedRowCount();
    } while (rows.length !== displayed && Date.now() < deadline);
    expect(rows.length, `all displayed rows were read (grid shows ${displayed}, attempts: ${attempts})`).toBe(
      displayed,
    );
    return rows;
  }

  private async readAllRowsOnce(colIds: string[]): Promise<GridRow[]> {
    const merged = new Map<number, GridRow>();
    let pending = [...colIds];
    // Columns that are far apart are not rendered at the same time, so read in several passes.
    do {
      if (pending.length) await this.scrollColumnIntoView(pending[0]);
      const pass = await this.scanRows(colIds);
      mergeRows(merged, pass);
      if (pending.length && missingIn(pass, pending[0])) {
        throw new Error(`Column "${pending[0]}" was not rendered`);
      }
      pending = pending.filter((id) => missingIn([...merged.values()], id));
    } while (pending.length);

    return [...merged.values()].sort((x, y) => x.index - y.index);
  }

  /** Values of one column for all leaf (non-group) rows, in displayed order. */
  async getColumnValues(colId: string): Promise<string[]> {
    const rows = await this.getAllRows([colId]);
    return rows.filter((r) => !r.isGroup).map((r) => r.values[colId]);
  }

  private async scanRows(colIds: string[]): Promise<GridRow[]> {
    return this.grid.evaluate(
      async (root, { ids, rowsScroller }) => {
        const viewport = root.querySelector<HTMLElement>(rowsScroller);
        if (!viewport) throw new Error(`Grid rows scroller not found (${rowsScroller})`);
        const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
        const rows = new Map<number, GridRow>();

        const cellText = (cell: Element): string => {
          const checkbox = cell.querySelector<HTMLInputElement>('input[type="checkbox"]');
          if (checkbox && cell.querySelector('.ag-checkbox-cell')) return String(checkbox.checked);
          return (cell as HTMLElement).innerText.trim();
        };

        const newRow = (el: Element): GridRow => ({
          index: Number(el.getAttribute('row-index')),
          rowId: el.getAttribute('row-id') ?? '',
          isGroup: el.classList.contains('ag-row-group'),
          level: Number(
            [...el.classList].find((c) => c.startsWith('ag-row-level-'))?.replace('ag-row-level-', '') ?? 0,
          ),
          values: {},
        });

        const readGroup = (el: Element, row: GridRow) => {
          if (!row.isGroup || row.groupKey !== undefined) return;
          const value = el.querySelector<HTMLElement>('.ag-group-value');
          const count = el.querySelector<HTMLElement>('.ag-group-child-count');
          if (value) row.groupKey = value.innerText.trim();
          if (count) row.groupCount = Number(count.innerText.replace(/\D/g, ''));
        };

        const readCells = (el: Element, row: GridRow) => {
          for (const id of ids) {
            const cell = el.querySelector(`.ag-cell[col-id="${id}"]`);
            if (!cell) continue;
            const text = cellText(cell);
            // A cell can be rendered empty for a moment; keep the first non-empty text.
            if (row.values[id] === undefined || (row.values[id] === '' && text !== '')) row.values[id] = text;
          }
        };

        const collect = () => {
          for (const el of root.querySelectorAll('.ag-row[row-index]')) {
            const index = Number(el.getAttribute('row-index'));
            const row = rows.get(index) ?? newRow(el);
            readGroup(el, row);
            readCells(el, row);
            rows.set(index, row);
          }
        };

        viewport.scrollTop = 0;
        await frame();
        await sleep(100);
        for (let i = 0; i < 1000; i++) {
          collect();
          if (viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1) break;
          viewport.scrollTop += Math.floor(viewport.clientHeight * 0.6);
          await frame();
          await sleep(50);
        }
        collect();
        viewport.scrollTop = 0;
        return [...rows.values()];
      },
      { ids: colIds, rowsScroller: ROWS_SCROLLER },
    );
  }
}

/** Adds rows from one scan pass to the rows read so far (same `row-index` = same row). */
function mergeRows(target: Map<number, GridRow>, pass: GridRow[]): void {
  for (const row of pass) {
    const existing = target.get(row.index);
    if (existing) Object.assign(existing.values, row.values);
    else target.set(row.index, row);
  }
}

/** True when some leaf row has no value read for the column yet. */
function missingIn(rows: GridRow[], colId: string): boolean {
  return rows.some((r) => !r.isGroup && r.values[colId] === undefined);
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
