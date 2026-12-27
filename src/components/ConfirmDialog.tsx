import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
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
  title = 'Delete this purchase?',
  description,
  confirmLabel = 'Delete purchase',
  busyLabel = 'Deleting…',
  cancelLabel = 'Keep it',
  icon = 'trash',
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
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
        <h2 id={titleId}>{title}</h2>
        <p id={descId}>
          {description ?? (
            <>
              <strong>{itemName}</strong> and its attached bill and complaint
              history will be removed from this browser. This can&rsquo;t be
              undone.
            </>
          )}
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
            {cancelLabel}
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
                {busyLabel}
              </>
            ) : (
              <>
                <Icon name={icon} size={17} />
                {confirmLabel}
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
