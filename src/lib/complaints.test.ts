import { describe, expect, it } from 'vitest';
import type { Purchase } from '../types';
import {
  buildComplaintMessage,
  getBrokenSectionNumbers,
  getComplaintCoverage,
  validateFaultDate,
} from './complaints';

type PurchaseOverrides = Partial<Purchase>;

function makePurchase(overrides: PurchaseOverrides = {}): Purchase {
  return {
    id: 'p1',
    itemName: 'Sony WH-1000XM5 Headphones',
    category: 'Electronics',
    brand: 'Sony',
    shop: 'Croma, Bengaluru',
    purchaseDate: '2025-06-10',
    price: 29999,
    warrantyMonths: 12,
    serialNumber: 'SN-4821-A7',
    supportContact: '1800 123 4567',
    notes: '',
    bill: null,
    createdAt: '2025-06-10T10:00:00.000Z',
    updatedAt: '2025-06-10T10:00:00.000Z',
    ...overrides,
  };
}

const TODAY = '2026-02-01';

const COVERED_PURCHASE = makePurchase();

const EXPIRED_PURCHASE = makePurchase({
  id: 'p2',
  itemName: 'Bajaj Mixer Grinder',
  brand: 'Bajaj',
  shop: 'Reliance Smart',
  purchaseDate: '2024-01-10',
  warrantyMonths: 12,
  serialNumber: 'MX-900',
});

const startsAfterExpiry = '2025-06-01';
const startsWhileCovered = '2024-12-15';

const LEGAL_CLAIM_PATTERN =
  /legal|court|consumer forum|lawsuit|liable|liability|advocate/i;

describe('validateFaultDate', () => {
  it('requires a valid date', () => {
    expect(validateFaultDate('', '2025-06-10', TODAY)).toBe(
      'Choose the date the fault started.',
    );
    expect(validateFaultDate('2026-02-30', '2025-06-10', TODAY)).toBe(
      'Enter a valid date for when the fault started.',
    );
  });

  it('rejects dates before the purchase date or in the future', () => {
    expect(validateFaultDate('2025-06-09', '2025-06-10', TODAY)).toBe(
      'The fault date cannot be before the purchase date.',
    );
    expect(validateFaultDate('2026-02-02', '2025-06-10', TODAY)).toBe(
      'The fault date cannot be in the future.',
    );
  });

  it('accepts the purchase date, today, and days between', () => {
    expect(validateFaultDate('2025-06-10', '2025-06-10', TODAY)).toBeNull();
    expect(validateFaultDate('2026-02-01', '2025-06-10', TODAY)).toBeNull();
    expect(validateFaultDate('2025-12-20', '2025-06-10', TODAY)).toBeNull();
  });
});

describe('getComplaintCoverage', () => {
  it('reports an item covered today with its end date and days left', () => {
    const coverage = getComplaintCoverage(
      COVERED_PURCHASE,
      '2026-01-15',
      TODAY,
    );
    expect(coverage.coveredToday).toBe(true);
    expect(coverage.warranty.warrantyEnd).toBe('2026-06-10');
    expect(coverage.daysLeft).toBeGreaterThan(0);
    expect(coverage.startedWhileCoveredNowExpired).toBe(false);
  });

  it('reports an expired item and a fault started after expiry', () => {
    const coverage = getComplaintCoverage(
      EXPIRED_PURCHASE,
      startsAfterExpiry,
      TODAY,
    );
    expect(coverage.coveredToday).toBe(false);
    expect(coverage.faultDuringWarranty).toBe(false);
    expect(coverage.startedWhileCoveredNowExpired).toBe(false);
  });

  it('flags a fault that started while covered but has since expired', () => {
    const coverage = getComplaintCoverage(
      EXPIRED_PURCHASE,
      startsWhileCovered,
      TODAY,
    );
    expect(coverage.coveredToday).toBe(false);
    expect(coverage.faultDuringWarranty).toBe(true);
    expect(coverage.startedWhileCoveredNowExpired).toBe(true);
  });
});

describe('buildComplaintMessage - covered item', () => {
  it('builds a polite English warranty repair request from saved details', () => {
    const message = buildComplaintMessage({
      purchase: COVERED_PURCHASE,
      fault: 'The left earcup has stopped producing sound.',
      startedDate: '2026-01-15',
      language: 'en',
      today: TODAY,
    });

    expect(message).toContain('Sony WH-1000XM5 Headphones');
    expect(message).not.toMatch(/^(Subject|विषय)\s*:/m);
    expect(message).not.toContain('Subject:');
    expect(message).toContain('Item details: brand: Sony, serial number: SN-4821-A7, bought from Croma, Bengaluru.');
    expect(message).toContain('Purchased on 10 Jun 2025.');
    expect(message).toContain('The warranty is valid until 10 Jun 2026');
    expect(message).toMatch(/\(\d+ days left\)/);
    expect(message).toContain('Problem: The left earcup has stopped producing sound.');
    expect(message).toContain('The problem started on 15 Jan 2026.');
    expect(message).toContain('under warranty');
    expect(message).not.toContain('paid repair options');
    expect(message).not.toMatch(LEGAL_CLAIM_PATTERN);
  });

  it('builds a natural polite Hindi warranty repair request in Devanagari', () => {
    const message = buildComplaintMessage({
      purchase: COVERED_PURCHASE,
      fault: 'बायाँ ईयरकप आवाज़ नहीं दे रहा है।',
      startedDate: '2026-01-15',
      language: 'hi',
      today: TODAY,
    });

    expect(message).toMatch(/[\u0900-\u097F]/);
    expect(message).not.toMatch(/^(Subject|विषय)\s*:/m);
    expect(message).not.toContain('विषय:');
    expect(message).toMatch(/^नमस्ते,/);
    expect(message).toContain('ब्रांड: Sony');
    expect(message).toContain('सीरियल नंबर: SN-4821-A7');
    expect(message).toContain('Croma, Bengaluru से खरीदा गया');
    expect(message).toContain('खरीद की तारीख: 10 जून 2025');
    expect(message).toContain('वारंटी 10 जून 2026 तक मान्य है');
    expect(message).toContain('दिन बाकी');
    expect(message).toContain('समस्या: बायाँ ईयरकप आवाज़ नहीं दे रहा है।');
    expect(message).toContain('यह समस्या 15 जनवरी 2026 से शुरू हुई है।');
    expect(message).toContain('वारंटी के तहत');
    expect(message).not.toContain('सशुल्क');
    expect(message).not.toMatch(LEGAL_CLAIM_PATTERN);
  });
});

describe('buildComplaintMessage - expired item', () => {
  it('asks for paid repair options in English without claiming warranty', () => {
    const message = buildComplaintMessage({
      purchase: EXPIRED_PURCHASE,
      fault: 'The motor smells burnt and stops after a minute.',
      startedDate: startsAfterExpiry,
      language: 'en',
      today: TODAY,
    });

    expect(message).toContain('The warranty ended on 10 Jan 2025.');
    expect(message).toContain('Problem: The motor smells burnt and stops after a minute.');
    expect(message).toContain('The problem started on 1 Jun 2025.');
    expect(message).toContain('paid repair options');
    expect(message).not.toContain('under warranty');
    expect(message).not.toContain('while the warranty was still active');
    expect(message).not.toMatch(LEGAL_CLAIM_PATTERN);
  });

  it('asks for paid repair options in Hindi without claiming warranty', () => {
    const message = buildComplaintMessage({
      purchase: EXPIRED_PURCHASE,
      fault: 'मोटर से जलने की गंध आती है और एक मिनट बाद बंद हो जाती है।',
      startedDate: startsAfterExpiry,
      language: 'hi',
      today: TODAY,
    });

    expect(message).toContain('वारंटी 10 जनवरी 2025 को समाप्त हो चुकी है');
    expect(message).toContain('सशुल्क विकल्प');
    expect(message).not.toContain('वारंटी के तहत');
    expect(message).not.toContain('वारंटी के दौरान शुरू');
    expect(message).not.toMatch(LEGAL_CLAIM_PATTERN);
  });
});

describe('buildComplaintMessage - covered when it broke, expired now', () => {
  it('mentions in English that the fault started during warranty but cover has ended', () => {
    const message = buildComplaintMessage({
      purchase: EXPIRED_PURCHASE,
      fault: 'The jar leaks from the bottom seal.',
      startedDate: startsWhileCovered,
      language: 'en',
      today: TODAY,
    });

    expect(message).toContain('The fault started while the warranty was still active, but the warranty has since ended.');
    expect(message).toContain('paid repair options');
    expect(message).not.toContain('under warranty');
    expect(message).not.toMatch(LEGAL_CLAIM_PATTERN);
  });

  it('mentions in Hindi that the fault started during warranty but cover has ended', () => {
    const message = buildComplaintMessage({
      purchase: EXPIRED_PURCHASE,
      fault: 'जार की नीचे से सील से पानी रिसता है।',
      startedDate: startsWhileCovered,
      language: 'hi',
      today: TODAY,
    });

    expect(message).toContain('यह समस्या वारंटी के दौरान शुरू हुई थी, लेकिन वारंटी अब समाप्त हो चुकी है।');
    expect(message).toContain('सशुल्क विकल्प');
    expect(message).not.toContain('वारंटी के तहत');
    expect(message).not.toMatch(LEGAL_CLAIM_PATTERN);
  });
});

describe('buildComplaintMessage - missing details', () => {
  const sparsePurchase = makePurchase({
    itemName: 'Plain Kettle',
    brand: '',
    shop: '',
    serialNumber: '',
    supportContact: '',
    notes: '',
  });

  it('omits missing fields and blank labels in English', () => {
    const message = buildComplaintMessage({
      purchase: sparsePurchase,
      fault: 'It does not heat water.',
      startedDate: '2026-01-05',
      language: 'en',
      today: TODAY,
    });

    expect(message).toContain('I am writing about my Plain Kettle.');
    expect(message).not.toContain('Item details');
    expect(message).not.toContain('brand:');
    expect(message).not.toContain('serial');
    expect(message).not.toContain('bought from');
    expect(message).not.toContain('undefined');
    expect(message).not.toContain('null');
    expect(message).not.toContain('()');
    expect(message).not.toMatch(/:\s*(?:\.|,|$)/m);
    expect(message).not.toMatch(/[ \t]+\n/);
  });

  it('omits missing fields and blank labels in Hindi', () => {
    const message = buildComplaintMessage({
      purchase: sparsePurchase,
      fault: 'पानी गरम नहीं होता।',
      startedDate: '2026-01-05',
      language: 'hi',
      today: TODAY,
    });

    expect(message).toContain('यह संदेश मेरे Plain Kettle के बारे में है।');
    expect(message).not.toContain('सामान का विवरण');
    expect(message).not.toContain('ब्रांड:');
    expect(message).not.toContain('सीरियल');
    expect(message).not.toContain('से खरीदा गया');
    expect(message).not.toContain('undefined');
    expect(message).not.toContain('null');
    expect(message).not.toContain('()');
    expect(message).not.toMatch(/:\s*(?:।|,|$)/m);
    expect(message).not.toMatch(/[ \t]+\n/);
  });

  it('keeps only the present optional details without empty labels', () => {
    const brandOnly = makePurchase({
      itemName: 'Plain Kettle',
      brand: 'Kent',
      shop: '',
      serialNumber: '',
    });

    const english = buildComplaintMessage({
      purchase: brandOnly,
      fault: 'It does not heat water.',
      startedDate: '2026-01-05',
      language: 'en',
      today: TODAY,
    });
    expect(english).toContain('Item details: brand: Kent.');
    expect(english).not.toContain('serial');
    expect(english).not.toContain('bought from');

    const hindi = buildComplaintMessage({
      purchase: brandOnly,
      fault: 'पानी गरम नहीं होता।',
      startedDate: '2026-01-05',
      language: 'hi',
      today: TODAY,
    });
    expect(hindi).toContain('सामान का विवरण: ब्रांड: Kent।');
    expect(hindi).not.toContain('सीरियल');
    expect(hindi).not.toContain('से खरीदा गया');
  });

  it('omits the fault block entirely when fault or date is missing', () => {
    const english = buildComplaintMessage({
      purchase: sparsePurchase,
      fault: '',
      startedDate: '',
      language: 'en',
      today: TODAY,
    });
    expect(english).not.toContain('Problem:');
    expect(english).not.toContain('The problem started on');

    const hindi = buildComplaintMessage({
      purchase: sparsePurchase,
      fault: '',
      startedDate: '',
      language: 'hi',
      today: TODAY,
    });
    expect(hindi).not.toContain('समस्या:');
    expect(hindi).not.toContain('यह समस्या');
  });
});

describe('getBrokenSectionNumbers', () => {
  it('numbers the visible sections without gaps before an item is chosen', () => {
    expect(getBrokenSectionNumbers(false)).toEqual({
      fault: '01',
      coverage: null,
      message: '02',
    });
  });

  it('numbers all three sections in order once an item is chosen', () => {
    expect(getBrokenSectionNumbers(true)).toEqual({
      fault: '01',
      coverage: '02',
      message: '03',
    });
  });
});
