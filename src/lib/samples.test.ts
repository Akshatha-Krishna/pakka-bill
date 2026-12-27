import { describe, expect, it } from 'vitest';
import { getInitials } from './format';
import {
  SAMPLE_COMPLAINT_ID,
  SAMPLE_PURCHASE_IDS,
  createSampleData,
  getSampleStatuses,
} from './samples';
import { addDays, addMonthsClamped } from './warranty';

const TODAY = '2026-06-15';

describe('createSampleData', () => {
  it('creates one covered, one ending-soon and one expired sample', () => {
    const { purchases, complaints } = createSampleData(TODAY, 'en');

    expect(purchases.map((purchase) => purchase.id)).toEqual([
      SAMPLE_PURCHASE_IDS.covered,
      SAMPLE_PURCHASE_IDS.ending,
      SAMPLE_PURCHASE_IDS.expired,
    ]);
    expect(purchases.every((purchase) => purchase.isSample === true)).toBe(true);
    expect(getSampleStatuses(TODAY)).toEqual({
      covered: 'covered',
      endingSoon: 'ending-soon',
      expired: 'expired',
    });

    const [covered, ending, expired] = purchases;
    expect(covered.purchaseDate).toBe(addDays(TODAY, -60));
    expect(covered.warrantyMonths).toBe(12);
    expect(ending.purchaseDate).toBe(addDays(addMonthsClamped(TODAY, -24), 10));
    expect(ending.warrantyMonths).toBe(24);
    expect(expired.purchaseDate).toBe(addDays(TODAY, -400));
    expect(expired.warrantyMonths).toBe(12);

    expect(complaints).toHaveLength(1);
    expect(complaints[0].id).toBe(SAMPLE_COMPLAINT_ID);
    expect(complaints[0].purchaseId).toBe(ending.id);
    expect(complaints[0].status).toBe('open');
    expect(complaints[0].startedDate).toBe(addDays(TODAY, -5));
    expect(complaints[0].message).not.toMatch(/^(Subject|विषय)\s*:/m);
  });

  it('keeps the three statuses correct across year boundaries and leap days', () => {
    for (const day of ['2024-03-01', '2026-01-01', '2026-12-31']) {
      expect(getSampleStatuses(day)).toEqual({
        covered: 'covered',
        endingSoon: 'ending-soon',
        expired: 'expired',
      });
    }
  });

  it('uses realistic English sample names, categories and initials', () => {
    const { purchases, complaints } = createSampleData(TODAY, 'en');

    expect(purchases.map((purchase) => purchase.itemName)).toEqual([
      'Wireless Headphones',
      'Mixer Grinder',
      'Electric Kettle',
    ]);
    expect(purchases.map((purchase) => purchase.category)).toEqual([
      'Electronics',
      'Kitchen',
      'Kitchen',
    ]);
    expect(purchases.map((purchase) => getInitials(purchase.itemName))).toEqual(
      ['WH', 'MG', 'EK'],
    );
    expect(
      purchases.every(
        (purchase) =>
          !purchase.itemName.startsWith('Sample') &&
          purchase.category !== 'Sample',
      ),
    ).toBe(true);
    expect(complaints[0].fault).toBe('The jar leaks from the bottom seal.');
  });

  it('uses the chosen language for sample names and the sample complaint', () => {
    const { purchases, complaints } = createSampleData(TODAY, 'hi');

    expect(purchases.every((purchase) => purchase.isSample === true)).toBe(true);
    expect(purchases.map((purchase) => purchase.itemName)).toEqual([
      'वायरलेस हेडफ़ोन',
      'मिक्सर ग्राइंडर',
      'इलेक्ट्रिक केतली',
    ]);
    expect(purchases.map((purchase) => purchase.category)).toEqual([
      'इलेक्ट्रॉनिक्स',
      'रसोई',
      'रसोई',
    ]);
    expect(
      purchases.every(
        (purchase) =>
          !purchase.itemName.includes('नमूना') &&
          purchase.category !== 'नमूना',
      ),
    ).toBe(true);
    expect(purchases.map((purchase) => getInitials(purchase.itemName))).toEqual(
      ['वह', 'मग', 'इक'],
    );
    expect(complaints[0].language).toBe('hi');
    expect(complaints[0].fault).not.toContain('नमूना');
    expect(complaints[0].message).toMatch(/[\u0900-\u097F]/);
  });
});
