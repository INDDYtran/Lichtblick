import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Check, Download, FileJson, Images, LoaderCircle, ShieldCheck, Tags, Upload, X } from 'lucide-react';
import { MAX_BACKUP_BYTES, parseBackup, type BackupData } from '../backup';
import { useModalFocus } from '../hooks/useModalFocus';
import { countLabel } from '../utils';

type Props = {
  photoCount: number;
  categoryCount: number;
  onClose: () => void;
  onExport: () => Promise<void>;
  onImport: (backup: BackupData) => Promise<void>;
};

function formatBackupDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'unbekanntem Datum';
  return date.toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function BackupSheet({ photoCount, categoryCount, onClose, onExport, onImport }: Props) {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pending, setPending] = useState<{ fileName: string; backup: BackupData } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const importButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const busy = exporting || importing;
  const sheetRef = useModalFocus<HTMLElement>('.backup-action-primary');

  useEffect(() => {
    if (pending) confirmButtonRef.current?.focus({ preventScroll: true });
  }, [pending, importing]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [busy, onClose]);

  const close = () => {
    if (!busy) onClose();
  };

  const handleExport = async () => {
    if (busy) return;
    setError(null);
    setExporting(true);
    try {
      await onExport();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backup konnte nicht erstellt werden. Bitte versuche es erneut.');
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError(null);
    setPending(null);
    if (file.size > MAX_BACKUP_BYTES) {
      setError('Die Datei ist zu groß. Bitte wähle eine Backup-Datei unter 300 MB.');
      return;
    }
    try {
      setPending({ fileName: file.name, backup: parseBackup(await file.text()) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Die Datei konnte nicht gelesen werden.');
    }
  };

  const clearPending = () => {
    setPending(null);
    setError(null);
    requestAnimationFrame(() => importButtonRef.current?.focus({ preventScroll: true }));
  };

  const handleImport = async () => {
    if (!pending || busy) return;
    setError(null);
    setImporting(true);
    try {
      await onImport(pending.backup);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import hat nicht geklappt. Bitte versuche es erneut.');
      setImporting(false);
    }
  };

  return (
    <div className="sheet-layer" role="presentation" onClick={close}>
      <section
        ref={sheetRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sheet-handle" aria-hidden="true" />
        <header className="sheet-head">
          <div>
            <p className="sheet-kicker">Sicherung</p>
            <h2 id="sheet-title">Backup</h2>
          </div>
          <button type="button" className="icon-btn" onClick={close} disabled={busy} aria-label="Schließen">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <p className="sheet-lead">
          Sichere alle Fotos mit Namen, Untertiteln, Kategorien und Zeiten in einer Datei. Du kannst diese Datei später
          wieder einlesen.
        </p>

        <div className="backup-summary">
          <div className="backup-summary-item">
            <span className="backup-summary-icon" aria-hidden="true">
              <Images size={17} />
            </span>
            <div>
              <strong>{photoCount}</strong>
              <span>{photoCount === 1 ? 'Foto' : 'Fotos'}</span>
            </div>
          </div>
          <span className="backup-summary-divider" aria-hidden="true" />
          <div className="backup-summary-item">
            <span className="backup-summary-icon" aria-hidden="true">
              <Tags size={17} />
            </span>
            <div>
              <strong>{categoryCount}</strong>
              <span>{categoryCount === 1 ? 'Kategorie' : 'Kategorien'}</span>
            </div>
          </div>
        </div>

        {pending ? (
          <div className="backup-confirm">
            <div className="backup-file">
              <FileJson size={19} aria-hidden="true" />
              <div>
                <strong>{pending.fileName}</strong>
                <span>Backup vom {formatBackupDate(pending.backup.exportedAt)}</span>
              </div>
            </div>
            <div className="backup-counts">
              <span>{countLabel(pending.backup.photos.length, 'Foto', 'Fotos')}</span>
              <span>{countLabel(pending.backup.categories.length, 'Kategorie', 'Kategorien')}</span>
            </div>
            <p>
              Vorhandene Fotos bleiben erhalten. Ist ein Foto schon vorhanden, wird es mit der Version aus dem Backup
              aktualisiert.
            </p>
            <div className="backup-confirm-actions">
              <button type="button" className="btn btn-ghost" onClick={clearPending} disabled={importing}>
                Andere Datei
              </button>
              <button
                ref={confirmButtonRef}
                type="button"
                className="btn btn-primary btn-grow"
                onClick={() => void handleImport()}
                disabled={importing}
              >
                {importing ? (
                  <>
                    <LoaderCircle size={18} className="spin" aria-hidden="true" />
                    Wird importiert …
                  </>
                ) : (
                  <>
                    <Check size={18} strokeWidth={2.6} aria-hidden="true" />
                    Jetzt importieren
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="backup-actions">
              <button
                type="button"
                className="backup-action backup-action-primary"
                onClick={() => void handleExport()}
                disabled={busy}
              >
                <span className="backup-action-icon" aria-hidden="true">
                  {exporting ? <LoaderCircle size={20} className="spin" /> : <Download size={20} />}
                </span>
                <span className="backup-action-text">
                  <strong>{exporting ? 'Backup wird erstellt …' : 'Backup exportieren'}</strong>
                  <span>Alle Fotos, Untertitel und Kategorien in einer Datei speichern.</span>
                </span>
              </button>
              <button
                ref={importButtonRef}
                type="button"
                className="backup-action"
                onClick={() => fileRef.current?.click()}
                disabled={busy}
              >
                <span className="backup-action-icon" aria-hidden="true">
                  <Upload size={20} />
                </span>
                <span className="backup-action-text">
                  <strong>Backup importieren</strong>
                  <span>Eine Backup-Datei auswählen und Fotos wiederherstellen.</span>
                </span>
              </button>
            </div>
            <p className="backup-note">
              <ShieldCheck size={15} aria-hidden="true" />
              Beim Importieren bleiben vorhandene Fotos erhalten. Fotos mit derselben Kennung werden aus dem Backup
              aktualisiert.
            </p>
          </>
        )}

        {error && (
          <p className="backup-error" role="alert">
            {error}
          </p>
        )}

        <input
          ref={fileRef}
          className="visually-hidden"
          type="file"
          accept=".json,application/json"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(event) => void handleFileChange(event)}
        />
      </section>
    </div>
  );
}
