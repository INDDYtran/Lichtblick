import type { Category, StoredPhoto } from './types';

/**
 * Beispielbilder von Unsplash (Unsplash License):
 * - See:  https://unsplash.com/photos/1506905925346-21bda4d32df4
 * - Kaffee: https://unsplash.com/photos/1509042239860-f550ce710b93
 * - Pasta: https://unsplash.com/photos/1473093295043-cdd812d0e601
 * - Venedig: https://unsplash.com/photos/1523906834658-6e24ef2386f9
 * - Katze: https://unsplash.com/photos/1514888286974-6c03e2ca1dba
 * - Strand: https://unsplash.com/photos/1507525428034-b723cf961d3e
 */
export function createSeedData(now: Date = new Date()): { categories: Category[]; photos: StoredPhoto[] } {
  const base = now.getTime();
  const categories: Category[] = [
    { id: 'cat-natur', name: 'Natur', color: '#6D8A5A', createdAt: base - 9000 },
    { id: 'cat-alltag', name: 'Alltag', color: '#D95736', createdAt: base - 8000 },
    { id: 'cat-essen', name: 'Essen', color: '#C28A2C', createdAt: base - 7000 },
    { id: 'cat-reisen', name: 'Reisen', color: '#3D7F87', createdAt: base - 6000 },
  ];

  const day = (daysAgo: number, hours: number, minutes: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - daysAgo);
    date.setHours(hours, minutes, 0, 0);
    return date.getTime();
  };
  const hoursAgo = (hours: number) => base - hours * 3_600_000;

  const photos: StoredPhoto[] = [
    {
      id: 'demo-cat',
      title: 'Neugierige Blicke',
      caption: 'Sie hat den besten Platz im ganzen Haus gefunden – direkt vor die Linse.',
      categoryId: 'cat-alltag',
      takenAt: hoursAgo(2),
      createdAt: base - 1000,
      width: 1200,
      height: 826,
      sampleSrc: '/samples/cat.jpg',
      isDemo: true,
    },
    {
      id: 'demo-coffee',
      title: 'Kaffeepause',
      caption: 'Eine kurze Pause mit Milchschaum und gutem Kaffee.',
      categoryId: 'cat-alltag',
      takenAt: day(1, 10, 40),
      createdAt: base - 2000,
      width: 1000,
      height: 1500,
      sampleSrc: '/samples/coffee.jpg',
      isDemo: true,
    },
    {
      id: 'demo-lake',
      title: 'Morgenrot über dem Wolkenmeer',
      caption: 'Früh aufgestanden – und der Berg hat sich dafür entschuldigt.',
      categoryId: 'cat-natur',
      takenAt: day(2, 7, 15),
      createdAt: base - 3000,
      width: 1200,
      height: 800,
      sampleSrc: '/samples/lake.jpg',
      isDemo: true,
    },
    {
      id: 'demo-pasta',
      title: 'Pasta mit Basilikum',
      caption: 'Selbst gemacht, mit Tomaten und Basilikum vom Fensterbrett.',
      categoryId: 'cat-essen',
      takenAt: day(4, 13, 20),
      createdAt: base - 4000,
      width: 1200,
      height: 801,
      sampleSrc: '/samples/pasta.jpg',
      isDemo: true,
    },
    {
      id: 'demo-venezia',
      title: 'Venedig am Nachmittag',
      caption: 'Gondeln, Brücken und dieses besondere Licht auf dem Wasser.',
      categoryId: 'cat-reisen',
      takenAt: day(9, 17, 35),
      createdAt: base - 5000,
      width: 1000,
      height: 1517,
      sampleSrc: '/samples/venezia.jpg',
      isDemo: true,
    },
    {
      id: 'demo-beach',
      title: 'Salzige Luft',
      caption: 'Der erste Blick aufs Meer – barfuß im warmen Sand.',
      categoryId: 'cat-reisen',
      takenAt: day(21, 16, 5),
      createdAt: base - 6000,
      width: 1000,
      height: 665,
      sampleSrc: '/samples/beach.jpg',
      isDemo: true,
    },
  ];

  return { categories, photos };
}
