import { Aperture, Camera, Lock, Pencil, Search } from 'lucide-react';

export function StageIntro() {
  return (
    <>
      <span className="stage-watermark" aria-hidden="true">
        Lichtblick
      </span>
      <aside className="stage-copy" aria-hidden="true">
        <div className="stage-logo">
          <span className="brand-mark">
            <Aperture size={19} />
          </span>
          <span>Lichtblick</span>
        </div>
        <p className="stage-eyebrow">Dein Foto-Tagebuch</p>
        <p className="stage-headline">
          Jeder Moment verdient eine <em>Geschichte.</em>
        </p>
        <p className="stage-lead">
          Fotografiere direkt los, gib deinen Bildern einen Namen und Untertitel und finde sie mit einem Tipp wieder –
          nach Kategorie, Name oder Zeit.
        </p>
        <ul className="stage-features">
          <li>
            <span>
              <Camera size={18} />
            </span>
            <div>
              <strong>Aufnehmen</strong>
              <p>Kamera öffnen oder ein Foto aus der Galerie wählen.</p>
            </div>
          </li>
          <li>
            <span>
              <Pencil size={18} />
            </span>
            <div>
              <strong>Beschriften</strong>
              <p>Name, Untertitel, Kategorie und Zeitpunkt festhalten.</p>
            </div>
          </li>
          <li>
            <span>
              <Search size={18} />
            </span>
            <div>
              <strong>Wiederfinden</strong>
              <p>Suche nach „Dezember“, „Kaffee“ oder „14:30“.</p>
            </div>
          </li>
        </ul>
        <p className="stage-footnote">
          <Lock size={13} />
          Läuft im Browser und auf dem Handy. Deine Fotos bleiben auf deinem Gerät.
        </p>
      </aside>
    </>
  );
}
