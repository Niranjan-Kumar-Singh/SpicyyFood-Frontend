export const GST_RATE = 0.05;

const roundMoney = (val) => Number((Number(val) || 0).toFixed(2));

/**
 * Mirrors Backend/utils/pricing.js so QuickBagDrawer and Checkout show accurate live totals.
 * Final billing values are always recomputed authoritatively on the server during checkout.
 */
export function estimateOrderPricing(rawSubtotal, appliedCoupon = null) {
  const subtotal = roundMoney(Math.max(0, rawSubtotal));
  let discountAmount = 0;

  if (appliedCoupon && subtotal >= (appliedCoupon.minOrderAmount || 0)) {
    const rawDiscount =
      appliedCoupon.discountType === 'percent'
        ? (subtotal * appliedCoupon.value) / 100
        : appliedCoupon.value;
    discountAmount =
      appliedCoupon.discountType === 'percent' && appliedCoupon.maxDiscount != null
        ? Math.min(rawDiscount, appliedCoupon.maxDiscount)
        : rawDiscount;
    discountAmount = roundMoney(Math.max(0, Math.min(subtotal, discountAmount)));
  }

  const taxableAmount = roundMoney(Math.max(0, subtotal - discountAmount));
  const taxAmount = roundMoney(taxableAmount * GST_RATE);
  const totalPrice = roundMoney(taxableAmount + taxAmount);

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxRate: GST_RATE,
    taxAmount,
    totalPrice,
  };
}
