import type { Language } from './lib/i18n';

export type { Language };

export type WarrantyStatus = 'covered' | 'ending-soon' | 'expired';

export type WarrantyInfo = {
  purchaseDate: string;
  warrantyEnd: string;
  daysLeft: number;
  status: WarrantyStatus;
  statusLabel: string;
  detailLabel: string;
};

export type BillFile = {
  name: string;
  type: string;
  size: number;
  blob: Blob;
};

export type PurchaseFields = {
  itemName: string;
  category: string;
  brand: string;
  shop: string;
  purchaseDate: string;
  price: number | null;
  warrantyMonths: number;
  serialNumber: string;
  supportContact: string;
  notes: string;
  bill: BillFile | null;
};

export type Purchase = PurchaseFields & {
  id: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
};

export type StatusFilter = 'all' | WarrantyStatus;

export type PurchaseWithWarranty = Purchase & {
  warranty: WarrantyInfo;
};

export type ComplaintStatus = 'open' | 'in-progress' | 'resolved';

export type ComplaintLanguage = Language;

export type Complaint = {
  id: string;
  purchaseId: string;
  fault: string;
  startedDate: string;
  message: string;
  language: ComplaintLanguage;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
};

export type ComplaintInput = Pick<
  Complaint,
  'purchaseId' | 'fault' | 'startedDate' | 'message' | 'language'
> & {
  status?: ComplaintStatus;
};
