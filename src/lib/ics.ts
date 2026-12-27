import type { Language } from '../types';
import { formatLongDate } from './display';
import { translate } from './i18n';
import { addDays, isValidIsoDate } from './warranty';

export const REMINDER_DAYS_BEFORE = 30;

export function getReminderDate(
  warrantyEnd: string,
  today: string,
): string | null {
  if (!isValidIsoDate(warrantyEnd) || !isValidIsoDate(today)) {
    throw new RangeError('Invalid ISO date');
  }
  if (warrantyEnd < today) {
    return null;
  }
  const candidate = addDays(warrantyEnd, -REMINDER_DAYS_BEFORE);
  return candidate < today ? warrantyEnd : candidate;
}

function compactDate(isoDate: string): string {
  return isoDate.replaceAll('-', '');
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) {
    return line;
  }
  const parts: string[] = [];
  let current = '';
  let currentBytes = 0;
  let limit = 75;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (currentBytes + bytes > limit) {
      parts.push(current);
      current = ' ' + char;
      currentBytes = 1 + bytes;
      limit = 75;
    } else {
      current += char;
      currentBytes += bytes;
    }
  }
  if (current !== '') {
    parts.push(current);
  }
  return parts.join('\r\n');
}

export type WarrantyIcsInput = {
  purchaseId: string;
  itemName: string;
  warrantyEnd: string;
  today: string;
  language?: Language;
};

export function getReminderIcsFileName(
  purchaseId: string,
  reminderDate: string,
): string {
  const safeId = purchaseId.replace(/[^A-Za-z0-9_-]+/g, '-');
  return `pakka-bill-reminder-${safeId}-${reminderDate}.ics`;
}

export function buildWarrantyIcs({
  purchaseId,
  itemName,
  warrantyEnd,
  today,
  language = 'en',
}: WarrantyIcsInput): string | null {
  const reminderDate = getReminderDate(warrantyEnd, today);
  if (reminderDate === null) {
    return null;
  }

  const item = itemName.trim() || translate(language, 'card.categoryFallback');
  const summary = translate(language, 'ics.summary', { item });
  const description = translate(language, 'ics.description', {
    item,
    date: formatLongDate(warrantyEnd, language),
  });
  const uid = `pakka-bill-${purchaseId.replace(/[^A-Za-z0-9_-]+/g, '-')}@pakka-bill.local`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pakka Bill//Warranty Reminder//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${compactDate(today)}T000000Z`,
    `DTSTART;VALUE=DATE:${compactDate(reminderDate)}`,
    `DTEND;VALUE=DATE:${compactDate(addDays(reminderDate, 1))}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(summary)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.map(foldLine).join('\r\n') + '\r\n';
}
