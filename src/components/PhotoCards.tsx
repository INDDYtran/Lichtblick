import type { CSSProperties } from 'react';
import { CalendarDays, Clock3 } from 'lucide-react';
import type { Category, Photo } from '../types';
import { displayTitle, formatCardDate } from '../utils';

const ASPECTS = ['4 / 5', '3 / 4', '4 / 3', '1 / 1', '3 / 4', '4 / 3'];

type CardProps = {
  photo: Photo;
  category?: Category;
  onOpen: (id: string) => void;
};

export function FeaturedCard({ photo, category, onOpen }: CardProps) {
  const title = displayTitle(photo);
  const caption = photo.caption.trim();

  return (
    <button
      type="button"
      className="featured-card"
      onClick={() => onOpen(photo.id)}
      aria-label={`Foto „${title}“ öffnen`}
    >
      <img className="featured-img" src={photo.src} alt="" draggable={false} />
      <span className="featured-shade" aria-hidden="true" />
      <span className="featured-top">
        <span className="glass-chip">
          {category && <span className="cat-dot" style={{ background: category.color }} aria-hidden="true" />}
          {category?.name ?? 'Ohne Kategorie'}
        </span>
        <span className="featured-date">
          <Clock3 size={13} aria-hidden="true" />
          {formatCardDate(photo.takenAt)}
        </span>
      </span>
      <span className="featured-bottom">
        <span className="featured-title">{title}</span>
        {caption && <span className="featured-caption">{caption}</span>}
      </span>
    </button>
  );
}

type MasonryCardProps = {
  photo: Photo;
  category?: Category;
  aspect: string;
  delay: string;
  onOpen: (id: string) => void;
};

function MasonryCard({ photo, category, aspect, delay, onOpen }: MasonryCardProps) {
  const title = displayTitle(photo);
  const caption = photo.caption.trim();

  return (
    <button
      type="button"
      className="photo-card"
      style={{ '--delay': delay } as CSSProperties}
      onClick={() => onOpen(photo.id)}
      aria-label={`Foto „${title}“ öffnen`}
    >
      <span className="photo-frame" style={{ aspectRatio: aspect }}>
        <img src={photo.src} alt="" draggable={false} />
        {category && (
          <span className="photo-cat">
            <span className="cat-dot" style={{ background: category.color }} aria-hidden="true" />
            {category.name}
          </span>
        )}
      </span>
      <span className="photo-info">
        <span className="photo-title">{title}</span>
        {caption && <span className="photo-caption">{caption}</span>}
        <span className="photo-meta">
          <CalendarDays size={12} aria-hidden="true" />
          {formatCardDate(photo.takenAt)}
        </span>
      </span>
    </button>
  );
}

type MasonryProps = {
  photos: Photo[];
  categoryMap: Map<string, Category>;
  onOpen: (id: string) => void;
};

export function PhotoMasonry({ photos, categoryMap, onOpen }: MasonryProps) {
  const categoryOf = (photo: Photo) => (photo.categoryId ? categoryMap.get(photo.categoryId) : undefined);

  if (photos.length === 1) {
    const photo = photos[0];
    return (
      <div className="masonry masonry-single">
        <MasonryCard photo={photo} category={categoryOf(photo)} aspect="4 / 3" delay="0ms" onOpen={onOpen} />
      </div>
    );
  }

  const columns: { photo: Photo; index: number }[][] = [[], []];
  photos.forEach((photo, index) => {
    columns[index % 2].push({ photo, index });
  });

  return (
    <div className="masonry">
      {columns.map((column, columnIndex) => (
        <div className={`masonry-col ${columnIndex === 1 ? 'is-offset' : ''}`} key={columnIndex}>
          {column.map(({ photo, index }) => (
            <MasonryCard
              key={photo.id}
              photo={photo}
              category={categoryOf(photo)}
              aspect={ASPECTS[index % ASPECTS.length]}
              delay={`${Math.min(index, 7) * 40}ms`}
              onOpen={onOpen}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
