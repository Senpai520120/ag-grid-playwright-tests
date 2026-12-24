import { expect, test } from '@playwright/test';
import { groupRows, inFixedOrder, middleValue } from '../../src/utils/rows';

const tony = { Name: 'Tony', Language: 'English', Oct: '100' };
const kevin = { Name: 'Kevin', Language: 'Spanish', Oct: '20' };
const lucy = { Name: 'Lucy', Language: 'English', Oct: '3' };

test('groupRows puts rows under the value of the column and removes the column', () => {
  expect(groupRows([tony, kevin, lucy], 'Language')).toEqual(
    new Map([
      [
        'English',
        [
          { Name: 'Tony', Oct: '100' },
          { Name: 'Lucy', Oct: '3' },
        ],
      ],
      ['Spanish', [{ Name: 'Kevin', Oct: '20' }]],
    ]),
  );
});

test.describe('inFixedOrder', () => {
  test('is the same for the same rows in another order', () => {
    expect(inFixedOrder([lucy, tony, kevin])).toEqual(inFixedOrder([tony, kevin, lucy]));
  });

  test('differs when two people exchange values', () => {
    const mixedRows = [{ ...tony, Oct: kevin.Oct }, { ...kevin, Oct: tony.Oct }, lucy];
    expect(inFixedOrder(mixedRows)).not.toEqual(inFixedOrder([tony, kevin, lucy]));
  });

  test('differs when a row is repeated', () => {
    expect(inFixedOrder([tony, tony, kevin])).not.toEqual(inFixedOrder([tony, kevin, kevin]));
  });
});

test('middleValue takes the middle number, not the middle text', () => {
  expect(middleValue([tony, kevin, lucy], 'Oct')).toBe(20);
});
