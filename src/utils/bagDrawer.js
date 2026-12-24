export function openQuickBag(mode = 'bag') {
  window.dispatchEvent(new CustomEvent('sf:open-bag', { detail: { mode } }));
}
