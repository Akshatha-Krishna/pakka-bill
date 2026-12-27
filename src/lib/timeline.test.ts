import { describe, expect, it } from 'vitest';
import { formatLongDate } from './display';
import { getWarrantyProgress } from './timeline';

const compact = (value: string): string => value.replace(/\s+/g, ' ');

describe('formatLongDate', () => {
  it('formats an ISO local date without a UTC shift', () => {
    expect(compact(formatLongDate('2026-03-15'))).toBe('15 Mar 2026');
    expect(compact(formatLongDate('2024-02-29'))).toBe('29 Feb 2024');
  });

  it('returns the input when the date is invalid', () => {
    expect(formatLongDate('not-a-date')).toBe('not-a-date');
  });
});

describe('getWarrantyProgress', () => {
  it('measures elapsed warranty time as a clamped whole percentage', () => {
    expect(getWarrantyProgress('2025-03-15', '2026-03-15', '2025-09-15')).toBe(50);
    expect(getWarrantyProgress('2025-03-15', '2026-03-15', '2026-03-15')).toBe(100);
    expect(getWarrantyProgress('2025-03-15', '2026-03-15', '2024-12-01')).toBe(0);
    expect(getWarrantyProgress('2025-03-15', '2026-03-15', '2030-01-01')).toBe(100);
  });

  it('handles same-day warranties', () => {
    expect(getWarrantyProgress('2025-06-01', '2025-06-01', '2025-05-31')).toBe(0);
    expect(getWarrantyProgress('2025-06-01', '2025-06-01', '2025-06-01')).toBe(100);
    expect(getWarrantyProgress('2025-06-01', '2025-06-01', '2025-06-02')).toBe(100);
  });
});
