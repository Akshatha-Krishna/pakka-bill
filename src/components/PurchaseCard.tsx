import type { CSSProperties } from 'react';
import { useI18n } from '../i18n';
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
  const { language, t } = useI18n();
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
  const endLabel =
    warranty.status === 'expired'
      ? t('status.warrantyEnded')
      : t('status.coveredUntil');

  return (
    <article className={`purchase-card purchase-card--${warranty.status}`}>
      <div className="purchase-card__top">
        <span className="monogram" aria-hidden="true">
          {getInitials(purchase.itemName)}
        </span>
        <div className="purchase-card__heading">
          <p className="purchase-card__category">
            {purchase.isSample && (
              <span className="sample-badge">{t('sample.badge')}</span>
            )}
            {purchase.category || t('card.categoryFallback')}
          </p>
          <h3>
            <a href={detailHref}>
              <span className="purchase-card__title-text">
                {purchase.itemName}
              </span>
            </a>
          </h3>
          <p className="purchase-card__meta">
            {meta ||
              t('card.boughtOn', {
                date: formatLongDate(purchase.purchaseDate, language),
              })}
          </p>
        </div>
        <a
          className="icon-button purchase-card__edit"
          href={editHref}
          aria-label={t('card.editAria', { name: purchase.itemName })}
          title={t('card.editTitle')}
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
              ? t('card.complaintInProgressTitle')
              : t('card.openComplaintTitle')
          }
        >
          <Icon name="alert-triangle" size={14} />
          <span>
            {complaint.status === 'in-progress'
              ? t('card.complaintInProgress')
              : t('card.openComplaint')}
            {complaint.count > 1 ? ` (${complaint.count})` : ''}
          </span>
        </p>
      )}

      <div
        className="timeline"
        style={timelineStyle}
        role="img"
        aria-label={t('status.timelineAria', { progress })}
      >
        <span className="timeline__fill" />
        <span className="timeline__marker" />
      </div>

      <div className="purchase-card__footer">
        <div className="purchase-card__end">
          <span className="micro-label">{endLabel}</span>
          <strong>{formatLongDate(warranty.warrantyEnd, language)}</strong>
        </div>
        <a className="text-link purchase-card__view" href={detailHref}>
          {t('card.viewDetails')}
          <Icon name="arrow-right" size={16} />
        </a>
      </div>
    </article>
  );
}
