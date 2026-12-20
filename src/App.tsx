import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Capacitor } from '@capacitor/core';
import { Aperture, Archive, Lock, Sparkles } from 'lucide-react';
import { backupFileName, backupToBlob, blobToBase64, createBackup, dataUrlToBlob, type BackupData } from './backup';
import { MAX_CATEGORY } from './constants';
import {
  idbApplyChanges,
  idbDeletePhoto,
  idbGetAllPhotos,
  idbPutPhoto,
  loadCategories,
  storageErrorMessage,
  wasSeeded,
} from './db';
import { useToast } from './hooks/useToast';
import { createSeedData } from './sampleData';
import { matchesSearch } from './search';
import type {
  AddCategoryResult,
  Category,
  ConfirmState,
  DraftPhoto,
  EditorUpdates,
  Photo,
  SheetMode,
  SortMode,
} from './types';
import {
  countLabel,
  displayTitle,
  normalizeText,
  photoToStored,
  prepareImageFile,
  storedToPhoto,
  uid,
} from './utils';
import { BackupSheet } from './components/BackupSheet';
import { BottomNav } from './components/BottomNav';
import { CameraView } from './components/CameraView';
import { CategorySheet } from './components/CategorySheet';
import { ConfirmDialog } from './components/ConfirmDialog';
import { FeaturedCard, PhotoMasonry } from './components/PhotoCards';
import { PhotoDetail } from './components/PhotoDetail';
import { PhotoEditor } from './components/PhotoEditor';
import { EmptyGallery, ErrorScreen, LoadingScreen, NoResults } from './components/Screens';
import { SearchBar } from './components/SearchBar';
import { SortSelect } from './components/SortSelect';
import { StageIntro } from './components/StageIntro';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [sort, setSort] = useState<SortMode>('newest');
  const [detailId, setDetailId] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftPhoto | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<SheetMode | null>(null);
  const [sheetInitialName, setSheetInitialName] = useState('');
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [preparingImage, setPreparingImage] = useState(false);
  const { toast, showToast } = useToast();

  const scrollRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const captureInputRef = useRef<HTMLInputElement>(null);
  const filterRowRef = useRef<HTMLDivElement>(null);
  const activePillRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        let loadedCategories = await loadCategories();
        let stored = await idbGetAllPhotos();
        if (!(await wasSeeded())) {
          const seed = createSeedData(new Date());
          await idbApplyChanges({ put: seed.photos, categories: seed.categories, seeded: true });
          loadedCategories = seed.categories;
          stored = seed.photos;
        }
        if (!alive) return;
        stored.sort((a, b) => b.takenAt - a.takenAt);
        setCategories(loadedCategories);
        setPhotos(stored.map(storedToPhoto));
        setLoading(false);
      } catch (error) {
        if (!alive) return;
        console.error(error);
        setLoadError(error instanceof Error ? error.message : 'Unbekannter Fehler');
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const categoryMap = useMemo(() => new Map(categories.map((category) => [category.id, category])), [categories]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    let uncategorized = 0;
    for (const photo of photos) {
      if (photo.categoryId && categoryMap.has(photo.categoryId)) {
        map.set(photo.categoryId, (map.get(photo.categoryId) ?? 0) + 1);
      } else {
        uncategorized += 1;
      }
    }
    return { map, uncategorized };
  }, [photos, categoryMap]);

  const filtered = useMemo(() => {
    const now = new Date();
    const list = photos.filter((photo) => {
      const catId = photo.categoryId && categoryMap.has(photo.categoryId) ? photo.categoryId : null;
      if (activeCategory === 'uncategorized') {
        if (catId !== null) return false;
      } else if (activeCategory !== 'all' && catId !== activeCategory) {
        return false;
      }
      const categoryName = catId ? categoryMap.get(catId)?.name ?? '' : '';
      return matchesSearch(photo, categoryName, query, now);
    });
    list.sort((a, b) => {
      if (sort === 'newest') return b.takenAt - a.takenAt;
      if (sort === 'oldest') return a.takenAt - b.takenAt;
      return displayTitle(a).localeCompare(displayTitle(b), 'de', { sensitivity: 'base' });
    });
    return list;
  }, [photos, categoryMap, activeCategory, query, sort]);

  const categoryFor = (categoryId: string | null): Category | undefined =>
    categoryId ? categoryMap.get(categoryId) : undefined;

  const cleanQuery = query.trim();
  const hasQuery = cleanQuery.length > 0;
  const isFiltering = hasQuery || activeCategory !== 'all';
  const showFeatured = !isFiltering && sort === 'newest' && filtered.length > 0;
  const featured = showFeatured ? filtered[0] : null;
  const gridPhotos = showFeatured ? filtered.slice(1) : filtered;
  const demoCount = photos.filter((photo) => photo.isDemo).length;
  const hasUncategorized = counts.uncategorized > 0;
  const activeCategoryName =
    activeCategory === 'uncategorized'
      ? 'Ohne Kategorie'
      : activeCategory !== 'all'
        ? categoryMap.get(activeCategory)?.name ?? 'Kategorie'
        : 'Alle Fotos';
  const resultsKicker = hasQuery ? 'Suchergebnisse' : activeCategory !== 'all' ? 'Kategorie' : 'Fotoarchiv';
  const resultsTitle = hasQuery
    ? `„${cleanQuery}“`
    : activeCategory !== 'all'
      ? activeCategoryName
      : 'Alle Fotos';
  const detailPhoto = detailId ? photos.find((photo) => photo.id === detailId) ?? null : null;
  const hasOverlay = Boolean(detailPhoto || cameraOpen || draft || sheetMode || confirm || preparingImage);
  const hasOwnPhotos = photos.some((photo) => !photo.isDemo);

  useEffect(() => {
    if (!hasOwnPhotos) return;
    void navigator.storage?.persist?.().catch(() => {});
  }, [hasOwnPhotos]);

  useEffect(() => {
    if (activeCategory === 'all') return;
    const timer = window.setTimeout(() => {
      const row = filterRowRef.current;
      const pill = activePillRef.current;
      if (!row || !pill) return;
      const rowRect = row.getBoundingClientRect();
      const pillRect = pill.getBoundingClientRect();
      const delta = pillRect.left - rowRect.left - (rowRect.width - pillRect.width) / 2;
      const max = row.scrollWidth - row.clientWidth;
      const left = Math.max(0, Math.min(max, row.scrollLeft + delta));
      row.scrollTo({ left, behavior: 'smooth' });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [activeCategory, loading, sheetMode]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirm) {
        setConfirm(null);
        return;
      }
      if (sheetMode === 'backup') return;
      if (sheetMode) {
        setSheetMode(null);
        return;
      }
      if (preparingImage) return;
      if (draft) {
        if (savingDraft) return;
        if (draft.isNew && draft.blob) URL.revokeObjectURL(draft.src);
        setDraft(null);
        return;
      }
      if (cameraOpen) {
        setCameraOpen(false);
        return;
      }
      if (detailId) setDetailId(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [confirm, sheetMode, preparingImage, draft, savingDraft, cameraOpen, detailId]);

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollUpIfNeeded = (threshold: number, behavior: ScrollBehavior) => {
    const scroller = scrollRef.current;
    if (scroller && scroller.scrollTop > threshold) scroller.scrollTo({ top: 0, behavior });
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    scrollUpIfNeeded(260, 'auto');
  };

  const selectCategory = (id: string) => {
    setActiveCategory(id);
    scrollUpIfNeeded(120, 'smooth');
  };

  const resetFilters = () => {
    setQuery('');
    setActiveCategory('all');
    scrollToTop();
  };

  const handleSortChange = (next: SortMode) => {
    setSort(next);
    scrollUpIfNeeded(260, 'auto');
  };

  const openSheet = (mode: SheetMode, initialName = '') => {
    setSheetInitialName(initialName);
    setSheetMode(mode);
  };

  const openAddSheet = () => openSheet('add', cleanQuery.slice(0, MAX_CATEGORY));
  const openManageSheet = () => openSheet('manage');
  const openNewCategoryFromEditor = () => openSheet('add');
  const openBackupSheet = () => openSheet('backup');

  const handleAddCategory = async (rawName: string, color: string): Promise<AddCategoryResult> => {
    const name = rawName.trim().replace(/\s+/g, ' ');
    if (!name) return { ok: false, closed: false };
    const existing = categories.find((category) => normalizeText(category.name) === normalizeText(name));

    const apply = (category: Category) => {
      if (draft) {
        setDraft((current) => (current ? { ...current, categoryId: category.id } : current));
      } else if (sheetMode === 'add') {
        setQuery('');
        setActiveCategory(category.id);
      }
    };

    if (existing) {
      apply(existing);
      const closed = Boolean(draft) || sheetMode === 'add';
      if (closed) {
        setSheetMode(null);
        showToast(`„${existing.name}“ gibt es schon – ausgewählt.`);
      } else {
        showToast(`„${existing.name}“ gibt es schon.`);
      }
      return { ok: true, closed, duplicate: true };
    }

    const category: Category = { id: uid(), name, color, createdAt: Date.now() };
    const next = [...categories, category];
    try {
      await idbApplyChanges({ categories: next });
    } catch (error) {
      console.error(error);
      showToast(storageErrorMessage(error, 'Kategorie konnte nicht gespeichert werden.'), 'error');
      return { ok: false, closed: false };
    }
    setCategories(next);
    apply(category);
    const closed = Boolean(draft) || sheetMode === 'add';
    if (closed) {
      setSheetMode(null);
      showToast(draft ? `Kategorie „${name}“ ausgewählt.` : `Kategorie „${name}“ erstellt.`);
    } else {
      showToast(`Kategorie „${name}“ erstellt.`);
    }
    return { ok: true, closed };
  };

  const deleteCategory = async (id: string) => {
    const nextCategories = categories.filter((category) => category.id !== id);
    const affected = photos.filter((photo) => photo.categoryId === id);
    try {
      await idbApplyChanges({
        categories: nextCategories,
        put: affected.map((photo) => photoToStored({ ...photo, categoryId: null })),
      });
    } catch (error) {
      console.error(error);
      showToast(storageErrorMessage(error, 'Kategorie konnte nicht gelöscht werden.'), 'error');
      return;
    }
    setCategories(nextCategories);
    setPhotos((current) => current.map((photo) => (photo.categoryId === id ? { ...photo, categoryId: null } : photo)));
    if (activeCategory === id) setActiveCategory('all');
    if (draft?.categoryId === id) setDraft((current) => (current ? { ...current, categoryId: null } : current));
    showToast('Kategorie gelöscht – Fotos bleiben erhalten.');
  };

  const requestDeleteCategory = (category: Category) => {
    const count = counts.map.get(category.id) ?? 0;
    setConfirm({
      title: `Kategorie „${category.name}“ löschen?`,
      message:
        count > 0
          ? `${countLabel(count, 'Foto', 'Fotos')} ${count === 1 ? 'bleibt' : 'bleiben'} erhalten und ${count === 1 ? 'ist' : 'sind'} danach ohne Kategorie.`
          : 'Die Kategorie ist leer und wird nur aus der Liste entfernt.',
      confirmLabel: 'Kategorie löschen',
      onConfirm: () => void deleteCategory(category.id),
    });
  };

  const deletePhoto = async (photo: Photo) => {
    try {
      await idbDeletePhoto(photo.id);
    } catch (error) {
      console.error(error);
      showToast(storageErrorMessage(error, 'Foto konnte nicht gelöscht werden.'), 'error');
      return;
    }
    setPhotos((current) => current.filter((item) => item.id !== photo.id));
    if (photo.blob) URL.revokeObjectURL(photo.src);
    setDetailId((current) => (current === photo.id ? null : current));
    showToast('Foto gelöscht.');
  };

  const requestDeletePhoto = (photo: Photo) => {
    setConfirm({
      title: 'Foto löschen?',
      message: `„${displayTitle(photo)}“ wird dauerhaft von diesem Gerät entfernt. Das kannst du nicht rückgängig machen.`,
      confirmLabel: 'Foto löschen',
      onConfirm: () => void deletePhoto(photo),
    });
  };

  const removeDemos = async (demos: Photo[]) => {
    try {
      await idbApplyChanges({ remove: demos.map((photo) => photo.id) });
    } catch (error) {
      console.error(error);
      showToast(storageErrorMessage(error, 'Beispielfotos konnten nicht entfernt werden.'), 'error');
      return;
    }
    setPhotos((current) => current.filter((photo) => !photo.isDemo));
    showToast('Beispielfotos entfernt.');
  };

  const requestRemoveDemos = () => {
    const demos = photos.filter((photo) => photo.isDemo);
    if (demos.length === 0) return;
    setConfirm({
      title: 'Beispielfotos entfernen?',
      message: `Die ${demos.length} Beispielbilder werden gelöscht. Deine eigenen Fotos bleiben erhalten.`,
      confirmLabel: 'Beispiele entfernen',
      onConfirm: () => void removeDemos(demos),
    });
  };

  const startNewDraft = (image: { blob: Blob; src: string; width: number; height: number }) => {
    setDetailId(null);
    setSheetMode(null);
    const presetCategory =
      activeCategory !== 'all' && activeCategory !== 'uncategorized' && categoryMap.has(activeCategory)
        ? activeCategory
        : null;
    setDraft({
      src: image.src,
      blob: image.blob,
      width: image.width,
      height: image.height,
      title: '',
      caption: '',
      categoryId: presetCategory,
      takenAt: Date.now(),
      isNew: true,
    });
  };

  const openEditorForPhoto = (photo: Photo) => {
    setDraft({
      id: photo.id,
      src: photo.src,
      blob: photo.blob,
      width: photo.width,
      height: photo.height,
      title: photo.title,
      caption: photo.caption,
      categoryId: photo.categoryId && categoryMap.has(photo.categoryId) ? photo.categoryId : null,
      takenAt: photo.takenAt,
      createdAt: photo.createdAt,
      isNew: false,
      isDemo: photo.isDemo,
      sampleSrc: photo.sampleSrc,
    });
  };

  const closeEditor = () => {
    if (savingDraft) return;
    if (draft?.isNew && draft.blob) URL.revokeObjectURL(draft.src);
    setSheetMode(null);
    setDraft(null);
  };

  const saveDraft = async (updates: EditorUpdates): Promise<boolean> => {
    if (!draft || savingDraft) return false;
    setSavingDraft(true);
    const wasNew = draft.isNew;
    const id = draft.id ?? uid();
    const saved: Photo = {
      id,
      title: updates.title,
      caption: updates.caption,
      categoryId: updates.categoryId && categoryMap.has(updates.categoryId) ? updates.categoryId : null,
      takenAt: updates.takenAt,
      createdAt: wasNew ? Date.now() : draft.createdAt ?? Date.now(),
      width: draft.width,
      height: draft.height,
      blob: draft.blob,
      sampleSrc: draft.sampleSrc,
      isDemo: draft.isDemo,
      src: draft.src,
    };
    try {
      await idbPutPhoto(photoToStored(saved));
    } catch (error) {
      console.error(error);
      showToast(storageErrorMessage(error, 'Speichern hat nicht geklappt. Bitte versuche es erneut.'), 'error');
      setSavingDraft(false);
      return false;
    }
    setSavingDraft(false);
    setPhotos((current) =>
      current.some((photo) => photo.id === id)
        ? current.map((photo) => (photo.id === id ? saved : photo))
        : [saved, ...current],
    );
    setDraft(null);
    setSheetMode(null);
    if (wasNew) {
      setQuery('');
      setActiveCategory('all');
      setSort('newest');
      setDetailId(null);
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }));
      showToast('Foto gespeichert.');
    } else {
      showToast('Änderungen gespeichert.');
    }
    return true;
  };

  const exportBackup = async () => {
    try {
      const backup = await createBackup(photos, categories);
      const blob = backupToBlob(backup);
      const fileName = backupFileName();
      if (Capacitor.isNativePlatform()) {
        const { Filesystem, Directory } = await import('@capacitor/filesystem');
        const { Share } = await import('@capacitor/share');
        await Filesystem.writeFile({ path: fileName, data: await blobToBase64(blob), directory: Directory.Cache });
        const { uri } = await Filesystem.getUri({ path: fileName, directory: Directory.Cache });
        await Share.share({ title: 'Lichtblick Backup', url: uri, dialogTitle: 'Backup speichern oder teilen' });
      } else {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
    } catch (error) {
      if (error instanceof Error && /cancel/i.test(error.message)) return;
      console.error(error);
      throw new Error('Backup konnte nicht erstellt werden. Bitte versuche es erneut.');
    }
    showToast(`Backup mit ${countLabel(photos.length, 'Foto', 'Fotos')} exportiert.`);
  };

  const importBackup = async (backup: BackupData) => {
    const decoded = backup.photos.map((photo) => dataUrlToBlob(photo.dataUrl));
    const nextCategories: Category[] = categories.map((category) => ({ ...category }));
    const categoryIdMap = new Map<string, string>();
    let addedCategories = 0;

    for (const incoming of backup.categories) {
      const byId = nextCategories.find((category) => category.id === incoming.id);
      if (byId) {
        byId.name = incoming.name;
        byId.color = incoming.color;
        categoryIdMap.set(incoming.id, byId.id);
        continue;
      }
      const byName = nextCategories.find((category) => normalizeText(category.name) === normalizeText(incoming.name));
      if (byName) {
        categoryIdMap.set(incoming.id, byName.id);
        continue;
      }
      nextCategories.push({ ...incoming });
      categoryIdMap.set(incoming.id, incoming.id);
      addedCategories += 1;
    }

    const existingById = new Map(photos.map((photo) => [photo.id, photo]));
    const importedPhotos: Photo[] = backup.photos.map((incoming, index) => {
      const blob = decoded[index];
      const mappedCategory = incoming.categoryId
        ? categoryIdMap.get(incoming.categoryId) ??
          (nextCategories.some((category) => category.id === incoming.categoryId) ? incoming.categoryId : null)
        : null;
      return {
        id: incoming.id,
        title: incoming.title,
        caption: incoming.caption,
        categoryId: mappedCategory,
        takenAt: incoming.takenAt,
        createdAt: incoming.createdAt,
        width: incoming.width,
        height: incoming.height,
        blob,
        isDemo: false,
        src: URL.createObjectURL(blob),
      };
    });

    try {
      await idbApplyChanges({ put: importedPhotos.map(photoToStored), categories: nextCategories });
    } catch (error) {
      importedPhotos.forEach((photo) => URL.revokeObjectURL(photo.src));
      console.error(error);
      throw new Error(storageErrorMessage(error, 'Import hat nicht geklappt. Bitte versuche es erneut.'));
    }

    importedPhotos.forEach((photo) => {
      const previous = existingById.get(photo.id);
      if (previous?.blob) URL.revokeObjectURL(previous.src);
    });

    const importedIds = new Set(importedPhotos.map((photo) => photo.id));
    setCategories(nextCategories);
    setPhotos([...importedPhotos, ...photos.filter((photo) => !importedIds.has(photo.id))]);
    setQuery('');
    setActiveCategory('all');
    setSort('newest');
    setDetailId(null);
    setSheetMode(null);
    requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }));
    const categoryNote = addedCategories > 0 ? `, ${countLabel(addedCategories, 'neue Kategorie', 'neue Kategorien')}` : '';
    showToast(`Backup importiert: ${countLabel(importedPhotos.length, 'Foto', 'Fotos')}${categoryNote}.`);
  };

  const handleFileSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 30 * 1024 * 1024) {
      showToast('Das Foto ist zu groß. Bitte wähle ein Bild unter 30 MB.', 'error');
      return;
    }
    setPreparingImage(true);
    try {
      const prepared = await prepareImageFile(file);
      const src = URL.createObjectURL(prepared.blob);
      setCameraOpen(false);
      startNewDraft({ blob: prepared.blob, src, width: prepared.width, height: prepared.height });
    } catch (error) {
      console.error(error);
      showToast('Dieses Bild konnte nicht geöffnet werden. Bitte wähle ein JPG, PNG oder WebP.', 'error');
    } finally {
      setPreparingImage(false);
    }
  };

  const handleCameraCapture = (image: { blob: Blob; width: number; height: number }) => {
    const src = URL.createObjectURL(image.blob);
    setCameraOpen(false);
    startNewDraft({ blob: image.blob, src, width: image.width, height: image.height });
  };

  const openGallery = () => galleryInputRef.current?.click();
  const openCapture = () => captureInputRef.current?.click();
  const openCamera = () => {
    setSheetMode(null);
    setCameraOpen(true);
  };

  return (
    <div className="stage">
      <StageIntro />

      <div className="device">
        <div className="app">
          {loading ? (
            <LoadingScreen />
          ) : loadError ? (
            <ErrorScreen message={loadError} />
          ) : (
            <>
              <main className="app-scroll" ref={scrollRef} inert={hasOverlay || undefined}>
                <header className="hero">
                  <div className="topline">
                    <div className="brand">
                      <span className="brand-mark" aria-hidden="true">
                        <Aperture size={18} />
                      </span>
                      <span>Lichtblick</span>
                    </div>
                    <button
                      type="button"
                      className="backup-pill"
                      onClick={openBackupSheet}
                      aria-label="Backup exportieren oder importieren"
                    >
                      <Archive size={15} strokeWidth={2.3} aria-hidden="true" />
                      <span>Backup</span>
                    </button>
                  </div>
                  <p className="hero-kicker">Dein Foto-Tagebuch</p>
                  <h1 className="hero-title">
                    Deine <em>Momente</em>
                  </h1>
                </header>

                <div className="sticky-tools">
                  <SearchBar value={query} onChange={handleQueryChange} onAdd={openAddSheet} inputRef={searchInputRef} />
                  <div className="filter-row" ref={filterRowRef} role="group" aria-label="Nach Kategorie filtern">
                    <button
                      type="button"
                      className={`filter-pill ${activeCategory === 'all' ? 'is-active' : ''}`}
                      aria-pressed={activeCategory === 'all'}
                      onClick={() => selectCategory('all')}
                    >
                      Alle
                      <span className="pill-count">{photos.length}</span>
                    </button>
                    {categories.map((category) => {
                      const active = activeCategory === category.id;
                      return (
                        <button
                          key={category.id}
                          ref={active ? activePillRef : undefined}
                          type="button"
                          className={`filter-pill ${active ? 'is-active' : ''}`}
                          aria-pressed={active}
                          onClick={() => selectCategory(category.id)}
                        >
                          <span className="cat-dot" style={{ background: category.color }} aria-hidden="true" />
                          {category.name}
                          <span className="pill-count">{counts.map.get(category.id) ?? 0}</span>
                        </button>
                      );
                    })}
                    {(hasUncategorized || activeCategory === 'uncategorized') && (
                      <button
                        type="button"
                        ref={activeCategory === 'uncategorized' ? activePillRef : undefined}
                        className={`filter-pill ${activeCategory === 'uncategorized' ? 'is-active' : ''}`}
                        aria-pressed={activeCategory === 'uncategorized'}
                        onClick={() => selectCategory('uncategorized')}
                      >
                        Ohne Kategorie
                        <span className="pill-count">{counts.uncategorized}</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="content">
                  {demoCount > 0 && !isFiltering && (
                    <div className="demo-banner">
                      <Sparkles size={15} aria-hidden="true" />
                      <span>{countLabel(demoCount, 'Beispielfoto', 'Beispielfotos')} zum Ausprobieren</span>
                      <button type="button" onClick={requestRemoveDemos}>
                        Entfernen
                      </button>
                    </div>
                  )}

                  {photos.length === 0 ? (
                    <EmptyGallery onCamera={openCamera} onGallery={openGallery} />
                  ) : filtered.length === 0 ? (
                    <NoResults
                      query={cleanQuery}
                      activeLabel={activeCategory !== 'all' ? activeCategoryName : ''}
                      onReset={resetFilters}
                    />
                  ) : featured ? (
                    <>
                      <div className="featured-head">
                        <span className="section-kicker">Zuletzt aufgenommen</span>
                        <SortSelect sort={sort} onChange={handleSortChange} />
                      </div>
                      <FeaturedCard
                        photo={featured}
                        category={categoryFor(featured.categoryId)}
                        onOpen={(id) => setDetailId(id)}
                      />
                      {gridPhotos.length > 0 && (
                        <section className="gallery-section" aria-label="Weitere Fotos">
                          <div className="section-heading">
                            <h2>Weitere Fotos</h2>
                            <span>{countLabel(gridPhotos.length, 'Foto', 'Fotos')}</span>
                          </div>
                          <PhotoMasonry photos={gridPhotos} categoryMap={categoryMap} onOpen={(id) => setDetailId(id)} />
                        </section>
                      )}
                    </>
                  ) : (
                    <section className="gallery-section" aria-label={resultsTitle}>
                      <div className="list-head">
                        <div className="list-head-text">
                          <div className="list-kicker-row">
                            <span className="section-kicker">{resultsKicker}</span>
                            <span className="count-text">{countLabel(filtered.length, 'Foto', 'Fotos')}</span>
                          </div>
                          <h2 className="list-title">{resultsTitle}</h2>
                        </div>
                        <SortSelect sort={sort} onChange={handleSortChange} />
                      </div>
                      <PhotoMasonry photos={filtered} categoryMap={categoryMap} onOpen={(id) => setDetailId(id)} />
                    </section>
                  )}
                </div>

                <footer className="app-footer">
                  <Lock size={13} aria-hidden="true" />
                  <span>Deine Fotos, Untertitel und Kategorien bleiben auf diesem Gerät.</span>
                </footer>
              </main>

              <BottomNav
                active={sheetMode === 'manage' ? 'categories' : 'photos'}
                inactive={hasOverlay}
                onPhotos={() => {
                  setSheetMode(null);
                  scrollToTop();
                }}
                onCamera={openCamera}
                onCategories={openManageSheet}
              />
            </>
          )}

          {!loading && !loadError && detailPhoto && (
            <PhotoDetail
              photo={detailPhoto}
              category={categoryFor(detailPhoto.categoryId)}
              onClose={() => setDetailId(null)}
              onEdit={() => openEditorForPhoto(detailPhoto)}
              onDelete={() => requestDeletePhoto(detailPhoto)}
            />
          )}

          {!loading && !loadError && cameraOpen && (
            <CameraView
              onClose={() => setCameraOpen(false)}
              onCapture={handleCameraCapture}
              onPickGallery={openGallery}
              onPickCapture={openCapture}
            />
          )}

          {!loading && !loadError && draft && (
            <PhotoEditor
              key={draft.id ?? 'new-photo'}
              draft={draft}
              categories={categories}
              onCancel={closeEditor}
              onSave={saveDraft}
              onNewCategory={openNewCategoryFromEditor}
            />
          )}

          {!loading && !loadError && sheetMode === 'backup' && (
            <BackupSheet
              photoCount={photos.length}
              categoryCount={categories.length}
              onClose={() => setSheetMode(null)}
              onExport={exportBackup}
              onImport={importBackup}
            />
          )}

          {!loading && !loadError && (sheetMode === 'add' || sheetMode === 'manage') && (
            <CategorySheet
              key={sheetMode}
              mode={sheetMode}
              initialName={sheetMode === 'add' ? sheetInitialName : ''}
              categories={categories}
              counts={counts.map}
              onClose={() => setSheetMode(null)}
              onAdd={handleAddCategory}
              onRequestDelete={requestDeleteCategory}
            />
          )}

          {!loading && !loadError && confirm && (
            <ConfirmDialog confirm={confirm} onCancel={() => setConfirm(null)} />
          )}

          {preparingImage && (
            <div className="preparing-layer" role="status">
              <span className="spinner-dark" aria-hidden="true" />
              <span>Foto wird vorbereitet …</span>
            </div>
          )}

          {toast && (
            <div
              key={toast.id}
              className={`toast ${toast.tone === 'error' ? 'is-error' : ''} ${hasOverlay ? 'toast-top' : ''}`}
              role="status"
              aria-live="polite"
            >
              {toast.message}
            </div>
          )}

          <input
            ref={galleryInputRef}
            className="visually-hidden"
            type="file"
            accept="image/*"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => void handleFileSelected(event)}
          />
          <input
            ref={captureInputRef}
            className="visually-hidden"
            type="file"
            accept="image/*"
            capture="environment"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => void handleFileSelected(event)}
          />
        </div>
      </div>
    </div>
  );
}
