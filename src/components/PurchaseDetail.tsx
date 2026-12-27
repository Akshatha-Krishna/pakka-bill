import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { useI18n } from '../i18n';
import { formatLongDate } from '../lib/display';
import { formatINR, formatMonthCount, getInitials } from '../lib/format';
import {
  buildWarrantyIcs,
  getReminderDate,
  getReminderIcsFileName,
} from '../lib/ics';
import { getWarrantyProgress } from '../lib/timeline';
import { getWarrantyInfo } from '../lib/warranty';
import type {
  Complaint,
  ComplaintStatus,
  Purchase,
} from '../types';
import { BillPreview } from './BillFileView';
import { ComplaintHistory } from './ComplaintHistory';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';

type PurchaseDetailProps = {
  purchase: Purchase;
  complaints: Complaint[];
  today: string;
  onDelete: (id: string) => Promise<void>;
  onUpdateComplaintStatus: (
    id: string,
    status: ComplaintStatus,
  ) => Promise<void>;
  onDeleteComplaint: (id: string) => Promise<void>;
  onNotify: (message: string) => void;
};

function getSupportHref(contact: string): string | null {
  const trimmed = contact.trim();
  if (trimmed === '') {
    return null;
  }
  if (trimmed.includes('@')) {
    return `mailto:${trimmed}`;
  }
  const dialable = trimmed.replace(/[^\d+]/g, '');
  if (dialable.replace(/\D/g, '').length >= 7) {
    return `tel:${dialable}`;
  }
  return null;
}

type DetailItem = {
  label: string;
  value: ReactNode;
  full?: boolean;
};

export function PurchaseDetail({
  purchase,
  complaints,
  today,
  onDelete,
  onUpdateComplaintStatus,
  onDeleteComplaint,
  onNotify,
}: PurchaseDetailProps) {
  const { language, t } = useI18n();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const warranty = useMemo(
    () =>
      getWarrantyInfo(
        purchase.purchaseDate,
        purchase.warrantyMonths,
        today,
        language,
      ),
    [purchase.purchaseDate, purchase.warrantyMonths, today, language],
  );
  const progress = getWarrantyProgress(
    purchase.purchaseDate,
    warranty.warrantyEnd,
    today,
  );
  const editHref = `#/edit/${encodeURIComponent(purchase.id)}`;
  const brokenHref = `#/broken/${encodeURIComponent(purchase.id)}`;
  const kicker =
    [purchase.category, purchase.brand].filter(Boolean).join(' · ') ||
    t('detail.kickerFallback');
  const endLabel =
    warranty.status === 'expired'
      ? t('status.warrantyEnded')
      : t('status.coveredThrough');
  const supportHref = getSupportHref(purchase.supportContact);
  const timelineStyle = { '--progress': `${progress}%` } as CSSProperties;

  const details: DetailItem[] = [
    {
      label: t('detail.purchaseDate'),
      value: formatLongDate(purchase.purchaseDate, language),
    },
  ];
  if (purchase.price !== null) {
    details.push({ label: t('detail.price'), value: formatINR(purchase.price) });
  }
  if (purchase.category) {
    details.push({ label: t('detail.category'), value: purchase.category });
  }
  if (purchase.brand) {
    details.push({ label: t('detail.brand'), value: purchase.brand });
  }
  if (purchase.shop) {
    details.push({ label: t('detail.shop'), value: purchase.shop });
  }
  details.push({
    label: t('detail.warrantyLength'),
    value: formatMonthCount(purchase.warrantyMonths, language),
  });
  if (purchase.serialNumber) {
    details.push({
      label: t('detail.serialNumber'),
      value: <span className="mono-value">{purchase.serialNumber}</span>,
    });
  }
  if (purchase.supportContact) {
    details.push({
      label: t('detail.supportContact'),
      value: supportHref ? (
        <a className="detail-link" href={supportHref}>
          {purchase.supportContact}
        </a>
      ) : (
        purchase.supportContact
      ),
    });
  }
  if (purchase.notes) {
    details.push({
      label: t('detail.notes'),
      value: <span className="detail-notes">{purchase.notes}</span>,
      full: true,
    });
  }

  async function handleConfirmDelete() {
    if (deleting) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(purchase.id);
    } catch (error) {
      setDeleting(false);
      setDeleteError(
        error instanceof Error && error.message.trim() !== ''
          ? error.message
          : t('detail.deleteError'),
      );
    }
  }

  function openDeleteDialog() {
    setDeleteError(null);
    setConfirmOpen(true);
  }

  function closeDeleteDialog() {
    if (!deleting) {
      setConfirmOpen(false);
    }
  }

  function handleDownloadReminder() {
    const reminderDate = getReminderDate(warranty.warrantyEnd, today);
    if (reminderDate === null) {
      return;
    }
    const ics = buildWarrantyIcs({
      purchaseId: purchase.id,
      itemName: purchase.itemName,
      warrantyEnd: warranty.warrantyEnd,
      today,
      language,
    });
    if (ics === null) {
      return;
    }
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = getReminderIcsFileName(purchase.id, reminderDate);
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div className="detail-page">
      <div className="detail-topline">
        <p className="eyebrow">{t('detail.record')}</p>
        <div className="detail-topline__actions">
          <a href={brokenHref} className="btn btn--ghost btn--small">
            <Icon name="alert-triangle" size={16} />
            {t('detail.somethingBroke')}
          </a>
          <a href={editHref} className="btn btn--ghost btn--small">
            <Icon name="pencil" size={16} />
            {t('detail.edit')}
          </a>
        </div>
      </div>

      <article className="detail-hero" aria-labelledby="detail-title">
        <div className="detail-hero__top">
          <p className="detail-hero__kicker">
            {purchase.isSample && (
              <span className="sample-badge">{t('sample.badge')}</span>
            )}
            {kicker}
          </p>
          <div
            className={`status-seal status-seal--${warranty.status}`}
            aria-hidden="true"
          >
            <span>{warranty.statusLabel}</span>
          </div>
        </div>

        <div className="detail-hero__title">
          <span className="monogram monogram--lg" aria-hidden="true">
            {getInitials(purchase.itemName)}
          </span>
          <div>
            <h1 id="detail-title">{purchase.itemName}</h1>
            <p className="detail-hero__sub">
              {purchase.shop
                ? t('detail.boughtAtPrefix', { shop: purchase.shop })
                : t('detail.boughtOnPrefix')}
              <time dateTime={purchase.purchaseDate}>
                {formatLongDate(purchase.purchaseDate, language)}
              </time>
              {t('detail.boughtSuffix')}
            </p>
          </div>
        </div>

        <div className={`warranty-band warranty-band--${warranty.status}`}>
          <div className="warranty-band__status">
            <span className={`status-pill status-pill--${warranty.status}`}>
              <span className="status-pill__dot" aria-hidden="true" />
              {warranty.statusLabel}
            </span>
            <strong>{warranty.detailLabel}</strong>
          </div>
          <div className="warranty-band__end">
            <span className="micro-label">{endLabel}</span>
            <strong>{formatLongDate(warranty.warrantyEnd, language)}</strong>
          </div>
        </div>

        {warranty.status !== 'expired' && (
          <div className="detail-reminder-row">
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={handleDownloadReminder}
              aria-label={t('detail.reminderAria', { name: purchase.itemName })}
            >
              <Icon name="calendar" size={16} />
              {t('detail.addReminder')}
            </button>
          </div>
        )}

        <div className="detail-timeline">
          <div className="detail-timeline__labels">
            <span>
              <span className="micro-label">{t('status.bought')}</span>
              <strong>{formatLongDate(purchase.purchaseDate, language)}</strong>
            </span>
            <span className="detail-timeline__end">
              <span className="micro-label">{endLabel}</span>
              <strong>{formatLongDate(warranty.warrantyEnd, language)}</strong>
            </span>
          </div>
          <div
            className={`timeline timeline--lg timeline--${warranty.status}`}
            style={timelineStyle}
            role="img"
            aria-label={t('status.timelineAria', { progress })}
          >
            <span className="timeline__fill" />
            <span className="timeline__marker" />
          </div>
          <p className="detail-timeline__note">
            {t('detail.timelineNote', { progress })}
          </p>
        </div>
      </article>

      <section className="detail-card" aria-labelledby="detail-facts-title">
        <div className="detail-card__head">
          <h2 id="detail-facts-title">{t('detail.purchaseDetails')}</h2>
        </div>
        <dl className="detail-grid">
          {details.map((item) => (
            <div
              key={item.label}
              className={`detail-grid__item ${item.full ? 'detail-grid__item--full' : ''}`.trim()}
            >
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="detail-card" aria-labelledby="detail-bill-title">
        <div className="detail-card__head">
          <h2 id="detail-bill-title">{t('detail.theBill')}</h2>
          {purchase.bill && (
            <span className="detail-card__aside">
              <Icon name="lock" size={14} />
              {t('detail.savedOnDevice')}
            </span>
          )}
        </div>

        {purchase.bill ? (
          <BillPreview bill={purchase.bill} itemName={purchase.itemName} />
        ) : (
          <div className="bill-empty">
            <span className="bill-empty__icon" aria-hidden="true">
              <Icon name="receipt" size={26} />
            </span>
            <div>
              <strong>{t('detail.noBill')}</strong>
              <p>{t('detail.noBillBody')}</p>
            </div>
            <a href={editHref} className="btn btn--ghost btn--small">
              <Icon name="plus" size={16} />
              {t('detail.addBill')}
            </a>
          </div>
        )}
      </section>

      <ComplaintHistory
        purchase={purchase}
        complaints={complaints}
        onUpdateStatus={onUpdateComplaintStatus}
        onDelete={onDeleteComplaint}
        onNotify={onNotify}
      />

      <section className="detail-danger" aria-labelledby="detail-danger-title">
        <div>
          <h2 id="detail-danger-title">{t('detail.removeTitle')}</h2>
          <p>{t('detail.removeBody')}</p>
        </div>
        <button
          type="button"
          className="btn btn--danger-ghost"
          onClick={openDeleteDialog}
        >
          <Icon name="trash" size={17} />
          {t('detail.deleteButton')}
        </button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        itemName={purchase.itemName}
        busy={deleting}
        error={deleteError}
        onCancel={closeDeleteDialog}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
