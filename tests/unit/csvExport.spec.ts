import { expect, test } from '@playwright/test';
import { parseGroupedRows, parseRows } from '../../src/utils/csvExport';

test('parseRows skips the titles of column groups and reads commas inside quotes', () => {
  const csv = '\uFEFF"Participant",""\r\n"Name","Game Name"\r\n"Tony","Hare, Hounds"\r\n';
  expect(parseRows(csv)).toEqual([{ Name: 'Tony', 'Game Name': 'Hare, Hounds' }]);
});

test.describe('parseGroupedRows', () => {
  const titles = '"","Participant",""\r\n"Group","Name","sum(Oct)"\r\n';
  const english = '" -> English","","30"\r\n';
  const tony = '"Tony","Tony","10"\r\n';
  const lucy = '"Lucy","Lucy","20"\r\n';
  const spanish = '" -> Spanish","","5"\r\n';
  const kevin = '"Kevin","Kevin","5"\r\n';

  test('puts every row into the group above it', () => {
    const csv = titles + english + tony + lucy + spanish + kevin;
    expect(parseGroupedRows(csv, 'Group')).toEqual(
      new Map([
        [
          'English',
          [
            { Name: 'Tony', Oct: '10' },
            { Name: 'Lucy', Oct: '20' },
          ],
        ],
        ['Spanish', [{ Name: 'Kevin', Oct: '5' }]],
      ]),
    );
  });

  test('does not accept the same group twice', () => {
    expect(() => parseGroupedRows(titles + english + tony + english + lucy, 'Group')).toThrow('twice');
  });

  test('does not accept a row outside a group', () => {
    expect(() => parseGroupedRows(titles + tony, 'Group')).toThrow('above the first group');
  });
});
