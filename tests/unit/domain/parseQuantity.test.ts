import { describe, expect, it } from '@jest/globals';
import { parseQuantity } from '../../../src/domain/parseQuantity';

describe('parseQuantity', () => {
  it.each([
    ['0', 0],
    ['00000', 0],
    ['00042', 42],
    ['999', 999],
    ['1000', 1000],
    ['30000', 30000],
  ] as const)('reads %s as the decimal quantity %i', (text, expected) => {
    expect(parseQuantity(text, 30000)).toBe(expected);
  });

  it.each([
    '',
    ' ',
    ' 3',
    '3 ',
    '3\n',
    '\t2',
    '1\u00a0000',
    '1_000',
    '2,5',
    '0.5',
    '+1',
    '-0',
    '0x10',
    '1e3',
    'Infinity',
    'NaN',
    '000000',
    '30001',
    '\u0661\u0662',
    '\uff11\uff12',
    '1\u200b2',
    '12\u0000',
    '3\u202e',
  ])('rejects malformed or out-of-range input %j', (text) => {
    expect(parseQuantity(text, 30000)).toBeNull();
  });

  it('rejects an oversized paste even when its mathematical value is zero', () => {
    expect(parseQuantity('0'.repeat(100_000), 9999)).toBeNull();
  });

  it.each([
    [9999, 10000],
    [30000, 30001],
    [30000, 65535],
  ])('accepts a count above %i only when it matches the imported value %i', (ceiling, original) => {
    const text = String(original);
    expect(parseQuantity(text, ceiling)).toBeNull();
    expect(parseQuantity(text, ceiling, original)).toBe(original);
    expect(parseQuantity(text, ceiling, original - 1)).toBeNull();
  });
});
