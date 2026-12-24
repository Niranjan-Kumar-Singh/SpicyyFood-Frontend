const LEGACY_KEY = 'favorites';
const GUEST_KEY = 'sf_guest_favorites';

const getActiveUserId = () => {
  try {
    const raw = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (!raw || !token) return null;
    const parsed = JSON.parse(raw);
    return parsed?._id || parsed?.id || null;
  } catch {
    return null;
  }
};

const getStorageKey = () => {
  const userId = getActiveUserId();
  return userId ? `sf_favorites_${userId}` : GUEST_KEY;
};

const readList = (key) => {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(stored) ? stored.filter((f) => Boolean(f?._id || f?.id)) : [];
  } catch {
    return [];
  }
};

const writeList = (key, list) => {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (error) {
    console.error('Failed to persist favorites:', error);
  }
};

export function getFavorites() {
  // Drop stale unscoped legacy snapshots that caused wrong prices & broken images
  try {
    if (localStorage.getItem(LEGACY_KEY)) {
      localStorage.removeItem(LEGACY_KEY);
    }
  } catch {
    // Ignore storage errors
  }
  return readList(getStorageKey());
}

export function isItemFavorite(item) {
  const key = item?._id || item?.id;
  if (!key) return false;
  return getFavorites().some((fav) => (fav._id || fav.id) === key);
}

export function toggleFavoriteItem(item) {
  const id = item?._id || item?.id;
  if (!id) return { list: getFavorites(), added: false };

  const storageKey = getStorageKey();
  const current = getFavorites();
  const exists = current.some((fav) => (fav._id || fav.id) === id);
  const next = exists
    ? current.filter((fav) => (fav._id || fav.id) !== id)
    : [
        ...current,
        {
          _id: item._id,
          id: item.id,
          name: item.name,
          description: item.description,
          price: item.price,
          image: item.image,
          categoryId: item.categoryId,
          isVeg: item.isVeg,
          spiceLevel: item.spiceLevel,
          isAvailable: item.isAvailable,
          isSpecial: item.isSpecial,
        },
      ];

  writeList(storageKey, next);
  window.dispatchEvent(new Event('favorites:updated'));
  return { list: next, added: !exists };
}

export function mergeGuestFavoritesToUser(userId) {
  if (!userId) return;
  const guest = readList(GUEST_KEY);
  if (guest.length === 0) {
    window.dispatchEvent(new Event('favorites:updated'));
    return;
  }
  const userKey = `sf_favorites_${userId}`;
  const existing = readList(userKey);
  const seen = new Set(existing.map((f) => f._id || f.id));
  const merged = [...existing];
  for (const item of guest) {
    const id = item._id || item.id;
    if (id && !seen.has(id)) {
      merged.push(item);
      seen.add(id);
    }
  }
  writeList(userKey, merged);
  try {
    localStorage.removeItem(GUEST_KEY);
  } catch {
    // Ignore
  }
  window.dispatchEvent(new Event('favorites:updated'));
}
