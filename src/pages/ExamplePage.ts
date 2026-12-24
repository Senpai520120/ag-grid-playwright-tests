import { expect, type Locator, type Page } from '@playwright/test';
import { DataGrid } from '../components/DataGrid';

const DEFAULT_DATA_SIZE = '1,000 Rows';
const DEFAULT_ROW_COUNT = 1000;
const DEFAULT_THEME = 'Quartz';

/** The "High-Performance Data Grid Example" page: its settings and the main grid. */
export class ExamplePage {
  readonly grid: DataGrid;
  private readonly dataSizeSelect: Locator;
  private readonly themeSelect: Locator;

  constructor(private readonly page: Page) {
    this.grid = new DataGrid(page.locator('.ag-root-wrapper'));
    this.dataSizeSelect = page.getByRole('combobox', { name: 'Data Size' });
    this.themeSelect = page.getByRole('combobox', { name: 'Theme' });
  }

  /** Opens the page and checks that it has the default settings from the assignment. */
  async open(): Promise<void> {
    await this.page.goto('/example/');
    await expect(this.dataSizeSelect).toContainText(DEFAULT_DATA_SIZE);
    await expect(this.themeSelect).toContainText(DEFAULT_THEME);
    await this.grid.expectRowCount(DEFAULT_ROW_COUNT);
  }
}
