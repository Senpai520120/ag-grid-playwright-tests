import { expect, test } from '@playwright/test';
import { compareNumbers, compareTexts, parseMoney, sortValues } from '../../src/utils/values';

test.describe('parseMoney', () => {
  for (const { text, amount } of [
    { text: '$569,571', amount: 569571 },
    { text: '$0', amount: 0 },
    { text: '($1,624)', amount: -1624 },
    { text: '-$1,624', amount: -1624 },
  ]) {
    test(`reads ${text}`, () => {
      expect(parseMoney(text)).toBe(amount);
    });
  }

  test('does not accept a text without digits', () => {
    expect(() => parseMoney('English')).toThrow('"English" is not money');
  });
});

test('compareTexts puts all capital letters before small ones', () => {
  expect(['b', 'a', 'B', 'a'].sort(compareTexts)).toEqual(['B', 'a', 'a', 'b']);
});

test('compareNumbers compares amounts, not texts', () => {
  expect(['1000', '900', '-5'].sort(compareNumbers)).toEqual(['-5', '900', '1000']);
});

test('sortValues sorts in both directions', () => {
  expect(sortValues(['20', '3', '100'], compareNumbers, 'ascending')).toEqual(['3', '20', '100']);
  expect(sortValues(['20', '3', '100'], compareNumbers, 'descending')).toEqual(['100', '20', '3']);
});
