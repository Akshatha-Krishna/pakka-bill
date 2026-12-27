import type {
  ComplaintLanguage,
  ComplaintStatus,
  Language,
  Purchase,
} from '../types';
import { parseLocalDate, getWarrantyInfo, isValidIsoDate } from './warranty';
import { translate } from './i18n';

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = [
  'open',
  'in-progress',
  'resolved',
];

export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  open: 'Open',
  'in-progress': 'In progress',
  resolved: 'Resolved',
};

export function getComplaintStatusLabel(
  status: ComplaintStatus,
  language: Language = 'en',
): string {
  if (status === 'open') {
    return translate(language, 'complaints.status.open');
  }
  if (status === 'in-progress') {
    return translate(language, 'complaints.status.inProgress');
  }
  return translate(language, 'complaints.status.resolved');
}

export const COMPLAINT_LANGUAGES: ReadonlyArray<{
  code: ComplaintLanguage;
  label: string;
}> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
];

const HINDI_MONTHS = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
] as const;

export function formatComplaintDate(
  isoDate: string,
  language: ComplaintLanguage,
): string {
  const date = parseLocalDate(isoDate);
  if (!date) {
    return isoDate;
  }
  if (language === 'hi') {
    return `${date.getDate()} ${HINDI_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }
  const day = date.getDate();
  const month = date.toLocaleString('en-IN', { month: 'short' });
  return `${day} ${month} ${date.getFullYear()}`;
}

export function validateFaultDate(
  startedDate: string,
  purchaseDate: string,
  today: string,
  language: Language = 'en',
): string | null {
  const value = startedDate.trim();
  if (value === '') {
    return translate(language, 'valid.faultRequired');
  }
  if (!isValidIsoDate(value)) {
    return translate(language, 'valid.faultInvalid');
  }
  if (isValidIsoDate(purchaseDate) && value < purchaseDate) {
    return translate(language, 'valid.faultBeforePurchase');
  }
  if (isValidIsoDate(today) && value > today) {
    return translate(language, 'valid.faultFuture');
  }
  return null;
}

export type ComplaintCoverage = {
  warranty: ReturnType<typeof getWarrantyInfo>;
  coveredToday: boolean;
  daysLeft: number;
  faultDuringWarranty: boolean;
  startedWhileCoveredNowExpired: boolean;
};

export function getComplaintCoverage(
  purchase: Pick<Purchase, 'purchaseDate' | 'warrantyMonths'>,
  startedDate: string,
  today: string,
  language: Language = 'en',
): ComplaintCoverage {
  const warranty = getWarrantyInfo(
    purchase.purchaseDate,
    purchase.warrantyMonths,
    today,
    language,
  );
  const trimmedStart = startedDate.trim();
  const validStart =
    isValidIsoDate(trimmedStart) && trimmedStart >= purchase.purchaseDate;
  const faultDuringWarranty =
    validStart && trimmedStart <= warranty.warrantyEnd;
  const coveredToday = warranty.status !== 'expired';

  return {
    warranty,
    coveredToday,
    daysLeft: warranty.daysLeft,
    faultDuringWarranty,
    startedWhileCoveredNowExpired: !coveredToday && faultDuringWarranty,
  };
}

export type ComplaintMessageInput = {
  purchase: Purchase;
  fault: string;
  startedDate: string;
  language: ComplaintLanguage;
  today: string;
};

function buildEnglishMessage(
  purchase: Purchase,
  fault: string,
  startedDate: string,
  today: string,
): string {
  const itemName = purchase.itemName.trim();
  const faultText = fault.trim();
  const brand = purchase.brand.trim();
  const serial = purchase.serialNumber.trim();
  const shop = purchase.shop.trim();
  const start = startedDate.trim();
  const validStart =
    isValidIsoDate(start) && start >= purchase.purchaseDate;
  const coverage = getComplaintCoverage(purchase, startedDate, today);
  const { warranty, coveredToday, daysLeft } = coverage;

  const details: string[] = [];
  if (brand !== '') {
    details.push(`brand: ${brand}`);
  }
  if (serial !== '') {
    details.push(`serial number: ${serial}`);
  }
  if (shop !== '') {
    details.push(`bought from ${shop}`);
  }

  const contextLines = [
    `I am writing about my ${itemName || 'item'}.`,
  ];
  if (details.length > 0) {
    contextLines.push(`Item details: ${details.join(', ')}.`);
  }
  if (isValidIsoDate(purchase.purchaseDate)) {
    contextLines.push(
      `Purchased on ${formatComplaintDate(purchase.purchaseDate, 'en')}.`,
    );
  }
  if (coveredToday) {
    contextLines.push(
      `The warranty is valid until ${formatComplaintDate(warranty.warrantyEnd, 'en')} (${daysLeft === 1 ? '1 day left' : `${daysLeft} days left`}).`,
    );
  } else {
    contextLines.push(
      `The warranty ended on ${formatComplaintDate(warranty.warrantyEnd, 'en')}.`,
    );
  }

  const problemLines: string[] = [];
  if (faultText !== '') {
    problemLines.push(`Problem: ${faultText}`);
  }
  if (validStart) {
    problemLines.push(
      `The problem started on ${formatComplaintDate(start, 'en')}.`,
    );
    if (coverage.startedWhileCoveredNowExpired) {
      problemLines.push(
        'The fault started while the warranty was still active, but the warranty has since ended.',
      );
    }
  }

  const request = coveredToday
    ? 'Could you please help me with a repair or replacement under warranty?'
    : 'Since the warranty has ended, could you please let me know the paid repair options available for this item?';

  const blocks = ['Hello,', contextLines.join('\n')];
  if (problemLines.length > 0) {
    blocks.push(problemLines.join('\n'));
  }
  blocks.push(request);
  blocks.push('Thank you.');

  return blocks.join('\n\n');
}

function buildHindiMessage(
  purchase: Purchase,
  fault: string,
  startedDate: string,
  today: string,
): string {
  const itemName = purchase.itemName.trim();
  const faultText = fault.trim();
  const brand = purchase.brand.trim();
  const serial = purchase.serialNumber.trim();
  const shop = purchase.shop.trim();
  const start = startedDate.trim();
  const validStart =
    isValidIsoDate(start) && start >= purchase.purchaseDate;
  const coverage = getComplaintCoverage(purchase, startedDate, today);
  const { warranty, coveredToday, daysLeft } = coverage;

  const details: string[] = [];
  if (brand !== '') {
    details.push(`ब्रांड: ${brand}`);
  }
  if (serial !== '') {
    details.push(`सीरियल नंबर: ${serial}`);
  }
  if (shop !== '') {
    details.push(`${shop} से खरीदा गया`);
  }

  const contextLines = [
    `यह संदेश मेरे ${itemName || 'सामान'} के बारे में है।`,
  ];
  if (details.length > 0) {
    contextLines.push(`सामान का विवरण: ${details.join(', ')}।`);
  }
  if (isValidIsoDate(purchase.purchaseDate)) {
    contextLines.push(
      `खरीद की तारीख: ${formatComplaintDate(purchase.purchaseDate, 'hi')}।`,
    );
  }
  if (coveredToday) {
    contextLines.push(
      `वारंटी ${formatComplaintDate(warranty.warrantyEnd, 'hi')} तक मान्य है (${daysLeft === 1 ? '1 दिन बाकी' : `${daysLeft} दिन बाकी`})।`,
    );
  } else {
    contextLines.push(
      `वारंटी ${formatComplaintDate(warranty.warrantyEnd, 'hi')} को समाप्त हो चुकी है।`,
    );
  }

  const problemLines: string[] = [];
  if (faultText !== '') {
    problemLines.push(`समस्या: ${faultText}`);
  }
  if (validStart) {
    problemLines.push(
      `यह समस्या ${formatComplaintDate(start, 'hi')} से शुरू हुई है।`,
    );
    if (coverage.startedWhileCoveredNowExpired) {
      problemLines.push(
        'यह समस्या वारंटी के दौरान शुरू हुई थी, लेकिन वारंटी अब समाप्त हो चुकी है।',
      );
    }
  }

  const request = coveredToday
    ? 'कृपया वारंटी के तहत मरम्मत या बदलाव में मदद करें।'
    : 'चूँकि वारंटी समाप्त हो चुकी है, कृपया मुझे इस मरम्मत के लिए उपलब्ध सशुल्क विकल्प बताएँ।';

  const blocks = ['नमस्ते,', contextLines.join('\n')];
  if (problemLines.length > 0) {
    blocks.push(problemLines.join('\n'));
  }
  blocks.push(request);
  blocks.push('धन्यवाद।');

  return blocks.join('\n\n');
}

export function buildComplaintMessage({
  purchase,
  fault,
  startedDate,
  language,
  today,
}: ComplaintMessageInput): string {
  return language === 'hi'
    ? buildHindiMessage(purchase, fault, startedDate, today)
    : buildEnglishMessage(purchase, fault, startedDate, today);
}

export function getBrokenSectionNumbers(hasCoverage: boolean): {
  fault: string;
  coverage: string | null;
  message: string;
} {
  return {
    fault: '01',
    coverage: hasCoverage ? '02' : null,
    message: hasCoverage ? '03' : '02',
  };
}

export function getAttachBillReminder(language: ComplaintLanguage): string {
  return language === 'hi'
    ? 'भेजने से पहले बिल की फ़ोटो या PDF खुद अटैच करना याद रखें।'
    : 'Remember to attach your bill yourself before sending.';
}
