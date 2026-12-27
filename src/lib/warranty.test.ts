import { describe, expect, it } from 'vitest';
import {
  EXPIRING_SOON_DAYS,
  addMonthsClamped,
  daysBetween,
  getTodayLocal,
  getWarrantyEndDate,
  getWarrantyInfo,
  isValidIsoDate,
  parseLocalDate,
  toLocalDateString,
} from './warranty';

describe('isValidIsoDate', () => {
  it('accepts valid padded ISO dates including leap days', () => {
    expect(isValidIsoDate('2026-01-01')).toBe(true);
    expect(isValidIsoDate('2024-02-29')).toBe(true);
    expect(isValidIsoDate('2028-02-29')).toBe(true);
    expect(isValidIsoDate('2025-12-31')).toBe(true);
  });

  it('rejects impossible calendar dates and malformed strings', () => {
    expect(isValidIsoDate('2026-02-30')).toBe(false);
    expect(isValidIsoDate('2025-02-29')).toBe(false);
    expect(isValidIsoDate('2024-02-30')).toBe(false);
    expect(isValidIsoDate('2024-04-31')).toBe(false);
    expect(isValidIsoDate('2024-13-01')).toBe(false);
    expect(isValidIsoDate('2024-00-10')).toBe(false);
    expect(isValidIsoDate('2024-01-00')).toBe(false);
    expect(isValidIsoDate('2024-1-05')).toBe(false);
    expect(isValidIsoDate('2024-01-5')).toBe(false);
    expect(isValidIsoDate('2024/01/05')).toBe(false);
    expect(isValidIsoDate('not-a-date')).toBe(false);
    expect(isValidIsoDate('')).toBe(false);
    expect(isValidIsoDate('2024-01-05T00:00:00')).toBe(false);
  });

  it('is safe against non-string runtime values', () => {
    expect(isValidIsoDate(null as unknown as string)).toBe(false);
    expect(isValidIsoDate(undefined as unknown as string)).toBe(false);
    expect(isValidIsoDate(20240105 as unknown as string)).toBe(false);
    expect(isValidIsoDate(new Date() as unknown as string)).toBe(false);
  });
});

describe('parseLocalDate', () => {
  it('returns a local midnight Date', () => {
    const date = parseLocalDate('2026-03-15');
    expect(date).not.toBeNull();
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(2);
    expect(date?.getDate()).toBe(15);
    expect(date?.getHours()).toBe(0);
    expect(date?.getMinutes()).toBe(0);
    expect(date?.getSeconds()).toBe(0);
    expect(date?.getMilliseconds()).toBe(0);
  });

  it('keeps four-digit years below 100 instead of mapping them to 19xx', () => {
    const early = parseLocalDate('0050-03-15');
    expect(early?.getFullYear()).toBe(50);
    expect(early && toLocalDateString(early)).toBe('0050-03-15');
    expect(addMonthsClamped('0050-01-31', 1)).toBe('0050-02-28');
  });

  it('returns null for invalid dates', () => {
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('2025-02-29')).toBeNull();
    expect(parseLocalDate('2026-2-3')).toBeNull();
    expect(parseLocalDate('')).toBeNull();
    expect(parseLocalDate(null as unknown as string)).toBeNull();
  });
});

describe('toLocalDateString and getTodayLocal', () => {
  it('pads single-digit month and day', () => {
    expect(toLocalDateString(new Date(2026, 0, 5, 12, 0, 0))).toBe('2026-01-05');
    expect(toLocalDateString(new Date(2026, 8, 9, 12, 0, 0))).toBe('2026-09-09');
  });

  it('round trips with parseLocalDate', () => {
    const iso = '2024-02-29';
    const parsed = parseLocalDate(iso);
    expect(parsed).not.toBeNull();
    expect(toLocalDateString(parsed as Date)).toBe(iso);
  });

  it('throws RangeError for an invalid Date', () => {
    expect(() => toLocalDateString(new Date('invalid'))).toThrow(RangeError);
  });

  it('uses local components near midnight without UTC drift', () => {
    expect(getTodayLocal(new Date(2026, 0, 1, 0, 5))).toBe('2026-01-01');
    expect(getTodayLocal(new Date(2026, 11, 31, 23, 55))).toBe('2026-12-31');
    expect(getTodayLocal(new Date(2024, 1, 29, 0, 0, 0, 0))).toBe('2024-02-29');
  });
});

describe('addMonthsClamped', () => {
  it('clamps month-end dates for 28/29/30/31-day months', () => {
    expect(addMonthsClamped('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonthsClamped('2025-01-31', 1)).toBe('2025-02-28');
    expect(addMonthsClamped('2025-03-31', 1)).toBe('2025-04-30');
    expect(addMonthsClamped('2024-03-31', 1)).toBe('2024-04-30');
    expect(addMonthsClamped('2025-05-31', 1)).toBe('2025-06-30');
    expect(addMonthsClamped('2025-08-31', 1)).toBe('2025-09-30');
  });

  it('handles leap years and multi-year spans', () => {
    expect(addMonthsClamped('2024-02-29', 12)).toBe('2025-02-28');
    expect(addMonthsClamped('2024-02-29', 48)).toBe('2028-02-29');
    expect(addMonthsClamped('2024-02-29', 4)).toBe('2024-06-29');
    expect(addMonthsClamped('2025-02-28', 12)).toBe('2026-02-28');
  });

  it('handles multi-month spans and 0 months', () => {
    expect(addMonthsClamped('2024-01-31', 3)).toBe('2024-04-30');
    expect(addMonthsClamped('2025-01-31', 13)).toBe('2026-02-28');
    expect(addMonthsClamped('2025-03-15', 12)).toBe('2026-03-15');
    expect(addMonthsClamped('2025-03-15', 0)).toBe('2025-03-15');
    expect(addMonthsClamped('2024-02-29', 0)).toBe('2024-02-29');
  });

  it('handles December 31 + 2 months', () => {
    expect(addMonthsClamped('2024-12-31', 2)).toBe('2025-02-28');
    expect(addMonthsClamped('2023-12-31', 2)).toBe('2024-02-29');
  });

  it('handles year rollover in both directions', () => {
    expect(addMonthsClamped('2025-11-30', 2)).toBe('2026-01-30');
    expect(addMonthsClamped('2025-01-31', -1)).toBe('2024-12-31');
    expect(addMonthsClamped('2025-03-31', -1)).toBe('2025-02-28');
    expect(addMonthsClamped('2024-03-31', -13)).toBe('2023-02-28');
    expect(addMonthsClamped('2025-12-31', -24)).toBe('2023-12-31');
  });

  it('throws RangeError for invalid dates or month counts', () => {
    expect(() => addMonthsClamped('2026-02-30', 1)).toThrow(RangeError);
    expect(() => addMonthsClamped('not-a-date', 1)).toThrow(RangeError);
    expect(() => addMonthsClamped('', 0)).toThrow(RangeError);
    expect(() => addMonthsClamped('2025-01-01', Number.NaN)).toThrow(RangeError);
    expect(() => addMonthsClamped('2025-01-01', Number.POSITIVE_INFINITY)).toThrow(
      RangeError
    );
    expect(() => addMonthsClamped('2025-01-01', 1.5)).toThrow(RangeError);
    expect(() => addMonthsClamped('2025-01-01', '12' as unknown as number)).toThrow(
      RangeError
    );
  });
});

describe('getWarrantyEndDate', () => {
  it('uses clamped month addition', () => {
    expect(getWarrantyEndDate('2024-01-31', 1)).toBe('2024-02-29');
    expect(getWarrantyEndDate('2025-03-15', 12)).toBe('2026-03-15');
    expect(getWarrantyEndDate('2025-03-15', 0)).toBe('2025-03-15');
  });

  it('rejects negative or non-integer warranty months', () => {
    expect(() => getWarrantyEndDate('2025-03-15', -1)).toThrow(RangeError);
    expect(() => getWarrantyEndDate('2025-03-15', -12)).toThrow(RangeError);
    expect(() => getWarrantyEndDate('2025-03-15', Number.NaN)).toThrow(RangeError);
    expect(() => getWarrantyEndDate('2025-03-15', 1.5)).toThrow(RangeError);
    expect(() =>
      getWarrantyEndDate('2025-03-15', Number.POSITIVE_INFINITY)
    ).toThrow(RangeError);
    expect(() => getWarrantyEndDate('2025-02-30', 12)).toThrow(RangeError);
  });
});

describe('daysBetween', () => {
  it('counts whole days across month ends and leap days', () => {
    expect(daysBetween('2024-02-28', '2024-02-29')).toBe(1);
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysBetween('2024-02-29', '2024-03-01')).toBe(1);
    expect(daysBetween('2025-02-28', '2025-03-01')).toBe(1);
    expect(daysBetween('2025-01-31', '2025-02-28')).toBe(28);
    expect(daysBetween('2025-04-30', '2025-05-01')).toBe(1);
    expect(daysBetween('2024-02-28', '2025-02-28')).toBe(366);
    expect(daysBetween('2025-02-28', '2026-02-28')).toBe(365);
  });

  it('handles year boundaries and reversed/same dates', () => {
    expect(daysBetween('2024-12-31', '2025-01-01')).toBe(1);
    expect(daysBetween('2025-12-31', '2026-01-01')).toBe(1);
    expect(daysBetween('2025-03-15', '2025-03-15')).toBe(0);
    expect(daysBetween('2026-02-13', '2026-03-15')).toBe(30);
    expect(daysBetween('2026-03-15', '2026-02-13')).toBe(-30);
  });

  it('throws RangeError on invalid input', () => {
    expect(() => daysBetween('2026-02-30', '2026-03-01')).toThrow(RangeError);
    expect(() => daysBetween('2026-03-01', '2026-13-01')).toThrow(RangeError);
    expect(() => daysBetween('bad', '2026-03-01')).toThrow(RangeError);
    expect(() =>
      daysBetween(null as unknown as string, '2026-03-01')
    ).toThrow(RangeError);
  });
});

describe('getWarrantyInfo', () => {
  const purchaseDate = '2025-03-15';
  const warrantyMonths = 12;
  const warrantyEnd = '2026-03-15';

  it('exposes the 30-day expiring-soon threshold', () => {
    expect(EXPIRING_SOON_DAYS).toBe(30);
  });

  it('marks the day before the end date as ending soon with 1 day left', () => {
    const info = getWarrantyInfo(purchaseDate, warrantyMonths, '2026-03-14');
    expect(info).toEqual({
      purchaseDate,
      warrantyEnd,
      daysLeft: 1,
      status: 'ending-soon',
      statusLabel: 'Ending soon',
      detailLabel: '1 day left',
    });
  });

  it('marks the end date itself as ending soon with 0 days left', () => {
    const info = getWarrantyInfo(purchaseDate, warrantyMonths, '2026-03-15');
    expect(info).toEqual({
      purchaseDate,
      warrantyEnd,
      daysLeft: 0,
      status: 'ending-soon',
      statusLabel: 'Ending soon',
      detailLabel: 'Expires today',
    });
  });

  it('treats exactly 30 days left as ending soon', () => {
    const info = getWarrantyInfo(purchaseDate, warrantyMonths, '2026-02-13');
    expect(info).toEqual({
      purchaseDate,
      warrantyEnd,
      daysLeft: 30,
      status: 'ending-soon',
      statusLabel: 'Ending soon',
      detailLabel: '30 days left',
    });
  });

  it('treats 31 days left as covered', () => {
    const info = getWarrantyInfo(purchaseDate, warrantyMonths, '2026-02-12');
    expect(info).toEqual({
      purchaseDate,
      warrantyEnd,
      daysLeft: 31,
      status: 'covered',
      statusLabel: 'Covered',
      detailLabel: '31 days left',
    });
  });

  it('labels expired items at -1 and further in the past', () => {
    expect(getWarrantyInfo(purchaseDate, warrantyMonths, '2026-03-16')).toEqual({
      purchaseDate,
      warrantyEnd,
      daysLeft: -1,
      status: 'expired',
      statusLabel: 'Expired',
      detailLabel: 'Ended yesterday',
    });
    expect(getWarrantyInfo(purchaseDate, warrantyMonths, '2026-03-20')).toEqual({
      purchaseDate,
      warrantyEnd,
      daysLeft: -5,
      status: 'expired',
      statusLabel: 'Expired',
      detailLabel: 'Ended 5 days ago',
    });
  });

  it('clamps the end date for month-end purchases', () => {
    const info = getWarrantyInfo('2024-01-31', 1, '2024-02-28');
    expect(info.warrantyEnd).toBe('2024-02-29');
    expect(info.daysLeft).toBe(1);
    expect(info.status).toBe('ending-soon');
    expect(info.detailLabel).toBe('1 day left');
  });

  it('defaults today to the local calendar date', () => {
    const info = getWarrantyInfo('2020-01-01', 12);
    expect(info.purchaseDate).toBe('2020-01-01');
    expect(info.warrantyEnd).toBe('2021-01-01');
    expect(Number.isInteger(info.daysLeft)).toBe(true);
    expect(['covered', 'ending-soon', 'expired']).toContain(info.status);
  });
});
