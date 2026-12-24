import { test as base } from '@playwright/test';
import type { DataGrid } from './components/DataGrid';
import { ExamplePage } from './pages/ExamplePage';

/** Opens the example page in a fresh browser context and gives the test its grid. */
export const test = base.extend<{ grid: DataGrid }>({
  grid: async ({ page }, use) => {
    const examplePage = new ExamplePage(page);
    await examplePage.open();
    await use(examplePage.grid);
  },
});

export { expect } from '@playwright/test';
