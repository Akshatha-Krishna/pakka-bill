import { useId, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { useI18n } from '../i18n';
import {
  exportBackup,
  parseBackup,
  suggestBackupFileName,
  type BackupData,
  type BackupErrorCode,
} from '../lib/backup';
import { importData, type ImportMode } from '../lib/db';
import type { Complaint, Purchase } from '../types';
import { ConfirmDialog } from './ConfirmDialog';
import { Icon } from './Icon';

type BackupViewProps = {
  purchases: Purchase[];
  complaints: Complaint[];
  today: string;
  onImported: (mode: ImportMode) => Promise<void> | void;
  onNotify: (message: string) => void;
};

type Candidate = {
  data: BackupData;
  fileName: string;
};

function errorKey(code: BackupErrorCode) {
  switch (code) {
    case 'invalidJson':
      return 'backup.invalidJson' as const;
    case 'notBackup':
      return 'backup.notBackup' as const;
    case 'unsupportedVersion':
      return 'backup.unsupported' as const;
    default:
      return 'backup.invalidData' as const;
  }
}

export function BackupView({
  purchases,
  complaints,
  today,
  onImported,
  onNotify,
}: BackupViewProps) {
  const { t } = useI18n();
  const fileInputId = useId();
  const errorId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [validating, setValidating] = useState(false);
  const [busyMode, setBusyMode] = useState<ImportMode | null>(null);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const purchaseLabel = (count: number) =>
    t(count === 1 ? 'home.purchaseOne' : 'home.purchaseMany', { count });
  const complaintLabel = (count: number) =>
    t(count === 1 ? 'complaints.countOne' : 'complaints.countMany', { count });

  async function handleExport() {
    if (exporting) {
      return;
    }
    setExporting(true);
    try {
      const text = await exportBackup(purchases, complaints);
      const blob = new Blob([text], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = suggestBackupFileName(today);
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      onNotify(
        t(
          purchases.length === 0 && complaints.length === 0
            ? 'backup.exportEmptyToast'
            : 'backup.exportedToast',
        ),
      );
    } catch {
      onNotify(t('backup.readError'));
    } finally {
      setExporting(false);
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    setValidating(true);
    setCandidate(null);
    setErrorMessage(null);
    setImportError(null);
    try {
      const text = await file.text();
      const result = parseBackup(text);
      if (!result.ok) {
        setErrorMessage(t(errorKey(result.error)));
      } else {
        setCandidate({ data: result.data, fileName: file.name });
      }
    } catch {
      setErrorMessage(t('backup.readError'));
    } finally {
      setValidating(false);
    }
  }

  async function runImport(mode: ImportMode) {
    if (!candidate || busyMode) {
      return;
    }
    setBusyMode(mode);
    setImportError(null);
    try {
      await importData(mode, candidate.data);
      await onImported(mode);
      setCandidate(null);
      setReplaceOpen(false);
      onNotify(
        t(mode === 'replace' ? 'backup.replaceDone' : 'backup.mergeDone'),
      );
    } catch {
      setImportError(t('backup.importError'));
    } finally {
      setBusyMode(null);
    }
  }

  function handleChooseAnother() {
    fileInputRef.current?.click();
  }

  const candidatePurchases = candidate?.data.purchases.length ?? 0;
  const candidateComplaints = candidate?.data.complaints.length ?? 0;

  return (
    <div className="form-page backup-page">
      <header className="page-heading">
        <p className="eyebrow">{t('backup.eyebrow')}</p>
        <h1 id="backup-title">{t('backup.title')}</h1>
        <p>{t('backup.lede')}</p>
      </header>

      <div className="backup-grid">
        <section className="detail-card backup-card" aria-labelledby="export-title">
          <div className="review-head">
            <span className="review-step" aria-hidden="true">
              <Icon name="upload" size={19} />
            </span>
            <div>
              <h2 id="export-title">{t('backup.exportTitle')}</h2>
              <p className="backup-card__body">
                {t('backup.exportBody', {
                  purchases: purchaseLabel(purchases.length),
                  complaints: complaintLabel(complaints.length),
                })}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => void handleExport()}
            disabled={exporting}
            aria-busy={exporting}
          >
            <Icon name="upload" size={18} />
            {t('backup.exportButton')}
          </button>
        </section>

        <section
          className="detail-card backup-card"
          aria-labelledby="import-title"
        >
          <div className="review-head">
            <span className="review-step" aria-hidden="true">
              <Icon name="receipt" size={19} />
            </span>
            <div>
              <h2 id="import-title">{t('backup.importTitle')}</h2>
              <p className="backup-card__body">{t('backup.importBody')}</p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            id={fileInputId}
            className="sr-only"
            type="file"
            accept=".json,application/json"
            onChange={(event) => void handleFileChange(event)}
            aria-describedby={errorMessage ? errorId : undefined}
          />
          <div className="backup-card__actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={handleChooseAnother}
              disabled={validating || busyMode !== null}
              aria-busy={validating}
            >
              <Icon name="file-text" size={18} />
              {validating ? t('backup.validating') : t('backup.chooseFile')}
            </button>
          </div>

          {errorMessage && (
            <div
              id={errorId}
              className="form-banner backup-error"
              role="alert"
              tabIndex={-1}
            >
              <Icon name="alert-circle" size={20} />
              <div>
                <strong>{t('backup.invalidTitle')}</strong>
                <p>{errorMessage}</p>
              </div>
            </div>
          )}

          {candidate && (
            <div className="backup-candidate">
              <p className="backup-candidate__summary" role="status">
                {t('backup.fileSummary', {
                  file: candidate.fileName,
                  purchases: purchaseLabel(candidatePurchases),
                  complaints: complaintLabel(candidateComplaints),
                })}
              </p>
              <h3>{t('backup.chooseModeTitle')}</h3>
              <p className="backup-card__body">{t('backup.chooseModeBody')}</p>

              {importError && !replaceOpen && (
                <p className="field__error" role="alert">
                  <Icon name="alert-circle" size={15} />
                  <span>{importError}</span>
                </p>
              )}

              <div className="backup-modes">
                <div className="backup-mode">
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => void runImport('merge')}
                    disabled={busyMode !== null}
                    aria-busy={busyMode === 'merge'}
                  >
                    {busyMode === 'merge' ? (
                      <>
                        <span className="spinner" aria-hidden="true" />
                        {t('backup.importing')}
                      </>
                    ) : (
                      t('backup.mergeButton')
                    )}
                  </button>
                  <p className="field__hint">{t('backup.mergeHint')}</p>
                </div>
                <div className="backup-mode">
                  <button
                    type="button"
                    className="btn btn--danger-ghost"
                    onClick={() => {
                      setImportError(null);
                      setReplaceOpen(true);
                    }}
                    disabled={busyMode !== null}
                  >
                    {t('backup.replaceButton')}
                  </button>
                  <p className="field__hint">{t('backup.replaceHint')}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={replaceOpen}
        busy={busyMode === 'replace'}
        error={importError}
        icon="refresh"
        title={t('backup.replaceConfirmTitle')}
        description={t('backup.replaceConfirmBody', {
          purchases: purchaseLabel(candidatePurchases),
          complaints: complaintLabel(candidateComplaints),
        })}
        cancelLabel={t('backup.keepData')}
        confirmLabel={t('backup.replaceConfirm')}
        busyLabel={t('backup.importing')}
        onCancel={() => {
          if (!busyMode) {
            setReplaceOpen(false);
            setImportError(null);
          }
        }}
        onConfirm={() => void runImport('replace')}
      />

      <p className="backup-back">
        <a href="#/" className="btn btn--ghost btn--small">
          <Icon name="arrow-left" size={16} />
          {t('app.backToLedger')}
        </a>
      </p>
    </div>
  );
}
