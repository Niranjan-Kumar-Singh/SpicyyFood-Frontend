const FAVORITES_KEY = 'favorites';

export function getFavorites() {
  try {
    const stored = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

export function isItemFavorite(item) {
  const key = item?._id || item?.id;
  if (!key) return false;
  return getFavorites().some((fav) => (fav._id || fav.id) === key);
}

export function toggleFavoriteItem(item) {
  const key = item?._id || item?.id;
  if (!key) return { list: getFavorites(), added: false };

  const current = getFavorites();
  const exists = current.some((fav) => (fav._id || fav.id) === key);
  const next = exists
    ? current.filter((fav) => (fav._id || fav.id) !== key)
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
        },
      ];

  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event('favorites:updated'));
  } catch (error) {
    console.error('Failed to update favorites:', error);
  }
  return { list: next, added: !exists };
}
