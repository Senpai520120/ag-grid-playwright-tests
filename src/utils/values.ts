/** Turns money from the screen into a number: "$1,624" -> 1624, "($1,624)" -> -1624. */
export function parseMoney(text: string): number {
  const digits = text.replace(/[^0-9.]/g, '');
  if (!digits) throw new Error(`"${text}" is not money`);
  const isNegative = text.startsWith('(') || text.startsWith('-');
  return isNegative ? -Number(digits) : Number(digits);
}

export type SortDirection = 'ascending' | 'descending';

/** Tells `sort` the order of two values: negative - left goes first, positive - right, 0 - they are equal. */
type Compare = (left: string, right: string) => number;

/** Compares texts by character codes, as the grid does by default. `localeCompare` has other rules: "a" < "B". */
export function compareTexts(left: string, right: string): number {
  if (left === right) return 0;
  return left < right ? -1 : 1;
}

export function compareNumbers(left: string, right: string): number {
  return Number(left) - Number(right);
}

export function sortValues(values: string[], compare: Compare, direction: SortDirection): string[] {
  const ascending = values.toSorted(compare);
  return direction === 'ascending' ? ascending : ascending.toReversed();
}
