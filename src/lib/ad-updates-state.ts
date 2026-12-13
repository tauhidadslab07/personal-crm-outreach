import { AdUpdate } from '@/types/crm';

const READ_IDS_KEY = 'nexus_ad_updates_read_ids';
const UNREAD_IDS_KEY = 'nexus_ad_updates_unread_ids';
const DELETED_IDS_KEY = 'nexus_ad_updates_deleted_ids';

function readIdSet(key: string): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = localStorage.getItem(key);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage quota errors
  }
}

export function setLocalUpdateRead(id: string, isRead: boolean) {
  const readIds = readIdSet(READ_IDS_KEY);
  const unreadIds = readIdSet(UNREAD_IDS_KEY);
  if (isRead) {
    readIds.add(id);
    unreadIds.delete(id);
  } else {
    readIds.delete(id);
    unreadIds.add(id);
  }
  writeIdSet(READ_IDS_KEY, readIds);
  writeIdSet(UNREAD_IDS_KEY, unreadIds);
}

export function markAllLocalUpdatesRead(ids: string[]) {
  const readIds = readIdSet(READ_IDS_KEY);
  const unreadIds = readIdSet(UNREAD_IDS_KEY);
  for (const id of ids) {
    readIds.add(id);
    unreadIds.delete(id);
  }
  writeIdSet(READ_IDS_KEY, readIds);
  writeIdSet(UNREAD_IDS_KEY, unreadIds);
}

export function markLocalUpdateDeleted(id: string) {
  const deletedIds = readIdSet(DELETED_IDS_KEY);
  deletedIds.add(id);
  writeIdSet(DELETED_IDS_KEY, deletedIds);
}

export function applyLocalAdUpdateState(updates: AdUpdate[]): AdUpdate[] {
  const readIds = readIdSet(READ_IDS_KEY);
  const unreadIds = readIdSet(UNREAD_IDS_KEY);
  const deletedIds = readIdSet(DELETED_IDS_KEY);

  return updates
    .filter((u) => !deletedIds.has(u.id))
    .map((u) => {
      if (readIds.has(u.id)) return { ...u, isRead: true };
      if (unreadIds.has(u.id)) return { ...u, isRead: false };
      return u;
    });
}
