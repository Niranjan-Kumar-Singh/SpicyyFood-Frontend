const API_ORIGIN = (
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD
    ? 'https://spicyyfood-backend.onrender.com'
    : 'http://localhost:5000')
).replace(/\/+$/, '');

export const FALLBACK_DISH_IMAGE =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='400' viewBox='0 0 600 400'><rect width='600' height='400' fill='%23f5efe6'/><circle cx='300' cy='185' r='78' fill='%23ea580c' fill-opacity='0.14'/><text x='300' y='198' text-anchor='middle' font-family='sans-serif' font-size='22' font-weight='700' fill='%239a3412'>SpicyyFood</text><text x='300' y='230' text-anchor='middle' font-family='sans-serif' font-size='14' fill='%2378716c'>Freshly Prepared Dish</text></svg>";

/**
 * Resolve an image URL with optional Cloudinary responsive transforms.
 * @param {string} image - raw URL or local path
 * @param {{ width?: number, quality?: string|number, format?: string }} opts
 */
export function resolveImageUrl(image, { width, quality = 'auto', format = 'auto' } = {}) {
  if (!image || typeof image !== 'string') return FALLBACK_DISH_IMAGE;

  // Apply Cloudinary transforms only if image URL doesn't already include width/crop transforms
  if (
    width &&
    image.includes('res.cloudinary.com') &&
    /\/image\/upload\/(?!.*(?:^|[,/])w_)/.test(image)
  ) {
    const transform = `c_fill,f_${format},q_${quality},w_${width}`;
    return image.replace('/image/upload/', `/image/upload/${transform}/`);
  }

  if (image.startsWith('http://') || image.startsWith('https://') || image.startsWith('data:')) {
    return image;
  }
  const cleanPath = image.replace(/^\/+/, '');
  return `${API_ORIGIN}/${cleanPath}`;
}
