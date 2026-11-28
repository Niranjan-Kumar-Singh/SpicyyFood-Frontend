const CURRENCY_CONFIG = {
  INR: { locale: 'en-IN', currency: 'INR', rate: 1 },
  USD: { locale: 'en-US', currency: 'USD', rate: 0.012 },
  EUR: { locale: 'de-DE', currency: 'EUR', rate: 0.011 },
};

export function formatPrice(amount, currencyCode = 'INR') {
  const numeric = Number(amount);
  if (Number.isNaN(numeric)) return '₹0.00';
  const cfg = CURRENCY_CONFIG[currencyCode] || CURRENCY_CONFIG.INR;
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric * cfg.rate);
}

export function formatDateTime(dateInput) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatShortDate(dateInput) {
  if (!dateInput) return 'N/A';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
  }).format(date);
}
