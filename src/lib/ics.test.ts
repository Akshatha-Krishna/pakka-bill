import { describe, expect, it } from 'vitest';
import {
  REMINDER_DAYS_BEFORE,
  buildWarrantyIcs,
  getReminderDate,
  getReminderIcsFileName,
} from './ics';

const encoder = new TextEncoder();

describe('getReminderDate', () => {
  it('uses 30 days before the warranty end date', () => {
    expect(REMINDER_DAYS_BEFORE).toBe(30);
    expect(getReminderDate('2026-06-10', '2026-01-01')).toBe('2026-05-11');
  });

  it('falls back to the warranty end date when that day has passed', () => {
    expect(getReminderDate('2026-06-10', '2026-05-20')).toBe('2026-06-10');
    expect(getReminderDate('2026-06-10', '2026-06-10')).toBe('2026-06-10');
  });

  it('returns null for expired items', () => {
    expect(getReminderDate('2026-06-10', '2026-06-11')).toBeNull();
  });

  it('rejects invalid dates', () => {
    expect(() => getReminderDate('not-a-date', '2026-01-01')).toThrow(
      RangeError,
    );
    expect(() => getReminderDate('2026-06-10', '2026-02-30')).toThrow(
      RangeError,
    );
  });
});

describe('buildWarrantyIcs', () => {
  it('builds an all-day event for 30 days before the warranty ends', () => {
    const ics = buildWarrantyIcs({
      purchaseId: 'p1',
      itemName: 'Sony Headphones',
      warrantyEnd: '2026-06-10',
      today: '2026-01-01',
      language: 'en',
    });

    expect(ics).not.toBeNull();
    if (ics === null) {
      return;
    }
    expect(ics.endsWith('\r\n')).toBe(true);
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('VERSION:2.0\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('DTSTART;VALUE=DATE:20260511\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20260512\r\n');
    expect(ics).toContain('SUMMARY:Warranty ends: Sony Headphones\r\n');
    expect(ics).toContain(
      'DESCRIPTION:The warranty for Sony Headphones ends on 10 Jun 2026.\r\n',
    );
    expect(ics).toContain('UID:pakka-bill-p1@pakka-bill.local\r\n');
    expect(ics).not.toContain('TZID');
    expect(ics).toContain(
      [
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:Warranty ends: Sony Headphones',
        'TRIGGER:PT9H',
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n'),
    );
    expect(ics.indexOf('BEGIN:VALARM')).toBeLessThan(ics.indexOf('END:VEVENT'));
    expect(ics.indexOf('BEGIN:VALARM')).toBeGreaterThan(
      ics.indexOf('TRANSP:TRANSPARENT'),
    );
  });

  it('puts the 9 am alert inside the event so calendar apps show a display alert', () => {
    const ics = buildWarrantyIcs({
      purchaseId: 'p1',
      itemName: 'Sony Headphones',
      warrantyEnd: '2026-06-10',
      today: '2026-01-01',
    });

    expect(ics).not.toBeNull();
    const unfolded = ics?.replace(/\r\n[ \t]/g, '') ?? '';
    expect(unfolded.match(/BEGIN:VALARM/g)).toHaveLength(1);
    expect(unfolded.match(/ACTION:DISPLAY/g)).toHaveLength(1);
    expect(unfolded.match(/TRIGGER:PT9H/g)).toHaveLength(1);
    expect(unfolded.match(/END:VALARM/g)).toHaveLength(1);
  });

  it('uses the warranty end date when the 30-day reminder has passed', () => {
    const ics = buildWarrantyIcs({
      purchaseId: 'p1',
      itemName: 'Sony Headphones',
      warrantyEnd: '2026-06-10',
      today: '2026-05-25',
    });

    expect(ics).toContain('DTSTART;VALUE=DATE:20260610\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20260611\r\n');
  });

  it('does not build a reminder for an expired item', () => {
    expect(
      buildWarrantyIcs({
        purchaseId: 'p1',
        itemName: 'Sony Headphones',
        warrantyEnd: '2026-06-10',
        today: '2026-06-11',
      }),
    ).toBeNull();
  });

  it('writes Hindi summary and description when requested', () => {
    const ics = buildWarrantyIcs({
      purchaseId: 'p1',
      itemName: 'सोनी हेडफ़ोन',
      warrantyEnd: '2026-06-10',
      today: '2026-01-01',
      language: 'hi',
    });

    expect(ics).not.toBeNull();
    if (ics === null) {
      return;
    }
    const unfolded = ics.replace(/\r\n[ \t]/g, '');
    expect(unfolded).toContain('SUMMARY:वारंटी समाप्त: सोनी हेडफ़ोन\r\n');
    expect(unfolded).toContain(
      'DESCRIPTION:सोनी हेडफ़ोन की वारंटी 10 जून 2026 को समाप्त होती है।\r\n',
    );
  });

  it('escapes commas, semicolons and newlines in event text', () => {
    const ics = buildWarrantyIcs({
      purchaseId: 'p1',
      itemName: 'Croma, Bengaluru; mixer\nnew',
      warrantyEnd: '2026-06-10',
      today: '2026-01-01',
    });

    expect(ics).not.toBeNull();
    if (ics === null) {
      return;
    }
    expect(ics).toContain('Croma\\, Bengaluru\\; mixer\\nnew');
  });

  it('folds long lines at 75 bytes with a continuation space', () => {
    const ics = buildWarrantyIcs({
      purchaseId: 'p1',
      itemName: 'बहुत लंबा सामान का नाम जो पंक्ति को तोड़ने पर मजबूर करेगा',
      warrantyEnd: '2026-06-10',
      today: '2026-01-01',
      language: 'hi',
    });

    expect(ics).not.toBeNull();
    if (ics === null) {
      return;
    }
    const lines = ics.split('\r\n');
    for (const line of lines) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(lines.some((line) => line.startsWith(' '))).toBe(true);
  });

  it('creates a safe file name', () => {
    expect(getReminderIcsFileName('purchase/../id 1', '2026-05-11')).toBe(
      'pakka-bill-reminder-purchase-id-1-2026-05-11.ics',
    );
  });
});
