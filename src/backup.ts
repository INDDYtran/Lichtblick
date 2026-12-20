import { CATEGORY_COLORS, MAX_CAPTION, MAX_CATEGORY, MAX_TITLE } from './constants';
import type { Category, Photo } from './types';

export const BACKUP_APP = 'Lichtblick';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 300 * 1024 * 1024;

export type BackupPhoto = {
  id: string;
  title: string;
  caption: string;
  categoryId: string | null;
  takenAt: number;
  createdAt: number;
  width: number;
  height: number;
  dataUrl: string;
};

export type BackupData = {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  categories: Category[];
  photos: BackupPhoto[];
};

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Bild konnte nicht gelesen werden.'));
    };
    reader.onerror = () => reject(new Error('Bild konnte nicht gelesen werden.'));
    reader.readAsDataURL(blob);
  });
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const dataUrl = await blobToDataUrl(blob);
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

async function photoBlob(photo: Photo): Promise<Blob> {
  if (photo.blob) return photo.blob;
  if (!photo.src) throw new Error('Ein Foto konnte nicht gelesen werden.');
  const response = await fetch(photo.src);
  if (!response.ok) throw new Error('Ein Foto konnte nicht gelesen werden.');
  return response.blob();
}

export async function createBackup(photos: Photo[], categories: Category[]): Promise<BackupData> {
  const backupPhotos: BackupPhoto[] = [];
  for (const photo of photos) {
    backupPhotos.push({
      id: photo.id,
      title: photo.title,
      caption: photo.caption,
      categoryId: photo.categoryId,
      takenAt: photo.takenAt,
      createdAt: photo.createdAt,
      width: photo.width,
      height: photo.height,
      dataUrl: await blobToDataUrl(await photoBlob(photo)),
    });
  }
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    categories: categories.map(({ id, name, color, createdAt }) => ({ id, name, color, createdAt })),
    photos: backupPhotos,
  };
}

export function backupToBlob(backup: BackupData): Blob {
  return new Blob([JSON.stringify(backup)], { type: 'application/json' });
}

export function backupFileName(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `lichtblick-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isText = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const COLOR_PATTERN = /^#[0-9a-f]{6}$/i;

export function parseBackup(text: string): BackupData {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist kein gültiges Backup. Bitte wähle eine Datei, die Lichtblick exportiert hat.');
  }
  if (!isRecord(raw) || raw.app !== BACKUP_APP || raw.version !== BACKUP_VERSION || !Array.isArray(raw.categories) || !Array.isArray(raw.photos)) {
    if (isRecord(raw) && raw.app === BACKUP_APP && typeof raw.version === 'number' && raw.version > BACKUP_VERSION) {
      throw new Error('Dieses Backup stammt aus einer neueren Version von Lichtblick.');
    }
    throw new Error('Die Datei ist kein gültiges Backup von Lichtblick.');
  }

  const exportedAt = isText(raw.exportedAt) && !Number.isNaN(Date.parse(raw.exportedAt)) ? raw.exportedAt : new Date().toISOString();
  const categoryIds = new Set<string>();
  const categories: Category[] = raw.categories.map((entry, index) => {
    if (!isRecord(entry) || !isText(entry.id) || !entry.id.trim() || !isText(entry.name) || !entry.name.trim()) {
      throw new Error('Das Backup enthält eine ungültige Kategorie.');
    }
    const id = entry.id.trim();
    if (categoryIds.has(id)) throw new Error('Das Backup enthält eine Kategorie doppelt.');
    categoryIds.add(id);
    const color = isText(entry.color) && COLOR_PATTERN.test(entry.color) ? entry.color : CATEGORY_COLORS[index % CATEGORY_COLORS.length].value;
    return {
      id,
      name: entry.name.trim().replace(/\s+/g, ' ').slice(0, MAX_CATEGORY),
      color,
      createdAt: isNumber(entry.createdAt) ? entry.createdAt : Date.now(),
    };
  });

  const photoIds = new Set<string>();
  const photos: BackupPhoto[] = raw.photos.map((entry) => {
    if (
      !isRecord(entry) ||
      !isText(entry.id) ||
      !entry.id.trim() ||
      !isText(entry.dataUrl) ||
      !entry.dataUrl.startsWith('data:image/') ||
      !entry.dataUrl.includes(';base64,')
    ) {
      throw new Error('Das Backup enthält ein ungültiges Foto.');
    }
    const id = entry.id.trim();
    if (photoIds.has(id)) throw new Error('Das Backup enthält ein Foto doppelt.');
    photoIds.add(id);
    const takenAt = isNumber(entry.takenAt) ? entry.takenAt : Date.now();
    return {
      id,
      title: isText(entry.title) ? entry.title.trim().slice(0, MAX_TITLE) : '',
      caption: isText(entry.caption) ? entry.caption.trim().slice(0, MAX_CAPTION) : '',
      categoryId: isText(entry.categoryId) && entry.categoryId.trim() ? entry.categoryId.trim() : null,
      takenAt,
      createdAt: isNumber(entry.createdAt) ? entry.createdAt : takenAt,
      width: isNumber(entry.width) && entry.width > 0 ? Math.round(entry.width) : 1,
      height: isNumber(entry.height) && entry.height > 0 ? Math.round(entry.height) : 1,
      dataUrl: entry.dataUrl,
    };
  });

  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt, categories, photos };
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const comma = dataUrl.indexOf(',');
  const header = comma >= 0 ? dataUrl.slice(0, comma) : '';
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64$/.exec(header);
  if (!match) throw new Error('Das Backup enthält ein ungültiges Bild.');
  let binary: string;
  try {
    binary = atob(dataUrl.slice(comma + 1));
  } catch {
    throw new Error('Das Backup enthält ein beschädigtes Bild.');
  }
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: match[1] });
}
