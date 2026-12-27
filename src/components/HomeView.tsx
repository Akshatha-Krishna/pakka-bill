import { useMemo } from 'react';
import { formatINR, pluralize } from '../lib/format';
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
};

const FILTER_LABELS: Record<StatusFilter, string> = {
  all: 'All',
  covered: 'Covered',
  'ending-soon': 'Ending soon',
  expired: 'Expired',
};

const STATUS_ORDER: WarrantyStatus[] = ['covered', 'ending-soon', 'expired'];

const LEGEND_LABELS: Record<WarrantyStatus, string> = {
  covered: 'Covered',
  'ending-soon': 'Ending soon',
  expired: 'Expired',
};

function WatchCard({
  sorted,
  counts,
}: {
  sorted: PurchaseWithWarranty[];
  counts: Record<StatusFilter, number>;
}) {
  const total = counts.all;
  const active = counts.covered + counts['ending-soon'];
  const totalSpend = sorted.reduce(
    (sum, purchase) => sum + (purchase.price ?? 0),
    0,
  );
  const hasPrices = sorted.some((purchase) => purchase.price !== null && purchase.price > 0);

  return (
    <aside className="watch-card" aria-label="Warranty overview">
      <div className="watch-card__top">
        <span className="watch-card__label">Warranty watch</span>
        <span className="watch-card__live">
          <span className="live-dot" aria-hidden="true" />
          On device
        </span>
      </div>

      {total === 0 ? (
        <>
          <p className="watch-card__headline">
            A clean ledger, <em>ready when you are.</em>
          </p>
          <p className="watch-card__sub">
            Add a purchase and its warranty length. We&rsquo;ll keep an eye on the
            end date.
          </p>
        </>
      ) : (
        <>
          <p className="watch-card__headline">
            {active > 0 ? (
              <>
                <strong>{active}</strong> of {pluralize(total, 'purchase')}{' '}
                {active === 1 ? 'is' : 'are'} <em>still covered.</em>
              </>
            ) : total === 1 ? (
              <>
                The warranty <em>has ended.</em>
              </>
            ) : (
              <>
                All {total} warranties <em>have ended.</em>
              </>
            )}
          </p>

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

          <ul className="watch-legend" aria-label="Purchases by warranty status">
            {STATUS_ORDER.map((status) => (
              <li key={status} className={`watch-legend__item is-${status}`}>
                <span className="watch-legend__count">{counts[status]}</span>
                <span className="watch-legend__label">
                  {LEGEND_LABELS[status]}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="watch-card__foot">
        <div className="watch-card__spend">
          <span className="watch-card__label">Total logged</span>
          <strong>{hasPrices ? formatINR(totalSpend) : '—'}</strong>
        </div>
        <a className="btn btn--accent" href="#/new">
          {total === 0 ? 'Add your first purchase' : 'Add a purchase'}
          <Icon name="plus" size={18} />
        </a>
      </div>
    </aside>
  );
}

function EmptyLedger() {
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
      <h3>No bills in the ledger yet.</h3>
      <p>
        Add your first purchase with its warranty length, and we&rsquo;ll keep
        track of when cover ends.
      </p>
      <a className="btn btn--primary" href="#/new">
        <Icon name="plus" size={18} />
        Add your first purchase
      </a>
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
}: HomeViewProps) {
  const sorted = useMemo(
    () => sortPurchasesByWarrantyEnd(purchases, today),
    [purchases, today],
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

  const trimmedQuery = query.trim();
  const isFiltered = trimmedQuery !== '' || filter !== 'all';
  const emptyMessage = trimmedQuery
    ? `No matches for “${trimmedQuery}”`
    : filter === 'all'
      ? 'No purchases to show'
      : `No ${FILTER_LABELS[filter].toLowerCase()} purchases right now`;

  const metaText =
    counts.all === 0
      ? 'Your ledger is empty'
      : isFiltered
        ? `Showing ${visible.length} of ${pluralize(counts.all, 'purchase')}`
        : `${pluralize(counts.all, 'purchase')} · still covered first, then recently expired`;

  return (
    <div className={`home ${counts.all > 0 ? 'home--has-purchases' : ''}`.trim()}>
      <section className="home__top" aria-labelledby="hero-title">
        <div className="hero__copy">
          <p className="eyebrow">Your warranty ledger</p>
          <h1 id="hero-title" className="hero__title">
            Every bill,
            <br />
            <em>a promise</em> kept.
          </h1>
          <p className="hero__lede">
            Keep the bill, remember the date, and know exactly when each
            purchase stops being covered.
          </p>
          <p className="hero__privacy">
            <Icon name="lock" size={15} />
            Stored privately in this browser. No account, no cloud.
          </p>
          <div className="hero__actions">
            <a className="btn btn--ghost btn--small" href="#/broken">
              <Icon name="alert-triangle" size={16} />
              Something broke
            </a>
          </div>
        </div>
        <WatchCard sorted={sorted} counts={counts} />
      </section>

      <section className="ledger" aria-labelledby="ledger-title">
        <div className="ledger__head">
          <div>
            <p className="eyebrow">The ledger</p>
            <h2 id="ledger-title">Your purchases</h2>
          </div>
          <p className="ledger__sort">
            <Icon name="arrow-up-down" size={16} />
            Still covered first, then recently expired
          </p>
        </div>

        <div className="ledger__tools">
          <div className="search-field">
            <label htmlFor="ledger-search" className="sr-only">
              Search purchases
            </label>
            <Icon
              name="search"
              size={19}
              className="search-field__icon"
            />
            <input
              id="ledger-search"
              type="search"
              placeholder="Search item, brand, shop or serial"
              value={query}
              onChange={(event) => onQueryChange(event.target.value)}
              autoComplete="off"
              enterKeyHint="search"
            />
            {query !== '' && (
              <button
                type="button"
                className="search-field__clear"
                aria-label="Clear search"
                onClick={() => onQueryChange('')}
              >
                <Icon name="x" size={16} />
              </button>
            )}
          </div>

          <div
            className="filters"
            role="group"
            aria-label="Filter by warranty status"
          >
            {STATUS_FILTERS.map((option) => (
              <button
                key={option}
                type="button"
                className={`filter-chip ${filter === option ? 'is-active' : ''}`}
                aria-pressed={filter === option}
                onClick={() => onFilterChange(option)}
              >
                <span>{FILTER_LABELS[option]}</span>
                <span className="filter-chip__count">{counts[option]}</span>
              </button>
            ))}
          </div>
        </div>

        <p className="ledger__meta" role="status" aria-live="polite">
          {metaText}
        </p>

        {counts.all === 0 ? (
          <EmptyLedger />
        ) : visible.length === 0 ? (
          <div className="empty-ledger empty-ledger--search">
            <div className="empty-ledger__art empty-ledger__art--small" aria-hidden="true">
              <Icon name="search" size={30} />
            </div>
            <h3>{emptyMessage}</h3>
            <p>
              Try a different search, or clear the filters to see the whole
              ledger again.
            </p>
            <button type="button" className="btn btn--primary" onClick={onResetFilters}>
              Clear search &amp; filters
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
