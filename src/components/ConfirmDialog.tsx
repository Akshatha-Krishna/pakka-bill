import { useEffect, useRef } from 'react';
import { Icon } from './Icon';

type ConfirmDialogProps = {
  open: boolean;
  itemName: string;
  busy: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDialog({
  open,
  itemName,
  busy,
  error,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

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
      aria-labelledby="confirm-title"
      aria-describedby="confirm-desc"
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
          <Icon name="trash" size={24} />
        </span>
        <h2 id="confirm-title">Delete this purchase?</h2>
        <p id="confirm-desc">
          <strong>{itemName}</strong> and its attached bill will be removed from
          this browser. This can&rsquo;t be undone.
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
            Keep it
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
                Deleting…
              </>
            ) : (
              <>
                <Icon name="trash" size={17} />
                Delete purchase
              </>
            )}
          </button>
        </div>
      </div>
    </dialog>
  );
}
