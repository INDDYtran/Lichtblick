import { ArrowLeft, CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import type { Category, Photo } from '../types';
import { displayTitle, formatCompactDate, formatTime, relativeDayLabel } from '../utils';

type Props = {
  photo: Photo;
  category?: Category;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function PhotoDetail({ photo, category, onClose, onEdit, onDelete }: Props) {
  const title = displayTitle(photo);
  const caption = photo.caption.trim();
  const relative = relativeDayLabel(photo.takenAt);
  const screenRef = useModalFocus<HTMLElement>('.detail-topbar .viewer-btn');

  return (
    <section ref={screenRef} className="detail-screen" aria-label="Fotoansicht" tabIndex={-1}>
      <div className="detail-stage">
        <img className="detail-bg" src={photo.src} alt="" aria-hidden="true" draggable={false} />
        <img className="detail-img" src={photo.src} alt={title} draggable={false} />
        <div className="detail-topbar">
          <button type="button" className="viewer-btn" onClick={onClose} aria-label="Zurück zu den Fotos">
            <ArrowLeft size={21} aria-hidden="true" />
          </button>
          <button type="button" className="viewer-btn" onClick={onEdit} aria-label="Foto bearbeiten">
            <Pencil size={17} aria-hidden="true" />
          </button>
        </div>
        <div className="detail-overlay">
          <span className="detail-category">
            {category && <span className="cat-dot" style={{ background: category.color }} aria-hidden="true" />}
            {category?.name ?? 'Ohne Kategorie'}
          </span>
          <h1 className="detail-title">{title}</h1>
          {caption && <p className="detail-caption">{caption}</p>}
        </div>
      </div>

      <div className="detail-sheet">
        <div className="detail-meta-grid">
          <div className="detail-meta-item">
            <span className="meta-icon" aria-hidden="true">
              <CalendarDays size={17} />
            </span>
            <div>
              <span className="meta-label">Aufgenommen</span>
              <span className="meta-value">{formatCompactDate(photo.takenAt)}</span>
              <span className="meta-sub">
                {formatTime(photo.takenAt)} Uhr{relative ? ` · ${relative}` : ''}
              </span>
            </div>
          </div>
          <div className="detail-meta-item">
            <span className="meta-icon" aria-hidden="true">
              {category ? (
                <span className="cat-dot meta-dot" style={{ background: category.color }} />
              ) : (
                <span className="cat-dot meta-dot is-empty" />
              )}
            </span>
            <div>
              <span className="meta-label">Kategorie</span>
              <span className="meta-value">{category?.name ?? 'Ohne Kategorie'}</span>
              <span className="meta-sub">{category ? 'Als Filter verfügbar' : 'Noch nicht zugeordnet'}</span>
            </div>
          </div>
        </div>
        <div className="detail-actions">
          <button type="button" className="btn btn-primary btn-grow" onClick={onEdit}>
            <Pencil size={17} aria-hidden="true" />
            Bearbeiten
          </button>
          <button type="button" className="btn btn-outline-danger" onClick={onDelete}>
            <Trash2 size={17} aria-hidden="true" />
            Löschen
          </button>
        </div>
      </div>
    </section>
  );
}
