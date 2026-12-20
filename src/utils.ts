import { CATEGORY_COLORS } from './constants';
import type { Category, Photo, StoredPhoto } from './types';

export const MONTHS_LONG = [
  'Januar',
  'Februar',
  'März',
  'April',
  'Mai',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'Dezember',
];

export const MONTHS_SHORT = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];

export const WEEKDAYS_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const WEEKDAYS_SHORT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/\s+/g, ' ')
    .trim();
}

const pad = (value: number) => String(value).padStart(2, '0');

export function calendarDayDiff(ts: number, now: Date = new Date()): number {
  const date = new Date(ts);
  const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  return Math.round((startNow - startDate) / 86_400_000);
}

export function formatTime(ts: number): string {
  const date = new Date(ts);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatCompactDate(ts: number): string {
  const date = new Date(ts);
  return `${date.getDate()}. ${MONTHS_SHORT[date.getMonth()]}. ${date.getFullYear()}`;
}

export function formatShortDate(ts: number, now: Date = new Date()): string {
  const date = new Date(ts);
  const diff = calendarDayDiff(ts, now);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Gestern';
  const year = date.getFullYear() === now.getFullYear() ? '' : ` ${date.getFullYear()}`;
  return `${date.getDate()}. ${MONTHS_SHORT[date.getMonth()]}${year}`;
}

export function formatCardDate(ts: number, now: Date = new Date()): string {
  return `${formatShortDate(ts, now)} · ${formatTime(ts)}`;
}

export function relativeDayLabel(ts: number, now: Date = new Date()): string {
  const diff = calendarDayDiff(ts, now);
  if (diff === 0) return 'Heute';
  if (diff === 1) return 'Gestern';
  if (diff > 1 && diff < 7) return `Vor ${diff} Tagen`;
  return '';
}

export function toDateInput(ts: number): string {
  const date = new Date(ts);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function toTimeInput(ts: number): string {
  const date = new Date(ts);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function fromDateAndTime(dateStr: string, timeStr: string): number | null {
  if (!dateStr) return null;
  const dateParts = dateStr.split('-').map(Number);
  if (dateParts.length !== 3 || dateParts.some((part) => Number.isNaN(part))) return null;
  const [year, month, day] = dateParts;
  const timeParts = (timeStr || '12:00').split(':').map(Number);
  if (timeParts.length < 2 || timeParts.some((part) => Number.isNaN(part))) return null;
  const [hours, minutes] = timeParts;
  const date = new Date(year, month - 1, day, hours, minutes, 0, 0);
  return Number.isNaN(date.getTime()) ? null : date.getTime();
}

export function displayTitle(photo: Pick<Photo, 'title'>): string {
  return photo.title.trim() || 'Ohne Titel';
}

export function countLabel(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function photoToStored(photo: Photo): StoredPhoto {
  return {
    id: photo.id,
    title: photo.title,
    caption: photo.caption,
    categoryId: photo.categoryId,
    takenAt: photo.takenAt,
    createdAt: photo.createdAt,
    width: photo.width,
    height: photo.height,
    blob: photo.blob,
    sampleSrc: photo.sampleSrc,
    isDemo: photo.isDemo,
  };
}

export function storedToPhoto(record: StoredPhoto): Photo {
  return {
    ...record,
    src: record.blob ? URL.createObjectURL(record.blob) : record.sampleSrc ?? '',
  };
}

export function nextCategoryColor(categories: Category[], extraColor?: string): string {
  const used = new Set(categories.map((category) => category.color.toLowerCase()));
  if (extraColor) used.add(extraColor.toLowerCase());
  const free = CATEGORY_COLORS.find((color) => !used.has(color.value.toLowerCase()));
  return free?.value ?? CATEGORY_COLORS[(categories.length + 1) % CATEGORY_COLORS.length].value;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.88): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Bild konnte nicht erstellt werden'));
      },
      type,
      quality,
    );
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Bild konnte nicht gelesen werden'));
    image.src = src;
  });
}

export async function prepareImageFile(
  file: Blob,
  maxSize = 1800,
): Promise<{ blob: Blob; width: number; height: number }> {
  if (file.type && !file.type.startsWith('image/')) throw new Error('Kein Bild');
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Bild konnte nicht gelesen werden');
    const scale = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Bild konnte nicht verarbeitet werden');
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, width, height);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.88);
    return { blob, width, height };
  } finally {
    URL.revokeObjectURL(url);
  }
}
