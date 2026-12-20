import { Camera, Images, Tags } from 'lucide-react';

type Props = {
  active: 'photos' | 'categories';
  inactive?: boolean;
  onPhotos: () => void;
  onCamera: () => void;
  onCategories: () => void;
};

export function BottomNav({ active, inactive = false, onPhotos, onCamera, onCategories }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Hauptnavigation" inert={inactive || undefined}>
      <button
        type="button"
        className={`nav-item ${active === 'photos' ? 'is-active' : ''}`}
        onClick={onPhotos}
        aria-current={active === 'photos' ? 'page' : undefined}
      >
        <Images size={21} aria-hidden="true" />
        <span>Fotos</span>
      </button>
      <button type="button" className="nav-camera" onClick={onCamera} aria-label="Foto aufnehmen">
        <span className="nav-camera-circle" aria-hidden="true">
          <Camera size={24} strokeWidth={2.2} />
        </span>
        <span className="nav-camera-label">Aufnehmen</span>
      </button>
      <button
        type="button"
        className={`nav-item ${active === 'categories' ? 'is-active' : ''}`}
        onClick={onCategories}
        aria-current={active === 'categories' ? 'page' : undefined}
      >
        <Tags size={21} aria-hidden="true" />
        <span>Kategorien</span>
      </button>
    </nav>
  );
}
