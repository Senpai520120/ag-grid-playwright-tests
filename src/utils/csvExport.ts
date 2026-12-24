import { parse } from 'csv-parse/sync';

/** One row of the grid: column title -> value. */
export type GridRow = Record<string, string>;

/** The first line of the file has titles of column groups ("Participant", "Game of Choice"), not of columns. */
const COLUMN_TITLES_LINE = 2;

/** The group column has " -> English" in the line of a group and the name of a person in a usual row. */
const GROUP_LINE = /^ -> (.+)$/;

/** When rows are grouped, the title of a column with totals changes: "Oct" becomes "sum(Oct)". */
const TOTAL_TITLE = /^\w+\((.+)\)$/;

export function parseRows(csv: string): GridRow[] {
  return parse<GridRow>(csv, {
    bom: true,
    from_line: COLUMN_TITLES_LINE,
    columns: (titles: string[]) => titles.map((title) => title.replace(TOTAL_TITLE, '$1')),
  });
}

/** Splits the file into groups: the rows of a group go below the line with its name. */
export function parseGroupedRows(csv: string, groupColumn: string): Map<string, GridRow[]> {
  const groups = new Map<string, GridRow[]>();
  let currentGroup: GridRow[] | undefined;

  for (const { [groupColumn]: groupCell, ...row } of parseRows(csv)) {
    const groupName = GROUP_LINE.exec(groupCell)?.[1];
    if (groupName) {
      if (groups.has(groupName)) throw new Error(`Group "${groupName}" is in the grid twice`);
      currentGroup = [];
      groups.set(groupName, currentGroup);
    } else {
      if (!currentGroup) throw new Error('A row is above the first group');
      currentGroup.push(row);
    }
  }
  return groups;
}
