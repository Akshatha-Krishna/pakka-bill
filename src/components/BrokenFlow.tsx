import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { useI18n } from '../i18n';
import {
  COMPLAINT_LANGUAGES,
  buildComplaintMessage,
  getBrokenSectionNumbers,
  getComplaintCoverage,
  validateFaultDate,
} from '../lib/complaints';
import { formatLongDate } from '../lib/display';
import type {
  ComplaintInput,
  ComplaintLanguage,
  Purchase,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';
import { MessageActions } from './MessageActions';

const MAX_FAULT_LENGTH = 1000;
const MAX_MESSAGE_LENGTH = 4000;

type BrokenFlowProps = {
  purchases: Purchase[];
  initialPurchaseId?: string;
  today: string;
  onSaveComplaint: (input: ComplaintInput) => Promise<void>;
  onNotify: (message: string) => void;
};

type FieldErrors = {
  item?: string;
  fault?: string;
  startedDate?: string;
  message?: string;
  form?: string;
};

function sortPickerPurchases(purchases: Purchase[]): Purchase[] {
  return [...purchases].sort((a, b) => {
    const byName = a.itemName.toLowerCase().localeCompare(b.itemName.toLowerCase());
    if (byName !== 0) {
      return byName;
    }
    return a.purchaseDate.localeCompare(b.purchaseDate);
  });
}

export function BrokenFlow({
  purchases,
  initialPurchaseId,
  today,
  onSaveComplaint,
  onNotify,
}: BrokenFlowProps) {
  const { language, t } = useI18n();
  const fixedItem = initialPurchaseId !== undefined;
  const pickerPurchases = useMemo(() => sortPickerPurchases(purchases), [purchases]);
  const [selectedId, setSelectedId] = useState(initialPurchaseId ?? '');
  const [fault, setFault] = useState('');
  const [startedDate, setStartedDate] = useState('');
  const [messageLanguage, setMessageLanguage] = useState<ComplaintLanguage>(
    language,
  );
  const [messageOverride, setMessageOverride] = useState<string | null>(null);
  const [pendingLanguage, setPendingLanguage] =
    useState<ComplaintLanguage | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const purchase = purchases.find((item) => item.id === selectedId) ?? null;

  const dateError = purchase
    ? startedDate === ''
      ? null
      : validateFaultDate(startedDate, purchase.purchaseDate, today, language)
    : null;

  const coverage = useMemo(
    () =>
      purchase
        ? getComplaintCoverage(purchase, startedDate, today, language)
        : null,
    [purchase, startedDate, today, language],
  );

  const template = useMemo(() => {
    if (!purchase) {
      return null;
    }
    if (fault.trim() === '') {
      return null;
    }
    if (validateFaultDate(startedDate, purchase.purchaseDate, today) !== null) {
      return null;
    }
    return buildComplaintMessage({
      purchase,
      fault,
      startedDate,
      language: messageLanguage,
      today,
    });
  }, [purchase, fault, startedDate, messageLanguage, today]);

  const effectiveMessage = messageOverride ?? template ?? '';
  const isEdited =
    messageOverride !== null && messageOverride !== template;

  const hasCoverage = Boolean(purchase && coverage);
  const sectionNumbers = getBrokenSectionNumbers(hasCoverage);

  function clearError(field: keyof FieldErrors) {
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

  function handleItemChange(id: string) {
    setSelectedId(id);
    setMessageOverride(null);
    setErrors({});
  }

  function handleFaultChange(value: string) {
    setFault(value);
    clearError('fault');
  }

  function handleDateChange(value: string) {
    setStartedDate(value);
    clearError('startedDate');
  }

  function handleMessageChange(value: string) {
    setMessageOverride(value === template ? null : value);
    clearError('message');
  }

  function requestLanguage(next: ComplaintLanguage) {
    if (next === messageLanguage) {
      return;
    }
    if (isEdited) {
      setPendingLanguage(next);
      return;
    }
    setMessageLanguage(next);
    setMessageOverride(null);
  }

  function confirmLanguageSwitch() {
    if (pendingLanguage === null) {
      return;
    }
    setMessageLanguage(pendingLanguage);
    setMessageOverride(null);
    setPendingLanguage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) {
      return;
    }

    const nextErrors: FieldErrors = {};
    if (!purchase) {
      nextErrors.item = t('broken.itemRequired');
    }
    if (fault.trim() === '') {
      nextErrors.fault = t('broken.faultRequired');
    } else if (fault.trim().length > MAX_FAULT_LENGTH) {
      nextErrors.fault = t('broken.faultMax', { max: MAX_FAULT_LENGTH });
    }
    const nextDateError = purchase
      ? validateFaultDate(startedDate, purchase.purchaseDate, today, language)
      : t('broken.chooseItemFirst');
    if (nextDateError) {
      nextErrors.startedDate = nextDateError;
    }
    const messageText = effectiveMessage.trim();
    if (purchase && messageText === '') {
      nextErrors.message = t('broken.messageRequired');
    }

    const firstInvalid = (
      ['item', 'fault', 'startedDate', 'message'] as const
    ).find((field) => nextErrors[field]);
    if (firstInvalid) {
      setErrors(nextErrors);
      const targetId =
        firstInvalid === 'item'
          ? 'complaint-item'
          : firstInvalid === 'fault'
            ? 'fault'
            : firstInvalid === 'startedDate'
              ? 'startedDate'
              : 'complaint-message';
      window.setTimeout(() => document.getElementById(targetId)?.focus(), 0);
      return;
    }

    if (!purchase) {
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSaveComplaint({
        purchaseId: purchase.id,
        fault: fault.trim(),
        startedDate: startedDate.trim(),
        message: messageText,
        language: messageLanguage,
        status: 'open',
      });
    } catch (error) {
      setSaving(false);
      setErrors({
        form:
          error instanceof Error && error.message.trim() !== ''
            ? error.message
            : t('broken.saveErrorFallback'),
      });
      window.setTimeout(() => document.getElementById('complaint-form-error')?.focus(), 0);
    }
  }

  const cancelHref = purchase
    ? `#/purchase/${encodeURIComponent(purchase.id)}`
    : '#/';

  const pickerLabel =
    pendingLanguage === null
      ? ''
      : pendingLanguage === 'hi'
        ? 'हिंदी'
        : 'English';

  if (purchases.length === 0 && !fixedItem) {
    return (
      <div className="form-page broken-page">
        <header className="page-heading">
          <p className="eyebrow">{t('broken.eyebrow')}</p>
          <h1 id="broken-title">{t('broken.title')}</h1>
          <p>{t('broken.emptyLede')}</p>
        </header>
        <div className="empty-ledger">
          <div className="empty-ledger__art empty-ledger__art--small" aria-hidden="true">
            <Icon name="alert-triangle" size={30} />
          </div>
          <h3>{t('broken.emptyTitle')}</h3>
          <p>{t('broken.emptyBody')}</p>
          <a className="btn btn--primary" href="#/new">
            <Icon name="plus" size={18} />
            {t('app.addPurchase')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="form-page broken-page">
      <header className="page-heading">
        <p className="eyebrow">{t('broken.eyebrow')}</p>
        <h1 id="broken-title">{t('broken.titleAlt')}</h1>
        <p>{t('broken.lede')}</p>
      </header>

      <form
        className="purchase-form"
        noValidate
        onSubmit={handleSubmit}
        aria-labelledby="broken-title"
      >
        <div className="paper-form">
          {errors.form && (
            <div
              id="complaint-form-error"
              className="form-banner"
              role="alert"
              tabIndex={-1}
            >
              <Icon name="alert-circle" size={20} />
              <div>
                <strong>{t('broken.saveErrorTitle')}</strong>
                <p>{errors.form}</p>
              </div>
            </div>
          )}

          <section className="form-section" aria-labelledby="section-fault">
            <div className="form-section__head">
              <span className="section-index" aria-hidden="true">
                {sectionNumbers.fault}
              </span>
              <div>
                <h2 id="section-fault">{t('broken.sectionFault')}</h2>
                <p>{t('broken.sectionFaultSub')}</p>
              </div>
            </div>

            <div className="field-grid">
              {fixedItem && purchase ? (
                <div className="field field--full">
                  <span className="field__label">{t('broken.item')}</span>
                  <div className="broken-item">
                    <div className="broken-item__copy">
                      <strong>{purchase.itemName}</strong>
                      <span>
                        {t('broken.bought', {
                          date: formatLongDate(purchase.purchaseDate, language),
                        })}
                        {purchase.shop ? ` · ${purchase.shop}` : ''}
                      </span>
                    </div>
                    <a className="btn btn--ghost btn--small" href="#/broken">
                      {t('broken.changeItem')}
                    </a>
                  </div>
                  {errors.item && (
                    <p className="field__error" role="alert">
                      <Icon name="alert-circle" size={15} />
                      <span>{errors.item}</span>
                    </p>
                  )}
                </div>
              ) : (
                <div className="field field--full">
                  <label htmlFor="complaint-item" className="field__label">
                    {t('broken.item')}
                    <span className="field__required" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <select
                    id="complaint-item"
                    name="complaint-item"
                    className="input"
                    value={selectedId}
                    onChange={(event) => handleItemChange(event.target.value)}
                    aria-required="true"
                    aria-invalid={Boolean(errors.item) || undefined}
                    aria-describedby={errors.item ? 'complaint-item-error' : undefined}
                  >
                    <option value="">{t('broken.chooseItem')}</option>
                    {pickerPurchases.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.itemName}
                        {item.brand ? ` · ${item.brand}` : ''}
                      </option>
                    ))}
                  </select>
                  {errors.item && (
                    <p id="complaint-item-error" className="field__error" role="alert">
                      <Icon name="alert-circle" size={15} />
                      <span>{errors.item}</span>
                    </p>
                  )}
                </div>
              )}

              <div className="field field--full">
                <div className="field__label-row">
                  <label htmlFor="fault" className="field__label">
                    {t('broken.whatWrong')}
                    <span className="field__required" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <span className="field__aside" aria-hidden="true">
                    {fault.length}/{MAX_FAULT_LENGTH}
                  </span>
                </div>
                <textarea
                  id="fault"
                  name="fault"
                  className="input input--textarea"
                  rows={4}
                  value={fault}
                  onChange={(event) => handleFaultChange(event.target.value)}
                  maxLength={MAX_FAULT_LENGTH}
                  placeholder={t('broken.faultPlaceholder')}
                  aria-required="true"
                  aria-invalid={Boolean(errors.fault) || undefined}
                  aria-describedby={errors.fault ? 'fault-error' : undefined}
                />
                {errors.fault && (
                  <p id="fault-error" className="field__error" role="alert">
                    <Icon name="alert-circle" size={15} />
                    <span>{errors.fault}</span>
                  </p>
                )}
              </div>

              <div className="field field--full">
                <label htmlFor="startedDate" className="field__label">
                  {t('broken.whenStarted')}
                  <span className="field__required" aria-hidden="true">
                    *
                  </span>
                </label>
                <input
                  id="startedDate"
                  name="startedDate"
                  className="input input--date"
                  type="date"
                  value={startedDate}
                  onChange={(event) => handleDateChange(event.target.value)}
                  min={purchase?.purchaseDate}
                  max={today}
                  aria-required="true"
                  aria-invalid={
                    Boolean(errors.startedDate || dateError) || undefined
                  }
                  aria-describedby={
                    errors.startedDate || dateError ? 'startedDate-error' : undefined
                  }
                />
                {(errors.startedDate || dateError) && (
                  <p id="startedDate-error" className="field__error" role="alert">
                    <Icon name="alert-circle" size={15} />
                    <span>{errors.startedDate ?? dateError}</span>
                  </p>
                )}
                {purchase && !dateError && startedDate === '' && !errors.startedDate && (
                  <p className="field__hint">
                    {t('broken.dateHint', {
                      date: formatLongDate(purchase.purchaseDate, language),
                    })}
                  </p>
                )}
              </div>
            </div>
          </section>

          {purchase && coverage && (
            <section className="form-section" aria-labelledby="section-coverage">
              <div className="form-section__head">
                <span className="section-index" aria-hidden="true">
                  {sectionNumbers.coverage}
                </span>
                <div>
                  <h2 id="section-coverage">{t('broken.sectionCoverage')}</h2>
                  <p>{t('broken.sectionCoverageSub')}</p>
                </div>
              </div>

              <div
                className={`coverage-card coverage-card--${
                  coverage.coveredToday ? coverage.warranty.status : 'expired'
                }`}
                aria-live="polite"
              >
                <div className="coverage-card__head">
                  <span
                    className={`status-pill status-pill--${
                      coverage.coveredToday
                        ? coverage.warranty.status
                        : 'expired'
                    }`}
                  >
                    <span className="status-pill__dot" aria-hidden="true" />
                    {coverage.coveredToday
                      ? t('broken.coveredToday')
                      : t('broken.notCoveredToday')}
                  </span>
                  {coverage.coveredToday && coverage.warranty.status === 'ending-soon' && (
                    <span className="coverage-card__note">
                      {t('broken.endingSoonNote')}
                    </span>
                  )}
                </div>

                <dl className="coverage-card__stats">
                  <div>
                    <dt>
                      {coverage.coveredToday
                        ? t('status.coveredThrough')
                        : t('status.warrantyEnded')}
                    </dt>
                    <dd>
                      {formatLongDate(coverage.warranty.warrantyEnd, language)}
                    </dd>
                  </div>
                  <div>
                    <dt>{t('broken.daysLeft')}</dt>
                    <dd>
                      {coverage.coveredToday ? Math.max(0, coverage.daysLeft) : 0}
                      <span className="coverage-card__sub">
                        {coverage.warranty.detailLabel}
                      </span>
                    </dd>
                  </div>
                </dl>

                {coverage.startedWhileCoveredNowExpired &&
                  startedDate !== '' &&
                  dateError === null && (
                  <p className="coverage-card__notice">
                    <Icon name="info" size={16} />
                    <span>
                      {t('broken.startedWhileCovered', {
                        start: formatLongDate(startedDate, language),
                        end: formatLongDate(
                          coverage.warranty.warrantyEnd,
                          language,
                        ),
                      })}
                    </span>
                  </p>
                )}
              </div>
            </section>
          )}

          <section className="form-section" aria-labelledby="section-message">
            <div className="form-section__head">
              <span className="section-index" aria-hidden="true">
                {sectionNumbers.message}
              </span>
              <div>
                <h2 id="section-message">{t('broken.sectionMessage')}</h2>
                <p>{t('broken.sectionMessageSub')}</p>
              </div>
            </div>

            <div
              className="language-switch"
              role="group"
              aria-label={t('broken.messageLanguage')}
            >
              {COMPLAINT_LANGUAGES.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  className={`language-switch__button ${
                    messageLanguage === option.code ? 'is-active' : ''
                  }`.trim()}
                  aria-pressed={messageLanguage === option.code}
                  onClick={() => requestLanguage(option.code)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="field field--full">
              <div className="field__label-row">
                <label htmlFor="complaint-message" className="field__label">
                  {t('broken.messageLabel')}
                  <span className="field__required" aria-hidden="true">
                    *
                  </span>
                </label>
                <span className="field__aside" aria-hidden="true">
                  {effectiveMessage.length}/{MAX_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                id="complaint-message"
                name="complaint-message"
                className="input input--textarea complaint-message-input"
                rows={12}
                value={effectiveMessage}
                onChange={(event) => handleMessageChange(event.target.value)}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={!purchase || (template === null && messageOverride === null)}
                placeholder={
                  purchase
                    ? t('broken.messagePlaceholder')
                    : t('broken.messagePlaceholderNoItem')
                }
                aria-invalid={Boolean(errors.message) || undefined}
                aria-describedby={
                  errors.message
                    ? 'complaint-message-error'
                    : 'complaint-message-hint'
                }
              />
              <p id="complaint-message-hint" className="field__hint">
                {isEdited
                  ? t('broken.messageEditedHint')
                  : t('broken.messageAutoHint')}
              </p>
              {errors.message && (
                <p id="complaint-message-error" className="field__error" role="alert">
                  <Icon name="alert-circle" size={15} />
                  <span>{errors.message}</span>
                </p>
              )}
            </div>

            {purchase && effectiveMessage.trim() !== '' && (
              <MessageActions
                message={effectiveMessage}
                itemName={purchase.itemName}
                supportContact={purchase.supportContact}
                language={messageLanguage}
                onNotify={onNotify}
              />
            )}
          </section>

          <div className="form-actions">
            <a href={cancelHref} className="btn btn--ghost">
              {t('broken.cancel')}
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
                  {t('broken.saving')}
                </>
              ) : (
                <>
                  <Icon name="check" size={18} />
                  {t('broken.save')}
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={pendingLanguage !== null}
        busy={false}
        error={null}
        icon="refresh"
        title={t('broken.replaceTitle')}
        description={t('broken.replaceDesc', { language: pickerLabel })}
        cancelLabel={t('broken.keepEdits')}
        confirmLabel={t('broken.switchTo', { language: pickerLabel })}
        onCancel={() => setPendingLanguage(null)}
        onConfirm={confirmLanguageSwitch}
      />
    </div>
  );
}
