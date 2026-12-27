import { describe, expect, it } from 'vitest';
import {
  MAX_WARRANTY_MONTHS,
  buildPurchaseFields,
  emptyPurchaseFormValues,
  validatePurchaseForm,
  type PurchaseFormValues,
} from './validation';

function validValues(overrides: Partial<PurchaseFormValues> = {}): PurchaseFormValues {
  return {
    ...emptyPurchaseFormValues(),
    itemName: 'Sony WH-1000XM5',
    purchaseDate: '2025-03-15',
    warrantyMonths: '12',
    ...overrides,
  };
}

describe('validatePurchaseForm', () => {
  it('accepts only the three required fields', () => {
    expect(validatePurchaseForm(validValues())).toEqual({});
  });

  it('requires an item name and trims whitespace', () => {
    expect(validatePurchaseForm(validValues({ itemName: '   ' })).itemName).toBe(
      'Give this purchase a name.',
    );
    expect(validatePurchaseForm(validValues({ itemName: '  TV  ' }))).toEqual({});
  });

  it('requires a real purchase date', () => {
    expect(validatePurchaseForm(validValues({ purchaseDate: '' })).purchaseDate).toBe(
      'Choose the purchase date.',
    );
    expect(
      validatePurchaseForm(validValues({ purchaseDate: '2025-02-30' })).purchaseDate,
    ).toBe('Enter a valid purchase date.');
    expect(
      validatePurchaseForm(validValues({ purchaseDate: '2024-02-29' })).purchaseDate,
    ).toBeUndefined();
  });

  it('requires a whole positive warranty length within the cap', () => {
    expect(validatePurchaseForm(validValues({ warrantyMonths: '' })).warrantyMonths).toBe(
      'Enter the warranty length in months.',
    );
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: '0' })).warrantyMonths,
    ).toBe('Warranty length must be at least 1 month.');
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: '1.5' })).warrantyMonths,
    ).toBe('Use a whole number of months, like 6 or 12.');
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: '-3' })).warrantyMonths,
    ).toBe('Use a whole number of months, like 6 or 12.');
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: 'abc' })).warrantyMonths,
    ).toBe('Use a whole number of months, like 6 or 12.');
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: '1e3' })).warrantyMonths,
    ).toBe('Use a whole number of months, like 6 or 12.');
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: String(MAX_WARRANTY_MONTHS + 1) }))
        .warrantyMonths,
    ).toBe('Keep warranty length to 1,200 months or fewer.');
    expect(
      validatePurchaseForm(validValues({ warrantyMonths: String(MAX_WARRANTY_MONTHS) }))
        .warrantyMonths,
    ).toBeUndefined();
  });

  it('accepts an empty price and validates provided prices', () => {
    expect(validatePurchaseForm(validValues({ price: '' })).price).toBeUndefined();
    expect(validatePurchaseForm(validValues({ price: '0' })).price).toBeUndefined();
    expect(validatePurchaseForm(validValues({ price: '24999.50' })).price).toBeUndefined();
    expect(validatePurchaseForm(validValues({ price: '.5' })).price).toBeUndefined();
    expect(validatePurchaseForm(validValues({ price: '-1' })).price).toBe(
      'Enter a valid price in rupees, like 24999 or 24999.50.',
    );
    expect(validatePurchaseForm(validValues({ price: '12,000' })).price).toBe(
      'Enter a valid price in rupees, like 24999 or 24999.50.',
    );
    expect(validatePurchaseForm(validValues({ price: '12abc' })).price).toBe(
      'Enter a valid price in rupees, like 24999 or 24999.50.',
    );
    expect(validatePurchaseForm(validValues({ price: '1000000000' })).price).toBe(
      'That price looks too large.',
    );
  });

  it('enforces optional field length limits', () => {
    const errors = validatePurchaseForm({
      ...validValues(),
      category: 'c'.repeat(61),
      brand: 'b'.repeat(81),
      shop: 's'.repeat(81),
      serialNumber: 'n'.repeat(101),
      supportContact: 'e'.repeat(121),
      notes: 'x'.repeat(1001),
    });

    expect(errors.category).toBe('Keep the category to 60 characters or fewer.');
    expect(errors.brand).toBe('Keep the brand to 80 characters or fewer.');
    expect(errors.shop).toBe('Keep the shop to 80 characters or fewer.');
    expect(errors.serialNumber).toBe('Keep the serial number to 100 characters or fewer.');
    expect(errors.supportContact).toBe('Keep the support contact to 120 characters or fewer.');
    expect(errors.notes).toBe('Keep the notes to 1000 characters or fewer.');
  });

  it('collects errors for every invalid field at once', () => {
    const errors = validatePurchaseForm(emptyPurchaseFormValues());
    expect(Object.keys(errors).sort()).toEqual([
      'itemName',
      'purchaseDate',
      'warrantyMonths',
    ]);
  });
});

describe('buildPurchaseFields', () => {
  it('trims text, parses numbers and rounds price to paise', () => {
    const bill = {
      name: 'bill.pdf',
      type: 'application/pdf',
      size: 10,
      blob: new Blob(['x']),
    };
    const fields = buildPurchaseFields(
      {
        itemName: '  Laptop  ',
        category: ' Electronics ',
        brand: ' Acme ',
        shop: ' Mega Mart ',
        purchaseDate: ' 2025-03-15 ',
        price: ' 1234.567 ',
        warrantyMonths: ' 24 ',
        serialNumber: ' SN-1 ',
        supportContact: ' care@acme.test ',
        notes: '  Keep the box.  ',
      },
      bill,
    );

    expect(fields).toEqual({
      itemName: 'Laptop',
      category: 'Electronics',
      brand: 'Acme',
      shop: 'Mega Mart',
      purchaseDate: '2025-03-15',
      price: 1234.57,
      warrantyMonths: 24,
      serialNumber: 'SN-1',
      supportContact: 'care@acme.test',
      notes: 'Keep the box.',
      bill,
    });
  });

  it('maps a blank price to null and no bill to null', () => {
    const fields = buildPurchaseFields(validValues({ price: '  ' }), null);
    expect(fields.price).toBeNull();
    expect(fields.bill).toBeNull();
  });
});
