import type { Photo } from './types';
import {
  MONTHS_LONG,
  MONTHS_SHORT,
  WEEKDAYS_LONG,
  WEEKDAYS_SHORT,
  calendarDayDiff,
  normalizeText,
} from './utils';

const pad = (value: number) => String(value).padStart(2, '0');

export function getSearchText(photo: Photo, categoryName: string, now: Date = new Date()): string {
  const date = new Date(photo.takenAt);
  const year = date.getFullYear();
  const month = date.getMonth();
  const day = date.getDate();
  const dd = pad(day);
  const mm = pad(month + 1);
  const hours = date.getHours();
  const hh = pad(hours);
  const minutes = pad(date.getMinutes());
  const monthLong = MONTHS_LONG[month];
  const monthShort = MONTHS_SHORT[month];
  const parts: string[] = [photo.title, photo.caption, categoryName || 'Ohne Kategorie'];

  if (!photo.title.trim()) parts.push('ohne titel', 'unbenannt');
  if (!photo.categoryId) parts.push('ohne kategorie', 'unkategorisiert');

  parts.push(
    `${dd}.${mm}.${year}`,
    `${dd}.${mm}.${String(year).slice(2)}`,
    `${dd}.${mm}.`,
    `${dd}/${mm}/${year}`,
    `${dd}-${mm}-${year}`,
    `${year}-${mm}-${dd}`,
    `${mm}/${year}`,
    `${day}. ${monthLong} ${year}`,
    `${day} ${monthLong} ${year}`,
    `${day}. ${monthLong}`,
    `${day} ${monthLong}`,
    `${day}. ${monthShort} ${year}`,
    `${day} ${monthShort} ${year}`,
    `${day}. ${monthShort}`,
    `${day} ${monthShort}`,
    monthLong,
    monthShort,
    `${monthLong} ${year}`,
    `${monthShort} ${year}`,
    WEEKDAYS_LONG[date.getDay()],
    WEEKDAYS_SHORT[date.getDay()],
  );

  if (month === 11 || month <= 1) parts.push('winter');
  else if (month <= 4) parts.push('frühling', 'fruehling');
  else if (month <= 7) parts.push('sommer');
  else parts.push('herbst');

  if (day === 0 || day === 6) parts.push('wochenende');

  parts.push(`${hh}:${minutes}`, `${hours}:${minutes}`, `${hours}.${minutes}`, `${hours} uhr`, `${hours}:${minutes} uhr`, `${hh}:${minutes} uhr`);

  if (hours >= 5 && hours < 11) parts.push('morgen', 'morgens', 'vormittag', 'vormittags', 'früh');
  else if (hours >= 11 && hours < 14) parts.push('mittag', 'mittags');
  else if (hours >= 14 && hours < 17) parts.push('nachmittag', 'nachmittags');
  else if (hours >= 17 && hours < 22) parts.push('abend', 'abends');
  else parts.push('nacht', 'nachts');

  const diff = calendarDayDiff(photo.takenAt, now);
  if (diff === 0) parts.push('heute');
  else if (diff === 1) parts.push('gestern', 'vor 1 tag', 'vor einem tag');
  else if (diff === 2) parts.push('vor 2 tagen');
  else if (diff > 2 && diff <= 30) parts.push(`vor ${diff} tagen`);
  if (diff >= 0 && diff <= 6) parts.push('diese woche');
  if (diff >= 7 && diff <= 13) parts.push('letzte woche');

  const monthDiff = (now.getFullYear() - year) * 12 + (now.getMonth() - month);
  if (monthDiff === 0) parts.push('dieser monat');
  else if (monthDiff === 1) parts.push('letzter monat');
  if (monthDiff >= 0 && monthDiff < 24) parts.push('dieses jahr');
  else if (monthDiff >= 24 && monthDiff < 36) parts.push('letztes jahr');

  return parts.join(' ');
}

export function matchesSearch(photo: Photo, categoryName: string, query: string, now: Date = new Date()): boolean {
  const tokens = normalizeText(query).split(' ').filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalizeText(getSearchText(photo, categoryName, now));
  const hayWords = haystack.split(' ');
  return tokens.every((token) => {
    if (token === 'vorgestern') return haystack.includes('vor 2 tagen');
    // Diese Wörter stecken in anderen Wörtern („gestern“ in „vorgestern“, „mittag“ in „nachmittag“).
    if (token === 'gestern' || token === 'mittag') return hayWords.some((word) => word.startsWith(token));
    return haystack.includes(token);
  });
}
