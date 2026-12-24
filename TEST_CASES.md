# Test cases

Test design for the main grid on the [High-Performance Data Grid Example](https://www.ag-grid.com/example/).
Each case lists the requirement it covers and the automated test that implements it.
Every automated test is tagged with its case ID, so one case runs with `npx playwright test --grep @TC-F-03`
and a whole area with `--grep @TC-G` (the ID is also shown in the HTML report).

## Common preconditions (all cases)

- PRE-1. The page https://www.ag-grid.com/example/ is opened in a fresh browser context.
- PRE-2. Default settings: **Data Size = 1,000 Rows**, **Theme = Quartz**.
- PRE-3. The grid shows 1,000 rows, no filter, sort or grouping applied.

PRE-2 and the 1,000-row count are checked automatically before every test (`ExamplePage.open()`).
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

Common expected result (R-V): the grid has exactly the rows that match the condition, whole and in the same order.
The row counter shows their number, and the filtered column on the screen shows the same values.

| ID | Req. | Steps | Expected result | Automated test |
|---|---|---|---|---|
| TC-F-01 | R-F1 | Open the Name filter (Set filter), untick *(Select All)*, tick the names from the first two rows | Only rows with these names, all of them | `Name: keeps only the selected names` |
| TC-F-02 | R-F1, R-F2 | Language filter → *Text Filter*, type `an` without choosing an operator (default Contains) | Only languages containing "an" (case-insensitive), all of them | `Language: Contains (default)` |
| TC-F-03 | R-F1, R-F2 | Language filter → *Text Filter* → Equals, type `English` | Only `English` rows, all of them | `Language: Equals` |
| TC-F-04 | R-F2 | Language filter → Equals, type the partial value `Engl` | 0 rows (Equals is not "contains") | `Language: Equals does not find a part of a word` |
| TC-F-05 | R-F1 | Country filter (Set filter): untick *(Select All)*, tick `Ireland` and `France` | Only Ireland and France rows, all of them | `Country: keeps only the selected countries` |
| TC-F-06 | R-F1, R-F2 | Game Name filter → *Text Filter*, type `ch` without choosing an operator (default Contains) | Only names containing "ch", all of them | `Game Name: Contains (default)` |
| TC-F-07 | R-F1, R-F2 | Game Name filter → *Text Filter* → Equals, type `Chess` | Only `Chess` rows, all of them | `Game Name: Equals` |
| TC-F-08 | R-F2 | Game Name filter → Equals, type the partial value `Ches` | 0 rows | `Game Name: Equals does not find a part of a word` |
| TC-F-09 | R-F1 | Bought filter (Set filter): keep only `True` | Only rows with the checkbox ticked, all of them | `Bought: keeps only True` |
| TC-F-10 | R-F1 | Bought filter (Set filter): keep only `False` | Only rows with the checkbox empty, all of them | `Bought: keeps only False` |
| TC-F-11 | R-F1 | Total Winnings filter (Number filter, default Equals): value from the middle of the sorted column | Only rows with exactly that value, all of them | `Total Winnings: Equals (default)` |
| TC-F-12 | R-F1, R-F3 | Total Winnings filter → Greater than, value from the middle of the sorted column | Only greater values, all of them; the row with the value itself is removed | `Total Winnings: Greater than` |
| TC-F-13 | R-F1 | Scroll right to Oct; Oct filter (default Equals): value from the middle of the sorted column | Only rows with exactly that value, all of them | `Oct: Equals (default)` |
| TC-F-14 | R-F1, R-F3 | Oct filter → Greater than, value from the middle of the sorted column | Only greater values, all of them; the row with the value itself is removed | `Oct: Greater than` |

TC-F-04 and TC-F-08 exist because `Equals "English"` and `Contains "English"` return the same rows in this data:
only a part of a word tells the two operators apart. TC-F-03 and TC-F-07 check that the whole words are in the data.

## Sorting

Common steps: click the column header until it shows the wanted direction (1 click — ascending, 2 clicks — descending).

Common expected result (R-V):
- all 1,000 values are in order (text — plain string comparison as AG Grid's default comparator; money — as numbers, `$900` < `$1,000`);
- the header's `aria-sort` shows the direction;
- the rows are the same as before sorting, whole: no row is lost and no value has moved to another person.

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

Before grouping, the test reads all rows and calculates the groups itself. After grouping it compares every group
with its rows, the row counter, and the group column on the screen (`English (253)`, then the names of the people).

| ID | Req. | Steps | Expected result | Automated test |
|---|---|---|---|---|
| TC-G-01 | R-G1 | Column menu of Language → *Group by Language*; Group column menu → *Expand All Row Groups* | One group per distinct language; every row is under the group of its own language; the row counter shows all groups and 1,000 records | `Language: every row is in its group` |
| TC-G-02 | R-G1 | Group by Language; click the chevron of the first group | Before the click: the groups on the screen have the right names and `(n)`. After it: only that group is expanded; it shows exactly `(n)` rows, all with its language | `Language: expanding one group shows only its rows` |
| TC-G-03 | R-G1 | Same as TC-G-01 for Country | Same as TC-G-01 | `Country: every row is in its group` |
| TC-G-04 | R-G1 | Same as TC-G-02 for Country | Same as TC-G-02 | `Country: expanding one group shows only its rows` |
| TC-G-05 | R-G1 | Same as TC-G-01 for Game Name | Same as TC-G-01 | `Game Name: every row is in its group` |
| TC-G-06 | R-G1 | Same as TC-G-02 for Game Name | Same as TC-G-02 | `Game Name: expanding one group shows only its rows` |
