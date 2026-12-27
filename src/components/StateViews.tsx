import { useI18n } from '../i18n';
import { Icon } from './Icon';

export function LoadingView({ mode }: { mode: 'home' | 'page' }) {
  const { t } = useI18n();
  if (mode === 'page') {
    return (
      <div className="state-view state-view--loading" role="status" aria-live="polite">
        <span className="loader-seal" aria-hidden="true">
          PB
        </span>
        <p>{t('state.loading')}</p>
      </div>
    );
  }

  return (
    <div className="home home--loading" aria-busy="true">
      <span className="sr-only" role="status">
        {t('state.loadingAria')}
      </span>
      <section className="home__top" aria-hidden="true">
        <div className="hero__copy">
          <span className="skeleton skeleton--eyebrow" />
          <span className="skeleton skeleton--title" />
          <span className="skeleton skeleton--title skeleton--short" />
          <span className="skeleton skeleton--lede" />
          <span className="skeleton skeleton--lede skeleton--shorter" />
        </div>
        <div className="watch-card watch-card--loading">
          <span className="skeleton skeleton--watch-label" />
          <span className="skeleton skeleton--watch-title" />
          <span className="skeleton skeleton--watch-bar" />
          <div className="watch-card__loading-row">
            <span className="skeleton skeleton--watch-stat" />
            <span className="skeleton skeleton--watch-stat" />
            <span className="skeleton skeleton--watch-stat" />
          </div>
        </div>
      </section>

      <section className="ledger" aria-hidden="true">
        <div className="ledger__head">
          <div>
            <span className="skeleton skeleton--eyebrow" />
            <span className="skeleton skeleton--heading" />
          </div>
        </div>
        <span className="skeleton skeleton--search" />
        <div className="ledger__loading-chips">
          <span className="skeleton skeleton--chip" />
          <span className="skeleton skeleton--chip" />
          <span className="skeleton skeleton--chip" />
          <span className="skeleton skeleton--chip" />
        </div>
        <div className="purchase-grid">
          <span className="skeleton skeleton--card" />
          <span className="skeleton skeleton--card" />
          <span className="skeleton skeleton--card" />
          <span className="skeleton skeleton--card" />
        </div>
      </section>
    </div>
  );
}

export function ErrorView({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="state-view" role="alert">
      <div className="state-view__art state-view__art--error" aria-hidden="true">
        <Icon name="alert-triangle" size={36} />
      </div>
      <p className="eyebrow">{t('state.errorEyebrow')}</p>
      <h1>{t('state.errorTitle')}</h1>
      <p className="state-view__copy">
        {t('state.errorBody', { message })}
      </p>
      <button type="button" className="btn btn--primary" onClick={onRetry}>
        <Icon name="refresh" size={18} />
        {t('state.retry')}
      </button>
    </div>
  );
}

type NotFoundViewProps = {
  eyebrow?: string;
  title: string;
  description: string;
  showAdd?: boolean;
};

export function NotFoundView({
  eyebrow,
  title,
  description,
  showAdd = false,
}: NotFoundViewProps) {
  const { t } = useI18n();
  return (
    <div className="state-view">
      <div className="state-view__art" aria-hidden="true">
        <Icon name="receipt" size={36} />
      </div>
      <p className="eyebrow">{eyebrow ?? t('state.notFoundEyebrow')}</p>
      <h1>{title}</h1>
      <p className="state-view__copy">{description}</p>
      <div className="state-view__actions">
        <a href="#/" className="btn btn--primary">
          <Icon name="arrow-left" size={18} />
          {t('state.backToLedger')}
        </a>
        {showAdd && (
          <a href="#/new" className="btn btn--ghost">
            <Icon name="plus" size={18} />
            {t('state.addPurchase')}
          </a>
        )}
      </div>
    </div>
  );
}
