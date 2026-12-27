import { useMemo } from 'react';
import { useI18n } from '../i18n';
import { formatINR } from '../lib/format';
import {
  STATUS_FILTERS,
  countPurchasesByStatus,
  filterPurchasesByStatus,
  searchPurchases,
  sortPurchasesByWarrantyEnd,
} from '../lib/purchases';
import type {
  Complaint,
  Purchase,
  PurchaseWithWarranty,
  StatusFilter,
  WarrantyStatus,
} from '../types';
import { Icon } from './Icon';
import {
  PurchaseCard,
  type UnresolvedComplaintSummary,
} from './PurchaseCard';

type HomeViewProps = {
  purchases: Purchase[];
  complaints: Complaint[];
  today: string;
  query: string;
  filter: StatusFilter;
  onQueryChange: (value: string) => void;
  onFilterChange: (filter: StatusFilter) => void;
  onResetFilters: () => void;
  onLoadSamples: () => void;
  onRemoveSamples: () => void;
  samplesBusy: boolean;
};

const STATUS_ORDER: WarrantyStatus[] = ['covered', 'ending-soon', 'expired'];

function WatchCard({
  sorted,
  counts,
}: {
  sorted: PurchaseWithWarranty[];
  counts: Record<StatusFilter, number>;
}) {
  const { t } = useI18n();
  const total = counts.all;
  const active = counts.covered + counts['ending-soon'];
  const totalSpend = sorted.reduce(
    (sum, purchase) => sum + (purchase.price ?? 0),
    0,
  );
  const hasPrices = sorted.some((purchase) => purchase.price !== null && purchase.price > 0);

  const headline =
    active > 0
      ? active === 1
        ? t('home.watchCoveredOne')
        : t('home.watchCovered', { active, total })
      : total === 1
        ? t('home.watchEndedOne')
        : t('home.watchEndedAll', { total });

  return (
    <aside className="watch-card" aria-label={t('home.watchLabel')}>
      <div className="watch-card__top">
        <span className="watch-card__label">{t('home.watchLabel')}</span>
        <span className="watch-card__live">
          <span className="live-dot" aria-hidden="true" />
          {t('home.onDevice')}
        </span>
      </div>

      {total === 0 ? (
        <>
          <p className="watch-card__headline">
            {t('home.cleanHeadline')} <em>{t('home.cleanHeadlineEm')}</em>
          </p>
          <p className="watch-card__sub">{t('home.cleanSub')}</p>
        </>
      ) : (
        <>
          <p className="watch-card__headline">{headline}</p>

          <div className="watch-bar" aria-hidden="true">
            {STATUS_ORDER.map((status) =>
              counts[status] > 0 ? (
                <span
                  key={status}
                  className={`watch-bar__seg watch-bar__seg--${status}`}
                  style={{ flexGrow: counts[status] }}
                />
              ) : null,
            )}
          </div>

          <ul className="watch-legend" aria-label={t('home.watchLegendAria')}>
            {STATUS_ORDER.map((status) => (
              <li key={status} className={`watch-legend__item is-${status}`}>
                <span className="watch-legend__count">{counts[status]}</span>
                <span className="watch-legend__label">
                  {t(
                    status === 'covered'
                      ? 'status.covered'
                      : status === 'ending-soon'
                        ? 'status.endingSoon'
                        : 'status.expired',
                  )}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="watch-card__foot">
        <div className="watch-card__spend">
          <span className="watch-card__label">{t('home.totalLogged')}</span>
          <strong>{hasPrices ? formatINR(totalSpend) : '—'}</strong>
        </div>
        <a className="btn btn--accent" href="#/new">
          {total === 0 ? t('home.addFirst') : t('home.addPurchase')}
          <Icon name="plus" size={18} />
        </a>
      </div>
    </aside>
  );
}

function EmptyLedger({
  onLoadSamples,
  samplesBusy,
}: {
  onLoadSamples: () => void;
  samplesBusy: boolean;
}) {
  const { t } = useI18n();
  return (
    <div className="empty-ledger">
      <div className="empty-ledger__art" aria-hidden="true">
        <div className="empty-receipt">
          <span className="empty-receipt__brand">PAKKA BILL</span>
          <i />
          <i />
          <i />
          <b>&#8377;</b>
        </div>
        <span className="empty-ledger__seal">PB</span>
      </div>
      <h3>{t('home.emptyTitle')}</h3>
      <p>{t('home.emptyBody')}</p>
      <div className="empty-ledger__actions">
        <a className="btn btn--primary" href="#/new">
          <Icon name="plus" size={18} />
          {t('home.addFirst')}
        </a>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={onLoadSamples}
          disabled={samplesBusy}
          aria-busy={samplesBusy}
        >
          {t('home.loadSample')}
        </button>
      </div>
      <p className="field__hint">{t('home.sampleNote')}</p>
    </div>
  );
}

export function HomeView({
  purchases,
  complaints,
  today,
  query,
  filter,
  onQueryChange,
  onFilterChange,
  onResetFilters,
  onLoadSamples,
  onRemoveSamples,
  samplesBusy,
}: HomeViewProps) {
  const { language, t } = useI18n();
  const sorted = useMemo(
    () => sortPurchasesByWarrantyEnd(purchases, today, language),
    [purchases, today, language],
  );
  const counts = useMemo(() => countPurchasesByStatus(sorted), [sorted]);
  const visible = useMemo(
    () => filterPurchasesByStatus(searchPurchases(sorted, query), filter),
    [sorted, query, filter],
  );
  const unresolvedByPurchase = useMemo(() => {
    const map = new Map<string, UnresolvedComplaintSummary>();
    for (const complaint of complaints) {
      if (complaint.status === 'resolved') {
        continue;
      }
      const existing = map.get(complaint.purchaseId);
      map.set(complaint.purchaseId, {
        count: (existing?.count ?? 0) + 1,
        status:
          complaint.status === 'in-progress' || existing?.status === 'in-progress'
            ? 'in-progress'
            : 'open',
      });
    }
    return map;
  }, [complaints]);

  const hasSamples = purchases.some((purchase) => purchase.isSample);
  const purchaseLabel = (count: number) =>
    t(count === 1 ? 'home.purchaseOne' : 'home.purchaseMany', { count });
  const filterLabel = (value: Exclude<StatusFilter, 'all'>) =>
    t(
      value === 'covered'
        ? 'status.covered'
        : value === 'ending-soon'
          ? 'status.endingSoon'
          : 'status.expired',
    );

  const trimmedQuery = query.trim();
  const isFiltered = trimmedQuery !== '' || filter !== 'all';
  const emptyMessage = trimmedQuery
    ? t('home.emptySearchMatch', { query: trimmedQuery })
    : filter === 'all'
      ? t('home.emptySearchTitle')
      : t('home.emptyFilterTitle', {
          status: filterLabel(filter).toLowerCase(),
        });

  const metaText =
    counts.all === 0
      ? t('home.metaEmpty')
      : isFiltered
        ? t('home.metaShowing', {
            visible: visible.length,
            total: purchaseLabel(counts.all),
          })
        : t('home.metaAll', { count: purchaseLabel(counts.all) });

  return (
    <div className={`home ${counts.all > 0 ? 'home--has-purchases' : ''}`.trim()}>
      {hasSamples && (
        <div className="sample-banner" role="status">
          <Icon name="info" size={17} />
          <span>{t('home.sampleBanner')}</span>
          <button
            type="button"
            className="btn btn--ghost btn--small"
            onClick={onRemoveSamples}
            disabled={samplesBusy}
            aria-busy={samplesBusy}
          >
            {t('home.removeSamples')}
          </button>
        </div>
      )}

      <section className="home__top" aria-labelledby="hero-title">
        <div className="hero__copy">
          <p className="eyebrow">{t('home.eyebrow')}</p>
          <h1 id="hero-title" className="hero__title">
            {t('home.titleLine1')}
            <br />
            <em>{t('home.titleEm')}</em> {t('home.titleLine2')}
          </h1>
          <p className="hero__lede">{t('home.lede')}</p>
          <p className="hero__privacy">
            <Icon name="lock" size={15} />
            {t('home.privacy')}
          </p>
          <div className="hero__actions">
            <a className="btn btn--ghost btn--small" href="#/broken">
              <Icon name="alert-triangle" size={16} />
              {t('home.somethingBroke')}
            </a>
          </div>
        </div>
        <WatchCard sorted={sorted} counts={counts} />
      </section>

      <section className="ledger" aria-labelledby="ledger-title">
        <div className="ledger__head">
          <div>
            <p className="eyebrow">{t('home.ledgerEyebrow')}</p>
            <h2 id="ledger-title">{t('home.ledgerTitle')}</h2>
          </div>
          <p className="ledger__sort">
            <Icon name="arrow-up-down" size={16} />
            {t('home.sortNote')}
          </p>
        </div>

        <div className="ledger__tools">
          <div className="search-field">
            <label htmlFor="ledger-search" className="sr-only">
              {t('home.searchLabel')}
            </label>
            <Icon
              name="search"
              size={19}
              className="search-field__icon"
            />
            <input
              id="ledger-search"
              type="search"
              placeholder={t('home.searchPlaceholder')}
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              autoComplete="off"
              enterKeyHint="search"
            />
            {query !== '' && (
              <button
                type="button"
                className="search-field__clear"
                aria-label={t('home.clearSearch')}
                onClick={() => onQueryChange('')}
              >
                <Icon name="x" size={16} />
              </button>
            )}
          </div>

          <div
            className="filters"
            role="group"
            aria-label={t('filter.group')}
          >
            {STATUS_FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                className={`filter-chip ${filter === option ? 'is-active' : ''}`}
                aria-pressed={filter === option}
                onClick={() => onFilterChange(option)}
              >
                <span>
                  {option === 'all'
                    ? t('filter.all')
                    : filterLabel(option)}
                </span>
                <span className="filter-chip__count">{counts[option]}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="ledger__meta" role="status" aria-live="polite">
          {metaText}
        </p>

        {counts.all === 0 ? (
          <EmptyLedger onLoadSamples={onLoadSamples} samplesBusy={samplesBusy} />
        ) : visible.length === 0 ? (
          <div className="empty-ledger empty-ledger--search">
            <div className="empty-ledger__art empty-ledger__art--small" aria-hidden="true">
              <Icon name="search" size={30} />
            </div>
            <h3>{emptyMessage}</h3>
            <p>{t('home.emptySearchBody')}</p>
            <button type="button" className="btn btn--primary" onClick={onResetFilters}>
              {t('home.clearFilters')}
            </button>
          </div>
        ) : (
          <div className="purchase-grid">
            {visible.map((purchase) => (
              <PurchaseCard
                key={purchase.id}
                purchase={purchase}
                today={today}
                complaint={unresolvedByPurchase.get(purchase.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
