# Test cases

Test design for the main grid on the [High-Performance Data Grid Example](https://www.ag-grid.com/example/).
Each case lists the requirement it covers and the automated test that implements it.
Every automated test is tagged with its case ID, so one case runs with `npx playwright test --grep @TC-F-03`
and a whole area with `--grep @TC-G` (the ID is also shown in the HTML report).

## Common preconditions (all cases)

- PRE-1. The page https://www.ag-grid.com/example/ is opened in a fresh browser context.
- PRE-2. Default settings: **Data Size = 1,000 Rows**, **Theme = Quartz**.
- PRE-3. The grid shows 1,000 rows, no filter, sort or grouping applied.

PRE-2 and the 1,000-row count are checked automatically before every test (`DataGridPage.open()`).
No filter, sort or grouping is the page's default state in a fresh context; it is not checked separately.

## Requirements

| ID | Requirement (from the assignment) |
|---|---|
| R-F1 | Filter by Name, Language, Country, Game Name, Bought, Total Winnings, Oct |
| R-F2 | Language and Game Name: default **Contains** and also **Equals** |
| R-F3 | Total Winnings and Oct: also **Greater Than** |
| R-S1 | Sort by Name, Language, Total Winnings, Oct — ascending and descending |
| R-G1 | Group by Language, Country, Game Name; expand groups; rows belong to the correct group |
| R-V | Each test verifies that the rows match the applied filter, sort or grouping |

## Filtering

Common expected result for every filtering case (R-V): the column is read before and after filtering, and
- **no extra rows** — every row left matches the condition;
- **no lost rows** — every row that matched before filtering is still shown (same values, same number);
- the filter leaves at least one row and removes at least one.

| ID | Req. | Steps | Expected result | Automated test |
|---|---|---|---|---|
| TC-F-01 | R-F1 | Open the Name filter (Set filter), untick *(Select All)*, tick the name from the first row | Only rows with that name, all of them | `Name: set filter keeps only the selected name` |
| TC-F-02 | R-F1, R-F2 | Language filter → *Text Filter* → Contains, type `an` | Only languages containing "an" (case-insensitive), all of them | `Language: Contains` |
| TC-F-03 | R-F1, R-F2 | Language filter → *Text Filter* → Equals, type `English` | Only `English` rows, all of them | `Language: Equals` |
| TC-F-04 | R-F2 | Language filter → Equals, type the partial value `Engl` | 0 rows (Equals is not "contains") | `Language: Equals does not match a partial value` |
| TC-F-05 | R-F1 | Country filter (Set filter): untick *(Select All)*, tick `Ireland` and `France` | Only Ireland and France rows, all of them | `Country: set filter keeps only the selected countries` |
| TC-F-06 | R-F1, R-F2 | Game Name filter → *Text Filter* → Contains, type `ch` | Only names containing "ch", all of them | `Game Name: Contains` |
| TC-F-07 | R-F1, R-F2 | Game Name filter → *Text Filter* → Equals, type `Chess` | Only `Chess` rows, all of them | `Game Name: Equals` |
| TC-F-08 | R-F2 | Game Name filter → Equals, type the partial value `Ches` | 0 rows | `Game Name: Equals does not match a partial value` |
| TC-F-09 | R-F1 | Bought filter (Set filter): keep only `True` | Only rows with the checkbox ticked, all of them | `Bought: set filter keeps only True` |
| TC-F-10 | R-F1 | Bought filter (Set filter): keep only `False` | Only rows with the checkbox empty, all of them | `Bought: set filter keeps only False` |
| TC-F-11 | R-F1 | Total Winnings filter (Number filter, default Equals): value of the first row | Only rows with exactly that value, all of them | `Total Winnings: Equals (default type)` |
| TC-F-12 | R-F1, R-F3 | Total Winnings filter → Greater than `500000` | Only values > 500,000, all of them | `Total Winnings: Greater than` |
| TC-F-13 | R-F1 | Scroll right to Oct; Oct filter (default Equals): value of the first row | Only rows with exactly that value, all of them | `Oct: Equals (default type)` |
| TC-F-14 | R-F1, R-F3 | Oct filter → Greater than `50000` | Only values > 50,000, all of them | `Oct: Greater than` |

TC-F-04 and TC-F-08 exist because `Equals "English"` and `Contains "English"` return the same rows in this data:
only a partial value tells the two operators apart. Precondition checked by the test: the data has values containing the partial text.

## Sorting

Common steps: click the column header until it shows the wanted direction (1 click — ascending, 2 clicks — descending).

Common expected result (R-V):
- all 1,000 values are in order (text — plain string comparison as AG Grid's default comparator; money — as numbers, `$900` < `$1,000`);
- the header's `aria-sort` shows the direction;
- the set of values is the same as before sorting (rows only reordered);
- the column is not degenerate: the first and last values differ (otherwise any order would count as sorted).

| ID | Req. | Column | Direction | Automated test |
|---|---|---|---|---|
| TC-S-01 | R-S1 | Name | ascending | `Name: ascending` |
| TC-S-02 | R-S1 | Name | descending | `Name: descending` |
| TC-S-03 | R-S1 | Language | ascending | `Language: ascending` |
| TC-S-04 | R-S1 | Language | descending | `Language: descending` |
| TC-S-05 | R-S1 | Total Winnings | ascending | `Total Winnings: ascending` |
| TC-S-06 | R-S1 | Total Winnings | descending | `Total Winnings: descending` |
| TC-S-07 | R-S1 | Oct | ascending | `Oct: ascending` |
| TC-S-08 | R-S1 | Oct | descending | `Oct: descending` |

## Grouping

Before grouping, the test saves `row-id → value` of the column: after grouping the grid hides the grouped column,
and `row-id` stays the same for a record.

| ID | Req. | Steps | Expected result | Automated test |
|---|---|---|---|---|
| TC-G-01 | R-G1 | Column menu of Language → *Group by Language*; Group column menu → *Expand All Row Groups* | One group per distinct language; every row is under the group of its own language; each group's `(n)` equals its rows; all 1,000 records shown | `Language: all groups expanded, every row is in the right group` |
| TC-G-02 | R-G1 | Group by Language; click the chevron of the first group | Only that group is expanded; it shows exactly `(n)` rows, all with its language | `Language: expanding one group shows only its rows` |
| TC-G-03 | R-G1 | Same as TC-G-01 for Country | Same as TC-G-01 | `Country: all groups expanded, every row is in the right group` |
| TC-G-04 | R-G1 | Same as TC-G-02 for Country | Same as TC-G-02 | `Country: expanding one group shows only its rows` |
| TC-G-05 | R-G1 | Same as TC-G-01 for Game Name | Same as TC-G-01 | `Game Name: all groups expanded, every row is in the right group` |
| TC-G-06 | R-G1 | Same as TC-G-02 for Game Name | Same as TC-G-02 | `Game Name: expanding one group shows only its rows` |

## Traceability

| Requirement | Test cases |
|---|---|
| R-F1 | TC-F-01 … TC-F-14 |
| R-F2 | TC-F-02, TC-F-03, TC-F-04, TC-F-06, TC-F-07, TC-F-08 |
| R-F3 | TC-F-12, TC-F-14 |
| R-S1 | TC-S-01 … TC-S-08 |
| R-G1 | TC-G-01 … TC-G-06 |
| R-V | every case (see the common expected results above) |

## Considered, not automated

Outside the assignment's scope; listed so the gaps are visible, not accidental.

| Idea | Why it matters | Why not now |
|---|---|---|
| Greater than boundary (a row with exactly the threshold value is excluded) | off-by-one in `>` vs `>=` | needs a value that exactly matches; data is generated |
| Clearing a filter returns all 1,000 rows | filters must be reversible | not in the assignment |
| Two filters at once (e.g. Language + Country) | filters combine with AND | not in the assignment |
| Filter + sort together | sort applies to the filtered rows | not in the assignment |
| Third header click removes sorting | sort cycle asc → desc → none | not in the assignment |
| Nested grouping (Language → Country) | multi-level groups | not in the assignment |
| Other operators (Not contains, Blank, Between …) | full filter coverage | not in the assignment |
| Firefox and WebKit | cross-browser behaviour | Chromium only, to keep the suite fast |
| Other Data Size / Theme values | the assignment fixes the defaults | out of scope by definition |
