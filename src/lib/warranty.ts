import type { WarrantyInfo } from '../types';

export const EXPIRING_SOON_DAYS = 30;

type IsoDateParts = {
  year: number;
  month: number;
  day: number;
};

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

function formatIsoParts(parts: IsoDateParts): string {
  return `${pad(parts.year, 4)}-${pad(parts.month, 2)}-${pad(parts.day, 2)}`;
}

function getIsoDateParts(value: string): IsoDateParts | null {
  if (typeof value !== 'string') {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) {
    return null;
  }
  if (day < 1 || day > daysInMonth(year, month)) {
    return null;
  }
  if (Number.isNaN(new Date(year, month - 1, day).getTime())) {
    return null;
  }
  return { year, month, day };
}

export function isValidIsoDate(value: string): boolean {
  return getIsoDateParts(value) !== null;
}

export function parseLocalDate(value: string): Date | null {
  const parts = getIsoDateParts(value);
  if (!parts) {
    return null;
  }
  const date = new Date(parts.year, parts.month - 1, parts.day);
  date.setFullYear(parts.year);
  return date;
}

export function toLocalDateString(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
    throw new RangeError('Invalid Date');
  }
  return formatIsoParts({
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  });
}

export function getTodayLocal(now: Date = new Date()): string {
  return toLocalDateString(now);
}

export function addMonthsClamped(isoDate: string, months: number): string {
  if (!isValidIsoDate(isoDate)) {
    throw new RangeError(`Invalid ISO date: ${String(isoDate)}`);
  }
  if (typeof months !== 'number' || !Number.isFinite(months) || !Number.isInteger(months)) {
    throw new RangeError(`Invalid month count: ${String(months)}`);
  }
  const parts = getIsoDateParts(isoDate);
  if (!parts) {
    throw new RangeError(`Invalid ISO date: ${String(isoDate)}`);
  }
  const totalMonths = parts.year * 12 + (parts.month - 1) + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonthIndex = totalMonths - targetYear * 12;
  const targetMonth = targetMonthIndex + 1;
  const clampedDay = Math.min(parts.day, daysInMonth(targetYear, targetMonth));
  return formatIsoParts({
    year: targetYear,
    month: targetMonth,
    day: clampedDay,
  });
}

export function getWarrantyEndDate(purchaseDate: string, warrantyMonths: number): string {
  if (
    typeof warrantyMonths !== 'number' ||
    !Number.isFinite(warrantyMonths) ||
    !Number.isInteger(warrantyMonths) ||
    warrantyMonths < 0
  ) {
    throw new RangeError(`Invalid warranty months: ${String(warrantyMonths)}`);
  }
  return addMonthsClamped(purchaseDate, warrantyMonths);
}

export function daysBetween(fromIso: string, toIso: string): number {
  if (!isValidIsoDate(fromIso)) {
    throw new RangeError(`Invalid ISO date: ${String(fromIso)}`);
  }
  if (!isValidIsoDate(toIso)) {
    throw new RangeError(`Invalid ISO date: ${String(toIso)}`);
  }
  const from = getIsoDateParts(fromIso);
  const to = getIsoDateParts(toIso);
  if (!from || !to) {
    throw new RangeError('Invalid ISO date');
  }
  const fromDay = Date.UTC(from.year, from.month - 1, from.day);
  const toDay = Date.UTC(to.year, to.month - 1, to.day);
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.round((toDay - fromDay) / MS_PER_DAY);
}

export function getWarrantyInfo(
  purchaseDate: string,
  warrantyMonths: number,
  today: string = getTodayLocal()
): WarrantyInfo {
  const warrantyEnd = getWarrantyEndDate(purchaseDate, warrantyMonths);
  const daysLeft = daysBetween(today, warrantyEnd);

  if (daysLeft < 0) {
    return {
      purchaseDate,
      warrantyEnd,
      daysLeft,
      status: 'expired',
      statusLabel: 'Expired',
      detailLabel:
        daysLeft === -1
          ? 'Ended yesterday'
          : `Ended ${Math.abs(daysLeft)} days ago`,
    };
  }

  if (daysLeft <= EXPIRING_SOON_DAYS) {
    return {
      purchaseDate,
      warrantyEnd,
      daysLeft,
      status: 'ending-soon',
      statusLabel: 'Ending soon',
      detailLabel:
        daysLeft === 0
          ? 'Expires today'
          : daysLeft === 1
            ? '1 day left'
            : `${daysLeft} days left`,
    };
  }

  return {
    purchaseDate,
    warrantyEnd,
    daysLeft,
    status: 'covered',
    statusLabel: 'Covered',
    detailLabel: daysLeft === 1 ? '1 day left' : `${daysLeft} days left`,
  };
}
