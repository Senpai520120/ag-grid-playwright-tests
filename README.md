# AG Grid demo: Playwright + TypeScript tests

Automated tests for the main grid on the [High-Performance Data Grid Example](https://www.ag-grid.com/example/) page
with the default settings: Data Size = 1,000 Rows, Theme = Quartz.

## Setup

You need Node.js 24 (20.19+ and 22.13+ also fit) and internet access.

```bash
npm ci
npx playwright install chromium
```

## Run

```bash
npm test                                  # all tests
npx playwright test tests/sorting.spec.ts # one file
npx playwright test -g @TC-F-03           # one test by its ID from TEST_CASES.md
npm run test:headed                       # with a visible browser
npm run report                            # HTML report of the last run
```

## What is tested

| Area | Columns | Cases |
|---|---|---|
| Filtering | Name, Country, Bought | selected values |
| | Language, Game Name | Contains (default), Equals |
| | Total Winnings, Oct | Equals (default), Greater than |
| Sorting | Name, Language, Total Winnings, Oct | ascending, descending |
| Grouping | Language, Country, Game Name | all groups expanded, one group expanded |

Every test opens the page in a new browser context and does not depend on other tests. A test reads all rows,
calculates the expected result, acts in the grid and compares whole rows. Two tests expect an empty grid.
Steps and expected results of every case are in [TEST_CASES.md](TEST_CASES.md).

## Structure

```
src/pages/ExamplePage.ts         the page: address, default settings, its grid
src/components/DataGrid.ts       the grid: filter, sort, group, read rows
src/components/ColumnFilter.ts   the filter window of one column
src/utils/                       reading the exported file, comparing values
src/fixtures.ts                  opens the page for every test
tests/                           filtering, sorting, grouping; unit tests of src/utils
```

## Assumptions

1. Name, Country and Bought have only a list of values in their filter, so the tests select values from it.
2. Total Winnings and Oct are filtered by a value from the middle of the column. *Greater than* must remove
   the row with this value.
3. Text filters use values from the demo data: `an` and `English` for Language, `ch` and `Chess` for Game Name.
   If the data changes, the tests need other values.
4. The grid draws only the rows in view, so all rows are read through its own "CSV Export".
   On the screen the tests compare the top rows of the tested column.
5. Rows with equal values may go in any order after sorting.
6. Sorting is done by clicking the header, grouping through the column menu.
7. The tests run in Chromium at 1920×1080. The site is public, so a change on it can break a test.
8. For 100,000 rows or more, filters and sorting should be checked through the API, with only a few browser tests.
