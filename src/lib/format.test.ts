import { describe, expect, it } from 'vitest';
import {
  formatBytes,
  formatINR,
  formatMonthCount,
  getInitials,
  pluralize,
} from './format';

const compact = (value: string): string => value.replace(/\s+/g, '');

describe('formatINR', () => {
  it('formats finite amounts as Indian rupees', () => {
    expect(compact(formatINR(0))).toBe('₹0');
    expect(compact(formatINR(100000))).toBe('₹1,00,000');
    expect(compact(formatINR(1234.567))).toBe('₹1,234.57');
    expect(compact(formatINR(123456.5))).toBe('₹1,23,456.50');
    expect(compact(formatINR(123456))).toBe('₹1,23,456');
  });

  it('shows two decimals for paise and none for whole rupees', () => {
    expect(compact(formatINR(4299.5))).toBe('₹4,299.50');
    expect(compact(formatINR(32_500))).toBe('₹32,500');
    expect(compact(formatINR(1.5))).toBe('₹1.50');
    expect(compact(formatINR(999.99))).toBe('₹999.99');
  });

  it('returns an em dash for non-finite amounts', () => {
    expect(formatINR(Number.NaN)).toBe('—');
    expect(formatINR(Number.POSITIVE_INFINITY)).toBe('—');
    expect(formatINR(Number.NEGATIVE_INFINITY)).toBe('—');
  });
});

describe('formatBytes', () => {
  it('formats bytes, kilobytes and megabytes', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(1023)).toBe('1023 B');
    expect(formatBytes(1024)).toBe('1 KB');
    expect(formatBytes(820 * 1024)).toBe('820 KB');
    expect(formatBytes(1.4 * 1024 * 1024)).toBe('1.4 MB');
    expect(formatBytes(12 * 1024 * 1024)).toBe('12 MB');
  });

  it('supports larger units', () => {
    expect(formatBytes(1024 ** 3)).toBe('1 GB');
    expect(formatBytes(1024 ** 4)).toBe('1 TB');
  });

  it('returns an em dash for invalid sizes', () => {
    expect(formatBytes(-1)).toBe('—');
    expect(formatBytes(Number.NaN)).toBe('—');
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('—');
  });
});

describe('formatMonthCount', () => {
  it('uses the singular for one month', () => {
    expect(formatMonthCount(1)).toBe('1 month');
  });

  it('uses the plural for zero and many months', () => {
    expect(formatMonthCount(0)).toBe('0 months');
    expect(formatMonthCount(2)).toBe('2 months');
    expect(formatMonthCount(12)).toBe('12 months');
  });
});

describe('getInitials', () => {
  it('takes up to two uppercase initials from the first words', () => {
    expect(getInitials('Sony WH-1000XM5')).toBe('SW');
    expect(getInitials('boat rockerz')).toBe('BR');
    expect(getInitials('one two three')).toBe('OT');
    expect(getInitials('  apple  ')).toBe('A');
  });

  it('collapses extra whitespace', () => {
    expect(getInitials('  samsung\tgalaxy  s24 ')).toBe('SG');
  });

  it('returns a question mark for empty input', () => {
    expect(getInitials('')).toBe('?');
    expect(getInitials('   ')).toBe('?');
  });
});

describe('pluralize', () => {
  it('uses the singular for exactly one', () => {
    expect(pluralize(1, 'item')).toBe('1 item');
    expect(pluralize(1, 'entry', 'entries')).toBe('1 entry');
  });

  it('uses the plural otherwise', () => {
    expect(pluralize(0, 'item')).toBe('0 items');
    expect(pluralize(3, 'item')).toBe('3 items');
    expect(pluralize(2, 'entry', 'entries')).toBe('2 entries');
  });
});
