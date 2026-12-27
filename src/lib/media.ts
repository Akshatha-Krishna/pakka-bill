import type { BillFile, Language } from '../types';
import { translate } from './i18n';

export const MAX_BILL_BYTES = 12 * 1024 * 1024;

export const BILL_ACCEPT_ATTR =
  'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,application/pdf';

export const BILL_TYPE_HINTS: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/heic',
  'image/heif',
  'application/pdf',
];

const ALLOWED_BILL_TYPES = new Set(BILL_TYPE_HINTS);

const IMAGE_BILL_TYPES = new Set(
  BILL_TYPE_HINTS.filter((type) => type.startsWith('image/')),
);

const EXTENSION_TYPES = new Map<string, string>([
  ['jpg', 'image/jpeg'],
  ['jpeg', 'image/jpeg'],
  ['png', 'image/png'],
  ['webp', 'image/webp'],
  ['gif', 'image/gif'],
  ['heic', 'image/heic'],
  ['heif', 'image/heif'],
  ['pdf', 'application/pdf'],
]);

function normalizeMime(mimeType: string): string {
  const [base = ''] = mimeType.split(';');
  const normalized = base.trim().toLowerCase();
  return normalized === 'image/jpg' ? 'image/jpeg' : normalized;
}

export function normalizeBillType(
  mimeType: string,
  fileName: string,
): string | null {
  const normalizedMime = normalizeMime(mimeType);
  if (normalizedMime !== '') {
    return ALLOWED_BILL_TYPES.has(normalizedMime) ? normalizedMime : null;
  }

  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex === -1 || dotIndex === fileName.length - 1) {
    return null;
  }

  const extension = fileName.slice(dotIndex + 1).trim().toLowerCase();
  return EXTENSION_TYPES.get(extension) ?? null;
}

export function isPdfType(type: string): boolean {
  return normalizeMime(type) === 'application/pdf';
}

export function isImageType(type: string): boolean {
  return IMAGE_BILL_TYPES.has(normalizeMime(type));
}

export function validateBillFile(
  file: Pick<File, 'name' | 'size' | 'type'>,
  language: Language = 'en',
): string | null {
  if (normalizeBillType(file.type, file.name) === null) {
    return translate(language, 'media.unsupported');
  }

  if (!(file.size > 0)) {
    return translate(language, 'media.empty');
  }

  if (!Number.isFinite(file.size) || file.size > MAX_BILL_BYTES) {
    return translate(language, 'media.tooLarge');
  }

  return null;
}

export function toBillFile(file: File): BillFile {
  const type = normalizeBillType(file.type, file.name);
  if (type === null) {
    throw new Error('Unsupported bill file type.');
  }

  return {
    name: file.name,
    type,
    size: file.size,
    blob: file,
  };
}

export function getBillUrl(bill: BillFile): string {
  return URL.createObjectURL(bill.blob);
}
