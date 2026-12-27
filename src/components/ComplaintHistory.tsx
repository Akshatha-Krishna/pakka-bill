import { useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import {
  COMPLAINT_STATUSES,
  getComplaintStatusLabel,
} from '../lib/complaints';
import { formatLongDate } from '../lib/display';
import { toLocalDateString } from '../lib/warranty';
import type {
  Complaint,
  ComplaintStatus,
  Language,
  Purchase,
} from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';
import { MessageActions } from './MessageActions';

type ComplaintHistoryProps = {
  purchase: Purchase;
  complaints: Complaint[];
  onUpdateStatus: (id: string, status: ComplaintStatus) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNotify: (message: string) => void;
};

function formatLoggedDate(createdAt: string, language: Language): string {
  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return createdAt;
  }
  return formatLongDate(toLocalDateString(date), language);
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim() !== '') {
    return error.message;
  }
  return fallback;
}

export function ComplaintHistory({
  purchase,
  complaints,
  onUpdateStatus,
  onDelete,
  onNotify,
}: ComplaintHistoryProps) {
  const { language, t } = useI18n();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Complaint | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const ordered = useMemo(
    () =>
      [...complaints].sort((a, b) => {
        const byCreated = b.createdAt.localeCompare(a.createdAt);
        if (byCreated !== 0) {
          return byCreated;
        }
        return b.id.localeCompare(a.id);
      }),
    [complaints],
  );

  async function handleStatusChange(
    complaint: Complaint,
    nextStatus: ComplaintStatus,
  ) {
    if (nextStatus === complaint.status) {
      return;
    }
    setStatusBusyId(complaint.id);
    setStatusError(null);
    try {
      await onUpdateStatus(complaint.id, nextStatus);
    } catch (error) {
      setStatusError(
        getErrorMessage(error, t('complaints.updateError')),
      );
    } finally {
      setStatusBusyId(null);
    }
  }

  function openDeleteDialog(complaint: Complaint) {
    setDeleteError(null);
    setDeleteTarget(complaint);
  }

  function closeDeleteDialog() {
    if (!deleting) {
      setDeleteTarget(null);
      setDeleteError(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) {
      return;
    }
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDelete(deleteTarget.id);
      if (expandedId === deleteTarget.id) {
        setExpandedId(null);
      }
      setDeleteTarget(null);
      setDeleting(false);
    } catch (error) {
      setDeleting(false);
      setDeleteError(
        getErrorMessage(error, t('complaints.deleteError')),
      );
    }
  }

  const countLabel =
    ordered.length === 0
      ? t('complaints.noneLogged')
      : ordered.length === 1
        ? t('complaints.countOne')
        : t('complaints.countMany', { count: ordered.length });

  return (
    <section className="detail-card" aria-labelledby="complaints-title">
      <div className="detail-card__head">
        <h2 id="complaints-title">{t('complaints.title')}</h2>
        <span className="detail-card__aside">
          <Icon name="alert-triangle" size={14} />
          {countLabel}
        </span>
      </div>

      {ordered.length === 0 ? (
        <div className="bill-empty">
          <span className="bill-empty__icon" aria-hidden="true">
            <Icon name="chat" size={24} />
          </span>
          <div>
            <strong>{t('complaints.emptyTitle')}</strong>
            <p>{t('complaints.emptyBody')}</p>
          </div>
          <a
            href={`#/broken/${encodeURIComponent(purchase.id)}`}
            className="btn btn--ghost btn--small"
          >
            <Icon name="alert-triangle" size={16} />
            {t('complaints.somethingBroke')}
          </a>
        </div>
      ) : (
        <ul className="complaint-list">
          {ordered.map((complaint) => {
            const expanded = expandedId === complaint.id;
            const messageId = `complaint-message-${complaint.id}`;
            const statusId = `complaint-status-${complaint.id}`;
            return (
              <li
                key={complaint.id}
                className={`complaint-item complaint-item--${complaint.status}`}
              >
                <div className="complaint-item__top">
                  <div className="complaint-item__heading">
                    <p className="complaint-item__date">
                      <Icon name="calendar" size={13} />
                      <time dateTime={complaint.createdAt}>
                        {formatLoggedDate(complaint.createdAt, language)}
                      </time>
                    </p>
                    <p className="complaint-item__fault">{complaint.fault}</p>
                    <p className="complaint-item__started">
                      {t('complaints.faultStarted', {
                        date: formatLongDate(complaint.startedDate, language),
                      })}
                    </p>
                  </div>
                  <span
                    className={`status-pill complaint-status complaint-status--${complaint.status}`}
                  >
                    <span className="status-pill__dot" aria-hidden="true" />
                    {getComplaintStatusLabel(complaint.status, language)}
                  </span>
                </div>

                <div className="complaint-item__controls">
                  <div className="complaint-item__status">
                    <label htmlFor={statusId} className="micro-label">
                      {t('complaints.statusLabel')}
                    </label>
                    <select
                      id={statusId}
                      className="input input--compact"
                      value={complaint.status}
                      onChange={(event) =>
                        void handleStatusChange(
                          complaint,
                          event.target.value as ComplaintStatus,
                        )
                      }
                      disabled={statusBusyId === complaint.id}
                      aria-busy={statusBusyId === complaint.id}
                    >
                      {COMPLAINT_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {getComplaintStatusLabel(status, language)}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="complaint-item__actions">
                    <button
                      type="button"
                      className="btn btn--ghost btn--small"
                      aria-expanded={expanded}
                      aria-controls={messageId}
                      onClick={() =>
                        setExpandedId(expanded ? null : complaint.id)
                      }
                    >
                      <Icon name="file-text" size={15} />
                      {expanded
                        ? t('complaints.hideMessage')
                        : t('complaints.reopenMessage')}
                    </button>
                    <button
                      type="button"
                      className="btn btn--danger-ghost btn--small"
                      onClick={() => openDeleteDialog(complaint)}
                    >
                      <Icon name="trash" size={15} />
                      {t('complaints.delete')}
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div id={messageId} className="complaint-item__message">
                    <p className="complaint-message-text">{complaint.message}</p>
                    <MessageActions
                      message={complaint.message}
                      itemName={purchase.itemName}
                      supportContact={purchase.supportContact}
                      language={complaint.language}
                      onNotify={onNotify}
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {statusError && (
        <p className="field__error" role="alert">
          <Icon name="alert-circle" size={15} />
          <span>{statusError}</span>
        </p>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        busy={deleting}
        error={deleteError}
        title={t('complaints.deleteTitle')}
        description={t('complaints.deleteBody', {
          fault: deleteTarget?.fault ?? '',
        })}
        confirmLabel={t('complaints.deleteConfirm')}
        busyLabel={t('complaints.deleting')}
        onCancel={closeDeleteDialog}
        onConfirm={() => void handleConfirmDelete()}
      />
    </section>
  );
}
