import type { Complaint, ComplaintStatus, Purchase } from '../types';
import { MAX_BILL_BYTES, normalizeBillType } from './media';
import { FIELD_LIMITS, MAX_PRICE, MAX_WARRANTY_MONTHS } from './validation';
import { isValidIsoDate } from './warranty';

export const BACKUP_APP_ID = 'pakka-bill';
export const BACKUP_VERSION = 1;

export type BackupBill = {
  name: string;
  type: string;
  size: number;
  dataBase64: string;
};

export type BackupPurchase = Omit<Purchase, 'bill'> & {
  bill: BackupBill | null;
};

export type BackupData = {
  purchases: Purchase[];
  complaints: Complaint[];
};

export type BackupErrorCode =
  | 'invalidJson'
  | 'notBackup'
  | 'unsupportedVersion'
  | 'invalidData';

export type BackupParseResult =
  | { ok: true; data: BackupData }
  | { ok: false; error: BackupErrorCode };

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown, maxLength = 500): value is string {
  return (
    typeof value === 'string' &&
    value.trim() !== '' &&
    value.length <= maxLength
  );
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isOptionalLimitedString(
  value: unknown,
  limit: number,
): value is string {
  return typeof value === 'string' && value.trim().length <= limit;
}

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(offset, offset + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array | null {
  if (value.length === 0 || value.length % 4 !== 0) {
    return null;
  }
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    return null;
  }
  try {
    const binary = atob(value);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) {
      bytes[index] = binary.charCodeAt(index);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  return bytesToBase64(new Uint8Array(buffer));
}

export async function exportBackup(
  purchases: readonly Purchase[],
  complaints: readonly Complaint[],
  exportedAt: string = new Date().toISOString(),
): Promise<string> {
  const serializedPurchases: BackupPurchase[] = [];
  for (const purchase of purchases) {
    const { bill, ...rest } = purchase;
    let serializedBill: BackupBill | null = null;
    if (bill) {
      serializedBill = {
        name: bill.name,
        type: bill.type,
        size: bill.size,
        dataBase64: await blobToBase64(bill.blob),
      };
    }
    serializedPurchases.push({ ...rest, bill: serializedBill });
  }

  const payload = {
    app: BACKUP_APP_ID,
    version: BACKUP_VERSION,
    exportedAt,
    purchases: serializedPurchases,
    complaints: [...complaints],
  };

  return JSON.stringify(payload, null, 2);
}

export function suggestBackupFileName(today: string): string {
  const safeDay = isValidIsoDate(today) ? today : 'backup';
  return `pakka-bill-backup-${safeDay}.json`;
}

function parseBill(raw: unknown): { ok: true; bill: Purchase['bill'] } | { ok: false } {
  if (raw === null || raw === undefined) {
    return { ok: true, bill: null };
  }
  if (!isRecord(raw)) {
    return { ok: false };
  }
  if (!isNonEmptyString(raw.name, 255) || !isNonEmptyString(raw.type, 100)) {
    return { ok: false };
  }
  if (
    typeof raw.size !== 'number' ||
    !Number.isInteger(raw.size) ||
    raw.size <= 0 ||
    raw.size > MAX_BILL_BYTES
  ) {
    return { ok: false };
  }
  if (!isString(raw.dataBase64)) {
    return { ok: false };
  }
  const type = normalizeBillType(raw.type, raw.name);
  if (type === null) {
    return { ok: false };
  }
  const bytes = base64ToBytes(raw.dataBase64);
  if (!bytes || bytes.length !== raw.size) {
    return { ok: false };
  }
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  const blob = new Blob([buffer], { type });
  return {
    ok: true,
    bill: { name: raw.name, type, size: raw.size, blob },
  };
}

function parsePurchase(raw: unknown): Purchase | null {
  if (!isRecord(raw)) {
    return null;
  }
  if (!isNonEmptyString(raw.id, 200)) {
    return null;
  }
  if (
    !isString(raw.itemName) ||
    raw.itemName.trim() === '' ||
    raw.itemName.length > FIELD_LIMITS.itemName
  ) {
    return null;
  }
  if (
    !isOptionalLimitedString(raw.category, FIELD_LIMITS.category) ||
    !isOptionalLimitedString(raw.brand, FIELD_LIMITS.brand) ||
    !isOptionalLimitedString(raw.shop, FIELD_LIMITS.shop) ||
    !isOptionalLimitedString(raw.serialNumber, FIELD_LIMITS.serialNumber) ||
    !isOptionalLimitedString(raw.supportContact, FIELD_LIMITS.supportContact) ||
    !isOptionalLimitedString(raw.notes, FIELD_LIMITS.notes)
  ) {
    return null;
  }
  if (!isString(raw.purchaseDate) || !isValidIsoDate(raw.purchaseDate)) {
    return null;
  }
  if (
    raw.price !== null &&
    (typeof raw.price !== 'number' ||
      !Number.isFinite(raw.price) ||
      raw.price < 0 ||
      raw.price > MAX_PRICE)
  ) {
    return null;
  }
  if (
    typeof raw.warrantyMonths !== 'number' ||
    !Number.isInteger(raw.warrantyMonths) ||
    raw.warrantyMonths < 1 ||
    raw.warrantyMonths > MAX_WARRANTY_MONTHS
  ) {
    return null;
  }
  if (!isNonEmptyString(raw.createdAt, 100) || !isNonEmptyString(raw.updatedAt, 100)) {
    return null;
  }
  if (raw.isSample !== undefined && typeof raw.isSample !== 'boolean') {
    return null;
  }
  const billResult = parseBill(raw.bill);
  if (!billResult.ok) {
    return null;
  }

  return {
    id: raw.id,
    itemName: raw.itemName,
    category: raw.category,
    brand: raw.brand,
    shop: raw.shop,
    purchaseDate: raw.purchaseDate,
    price: raw.price,
    warrantyMonths: raw.warrantyMonths,
    serialNumber: raw.serialNumber,
    supportContact: raw.supportContact,
    notes: raw.notes,
    bill: billResult.bill,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
    ...(raw.isSample === true ? { isSample: true } : {}),
  };
}

function isComplaintStatus(value: unknown): value is ComplaintStatus {
  return value === 'open' || value === 'in-progress' || value === 'resolved';
}

function parseComplaint(raw: unknown): Complaint | null {
  if (!isRecord(raw)) {
    return null;
  }
  if (
    !isNonEmptyString(raw.id, 200) ||
    !isNonEmptyString(raw.purchaseId, 200) ||
    !isString(raw.fault) ||
    raw.fault.length > 5000 ||
    !isString(raw.startedDate) ||
    !isValidIsoDate(raw.startedDate) ||
    !isString(raw.message) ||
    raw.message.length > 10000 ||
    (raw.language !== 'en' && raw.language !== 'hi') ||
    !isComplaintStatus(raw.status) ||
    !isNonEmptyString(raw.createdAt, 100) ||
    !isNonEmptyString(raw.updatedAt, 100)
  ) {
    return null;
  }

  return {
    id: raw.id,
    purchaseId: raw.purchaseId,
    fault: raw.fault,
    startedDate: raw.startedDate,
    message: raw.message,
    language: raw.language,
    status: raw.status,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function parseBackup(text: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, error: 'invalidJson' };
  }

  if (
    !isRecord(parsed) ||
    parsed.app !== BACKUP_APP_ID ||
    typeof parsed.version !== 'number' ||
    !Array.isArray(parsed.purchases) ||
    !Array.isArray(parsed.complaints)
  ) {
    if (isRecord(parsed) && parsed.app === BACKUP_APP_ID) {
      if (typeof parsed.version === 'number' && parsed.version > BACKUP_VERSION) {
        return { ok: false, error: 'unsupportedVersion' };
      }
    }
    return { ok: false, error: 'notBackup' };
  }

  if (parsed.version !== BACKUP_VERSION) {
    return { ok: false, error: 'unsupportedVersion' };
  }

  const purchases: Purchase[] = [];
  const purchaseIds = new Set<string>();
  for (const rawPurchase of parsed.purchases) {
    const purchase = parsePurchase(rawPurchase);
    if (!purchase || purchaseIds.has(purchase.id)) {
      return { ok: false, error: 'invalidData' };
    }
    purchaseIds.add(purchase.id);
    purchases.push(purchase);
  }

  const complaints: Complaint[] = [];
  const complaintIds = new Set<string>();
  for (const rawComplaint of parsed.complaints) {
    const complaint = parseComplaint(rawComplaint);
    if (
      !complaint ||
      complaintIds.has(complaint.id) ||
      !purchaseIds.has(complaint.purchaseId)
    ) {
      return { ok: false, error: 'invalidData' };
    }
    complaintIds.add(complaint.id);
    complaints.push(complaint);
  }

  return { ok: true, data: { purchases, complaints } };
}
