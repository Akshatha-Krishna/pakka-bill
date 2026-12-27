import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BackupView } from './components/BackupView';
import { BrokenFlow } from './components/BrokenFlow';
import { HomeView } from './components/HomeView';
import { Icon } from './components/Icon';
import { PurchaseDetail } from './components/PurchaseDetail';
import { PurchaseForm } from './components/PurchaseForm';
import { ErrorView, LoadingView, NotFoundView } from './components/StateViews';
import { useHashRoute } from './hooks/useHashRoute';
import { useToday } from './hooks/useToday';
import { useI18n } from './i18n';
import { LANGUAGES, translate } from './lib/i18n';
import { getComplaintStatusLabel } from './lib/complaints';
import {
  createComplaint,
  createPurchase,
  deleteComplaint,
  deletePurchase,
  deleteSampleData,
  importData,
  listComplaints,
  listPurchases,
  updateComplaintStatus,
  updatePurchase,
  type ImportMode,
} from './lib/db';
import { createSampleData } from './lib/samples';
import type {
  Complaint,
  ComplaintInput,
  ComplaintStatus,
  Purchase,
  PurchaseFields,
  StatusFilter,
} from './types';

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; purchases: Purchase[]; complaints: Complaint[] }
  | { status: 'error'; message: string };

type ToastState = {
  id: number;
  message: string;
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim() !== '') {
    return error.message;
  }
  return fallback;
}

function Brand() {
  const { t } = useI18n();
  return (
    <a className="brand" href="#/" aria-label={t('app.brandAria')}>
      <span className="brand__mark" aria-hidden="true">
        PB
      </span>
      <span className="brand__text">
        <span className="brand__name">{t('app.brandName')}</span>
        <span className="brand__tag">{t('app.brandTag')}</span>
      </span>
    </a>
  );
}

export default function App() {
  const route = useHashRoute();
  const today = useToday();
  const { language, setLanguage, t } = useI18n();
  const languageRef = useRef(language);
  languageRef.current = language;
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [samplesBusy, setSamplesBusy] = useState(false);
  const toastCounter = useRef(0);
  const mainRef = useRef<HTMLElement>(null);

  const refresh = useCallback(async () => {
    try {
      const [purchases, complaints] = await Promise.all([
        listPurchases(),
        listComplaints(),
      ]);
      setLoadState({ status: 'ready', purchases, complaints });
    } catch (error) {
      setLoadState({
        status: 'error',
        message: getErrorMessage(
          error,
          translate(languageRef.current, 'app.loadError'),
        ),
      });
      throw error;
    }
  }, []);

  const load = useCallback(async () => {
    setLoadState({ status: 'loading' });
    try {
      await refresh();
    } catch {
      // Error state is set by refresh.
    }
  }, [refresh]);

  useEffect(() => {
    void load();
  }, [load]);

  const routeKey =
    route.name === 'detail' || route.name === 'edit'
      ? `${route.name}:${route.id}`
      : route.name === 'broken'
        ? `${route.name}:${route.purchaseId ?? 'pick'}`
        : route.name;

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [routeKey]);

  const showToast = useCallback((message: string) => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, message });
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timeoutId = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeoutId);
  }, [toast]);

  const handleCreate = useCallback(
    async (fields: PurchaseFields) => {
      const created = await createPurchase(fields);
      setLoadState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              purchases: [...previous.purchases, created],
              complaints: previous.complaints,
            }
          : previous,
      );
      setQuery('');
      setFilter('all');
      showToast(t('app.toastAdded'));
      window.location.replace('#/');
    },
    [showToast, t],
  );

  const handleUpdate = useCallback(
    async (id: string, fields: PurchaseFields) => {
      const updated = await updatePurchase(id, fields);
      setLoadState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              purchases: previous.purchases.map((purchase) =>
                purchase.id === id ? updated : purchase,
              ),
              complaints: previous.complaints,
            }
          : previous,
      );
      showToast(t('app.toastSaved'));
      window.location.replace(`#/purchase/${encodeURIComponent(id)}`);
    },
    [showToast, t],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      await deletePurchase(id);
      setLoadState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              purchases: previous.purchases.filter(
                (purchase) => purchase.id !== id,
              ),
              complaints: previous.complaints.filter(
                (complaint) => complaint.purchaseId !== id,
              ),
            }
          : previous,
      );
      setQuery('');
      setFilter('all');
      showToast(t('app.toastRemoved'));
      window.location.replace('#/');
    },
    [showToast, t],
  );

  const handleCreateComplaint = useCallback(
    async (input: ComplaintInput) => {
      const created = await createComplaint(input);
      setLoadState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              purchases: previous.purchases,
              complaints: [...previous.complaints, created],
            }
          : previous,
      );
      showToast(t('app.toastComplaintSaved'));
      window.location.replace(
        `#/purchase/${encodeURIComponent(created.purchaseId)}`,
      );
    },
    [showToast, t],
  );

  const handleUpdateComplaintStatus = useCallback(
    async (id: string, status: ComplaintStatus) => {
      const updated = await updateComplaintStatus(id, status);
      setLoadState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              purchases: previous.purchases,
              complaints: previous.complaints.map((complaint) =>
                complaint.id === id ? updated : complaint,
              ),
            }
          : previous,
      );
      showToast(
        t('app.toastComplaintStatus', {
          status: getComplaintStatusLabel(status, language).toLowerCase(),
        }),
      );
    },
    [language, showToast, t],
  );

  const handleDeleteComplaint = useCallback(
    async (id: string) => {
      await deleteComplaint(id);
      setLoadState((previous) =>
        previous.status === 'ready'
          ? {
              status: 'ready',
              purchases: previous.purchases,
              complaints: previous.complaints.filter(
                (complaint) => complaint.id !== id,
              ),
            }
          : previous,
      );
      showToast(t('app.toastComplaintDeleted'));
    },
    [showToast, t],
  );

  const handleLoadSamples = useCallback(async () => {
    if (samplesBusy) {
      return;
    }
    setSamplesBusy(true);
    try {
      await importData('merge', createSampleData(today, language));
      await refresh();
      setQuery('');
      setFilter('all');
      showToast(t('sample.loaded'));
    } catch (error) {
      showToast(getErrorMessage(error, t('sample.loadError')));
    } finally {
      setSamplesBusy(false);
    }
  }, [language, refresh, samplesBusy, showToast, t, today]);

  const handleRemoveSamples = useCallback(async () => {
    if (samplesBusy) {
      return;
    }
    setSamplesBusy(true);
    try {
      await deleteSampleData();
      await refresh();
      setQuery('');
      setFilter('all');
      showToast(t('sample.removed'));
    } catch (error) {
      showToast(getErrorMessage(error, t('sample.removeError')));
    } finally {
      setSamplesBusy(false);
    }
  }, [refresh, samplesBusy, showToast, t]);

  const handleImported = useCallback(
    async (_mode: ImportMode) => {
      await refresh();
      setQuery('');
      setFilter('all');
    },
    [refresh],
  );

  const headerAction =
    route.name === 'home'
      ? {
          href: '#/new',
          label: t('app.addPurchase'),
          icon: 'plus' as const,
          primary: true,
        }
      : {
          href:
            route.name === 'edit'
              ? `#/purchase/${encodeURIComponent(route.id)}`
              : route.name === 'broken'
                ? route.purchaseId
                  ? `#/purchase/${encodeURIComponent(route.purchaseId)}`
                  : '#/'
                : '#/',
          label:
            route.name === 'edit' || (route.name === 'broken' && route.purchaseId)
              ? t('app.backToPurchase')
              : t('app.backToLedger'),
          icon: 'arrow-left' as const,
          primary: false,
        };

  let content: ReactNode;

  if (loadState.status === 'loading') {
    content = <LoadingView mode={route.name === 'home' ? 'home' : 'page'} />;
  } else if (loadState.status === 'error') {
    content = (
      <ErrorView
        message={loadState.message}
        onRetry={() => {
          void load();
        }}
      />
    );
  } else {
    const { purchases, complaints } = loadState;

    switch (route.name) {
      case 'home':
        content = (
          <HomeView
            purchases={purchases}
            complaints={complaints}
            today={today}
            query={query}
            filter={filter}
            onQueryChange={setQuery}
            onFilterChange={setFilter}
            onResetFilters={() => {
              setQuery('');
              setFilter('all');
            }}
            onLoadSamples={() => void handleLoadSamples()}
            onRemoveSamples={() => void handleRemoveSamples()}
            samplesBusy={samplesBusy}
          />
        );
        break;

      case 'new':
        content = (
          <PurchaseForm
            key="new"
            mode="create"
            today={today}
            cancelHref="#/"
            onSave={handleCreate}
          />
        );
        break;

      case 'edit': {
        const purchase = purchases.find((item) => item.id === route.id);
        content = purchase ? (
          <PurchaseForm
            key={purchase.id}
            mode="edit"
            initial={purchase}
            today={today}
            cancelHref={`#/purchase/${encodeURIComponent(purchase.id)}`}
            onSave={(fields) => handleUpdate(purchase.id, fields)}
          />
        ) : (
          <NotFoundView
            title={t('app.notFoundTitle')}
            description={t('app.notFoundBody')}
            showAdd
          />
        );
        break;
      }

      case 'detail': {
        const purchase = purchases.find((item) => item.id === route.id);
        content = purchase ? (
          <PurchaseDetail
            key={purchase.id}
            purchase={purchase}
            complaints={complaints.filter(
              (complaint) => complaint.purchaseId === purchase.id,
            )}
            today={today}
            onDelete={handleDelete}
            onUpdateComplaintStatus={handleUpdateComplaintStatus}
            onDeleteComplaint={handleDeleteComplaint}
            onNotify={showToast}
          />
        ) : (
          <NotFoundView
            title={t('app.notFoundTitle')}
            description={t('app.notFoundBody')}
            showAdd
          />
        );
        break;
      }

      case 'broken': {
        const purchase =
          route.purchaseId === undefined
            ? null
            : purchases.find((item) => item.id === route.purchaseId);
        if (route.purchaseId !== undefined && !purchase) {
          content = (
            <NotFoundView
              title={t('app.notFoundTitle')}
              description={t('app.notFoundBrokenBody')}
              showAdd
            />
          );
          break;
        }
        content = (
          <BrokenFlow
            key={route.purchaseId ?? 'pick'}
            purchases={purchases}
            initialPurchaseId={route.purchaseId}
            today={today}
            onSaveComplaint={handleCreateComplaint}
            onNotify={showToast}
          />
        );
        break;
      }

      case 'backup':
        content = (
          <BackupView
            purchases={purchases}
            complaints={complaints}
            today={today}
            onImported={handleImported}
            onNotify={showToast}
          />
        );
        break;

      default:
        content = (
          <NotFoundView
            eyebrow={t('state.notFound404')}
            title={t('state.notFoundTitle')}
            description={t('state.notFoundBody')}
          />
        );
    }
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t('app.skip')}
      </a>

      <header className="site-header">
        <div className="shell site-header__inner">
          <Brand />
          <div className="header-controls">
            <div
              className="language-switch header-language"
              role="group"
              aria-label={t('app.language')}
            >
              {LANGUAGES.map((option) => (
                <button
                  key={option.code}
                  type="button"
                  className={`language-switch__button ${
                    language === option.code ? 'is-active' : ''
                  }`.trim()}
                  aria-pressed={language === option.code}
                  aria-label={option.label}
                  onClick={() => setLanguage(option.code)}
                >
                  {option.short}
                </button>
              ))}
            </div>
            <a
              className="header-backup"
              href="#/backup"
              aria-label={t('app.backupLink')}
              title={t('app.backupLink')}
              aria-current={route.name === 'backup' ? 'page' : undefined}
            >
              <Icon name="download" size={19} />
              <span className="header-backup__label">
                {t('app.backupLink')}
              </span>
            </a>
            <a
              className={`btn btn--small header-action ${
                headerAction.primary ? 'btn--ink' : 'btn--ghost'
              }`}
              href={headerAction.href}
              aria-label={headerAction.label}
            >
              <Icon name={headerAction.icon} size={17} />
              <span className="header-action__label">{headerAction.label}</span>
            </a>
          </div>
        </div>
      </header>

      <div className="shell">
        <main
          id="main"
          ref={mainRef}
          className="main"
          tabIndex={-1}
          aria-label={t('app.mainAria')}
        >
          {content}
        </main>

        <footer className="site-footer">
          <p className="site-footer__privacy">
            <Icon name="lock" size={14} />
            {t('app.footerPrivacy')}
          </p>
          <p className="site-footer__note">{t('app.footerNote')}</p>
        </footer>
      </div>

      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast && (
          <div className="toast" key={toast.id}>
            <span className="toast__icon" aria-hidden="true">
              <Icon name="check" size={15} strokeWidth={2.4} />
            </span>
            <span>{toast.message}</span>
            <button
              type="button"
              className="toast__close"
              aria-label={t('app.dismissToast')}
              onClick={() => setToast(null)}
            >
              <Icon name="x" size={15} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
