import type { CSSProperties } from 'react';
import { formatINR, getInitials } from '../lib/format';
import { formatLongDate } from '../lib/display';
import { getWarrantyProgress } from '../lib/timeline';
import type { ComplaintStatus, PurchaseWithWarranty } from '../types';
import { Icon } from './Icon';

export type UnresolvedComplaintSummary = {
  count: number;
  status: Exclude<ComplaintStatus, 'resolved'>;
};

type PurchaseCardProps = {
  purchase: PurchaseWithWarranty;
  today: string;
  complaint?: UnresolvedComplaintSummary;
};

export function PurchaseCard({
  purchase,
  today,
  complaint,
}: PurchaseCardProps) {
  const { warranty } = purchase;
  const progress = getWarrantyProgress(
    purchase.purchaseDate,
    warranty.warrantyEnd,
    today,
  );
  const detailHref = `#/purchase/${encodeURIComponent(purchase.id)}`;
  const editHref = `#/edit/${encodeURIComponent(purchase.id)}`;
  const meta = [purchase.brand, purchase.shop].filter(Boolean).join(' · ');
  const timelineStyle = { '--progress': `${progress}%` } as CSSProperties;
  const endLabel = warranty.status === 'expired' ? 'Warranty ended' : 'Covered until';

  return (
    <article className={`purchase-card purchase-card--${warranty.status}`}>
      <div className="purchase-card__top">
        <span className="monogram" aria-hidden="true">
          {getInitials(purchase.itemName)}
        </span>
        <div className="purchase-card__heading">
          <p className="purchase-card__category">
            {purchase.category || 'Purchase'}
          </p>
          <h3>
            <a href={detailHref}>{purchase.itemName}</a>
          </h3>
          <p className="purchase-card__meta">
            {meta || `Bought ${formatLongDate(purchase.purchaseDate)}`}
          </p>
        </div>
        <a
          className="icon-button purchase-card__edit"
          href={editHref}
          aria-label={`Edit ${purchase.itemName}`}
          title="Edit purchase"
        >
          <Icon name="pencil" size={17} />
        </a>
      </div>

      <div className="purchase-card__status-row">
        <span className={`status-pill status-pill--${warranty.status}`}>
          <span className="status-pill__dot" aria-hidden="true" />
          {warranty.statusLabel}
        </span>
        <span className="purchase-card__days">{warranty.detailLabel}</span>
        {purchase.price !== null && (
          <span className="purchase-card__price">
            {formatINR(purchase.price)}
          </span>
        )}
      </div>

      {complaint && (
        <p
          className={`complaint-flag complaint-flag--${complaint.status}`}
          title={
            complaint.status === 'in-progress'
              ? 'A complaint for this item is in progress'
              : 'This item has an open complaint'
          }
        >
          <Icon name="alert-triangle" size={14} />
          <span>
            {complaint.status === 'in-progress'
              ? 'Complaint in progress'
              : 'Open complaint'}
            {complaint.count > 1 ? ` (${complaint.count})` : ''}
          </span>
        </p>
      )}

      <div
        className="timeline"
        style={timelineStyle}
        role="img"
        aria-label={`Warranty period ${progress}% elapsed`}
      >
        <span className="timeline__fill" />
        <span className="timeline__marker" />
      </div>

      <div className="purchase-card__footer">
        <div className="purchase-card__end">
          <span className="micro-label">{endLabel}</span>
          <strong>{formatLongDate(warranty.warrantyEnd)}</strong>
        </div>
        <a className="text-link purchase-card__view" href={detailHref}>
          View details
          <Icon name="arrow-right" size={16} />
        </a>
      </div>
    </article>
  );
}
