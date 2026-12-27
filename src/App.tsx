import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BrokenFlow } from './components/BrokenFlow';
import { HomeView } from './components/HomeView';
import { Icon } from './components/Icon';
import { PurchaseDetail } from './components/PurchaseDetail';
import { PurchaseForm } from './components/PurchaseForm';
import { ErrorView, LoadingView, NotFoundView } from './components/StateViews';
import { useHashRoute } from './hooks/useHashRoute';
import { useToday } from './hooks/useToday';
import {
  createComplaint,
  createPurchase,
  deleteComplaint,
  deletePurchase,
  listComplaints,
  listPurchases,
  updateComplaintStatus,
  updatePurchase,
} from './lib/db';
import { COMPLAINT_STATUS_LABELS } from './lib/complaints';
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
  return (
    <a className="brand" href="#/" aria-label="Pakka Bill, back to the ledger">
      <span className="brand__mark" aria-hidden="true">
        PB
      </span>
      <span className="brand__text">
        <span className="brand__name">Pakka Bill</span>
        <span className="brand__tag">Warranty ledger</span>
      </span>
    </a>
  );
}

export default function App() {
  const route = useHashRoute();
  const today = useToday();
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' });
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastCounter = useRef(0);
  const mainRef = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    setLoadState({ status: 'loading' });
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
          'Pakka Bill could not load your purchases from local storage.',
        ),
      });
    }
  }, []);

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
      showToast('Purchase added to your ledger.');
      window.location.replace('#/');
    },
    [showToast],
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
      showToast('Changes saved to your ledger.');
      window.location.replace(`#/purchase/${encodeURIComponent(id)}`);
    },
    [showToast],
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
      showToast('Purchase removed from your ledger.');
      window.location.replace('#/');
    },
    [showToast],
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
      showToast('Complaint saved to this item\u2019s history.');
      window.location.replace(
        `#/purchase/${encodeURIComponent(created.purchaseId)}`,
      );
    },
    [showToast],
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
        `Complaint marked ${COMPLAINT_STATUS_LABELS[status].toLowerCase()}.`,
      );
    },
    [showToast],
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
      showToast('Complaint deleted from this item\u2019s history.');
    },
    [showToast],
  );

  const headerAction =
    route.name === 'home'
      ? {
          href: '#/new',
          label: 'Add purchase',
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
              ? 'Back to purchase'
              : 'Back to ledger',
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
            title="This purchase isn't in your ledger."
            description="It may have been deleted, or the link belongs to a different browser. Your saved purchases are still waiting on the home screen."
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
            title="This purchase isn't in your ledger."
            description="It may have been deleted, or the link belongs to a different browser. Your saved purchases are still waiting on the home screen."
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
              title="This purchase isn't in your ledger."
              description="It may have been deleted, or the link belongs to a different browser. Pick another item from your saved purchases to start a complaint."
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

      default:
        content = (
          <NotFoundView
            eyebrow="404 · Off the page"
            title="This page isn't part of the ledger."
            description="The address may be mistyped. Head back to your purchases and pick up where you left off."
          />
        );
    }
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="site-header">
        <div className="shell site-header__inner">
          <Brand />
          <a
            className={`btn btn--small header-action ${
              headerAction.primary ? 'btn--ink' : 'btn--ghost'
            }`}
            href={headerAction.href}
          >
            <Icon name={headerAction.icon} size={17} />
            {headerAction.label}
          </a>
        </div>
      </header>

      <div className="shell">
        <main
          id="main"
          ref={mainRef}
          className="main"
          tabIndex={-1}
          aria-label="Pakka Bill"
        >
          {content}
        </main>

        <footer className="site-footer">
          <p className="site-footer__privacy">
            <Icon name="lock" size={14} />
            Your bills stay in this browser, on this device.
          </p>
          <p className="site-footer__note">
            Pakka Bill &middot; Every bill, a promise kept.
          </p>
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
              aria-label="Dismiss notification"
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
