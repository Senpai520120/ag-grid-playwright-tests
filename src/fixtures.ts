import { test as base } from '@playwright/test';
import { DataGridPage } from './pages/DataGridPage';

/**
 * `grid` fixture: every test gets a fresh browser context and opens the demo itself,
 * so each test runs on its own, in any order.
 */
export const test = base.extend<{ grid: DataGridPage }>({
  grid: async ({ page }, use) => {
    const grid = new DataGridPage(page);
    await grid.open();
    await use(grid);
  },
});

export { expect } from '@playwright/test';
