export interface RecentSheetRef {
  id: string;
  title: string;
  lastOpenedAt: number;
}

const STORAGE_KEY = 'sheetmate_recent_sheets_v1';
const MAX_ITEMS = 12;

// Only stores spreadsheet ID pointers and display titles (never access tokens or row data)
export function loadRecentSheets(): RecentSheetRef[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is RecentSheetRef =>
        item &&
        typeof item.id === 'string' &&
        typeof item.title === 'string' &&
        typeof item.lastOpenedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveRecentSheet(id: string, title: string): RecentSheetRef[] {
  const current = loadRecentSheets().filter((item) => item.id !== id);
  const next: RecentSheetRef[] = [
    { id, title, lastOpenedAt: Date.now() },
    ...current,
  ].slice(0, MAX_ITEMS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota failures
  }
  return next;
}

export function removeRecentSheet(id: string): RecentSheetRef[] {
  const next = loadRecentSheets().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
