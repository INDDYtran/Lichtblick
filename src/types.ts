export type Category = {
  id: string;
  name: string;
  color: string;
  createdAt: number;
};

export type StoredPhoto = {
  id: string;
  title: string;
  caption: string;
  categoryId: string | null;
  takenAt: number;
  createdAt: number;
  width: number;
  height: number;
  blob?: Blob;
  sampleSrc?: string;
  isDemo?: boolean;
};

export type Photo = StoredPhoto & { src: string };

export type DraftPhoto = {
  id?: string;
  src: string;
  blob?: Blob;
  width: number;
  height: number;
  title: string;
  caption: string;
  categoryId: string | null;
  takenAt: number;
  createdAt?: number;
  isNew: boolean;
  isDemo?: boolean;
  sampleSrc?: string;
};

export type SortMode = 'newest' | 'oldest' | 'title';
export type CategorySheetMode = 'add' | 'manage';
export type SheetMode = CategorySheetMode | 'backup';

export type EditorUpdates = {
  title: string;
  caption: string;
  categoryId: string | null;
  takenAt: number;
};

export type AddCategoryResult = {
  ok: boolean;
  closed: boolean;
  duplicate?: boolean;
};

export type ConfirmState = {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
};
