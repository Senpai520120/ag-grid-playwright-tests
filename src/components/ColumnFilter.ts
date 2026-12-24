import { expect, type Locator, type Page } from '@playwright/test';
import { RETRY_INTERVAL_MS, RETRY_TIMEOUT_MS } from '../utils/retry';

export type TextOperator = 'Contains' | 'Equals';
export type NumberOperator = 'Equals' | 'Greater than';

/** The filter window of one column. The grid opens it, see `DataGrid`. */
export class ColumnFilter {
  private readonly menu: Locator;
  private readonly openWindows: Locator;
  private readonly operatorSelect: Locator;
  private readonly valueInput: Locator;

  constructor(
    private readonly page: Page,
    column: string,
  ) {
    this.menu = page.locator('.ag-filter-menu');
    // The filter menu and the text filter, which opens in a second window next to it.
    this.openWindows = page.locator('.ag-popup-child');
    // When a condition is set, the grid adds an empty second one below it. The first one is always used.
    this.operatorSelect = page.getByRole('combobox', { name: `${column} Filtering Operator`, exact: true }).first();
    this.valueInput = page.getByLabel(`${column} Filter Value`, { exact: true }).first();
  }

  /** Ticks only the given values in the list of checkboxes. */
  async selectOnly(values: string[]): Promise<void> {
    await this.menu.getByRole('checkbox', { name: '(Select All)', exact: true }).uncheck();
    for (const value of values) {
      // The list draws only the values in view, so each value is found with the search field first.
      await this.menu.getByPlaceholder('Search...').fill(value);
      await this.menu
        .locator('.ag-set-filter-item')
        .filter({ has: this.page.getByText(value, { exact: true }) })
        .getByRole('checkbox')
        .check();
    }
  }

  /** Language and Game Name have two filters in one window; this opens the text one. */
  async openTextFilter(): Promise<void> {
    await this.page.getByRole('button', { name: 'Text Filter', exact: true }).hover();
  }

  /** Without an operator the filter keeps the current one. In a new filter it is the default one. */
  async setCondition(value: string, operator?: TextOperator | NumberOperator): Promise<void> {
    if (operator) {
      await this.operatorSelect.click();
      await this.page.getByRole('option', { name: operator, exact: true }).click();
    }
    await this.valueInput.fill(value);
  }

  /** One Escape closes one window, and the grid sometimes misses it, so the key is pressed until all are closed. */
  async close(): Promise<void> {
    await expect(async () => {
      await this.page.keyboard.press('Escape');
      await expect(this.openWindows).toHaveCount(0, { timeout: RETRY_INTERVAL_MS });
    }, 'close the filter').toPass({ timeout: RETRY_TIMEOUT_MS });
  }
}
