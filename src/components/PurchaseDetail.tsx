import { useMemo, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { formatLongDate } from '../lib/display';
import { formatINR, formatMonthCount, getInitials } from '../lib/format';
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
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const warranty = useMemo(
    () => getWarrantyInfo(purchase.purchaseDate, purchase.warrantyMonths, today),
    [purchase.purchaseDate, purchase.warrantyMonths, today],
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
    'Purchase';
  const endLabel =
    warranty.status === 'expired' ? 'Warranty ended' : 'Covered through';
  const supportHref = getSupportHref(purchase.supportContact);
  const timelineStyle = { '--progress': `${progress}%` } as CSSProperties;

  const details: DetailItem[] = [
    { label: 'Purchase date', value: formatLongDate(purchase.purchaseDate) },
  ];
  if (purchase.price !== null) {
    details.push({ label: 'Price', value: formatINR(purchase.price) });
  }
  if (purchase.category) {
    details.push({ label: 'Category', value: purchase.category });
  }
  if (purchase.brand) {
    details.push({ label: 'Brand', value: purchase.brand });
  }
  if (purchase.shop) {
    details.push({ label: 'Shop', value: purchase.shop });
  }
  details.push({
    label: 'Warranty length',
    value: formatMonthCount(purchase.warrantyMonths),
  });
  if (purchase.serialNumber) {
    details.push({
      label: 'Serial number',
      value: <span className="mono-value">{purchase.serialNumber}</span>,
    });
  }
  if (purchase.supportContact) {
    details.push({
      label: 'Support contact',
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
      label: 'Notes',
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
          : 'We couldn\u2019t delete this purchase. Please try again.',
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

  return (
    <div className="detail-page">
      <div className="detail-topline">
        <p className="eyebrow">Purchase record</p>
        <div className="detail-topline__actions">
          <a href={brokenHref} className="btn btn--ghost btn--small">
            <Icon name="alert-triangle" size={16} />
            Something broke
          </a>
          <a href={editHref} className="btn btn--ghost btn--small">
            <Icon name="pencil" size={16} />
            Edit purchase
          </a>
        </div>
      </div>

      <article className="detail-hero" aria-labelledby="detail-title">
        <div className="detail-hero__top">
          <p className="detail-hero__kicker">{kicker}</p>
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
              {purchase.shop ? `Bought at ${purchase.shop} on ` : 'Bought on '}
              <time dateTime={purchase.purchaseDate}>
                {formatLongDate(purchase.purchaseDate)}
              </time>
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
            <strong>{formatLongDate(warranty.warrantyEnd)}</strong>
          </div>
        </div>

        <div className="detail-timeline">
          <div className="detail-timeline__labels">
            <span>
              <span className="micro-label">Bought</span>
              <strong>{formatLongDate(purchase.purchaseDate)}</strong>
            </span>
            <span className="detail-timeline__end">
              <span className="micro-label">{endLabel}</span>
              <strong>{formatLongDate(warranty.warrantyEnd)}</strong>
            </span>
          </div>
          <div
            className={`timeline timeline--lg timeline--${warranty.status}`}
            style={timelineStyle}
            role="img"
            aria-label={`Warranty period ${progress}% elapsed`}
          >
            <span className="timeline__fill" />
            <span className="timeline__marker" />
          </div>
          <p className="detail-timeline__note">
            {progress}% of the warranty period has passed. Cover lasts through
            the end date.
          </p>
        </div>
      </article>

      <section className="detail-card" aria-labelledby="detail-facts-title">
        <div className="detail-card__head">
          <h2 id="detail-facts-title">Purchase details</h2>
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
          <h2 id="detail-bill-title">The bill</h2>
          {purchase.bill && (
            <span className="detail-card__aside">
              <Icon name="lock" size={14} />
              Saved on this device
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
              <strong>No bill attached yet.</strong>
              <p>
                Add a photo or PDF anytime so the proof stays with the purchase.
              </p>
            </div>
            <a href={editHref} className="btn btn--ghost btn--small">
              <Icon name="plus" size={16} />
              Add a bill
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
          <h2 id="detail-danger-title">Remove this record</h2>
          <p>
            Deleting removes the purchase, its attached bill and complaint
            history from this browser. It can&rsquo;t be undone.
          </p>
        </div>
        <button
          type="button"
          className="btn btn--danger-ghost"
          onClick={openDeleteDialog}
        >
          <Icon name="trash" size={17} />
          Delete purchase
        </button>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        itemName={purchase.itemName}
        busy={deleting}
        error={deleteError}
        onCancel={closeDeleteDialog}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
