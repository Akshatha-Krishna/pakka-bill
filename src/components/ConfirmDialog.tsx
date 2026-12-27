import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import { useI18n } from '../i18n';
import { Icon, type IconName } from './Icon';

type ConfirmDialogProps = {
  open: boolean;
  itemName?: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  title?: string;
  description?: ReactNode;
  confirmLabel?: string;
  busyLabel?: string;
  cancelLabel?: string;
  icon?: IconName;
};

export function ConfirmDialog({
  open,
  itemName,
  busy,
  error,
  onCancel,
  onConfirm,
  title,
  description,
  confirmLabel,
  busyLabel,
  cancelLabel,
  icon = 'trash',
}: ConfirmDialogProps) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open) {
      if (!dialog.open) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement
            ? document.activeElement
            : null;
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const resolvedTitle = title ?? t('dialog.deletePurchaseTitle');
  const resolvedConfirmLabel = confirmLabel ?? t('dialog.deletePurchaseConfirm');
  const resolvedBusyLabel = busyLabel ?? t('dialog.deleting');
  const resolvedCancelLabel = cancelLabel ?? t('dialog.keepIt');

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) {
          onCancel();
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onCancel();
        }
      }}
    >
      <div className="confirm-dialog__panel">
        <span className="confirm-dialog__icon" aria-hidden="true">
          <Icon name={icon} size={24} />
        </span>
        <h2 id={titleId}>{resolvedTitle}</h2>
        <p id={descId}>
          {description ?? t('dialog.deletePurchaseBody', { item: itemName ?? '' })}
        </p>

        {error && (
          <p className="confirm-dialog__error" role="alert">
            <Icon name="alert-circle" size={16} />
            <span>{error}</span>
          </p>
        )}

        <div className="confirm-dialog__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={onCancel}
            disabled={busy}
            autoFocus
          >
            {resolvedCancelLabel}
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onConfirm}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <>
                <span className="spinner" aria-hidden="true" />
                {resolvedBusyLabel}
              </>
            ) : (
              <>
                <Icon name={icon} size={17} />
                {resolvedConfirmLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
