import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, ImagePlus, LoaderCircle, Lock, SwitchCamera, X } from 'lucide-react';
import { useModalFocus } from '../hooks/useModalFocus';
import { canvasToBlob } from '../utils';

type CapturedImage = { blob: Blob; width: number; height: number };
type Status = 'starting' | 'live' | 'error';
type ErrorKind = 'denied' | 'missing' | 'unsupported' | 'other';

type Props = {
  onClose: () => void;
  onCapture: (image: CapturedImage) => void;
  onPickGallery: () => void;
  onPickCapture: () => void;
};

const ERROR_COPY: Record<ErrorKind, { title: string; text: string }> = {
  denied: {
    title: 'Kamera-Zugriff nicht erlaubt',
    text: 'Erlaube den Kamerazugriff in deinem Browser oder nimm ein Foto direkt über die Galerie auf.',
  },
  missing: {
    title: 'Keine Kamera gefunden',
    text: 'Auf diesem Gerät ist keine Kamera verfügbar. Du kannst trotzdem ein Foto auswählen oder aufnehmen.',
  },
  unsupported: {
    title: 'Kamera hier nicht verfügbar',
    text: 'Dein Browser erlaubt an dieser Stelle keinen direkten Kamerazugriff. Nimm ein Foto auf oder wähle eines aus der Galerie.',
  },
  other: {
    title: 'Kamera nicht verfügbar',
    text: 'Die Kamera konnte nicht gestartet werden. Versuche es noch einmal oder wähle ein Foto aus der Galerie.',
  },
};

export function CameraView({ onClose, onCapture, onPickGallery, onPickCapture }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'environment' | 'user'>('environment');
  const [status, setStatus] = useState<Status>('starting');
  const [errorKind, setErrorKind] = useState<ErrorKind>('other');
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useModalFocus<HTMLElement>('.cam-circle-btn');

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    setStatus('starting');
    setErrorKind('other');
    setCapturing(false);

    const start = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setErrorKind('unsupported');
          setStatus('error');
          return;
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facing },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          try {
            await video.play();
          } catch {
            /* Der Browser startet die Vorschau, sobald genug Daten da sind. */
          }
        }
        if (!cancelled) setStatus('live');
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof DOMException ? error.name : '';
        if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
          setErrorKind('denied');
        } else if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') {
          setErrorKind('missing');
        } else {
          setErrorKind('other');
        }
        setStatus('error');
      }
    };

    void start();

    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, [facing]);

  const toggleFacing = () => {
    setFacing((current) => (current === 'environment' ? 'user' : 'environment'));
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!video || status !== 'live' || capturing) return;
    const videoWidth = video.videoWidth;
    const videoHeight = video.videoHeight;
    if (!videoWidth || !videoHeight) return;

    setCapturing(true);
    try {
      const scale = Math.min(1, 1800 / Math.max(videoWidth, videoHeight));
      const width = Math.round(videoWidth * scale);
      const height = Math.round(videoHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas nicht verfügbar');
      if (facing === 'user') {
        context.translate(width, 0);
        context.scale(-1, 1);
      }
      context.drawImage(video, 0, 0, width, height);
      const blob = await canvasToBlob(canvas, 'image/jpeg', 0.9);
      onCapture({ blob, width, height });
    } catch {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCapturing(false);
      setErrorKind('other');
      setStatus('error');
    }
  };

  const copy = ERROR_COPY[errorKind];

  return (
    <section
      ref={cameraRef}
      className="camera-screen"
      role="dialog"
      aria-modal="true"
      aria-label="Foto aufnehmen"
      tabIndex={-1}
    >
      <header className="camera-top">
        <button type="button" className="cam-circle-btn" onClick={onClose} aria-label="Kamera schließen">
          <X size={20} aria-hidden="true" />
        </button>
        <div className="camera-heading">
          <span className="cam-kicker">Kamera</span>
          <strong>Neues Foto</strong>
        </div>
        <span className="cam-circle-placeholder" aria-hidden="true" />
      </header>

      <div className="camera-viewfinder">
        <video
          ref={videoRef}
          className={`camera-video ${facing === 'user' ? 'is-mirrored' : ''} ${status === 'live' ? 'is-visible' : ''}`}
          playsInline
          muted
          autoPlay
          aria-label="Kameravorschau"
        />

        {status === 'starting' && (
          <div className="camera-state" role="status">
            <LoaderCircle size={28} className="spin" aria-hidden="true" />
            <p>Kamera wird gestartet …</p>
          </div>
        )}

        {status === 'error' && (
          <div className="camera-state camera-error">
            <div className="camera-error-icon" aria-hidden="true">
              <CameraOff size={28} />
            </div>
            <h2>{copy.title}</h2>
            <p>{copy.text}</p>
            <div className="camera-error-actions">
              <button type="button" className="btn btn-light" onClick={onPickCapture}>
                <Camera size={18} aria-hidden="true" />
                Foto aufnehmen
              </button>
              <button type="button" className="btn btn-on-dark" onClick={onPickGallery}>
                <ImagePlus size={18} aria-hidden="true" />
                Aus Galerie
              </button>
            </div>
          </div>
        )}

        {status === 'live' && (
          <div className="camera-frame-guide" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
          </div>
        )}
      </div>

      {status === 'live' ? (
        <footer className="camera-bottom">
          <button type="button" className="camera-side-btn" onClick={onPickGallery}>
            <ImagePlus size={21} aria-hidden="true" />
            <span>Galerie</span>
          </button>
          <button
            type="button"
            className="shutter-btn"
            onClick={() => void capture()}
            disabled={capturing}
            aria-label="Foto aufnehmen"
          >
            <span className="shutter-core" aria-hidden="true">
              {capturing && <LoaderCircle size={24} className="spin" />}
            </span>
          </button>
          <button type="button" className="camera-side-btn" onClick={toggleFacing}>
            <SwitchCamera size={21} aria-hidden="true" />
            <span>Drehen</span>
          </button>
        </footer>
      ) : (
        <footer className="camera-bottom camera-bottom-note">
          <p>
            <Lock size={13} aria-hidden="true" />
            Deine Fotos bleiben auf diesem Gerät.
          </p>
        </footer>
      )}
    </section>
  );
}
