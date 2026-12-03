# AG Grid demo вЂ” Playwright + TypeScript test suite

Automated tests for the main grid on the [High-Performance Data Grid Example](https://www.ag-grid.com/example/)
page, with the default settings (**Data Size = 1,000 Rows**, **Theme = Quartz**).

Covered: filtering, sorting and grouping. Every test checks the rows themselves, not only that the UI changed.

## Setup

Requirements: Node.js 20+ (tested on Node 24) and internet access (the tests run against the live public site).

```bash
npm ci
npx playwright install chromium
```

## Run

```bash
npm test                                  # all tests, headless
npm run test:headed                       # watch the browser
npm run test:ui                           # Playwright UI mode
npx playwright test tests/sorting.spec.ts # one file
npx playwright test -g "Language: Equals" # one test by name
npm run report                            # open the HTML report of the last run
npm run typecheck                         # TypeScript check
```

On failure, Playwright keeps a trace, screenshot and video in `test-results/`
(`npx playwright show-trace <path-to-trace.zip>`).

CI: `.github/workflows/playwright.yml` runs the suite on every push and uploads the HTML report.

## Project structure

```
src/
  pages/DataGridPage.ts   Page Object: open the page, filter, sort, group, expand, read rows
  fixtures.ts             `grid` fixture вЂ” each test opens the page in a fresh browser context
  utils/values.ts         parsing "$569,571", order checks
tests/
  filtering.spec.ts       12 tests
  sorting.spec.ts          8 tests
  grouping.spec.ts         6 tests
playwright.config.ts
```

## What is tested

| Area | Columns | Cases | How the rows are checked |
|---|---|---|---|
| Filtering | Name, Country, Bought | Set filter (the filter type these columns have in the demo) | every row has one of the selected values; Bought checked for both True and False |
| | Language, Game Name | **Contains** (default) and **Equals** | every row contains / equals the text |
| | Total Winnings, Oct | **Equals** (default) and **Greater than** | every row's number equals / is greater than the value |
| Sorting | Name, Language, Total Winnings, Oct | ascending and descending | all 1,000 values are in order, header `aria-sort` matches, the set of values is unchanged |
| Grouping | Language, Country, Game Name | all groups expanded; one group expanded by its chevron | each row sits under the group with its own value, group counts `(n)` match the rows shown, one group per distinct value, all 1,000 records present |

Every filter test also checks that the filter left at least one row and removed at least one.

## How it works (design decisions)

- **Page Object** вЂ” `DataGridPage` has reusable methods: `filterBySetValues`, `filterByText`, `filterByNumber`,
  `sortBy`, `groupBy`, `expandGroup`, `expandAllGroups`, `getAllRows`, `getColumnValues`, `getDisplayedRowCount`.
  Tests contain only the scenario and the checks.
- **Virtualisation** вЂ” AG Grid renders only the rows and columns in view (for example, `Oct` is not in the DOM
  until you scroll right). `getAllRows` scrolls to the column, then scrolls through all rows and collects them by
  `row-index`. It then checks that the number of rows read equals the grid's own `aria-rowcount`, so a missed row
  fails the test instead of passing silently.
- **Grouping check** вЂ” after grouping, AG Grid hides the grouped column, so leaf rows no longer show the value.
  Before grouping, the test saves `row-id в†’ value`; AG Grid keeps the same `row-id` for a record when it is grouped,
  so each leaf row is checked against its real value.
- **Independence** вЂ” each test gets a new browser context and opens the page itself; nothing is shared between tests.
  Tests run in parallel. `open()` also checks the default settings (1,000 rows, Quartz) before every test.
- **Selectors** вЂ” AG Grid's stable `col-id`, `row-index`, `row-id`, `aria-*` attributes and `ag-*` classes;
  no XPath or positional selectors.

## Assumptions

The task allowed reasonable assumptions; these are mine:

1. **Name, Country and Bought have a Set filter** in this demo (a list of values with checkboxes), not a text filter,
   so they are tested by selecting values. Country uses two values (Ireland, France) to check that several can be kept.
2. **Language and Game Name have a multi filter** (text condition + value list). "Contains / Equals" are set through
   its *Text Filter* sub-menu.
3. **Total Winnings and Oct use the Number filter**, whose default type is *Equals*; tests cover Equals and
   Greater than. The Equals value is taken from the first row, because the demo data is generated and may change.
   The check uses the displayed (formatted) value; the passing Equals test confirms these are whole numbers.
4. **Values for text filters** are chosen so the result is a real subset: Language contains `an`, equals `English`;
   Game Name contains `ch`, equals `Chess`; thresholds `> 500,000` (Total Winnings) and `> 50,000` (Oct).
5. **Sort order** is checked with plain string comparison for text (what AG Grid's default comparator uses) and
   numeric comparison for money. Equal neighbours are allowed (stable order is not required).
6. **Sorting is done by clicking the column header** (the usual way); the header `aria-sort` must show the direction.
7. **Grouping is done from the column menu** ("Group by вЂ¦"). "Expand the groups" is covered two ways:
   all groups via "Expand All Row Groups" in the Group column menu (then every one of the 1,000 rows is checked),
   and one group by clicking its chevron (then only that group's rows must appear).
8. **Browser: Chromium, 1920Г—1080.** The page is a public live site, so a test may fail if the site changes or is
   down; CI keeps one retry for network hiccups.

