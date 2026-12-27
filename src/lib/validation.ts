import { isValidIsoDate } from './warranty';
import { translate, type MessageKey } from './i18n';
import type { BillFile, Language, PurchaseFields } from '../types';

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

const OPTIONAL_FIELD_LABEL_KEYS: Record<
  'category' | 'brand' | 'shop' | 'serialNumber' | 'supportContact' | 'notes',
  MessageKey
> = {
  category: 'valid.field.category',
  brand: 'valid.field.brand',
  shop: 'valid.field.shop',
  serialNumber: 'valid.field.serialNumber',
  supportContact: 'valid.field.supportContact',
  notes: 'valid.field.notes',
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
  language: Language = 'en',
): PurchaseFormErrors {
  const errors: PurchaseFormErrors = {};

  const itemName = values.itemName.trim();
  if (itemName === '') {
    errors.itemName = translate(language, 'valid.itemNameRequired');
  } else if (itemName.length > FIELD_LIMITS.itemName) {
    errors.itemName = translate(language, 'valid.itemNameMax', {
      max: FIELD_LIMITS.itemName,
    });
  }

  for (const field of Object.keys(OPTIONAL_FIELD_LABEL_KEYS) as Array<
    keyof typeof OPTIONAL_FIELD_LABEL_KEYS
  >) {
    if (values[field].trim().length > FIELD_LIMITS[field]) {
      errors[field] = translate(language, 'valid.optionalMax', {
        field: translate(language, OPTIONAL_FIELD_LABEL_KEYS[field]),
        max: FIELD_LIMITS[field],
      });
    }
  }

  const purchaseDate = values.purchaseDate.trim();
  if (purchaseDate === '') {
    errors.purchaseDate = translate(language, 'valid.purchaseDateRequired');
  } else if (!isValidIsoDate(purchaseDate)) {
    errors.purchaseDate = translate(language, 'valid.purchaseDateInvalid');
  }

  const price = values.price.trim();
  if (price !== '') {
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(price)) {
      errors.price = translate(language, 'valid.priceInvalid');
    } else if (Number(price) > MAX_PRICE) {
      errors.price = translate(language, 'valid.priceTooLarge');
    }
  }

  const warrantyMonths = values.warrantyMonths.trim();
  if (warrantyMonths === '') {
    errors.warrantyMonths = translate(language, 'valid.warrantyRequired');
  } else if (!/^\d+$/.test(warrantyMonths)) {
    errors.warrantyMonths = translate(language, 'valid.warrantyWhole');
  } else {
    const months = Number(warrantyMonths);
    if (months < 1) {
      errors.warrantyMonths = translate(language, 'valid.warrantyMin');
    } else if (months > MAX_WARRANTY_MONTHS) {
      errors.warrantyMonths = translate(language, 'valid.warrantyMax', {
        max: MAX_WARRANTY_MONTHS.toLocaleString('en-IN'),
      });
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
