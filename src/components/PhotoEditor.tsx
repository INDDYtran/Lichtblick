import { useEffect, useState, type FormEvent } from 'react';
import { CalendarDays, Check, Clock3, LoaderCircle, Plus, X } from 'lucide-react';
import { MAX_CAPTION, MAX_TITLE } from '../constants';
import { useModalFocus } from '../hooks/useModalFocus';
import type { Category, DraftPhoto, EditorUpdates } from '../types';
import { fromDateAndTime, toDateInput, toTimeInput } from '../utils';

type Props = {
  draft: DraftPhoto;
  categories: Category[];
  onCancel: () => void;
  onSave: (updates: EditorUpdates) => Promise<boolean>;
  onNewCategory: () => void;
};

export function PhotoEditor({ draft, categories, onCancel, onSave, onNewCategory }: Props) {
  const [title, setTitle] = useState(draft.title);
  const [caption, setCaption] = useState(draft.caption);
  const [categoryId, setCategoryId] = useState<string | null>(draft.categoryId);
  const [dateStr, setDateStr] = useState(() => toDateInput(draft.takenAt));
  const [timeStr, setTimeStr] = useState(() => toTimeInput(draft.takenAt));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const editorRef = useModalFocus<HTMLElement>('.editor-head .icon-btn');

  useEffect(() => {
    setCategoryId(draft.categoryId);
  }, [draft.categoryId]);

  useEffect(() => {
    if (saving) editorRef.current?.focus({ preventScroll: true });
  }, [saving, editorRef]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;
    if (!dateStr) {
      setError('Bitte wähle ein Datum für das Foto.');
      return;
    }
    const takenAt = fromDateAndTime(dateStr, timeStr || '12:00');
    if (takenAt === null) {
      setError('Datum oder Uhrzeit ist ungültig.');
      return;
    }
    setError(null);
    setSaving(true);
    const ok = await onSave({
      title: title.trim(),
      caption: caption.trim(),
      categoryId,
      takenAt,
    });
    if (!ok) setSaving(false);
  };

  return (
    <section
      ref={editorRef}
      className="editor-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="editor-title"
      aria-busy={saving || undefined}
      tabIndex={-1}
    >
      <header className="editor-head">
        <button type="button" className="icon-btn" onClick={onCancel} aria-label="Bearbeiten schließen" disabled={saving}>
          <X size={20} aria-hidden="true" />
        </button>
        <div>
          <p className="editor-kicker">{draft.isNew ? 'Neues Foto' : 'Foto bearbeiten'}</p>
          <h1 id="editor-title">{draft.isNew ? 'Foto beschriften' : 'Details anpassen'}</h1>
        </div>
      </header>

      <form className="editor-form" onSubmit={handleSubmit} noValidate>
        <div className="editor-scroll">
          <div className="editor-preview">
            <img src={draft.src} alt="Vorschau des Fotos" draggable={false} />
            {draft.isNew && <span className="new-badge">Neu</span>}
          </div>

          <div className="form-field">
            <div className="label-row">
              <label htmlFor="photo-title">Name</label>
              <span className="field-count">
                {title.length}/{MAX_TITLE}
              </span>
            </div>
            <input
              id="photo-title"
              className="text-input"
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="z. B. Sonnenuntergang am See"
              maxLength={MAX_TITLE}
              autoComplete="off"
              enterKeyHint="next"
            />
          </div>

          <div className="form-field">
            <div className="label-row">
              <label htmlFor="photo-caption">Untertitel</label>
              <span className="field-count">
                {caption.length}/{MAX_CAPTION}
              </span>
            </div>
            <textarea
              id="photo-caption"
              className="text-input textarea"
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Was macht diesen Moment besonders?"
              maxLength={MAX_CAPTION}
              rows={3}
            />
          </div>

          <div className="form-field">
            <span className="field-label">Kategorie</span>
            <div className="cat-picker">
              <button
                type="button"
                className={`cat-choice ${categoryId === null ? 'is-selected' : ''}`}
                onClick={() => setCategoryId(null)}
              >
                Ohne Kategorie
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`cat-choice ${categoryId === category.id ? 'is-selected' : ''}`}
                  onClick={() => setCategoryId(category.id)}
                >
                  <span className="cat-dot" style={{ background: category.color }} aria-hidden="true" />
                  {category.name}
                  {categoryId === category.id && <Check size={13} strokeWidth={2.8} aria-hidden="true" />}
                </button>
              ))}
              <button type="button" className="cat-choice cat-choice-add" onClick={onNewCategory}>
                <Plus size={14} strokeWidth={2.6} aria-hidden="true" />
                Neue Kategorie
              </button>
            </div>
          </div>

          <div className="form-field">
            <span className="field-label">Aufgenommen am</span>
            <div className="date-row">
              <label className="date-box">
                <span>
                  <CalendarDays size={14} aria-hidden="true" />
                  Datum
                </span>
                <input
                  type="date"
                  value={dateStr}
                  onChange={(event) => {
                    setDateStr(event.target.value);
                    setError(null);
                  }}
                  aria-label="Datum"
                />
              </label>
              <label className="date-box">
                <span>
                  <Clock3 size={14} aria-hidden="true" />
                  Uhrzeit
                </span>
                <input
                  type="time"
                  value={timeStr}
                  onChange={(event) => setTimeStr(event.target.value)}
                  aria-label="Uhrzeit"
                />
              </label>
            </div>
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
          </div>

          <p className="editor-note">
            Name, Untertitel und Datum kannst du jederzeit ändern. So findest du das Foto später über die Suche wieder.
          </p>
        </div>

        <footer className="editor-foot">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={saving}>
            Abbrechen
          </button>
          <button type="submit" className="btn btn-primary btn-grow" disabled={saving}>
            {saving ? (
              <>
                <LoaderCircle size={18} className="spin" aria-hidden="true" />
                Wird gespeichert …
              </>
            ) : (
              <>
                <Check size={18} strokeWidth={2.6} aria-hidden="true" />
                {draft.isNew ? 'Foto speichern' : 'Änderungen speichern'}
              </>
            )}
          </button>
        </footer>
      </form>
    </section>
  );
}
