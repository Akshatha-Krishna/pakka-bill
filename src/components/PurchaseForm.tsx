import { useMemo, useRef, useState } from 'react';
import type { DragEvent, FormEvent, ReactNode } from 'react';
import { formatLongDate } from '../lib/display';
import { formatBytes } from '../lib/format';
import { BILL_ACCEPT_ATTR, toBillFile, validateBillFile } from '../lib/media';
import {
  FIELD_LIMITS,
  MAX_WARRANTY_MONTHS,
  buildPurchaseFields,
  emptyPurchaseFormValues,
  validatePurchaseForm,
  type PurchaseFormErrors,
  type PurchaseFormField,
  type PurchaseFormValues,
} from '../lib/validation';
import { getWarrantyInfo, isValidIsoDate } from '../lib/warranty';
import type { BillFile, Purchase, PurchaseFields } from '../types';
import { BillThumb, billTypeLabel } from './BillFileView';
import { Icon } from './Icon';

const QUICK_MONTHS = [3, 6, 12, 24] as const;

const CATEGORY_SUGGESTIONS = [
  'Electronics',
  'Mobile & Tablet',
  'Appliance',
  'Kitchen',
  'Furniture',
  'Fashion',
  'Vehicle',
  'Fitness',
  'Other',
];

const FIELD_ORDER: PurchaseFormField[] = [
  'itemName',
  'category',
  'brand',
  'shop',
  'purchaseDate',
  'price',
  'warrantyMonths',
  'serialNumber',
  'supportContact',
  'notes',
  'bill',
];

type PurchaseFormProps = {
  mode: 'create' | 'edit';
  initial?: Purchase;
  today: string;
  cancelHref: string;
  onSave: (fields: PurchaseFields) => Promise<void>;
};

function toFormValues(purchase?: Purchase): PurchaseFormValues {
  if (!purchase) {
    return emptyPurchaseFormValues();
  }
  return {
    itemName: purchase.itemName,
    category: purchase.category,
    brand: purchase.brand,
    shop: purchase.shop,
    purchaseDate: purchase.purchaseDate,
    price: purchase.price === null ? '' : String(purchase.price),
    warrantyMonths: String(purchase.warrantyMonths),
    serialNumber: purchase.serialNumber,
    supportContact: purchase.supportContact,
    notes: purchase.notes,
  };
}

type FieldProps = {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  labelAside?: ReactNode;
  children: ReactNode;
};

function Field({
  id,
  label,
  required = false,
  error,
  hint,
  className = '',
  labelAside,
  children,
}: FieldProps) {
  return (
    <div className={`field ${className}`.trim()}>
      <div className="field__label-row">
        <label htmlFor={id} className="field__label">
          {label}
          {required && (
            <span className="field__required" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {labelAside}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="field__hint">
          {hint}
        </p>
      )}
      {children}
      {error && (
        <p id={`${id}-error`} className="field__error" role="alert">
          <Icon name="alert-circle" size={15} />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}

export function PurchaseForm({
  mode,
  initial,
  today,
  cancelHref,
  onSave,
}: PurchaseFormProps) {
  const [values, setValues] = useState<PurchaseFormValues>(() =>
    toFormValues(initial),
  );
  const [bill, setBill] = useState<BillFile | null>(initial?.bill ?? null);
  const [billError, setBillError] = useState<string | null>(null);
  const [errors, setErrors] = useState<PurchaseFormErrors>({});
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isEdit = mode === 'edit';

  const preview = useMemo(() => {
    const purchaseDate = values.purchaseDate.trim();
    const monthsText = values.warrantyMonths.trim();
    if (!isValidIsoDate(purchaseDate) || !/^\d+$/.test(monthsText)) {
      return null;
    }
    const months = Number(monthsText);
    if (months < 1 || months > MAX_WARRANTY_MONTHS) {
      return null;
    }
    try {
      return getWarrantyInfo(purchaseDate, months, today);
    } catch {
      return null;
    }
  }, [values.purchaseDate, values.warrantyMonths, today]);

  function clearError(field: PurchaseFormField) {
    setErrors((previous) => {
      if (!previous[field] && !previous.form) {
        return previous;
      }
      const next = { ...previous };
      delete next[field];
      delete next.form;
      return next;
    });
  }

  function updateValue<K extends keyof PurchaseFormValues>(
    field: K,
    value: PurchaseFormValues[K],
  ) {
    setValues((previous) => ({ ...previous, [field]: value }));
    clearError(field);
  }

  function acceptFile(file: File | null | undefined) {
    if (!file) {
      return;
    }
    const message = validateBillFile(file);
    if (message) {
      setBillError(message);
      return;
    }
    try {
      const nextBill = toBillFile(file);
      setBill(nextBill);
      setBillError(null);
      clearError('bill');
    } catch (error) {
      setBillError(
        error instanceof Error
          ? error.message
          : 'That file could not be attached. Please choose another one.',
      );
    }
  }

  function removeBill() {
    setBill(null);
    setBillError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    clearError('bill');
  }

  function handleFileInput(event: FormEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0] ?? null;
    input.value = '';
    acceptFile(file);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!saving) {
      event.dataTransfer.dropEffect = 'copy';
      setDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
      setDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (!saving) {
      acceptFile(event.dataTransfer.files?.[0]);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) {
      return;
    }

    const nextErrors = validatePurchaseForm(values);
    if (billError && !bill) {
      nextErrors.bill = billError;
    }

    const firstInvalid = FIELD_ORDER.find((field) => nextErrors[field]);
    if (firstInvalid) {
      setErrors(nextErrors);
      const targetId = firstInvalid === 'bill' ? 'bill-upload' : firstInvalid;
      window.setTimeout(() => document.getElementById(targetId)?.focus(), 0);
      return;
    }

    setErrors({});
    setSaving(true);

    try {
      await onSave(buildPurchaseFields(values, bill));
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim() !== ''
          ? error.message
          : 'Something went wrong while saving. Please try again.';
      setErrors({ form: message });
      setSaving(false);
      window.setTimeout(() => document.getElementById('form-error')?.focus(), 0);
    }
  }

  const billDescription = billError
    ? 'bill-error'
    : bill
      ? undefined
      : 'bill-hint';

  return (
    <div className="form-page">
      <header className="page-heading">
        <p className="eyebrow">{isEdit ? 'Edit entry' : 'New entry'}</p>
        <h1 id="form-title">
          {isEdit ? 'Edit this purchase' : 'Add a purchase'}
        </h1>
        <p>
          {isEdit
            ? 'Update the details or swap out the bill. Everything stays on this device.'
            : 'Only the item name, purchase date and warranty length are required. Add the rest when you have it handy.'}
        </p>
      </header>

      <form
        className="purchase-form"
        noValidate
        onSubmit={handleSubmit}
        aria-labelledby="form-title"
      >
        <div className="paper-form">
          {errors.form && (
            <div
              id="form-error"
              className="form-banner"
              role="alert"
              tabIndex={-1}
            >
              <Icon name="alert-circle" size={20} />
              <div>
                <strong>We couldn&rsquo;t save this purchase.</strong>
                <p>{errors.form}</p>
              </div>
            </div>
          )}

          <section className="form-section" aria-labelledby="section-purchase">
            <div className="form-section__head">
              <span className="section-index" aria-hidden="true">
                01
              </span>
              <div>
                <h2 id="section-purchase">The purchase</h2>
                <p>What did you buy, and where did you buy it?</p>
              </div>
            </div>

            <div className="field-grid">
              <Field
                id="itemName"
                label="Item name"
                required
                error={errors.itemName}
                className="field--full"
              >
                <input
                  id="itemName"
                  name="itemName"
                  className="input"
                  type="text"
                  value={values.itemName}
                  onChange={(event) => updateValue('itemName', event.target.value)}
                  maxLength={FIELD_LIMITS.itemName}
                  placeholder="e.g. Sony WH-1000XM5 headphones"
                  autoComplete="off"
                  aria-required="true"
                  aria-invalid={Boolean(errors.itemName) || undefined}
                  aria-describedby={errors.itemName ? 'itemName-error' : undefined}
                />
              </Field>

              <Field
                id="category"
                label="Category"
                error={errors.category}
              >
                <input
                  id="category"
                  name="category"
                  className="input"
                  type="text"
                  list="category-options"
                  value={values.category}
                  onChange={(event) => updateValue('category', event.target.value)}
                  maxLength={FIELD_LIMITS.category}
                  placeholder="e.g. Electronics"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.category) || undefined}
                  aria-describedby={errors.category ? 'category-error' : undefined}
                />
                <datalist id="category-options">
                  {CATEGORY_SUGGESTIONS.map((category) => (
                    <option key={category} value={category} />
                  ))}
                </datalist>
              </Field>

              <Field id="brand" label="Brand" error={errors.brand}>
                <input
                  id="brand"
                  name="brand"
                  className="input"
                  type="text"
                  value={values.brand}
                  onChange={(event) => updateValue('brand', event.target.value)}
                  maxLength={FIELD_LIMITS.brand}
                  placeholder="e.g. Sony"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.brand) || undefined}
                  aria-describedby={errors.brand ? 'brand-error' : undefined}
                />
              </Field>

              <Field id="shop" label="Shop" error={errors.shop}>
                <input
                  id="shop"
                  name="shop"
                  className="input"
                  type="text"
                  value={values.shop}
                  onChange={(event) => updateValue('shop', event.target.value)}
                  maxLength={FIELD_LIMITS.shop}
                  placeholder="e.g. Croma, Bengaluru"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.shop) || undefined}
                  aria-describedby={errors.shop ? 'shop-error' : undefined}
                />
              </Field>

              <Field
                id="purchaseDate"
                label="Purchase date"
                required
                error={errors.purchaseDate}
              >
                <input
                  id="purchaseDate"
                  name="purchaseDate"
                  className="input input--date"
                  type="date"
                  value={values.purchaseDate}
                  onChange={(event) =>
                    updateValue('purchaseDate', event.target.value)
                  }
                  aria-required="true"
                  aria-invalid={Boolean(errors.purchaseDate) || undefined}
                  aria-describedby={
                    errors.purchaseDate ? 'purchaseDate-error' : undefined
                  }
                />
              </Field>

              <Field id="price" label="Price (₹)" error={errors.price}>
                <div
                  className={`input-affix ${errors.price ? 'has-error' : ''}`.trim()}
                >
                  <span className="input-affix__prefix" aria-hidden="true">
                    ₹
                  </span>
                  <input
                    id="price"
                    name="price"
                    className="input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={values.price}
                    onChange={(event) => updateValue('price', event.target.value)}
                    placeholder="0"
                    aria-invalid={Boolean(errors.price) || undefined}
                    aria-describedby={errors.price ? 'price-error' : undefined}
                  />
                </div>
              </Field>
            </div>
          </section>

          <section className="form-section" aria-labelledby="section-warranty">
            <div className="form-section__head">
              <span className="section-index" aria-hidden="true">
                02
              </span>
              <div>
                <h2 id="section-warranty">The warranty</h2>
                <p>
                  We add calendar months to the purchase date and clamp to the
                  last day of shorter months.
                </p>
              </div>
            </div>

            <div className="field-grid">
              <Field
                id="warrantyMonths"
                label="Warranty length (months)"
                required
                error={errors.warrantyMonths}
                className="field--full"
              >
                <div className="warranty-control">
                  <input
                    id="warrantyMonths"
                    name="warrantyMonths"
                    className="input warranty-control__input"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max={MAX_WARRANTY_MONTHS}
                    step="1"
                    value={values.warrantyMonths}
                    onChange={(event) =>
                      updateValue('warrantyMonths', event.target.value)
                    }
                    placeholder="12"
                    aria-required="true"
                    aria-invalid={Boolean(errors.warrantyMonths) || undefined}
                    aria-describedby={
                      errors.warrantyMonths
                        ? 'warrantyMonths-error'
                        : undefined
                    }
                  />
                  <div
                    className="quick-chips"
                    role="group"
                    aria-label="Quick warranty lengths"
                  >
                    {QUICK_MONTHS.map((months) => (
                      <button
                        key={months}
                        type="button"
                        className={`quick-chip ${
                          values.warrantyMonths === String(months)
                            ? 'is-active'
                            : ''
                        }`.trim()}
                        aria-pressed={values.warrantyMonths === String(months)}
                        onClick={() =>
                          updateValue('warrantyMonths', String(months))
                        }
                      >
                        {months} mo
                      </button>
                    ))}
                  </div>
                </div>
              </Field>

              <div className="field--full">
                <div
                  className={`end-preview ${preview ? '' : 'is-empty'}`.trim()}
                  aria-live="polite"
                >
                  <span className="end-preview__icon" aria-hidden="true">
                    <Icon name="calendar" size={22} />
                  </span>
                  {preview ? (
                    <div className="end-preview__body">
                      <div>
                        <span className="micro-label">
                          {preview.status === 'expired'
                            ? 'Warranty ended'
                            : 'Covered through'}
                        </span>
                        <strong>{formatLongDate(preview.warrantyEnd)}</strong>
                      </div>
                      <span
                        className={`end-preview__badge is-${preview.status}`}
                      >
                        {preview.statusLabel} &middot; {preview.detailLabel}
                      </span>
                    </div>
                  ) : (
                    <p>
                      Pick a purchase date and warranty length to see when cover
                      ends.
                    </p>
                  )}
                </div>
              </div>

              <Field
                id="serialNumber"
                label="Serial number"
                error={errors.serialNumber}
              >
                <input
                  id="serialNumber"
                  name="serialNumber"
                  className="input input--mono"
                  type="text"
                  value={values.serialNumber}
                  onChange={(event) =>
                    updateValue('serialNumber', event.target.value)
                  }
                  maxLength={FIELD_LIMITS.serialNumber}
                  placeholder="e.g. SN-4821-A7"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  aria-invalid={Boolean(errors.serialNumber) || undefined}
                  aria-describedby={
                    errors.serialNumber ? 'serialNumber-error' : undefined
                  }
                />
              </Field>

              <Field
                id="supportContact"
                label="Support phone or email"
                error={errors.supportContact}
              >
                <input
                  id="supportContact"
                  name="supportContact"
                  className="input"
                  type="text"
                  value={values.supportContact}
                  onChange={(event) =>
                    updateValue('supportContact', event.target.value)
                  }
                  maxLength={FIELD_LIMITS.supportContact}
                  placeholder="e.g. 1800 123 4567 or care@brand.in"
                  autoComplete="off"
                  aria-invalid={Boolean(errors.supportContact) || undefined}
                  aria-describedby={
                    errors.supportContact ? 'supportContact-error' : undefined
                  }
                />
              </Field>

              <Field
                id="notes"
                label="Notes"
                error={errors.notes}
                className="field--full"
                labelAside={
                  <span className="field__aside" aria-hidden="true">
                    {values.notes.length}/{FIELD_LIMITS.notes}
                  </span>
                }
              >
                <textarea
                  id="notes"
                  name="notes"
                  className="input input--textarea"
                  rows={4}
                  value={values.notes}
                  onChange={(event) => updateValue('notes', event.target.value)}
                  maxLength={FIELD_LIMITS.notes}
                  placeholder="Return window, replacement details, repair history…"
                  aria-invalid={Boolean(errors.notes) || undefined}
                  aria-describedby={errors.notes ? 'notes-error' : undefined}
                />
              </Field>
            </div>
          </section>

          <section className="form-section" aria-labelledby="section-bill">
            <div className="form-section__head">
              <span className="section-index" aria-hidden="true">
                03
              </span>
              <div>
                <h2 id="section-bill">The bill</h2>
                <p>
                  Keep the proof with the purchase. The file is saved only in
                  this browser.
                </p>
              </div>
            </div>

            <div
              className={`upload ${dragging ? 'is-dragging' : ''} ${
                billError ? 'has-error' : ''
              }`.trim()}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              <input
                ref={fileInputRef}
                id="bill-upload"
                name="bill"
                className="sr-only"
                type="file"
                accept={BILL_ACCEPT_ATTR}
                onChange={handleFileInput}
                aria-describedby={billDescription}
              />

              {bill ? (
                <div className="bill-attached">
                  <BillThumb bill={bill} />
                  <div className="bill-attached__info">
                    <strong title={bill.name}>{bill.name}</strong>
                    <span>
                      {billTypeLabel(bill.type)} &middot; {formatBytes(bill.size)}
                    </span>
                  </div>
                  <div className="bill-attached__actions">
                    <label
                      htmlFor="bill-upload"
                      className="btn btn--ghost btn--small"
                    >
                      <Icon name="upload" size={15} />
                      Replace
                    </label>
                    <button
                      type="button"
                      className="btn btn--ghost btn--small btn--danger-text"
                      onClick={removeBill}
                    >
                      <Icon name="trash" size={15} />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label htmlFor="bill-upload" className="upload__prompt">
                  <span className="upload__icon" aria-hidden="true">
                    <Icon name="camera" size={25} />
                  </span>
                  <span className="upload__copy">
                    <strong>
                      Drop a bill here, or{' '}
                      <span className="upload__browse">browse files</span>
                    </strong>
                    <span id="bill-hint">
                      JPG, PNG, WebP, GIF, HEIC or PDF &middot; up to 12 MB
                    </span>
                  </span>
                </label>
              )}
            </div>

            {billError && (
              <p id="bill-error" className="field__error" role="alert">
                <Icon name="alert-circle" size={15} />
                <span>{billError}</span>
              </p>
            )}
          </section>

          <div className="form-actions">
            <a href={cancelHref} className="btn btn--ghost">
              Cancel
            </a>
            <button
              type="submit"
              className="btn btn--primary"
              disabled={saving}
              aria-busy={saving}
            >
              {saving ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Saving…
                </>
              ) : (
                <>
                  <Icon name={isEdit ? 'check' : 'plus'} size={18} />
                  {isEdit ? 'Save changes' : 'Save purchase'}
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
