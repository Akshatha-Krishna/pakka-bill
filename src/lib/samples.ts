import type { Complaint, Language, Purchase, WarrantyStatus } from '../types';
import { buildComplaintMessage } from './complaints';
import { translate } from './i18n';
import {
  addDays,
  addMonthsClamped,
  getTodayLocal,
  getWarrantyInfo,
} from './warranty';

export const SAMPLE_PURCHASE_IDS = {
  covered: 'sample-wireless-headphones',
  ending: 'sample-mixer-grinder',
  expired: 'sample-electric-kettle',
} as const;

export const SAMPLE_COMPLAINT_ID = 'sample-complaint-jar';

export function createSampleData(
  today: string = getTodayLocal(),
  language: Language = 'en',
): { purchases: Purchase[]; complaints: Complaint[] } {
  const timestamp = `${today}T00:00:00.000Z`;
  const sampleNotes = translate(language, 'sample.notes');

  const makeSample = (
    id: string,
    fields: Omit<Purchase, 'id' | 'createdAt' | 'updatedAt' | 'isSample'>,
  ): Purchase => ({
    ...fields,
    id,
    createdAt: timestamp,
    updatedAt: timestamp,
    isSample: true,
  });

  const covered = makeSample(SAMPLE_PURCHASE_IDS.covered, {
    itemName: translate(language, 'sample.name.covered'),
    category: translate(language, 'category.electronics'),
    brand: '',
    shop: '',
    purchaseDate: addDays(today, -60),
    price: 2499,
    warrantyMonths: 12,
    serialNumber: '',
    supportContact: '',
    notes: sampleNotes,
    bill: null,
  });

  const ending = makeSample(SAMPLE_PURCHASE_IDS.ending, {
    itemName: translate(language, 'sample.name.ending'),
    category: translate(language, 'category.kitchen'),
    brand: '',
    shop: '',
    purchaseDate: addDays(addMonthsClamped(today, -24), 10),
    price: 3299,
    warrantyMonths: 24,
    serialNumber: '',
    supportContact: '',
    notes: sampleNotes,
    bill: null,
  });

  const expired = makeSample(SAMPLE_PURCHASE_IDS.expired, {
    itemName: translate(language, 'sample.name.expired'),
    category: translate(language, 'category.kitchen'),
    brand: '',
    shop: '',
    purchaseDate: addDays(today, -400),
    price: 1499,
    warrantyMonths: 12,
    serialNumber: '',
    supportContact: '',
    notes: sampleNotes,
    bill: null,
  });

  const fault = translate(language, 'sample.complaintFault');
  const faultDate = addDays(today, -5);
  const complaint: Complaint = {
    id: SAMPLE_COMPLAINT_ID,
    purchaseId: ending.id,
    fault,
    startedDate: faultDate,
    message: buildComplaintMessage({
      purchase: ending,
      fault,
      startedDate: faultDate,
      language,
      today,
    }),
    language,
    status: 'open',
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return { purchases: [covered, ending, expired], complaints: [complaint] };
}

export function getSampleStatuses(
  today: string = getTodayLocal(),
): Record<'covered' | 'endingSoon' | 'expired', WarrantyStatus> {
  const { purchases } = createSampleData(today, 'en');
  const [covered, ending, expired] = purchases;
  return {
    covered: getWarrantyInfo(
      covered.purchaseDate,
      covered.warrantyMonths,
      today,
    ).status,
    endingSoon: getWarrantyInfo(
      ending.purchaseDate,
      ending.warrantyMonths,
      today,
    ).status,
    expired: getWarrantyInfo(
      expired.purchaseDate,
      expired.warrantyMonths,
      today,
    ).status,
  };
}
