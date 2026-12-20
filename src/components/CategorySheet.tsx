import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, LoaderCircle, Plus, Trash2, X } from 'lucide-react';
import { CATEGORY_COLORS, MAX_CATEGORY } from '../constants';
import { useModalFocus } from '../hooks/useModalFocus';
import type { AddCategoryResult, Category, CategorySheetMode } from '../types';
import { countLabel, nextCategoryColor } from '../utils';

type Props = {
  mode: CategorySheetMode;
  initialName?: string;
  categories: Category[];
  counts: Map<string, number>;
  onClose: () => void;
  onAdd: (name: string, color: string) => Promise<AddCategoryResult>;
  onRequestDelete: (category: Category) => void;
};

export function CategorySheet({
  mode,
  initialName = '',
  categories,
  counts,
  onClose,
  onAdd,
  onRequestDelete,
}: Props) {
  const isAdd = mode === 'add';
  const [name, setName] = useState(initialName);
  const [color, setColor] = useState(() => nextCategoryColor(categories));
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const sheetRef = useModalFocus<HTMLElement>(isAdd ? '#cat-name' : '.sheet-head .icon-btn');
  const trimmed = name.trim();

  useEffect(() => {
    if (!isAdd) return;
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 280);
    return () => window.clearTimeout(timer);
  }, [isAdd]);

  const close = () => {
    if (!saving) onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed || saving) return;
    setSaving(true);
    try {
      const result = await onAdd(trimmed, color);
      if (result.ok && !result.closed) {
        setName('');
        setColor(nextCategoryColor(categories, color));
        inputRef.current?.focus();
      }
    } finally {
      setSaving(false);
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
            <p className="sheet-kicker">{isAdd ? 'Eigene Kategorie' : countLabel(categories.length, 'Kategorie', 'Kategorien')}</p>
            <h2 id="sheet-title">{isAdd ? 'Kategorie hinzufügen' : 'Kategorien'}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={close} disabled={saving} aria-label="Schließen">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <p className="sheet-lead">
          {isAdd
            ? 'Schreib den Namen deiner Kategorie und wähle eine Farbe. Sie erscheint danach als Filter über deinen Fotos.'
            : 'Lege neue Kategorien an oder lösche, die du nicht mehr brauchst. Deine Fotos bleiben dabei erhalten.'}
        </p>

        {!isAdd && categories.length > 0 && (
          <ul className="cat-manage-list">
            {categories.map((category) => {
              const count = counts.get(category.id) ?? 0;
              return (
                <li key={category.id}>
                  <span className="cat-swatch" style={{ background: category.color }} aria-hidden="true" />
                  <div className="cat-manage-text">
                    <strong>{category.name}</strong>
                    <span>{countLabel(count, 'Foto', 'Fotos')}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-btn subtle-danger"
                    onClick={() => onRequestDelete(category)}
                    aria-label={`Kategorie „${category.name}“ löschen`}
                  >
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <form className="cat-form" onSubmit={handleSubmit}>
          <label className="cat-form-label" htmlFor="cat-name">
            {isAdd ? 'Name der Kategorie' : 'Neue Kategorie'}
          </label>
          <div className="cat-input-wrap">
            <input
              ref={inputRef}
              id="cat-name"
              className="text-input"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="z. B. Natur, Familie, Arbeit …"
              maxLength={MAX_CATEGORY}
              autoComplete="off"
              enterKeyHint="done"
            />
            <span className="cat-input-count" aria-hidden="true">
              {name.length}/{MAX_CATEGORY}
            </span>
          </div>
          <span className="cat-form-label" id="cat-color-label">
            Farbe
          </span>
          <div className="color-row" role="radiogroup" aria-labelledby="cat-color-label">
            {CATEGORY_COLORS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={color === option.value}
                aria-label={option.name}
                className={`color-dot ${color === option.value ? 'is-selected' : ''}`}
                style={{ background: option.value }}
                onClick={() => setColor(option.value)}
              >
                {color === option.value && <Check size={15} strokeWidth={3} aria-hidden="true" />}
              </button>
            ))}
          </div>
          <button type="submit" className="btn btn-accent btn-block" disabled={!trimmed || saving}>
            {saving ? (
              <>
                <LoaderCircle size={18} className="spin" aria-hidden="true" />
                Wird gespeichert …
              </>
            ) : (
              <>
                <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
                {isAdd ? 'Kategorie hinzufügen' : 'Kategorie anlegen'}
              </>
            )}
          </button>
        </form>

        {isAdd && categories.length > 0 && (
          <div className="sheet-existing">
            <span className="cat-form-label">Vorhandene Kategorien</span>
            <div className="existing-chips">
              {categories.map((category) => (
                <span className="existing-chip" key={category.id}>
                  <span className="cat-dot" style={{ background: category.color }} aria-hidden="true" />
                  {category.name}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
