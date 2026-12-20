import { Aperture, Camera, CameraOff, ImagePlus, RotateCcw, Search } from 'lucide-react';

export function LoadingScreen() {
  return (
    <div className="splash">
      <span className="splash-mark" aria-hidden="true">
        <Aperture size={32} />
      </span>
      <h1 className="splash-title">Lichtblick</h1>
      <p>Deine Momente werden geladen …</p>
    </div>
  );
}

export function ErrorScreen({ message }: { message: string }) {
  return (
    <div className="splash">
      <span className="splash-mark splash-mark-error" aria-hidden="true">
        <CameraOff size={30} />
      </span>
      <h1 className="splash-title">Lichtblick konnte nicht starten</h1>
      <p>
        Der Speicher deines Browsers ist gerade nicht erreichbar. Öffne die App in einem aktuellen Browser oder
        versuche es noch einmal. ({message})
      </p>
      <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
        <RotateCcw size={17} aria-hidden="true" />
        Erneut versuchen
      </button>
    </div>
  );
}

export function EmptyGallery({ onCamera, onGallery }: { onCamera: () => void; onGallery: () => void }) {
  return (
    <div className="empty-state">
      <div className="empty-art" aria-hidden="true">
        <span className="empty-ring" />
        <span className="empty-icon">
          <Camera size={30} strokeWidth={1.7} />
        </span>
        <span className="empty-dot empty-dot-one" />
        <span className="empty-dot empty-dot-two" />
      </div>
      <h2>Noch keine Fotos</h2>
      <p>
        Nimm deinen ersten Moment auf oder wähle ein Foto aus der Galerie. Danach gibst du ihm einen Namen, einen
        Untertitel und eine Kategorie.
      </p>
      <div className="empty-actions">
        <button type="button" className="btn btn-accent" onClick={onCamera}>
          <Camera size={18} aria-hidden="true" />
          Foto aufnehmen
        </button>
        <button type="button" className="btn btn-secondary" onClick={onGallery}>
          <ImagePlus size={18} aria-hidden="true" />
          Aus Galerie
        </button>
      </div>
    </div>
  );
}

type NoResultsProps = {
  query: string;
  activeLabel: string;
  onReset: () => void;
};

export function NoResults({ query, activeLabel, onReset }: NoResultsProps) {
  const hasQuery = query.length > 0;
  const hasCategory = activeLabel.length > 0;
  const text =
    hasQuery && hasCategory
      ? `Für „${query}“ in „${activeLabel}“ gibt es kein Foto. Probiere einen anderen Begriff oder setze den Filter zurück.`
      : hasQuery
        ? `Für „${query}“ haben wir kein Foto gefunden. Probiere z. B. „Heute“, „Dezember“ oder „14:30“ – oder einen Teil des Namens.`
        : `In „${activeLabel}“ gibt es noch keine Fotos. Wähle eine andere Kategorie oder nimm ein neues Foto auf.`;

  return (
    <div className="empty-state">
      <div className="empty-art empty-art-search" aria-hidden="true">
        <span className="empty-ring" />
        <span className="empty-icon">
          <Search size={29} strokeWidth={1.8} />
        </span>
        <span className="empty-dot empty-dot-one" />
        <span className="empty-dot empty-dot-two" />
      </div>
      <h2>Nichts gefunden</h2>
      <p>{text}</p>
      <div className="empty-actions">
        <button type="button" className="btn btn-primary" onClick={onReset}>
          <RotateCcw size={17} aria-hidden="true" />
          Filter zurücksetzen
        </button>
      </div>
    </div>
  );
}
