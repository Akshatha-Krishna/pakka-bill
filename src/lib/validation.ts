import { isValidIsoDate } from './warranty';
import type { BillFile, PurchaseFields } from '../types';

export type PurchaseFormValues = {
  itemName: string;
  category: string;
  brand: string;
  shop: string;
  purchaseDate: string;
  price: string;
  warrantyMonths: string;
  serialNumber: string;
  supportContact: string;
  notes: string;
};

export type PurchaseFormField = keyof PurchaseFormValues | 'bill' | 'form';
export type PurchaseFormErrors = Partial<Record<PurchaseFormField, string>>;

export const MAX_WARRANTY_MONTHS = 1200;
export const MAX_PRICE = 999_999_999;

export const FIELD_LIMITS: Record<
  'itemName' | 'category' | 'brand' | 'shop' | 'serialNumber' | 'supportContact' | 'notes',
  number
> = {
  itemName: 120,
  category: 60,
  brand: 80,
  shop: 80,
  serialNumber: 100,
  supportContact: 120,
  notes: 1000,
};

const OPTIONAL_FIELD_LABELS: Record<
  'category' | 'brand' | 'shop' | 'serialNumber' | 'supportContact' | 'notes',
  string
> = {
  category: 'category',
  brand: 'brand',
  shop: 'shop',
  serialNumber: 'serial number',
  supportContact: 'support contact',
  notes: 'notes',
};

export function emptyPurchaseFormValues(): PurchaseFormValues {
  return {
    itemName: '',
    category: '',
    brand: '',
    shop: '',
    purchaseDate: '',
    price: '',
    warrantyMonths: '',
    serialNumber: '',
    supportContact: '',
    notes: '',
  };
}

export function validatePurchaseForm(
  values: PurchaseFormValues,
): PurchaseFormErrors {
  const errors: PurchaseFormErrors = {};

  const itemName = values.itemName.trim();
  if (itemName === '') {
    errors.itemName = 'Give this purchase a name.';
  } else if (itemName.length > FIELD_LIMITS.itemName) {
    errors.itemName = `Keep the item name to ${FIELD_LIMITS.itemName} characters or fewer.`;
  }

  for (const field of Object.keys(OPTIONAL_FIELD_LABELS) as Array<
    keyof typeof OPTIONAL_FIELD_LABELS
  >) {
    if (values[field].trim().length > FIELD_LIMITS[field]) {
      errors[field] = `Keep the ${OPTIONAL_FIELD_LABELS[field]} to ${FIELD_LIMITS[field]} characters or fewer.`;
    }
  }

  const purchaseDate = values.purchaseDate.trim();
  if (purchaseDate === '') {
    errors.purchaseDate = 'Choose the purchase date.';
  } else if (!isValidIsoDate(purchaseDate)) {
    errors.purchaseDate = 'Enter a valid purchase date.';
  }

  const price = values.price.trim();
  if (price !== '') {
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(price)) {
      errors.price = 'Enter a valid price in rupees, like 24999 or 24999.50.';
    } else if (Number(price) > MAX_PRICE) {
      errors.price = 'That price looks too large.';
    }
  }

  const warrantyMonths = values.warrantyMonths.trim();
  if (warrantyMonths === '') {
    errors.warrantyMonths = 'Enter the warranty length in months.';
  } else if (!/^\d+$/.test(warrantyMonths)) {
    errors.warrantyMonths = 'Use a whole number of months, like 6 or 12.';
  } else {
    const months = Number(warrantyMonths);
    if (months < 1) {
      errors.warrantyMonths = 'Warranty length must be at least 1 month.';
    } else if (months > MAX_WARRANTY_MONTHS) {
      errors.warrantyMonths = `Keep warranty length to ${MAX_WARRANTY_MONTHS.toLocaleString('en-IN')} months or fewer.`;
    }
  }

  return errors;
}

export function buildPurchaseFields(
  values: PurchaseFormValues,
  bill: BillFile | null,
): PurchaseFields {
  const price = values.price.trim();

  return {
    itemName: values.itemName.trim(),
    category: values.category.trim(),
    brand: values.brand.trim(),
    shop: values.shop.trim(),
    purchaseDate: values.purchaseDate.trim(),
    price: price === '' ? null : Math.round(Number(price) * 100) / 100,
    warrantyMonths: Number(values.warrantyMonths.trim()),
    serialNumber: values.serialNumber.trim(),
    supportContact: values.supportContact.trim(),
    notes: values.notes.trim(),
    bill,
  };
}
