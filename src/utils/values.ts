/** Converts a currency cell such as "$569,571" or "-$1,200" into a number. */
export function parseMoney(text: string): number {
  const cleaned = text.replace(/[^0-9.-]/g, '');
  const value = Number(cleaned);
  if (cleaned === '' || Number.isNaN(value)) {
    throw new Error(`Cannot parse money value from "${text}"`);
  }
  return value;
}

/**
 * Plain string comparison, the same one AG Grid's default comparator uses
 * (it compares with < and >, no locale rules).
 */
export function compareStrings(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

/** Returns the first index where the list breaks the expected order, or -1 when the list is sorted. */
export function findOrderViolation<T>(
  items: T[],
  compare: (a: T, b: T) => number,
  direction: 'ascending' | 'descending',
): number {
  const sign = direction === 'ascending' ? 1 : -1;
  for (let i = 1; i < items.length; i++) {
    if (sign * compare(items[i - 1], items[i]) > 0) return i;
  }
  return -1;
}
