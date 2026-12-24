import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FaMobileAlt,
  FaCreditCard,
  FaMoneyBillWave,
  FaGlobe,
  FaUtensils,
  FaShoppingBag,
} from 'react-icons/fa';
import apiClient from '../api/client';
import { useUser } from '../context/UserContext';
import { usePreferences } from '../context/PreferencesContext';
import { fetchCart, resetCart, removeFromCart } from '../redux/slices/cartSlice';
import { formatPrice } from '../utils/format';
import { estimateOrderPricing } from '../utils/pricing';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import VegBadge from '../components/VegBadge';
import { SkeletonOrderCard } from '../components/SkeletonLoader';
import '../styles/Checkout.css';

const SAVED_PM_KEY = 'spicyyfood_payment_methods';

const PAYMENT_OPTIONS = [
  { id: 'UPI', label: 'UPI', icon: FaMobileAlt },
  { id: 'Card', label: 'Card', icon: FaCreditCard },
  { id: 'Cash', label: 'Cash', icon: FaMoneyBillWave },
  { id: 'Online', label: 'Online', icon: FaGlobe },
];

const PAYMENT_HINTS = {
  Cash: 'Pay cash directly at your table or pickup counter when served.',
  UPI: 'No saved UPI required — scan the restaurant UPI QR after placing your order.',
  Card: 'No saved card required — pay by card machine at your table or counter.',
  Online: 'Our staff will share a payment link or QR when confirming your order.',
};

const QUICK_TABLES = ['1', '2', '3', '4', '5', '6', '7', '8'];

function getFutureTimeString(minutesAhead) {
  const target = new Date(Date.now() + minutesAhead * 60000);
  const hh = String(target.getHours()).padStart(2, '0');
  const mm = String(target.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function Checkout() {
  const { user, loading: userLoading } = useUser();
  const { preferences, updatePreferences } = usePreferences();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { items: rawCartItems, status: cartStatus } = useSelector((state) => state.cart);
  const cart = Array.isArray(rawCartItems)
    ? rawCartItems.filter((entry) => Boolean(entry?.item))
    : [];

  const [orderType, setOrderType] = useState(preferences.lastOrderType || 'dinein');
  const [submitting, setSubmitting] = useState(false);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [savedMethods] = useState(() => {
    try {
      const raw = localStorage.getItem(SAVED_PM_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [form, setForm] = useState({
    name: '',
    phone: '',
    tableNumber: preferences.lastTableNumber || '',
    pickupTime: '',
    paymentMethod: preferences.defaultPaymentMethod || 'UPI',
    specialInstructions: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name || user.name || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const subtotal = cart.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  );
  const pricing = estimateOrderPricing(subtotal, appliedCoupon);
  const totalAmount = pricing.totalPrice;
  const hasSoldOut = cart.some((entry) => entry.item.isAvailable === false);

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await apiClient.post('/orders/validate-coupon', { code, subtotal });
      setAppliedCoupon(res.data);
      setCouponInput(res.data.code);
      toast.success(`Coupon ${res.data.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      toast.error(err.response?.data?.message || 'Invalid coupon code.');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone' && !/^\d*$/.test(value)) return;
    if (name === 'name' && /[^\p{L}\s.'-]/u.test(value)) return;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Name is required.';
    else if (!/^[\p{L}\s.'-]+$/u.test(form.name.trim())) {
      newErrors.name = 'Name can only contain letters, spaces, dots, hyphens, or apostrophes.';
    }

    if (!/^\d{10}$/.test(form.phone)) newErrors.phone = 'Phone must be exactly 10 digits.';

    if (orderType === 'dinein') {
      if (!form.tableNumber.trim()) newErrors.tableNumber = 'Table number is required.';
      else if (!/^\d+$/.test(form.tableNumber)) newErrors.tableNumber = 'Table must be a valid number.';
    }

    if (orderType === 'takeaway') {
      if (!form.pickupTime.trim()) {
        newErrors.pickupTime = 'Pickup time is required.';
      } else {
        const [hh, mm] = form.pickupTime.split(':').map(Number);
        const now = new Date();
        const selected = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0);
        // Allow at least 5 minutes earlier edge case, reject clearly past times today
        if (selected.getTime() < now.getTime() - 5 * 60000) {
          newErrors.pickupTime = 'Please choose an upcoming pickup time today (or pick a preset).';
        }
      }
    }

    if (!form.paymentMethod) {
      newErrors.paymentMethod = 'Please select a payment method.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const orderData = {
        orderType: orderType === 'dinein' ? 'dine-in' : 'takeaway',
        tableNumber: orderType === 'dinein' ? form.tableNumber : undefined,
        pickupTime: orderType === 'takeaway' ? form.pickupTime : undefined,
        name: form.name.trim(),
        phone: form.phone.trim(),
        paymentMethod: form.paymentMethod,
        specialInstructions: form.specialInstructions.trim() || undefined,
        couponCode: appliedCoupon?.code || undefined,
      };

      const res = await apiClient.post('/orders/checkout', orderData);
      updatePreferences({
        lastOrderType: orderType,
        lastTableNumber: orderType === 'dinein' ? form.tableNumber : preferences.lastTableNumber,
        defaultPaymentMethod: form.paymentMethod,
      });
      dispatch(resetCart());
      toast.success('Order placed successfully!');
      navigate('/orders', { state: { justPlaced: res.data?.order || true } });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (userLoading || (cartStatus === 'loading' && cart.length === 0)) {
    return (
      <div className="checkout-page">
        <h1>Checkout</h1>
        <SkeletonOrderCard count={2} />
      </div>
    );
  }

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>

      {cart.length === 0 ? (
        <div className="checkout-empty">
          <h2>Your cart is empty</h2>
          <p>Add dishes to your cart before placing an order.</p>
          <Link to="/#menu-explorer" className="place-order-btn d-inline-block text-decoration-none mt-2">
            Explore Menu
          </Link>
        </div>
      ) : (
        <div className="checkout-grid">
          <div className="checkout-items-panel">
            <h2>Order Summary</h2>
            <ul className="checkout-list">
              {cart.map((entry) => (
                <li key={entry.item._id} className="checkout-card">
                  <div className="checkout-item-left">
                    <img
                      src={resolveImageUrl(entry.item.image, { width: 100 })}
                      alt={entry.item.name}
                      width={48}
                      height={48}
                      className="checkout-item-thumb"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_DISH_IMAGE;
                      }}
                    />
                    <div className="item-info">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <VegBadge isVeg={entry.item.isVeg !== false} />
                        <span className="item-name">{entry.item.name}</span>
                        {entry.item.isAvailable === false && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm py-0 px-2"
                            style={{ minHeight: '24px', fontSize: '0.72rem' }}
                            onClick={() => dispatch(removeFromCart(entry.item._id))}
                          >
                            Sold Out · Remove
                          </button>
                        )}
                      </div>
                      <span className="item-qty tabular-nums">Qty: {entry.quantity}</span>
                    </div>
                  </div>
                  <div className="item-total tabular-nums">
                    {formatPrice(entry.item.price * entry.quantity, preferences.currency)}
                  </div>
                </li>
              ))}
            </ul>

            <div className="checkout-breakdown">
              <div className="input-group input-group-sm mb-2">
                <input
                  id="checkoutCoupon"
                  name="couponCode"
                  type="text"
                  autoComplete="off"
                  className="form-control"
                  placeholder="Promo code (WELCOME10 / SPICY50)"
                  aria-label="Promo code"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                />
                {appliedCoupon ? (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                    }}
                  >
                    Remove
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    disabled={applyingCoupon || !couponInput.trim()}
                    onClick={handleApplyCoupon}
                  >
                    {applyingCoupon ? '…' : 'Apply'}
                  </button>
                )}
              </div>
              <div className="checkout-breakdown-row">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(pricing.subtotal, preferences.currency)}</span>
              </div>
              {pricing.discountAmount > 0 && (
                <div className="checkout-breakdown-row text-success fw-semibold">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-{formatPrice(pricing.discountAmount, preferences.currency)}</span>
                </div>
              )}
              <div className="checkout-breakdown-row">
                <span>GST (5%)</span>
                <span className="tabular-nums">{formatPrice(pricing.taxAmount, preferences.currency)}</span>
              </div>
              <div className="checkout-breakdown-row">
                <span>Packaging &amp; Service</span>
                <span className="text-success fw-semibold">Complimentary</span>
              </div>
            </div>

            <div className="checkout-summary">
              <span>Total Payable</span>
              <span className="total-text tabular-nums">
                {formatPrice(totalAmount, preferences.currency)}
              </span>
            </div>
          </div>

          <form className="checkout-form" onSubmit={handlePlaceOrder} noValidate>
            <h2>Dining &amp; Contact Details</h2>

            <div className="order-options" role="group" aria-label="Order Type">
              <button
                type="button"
                className={`order-option ${orderType === 'dinein' ? 'active' : ''}`}
                onClick={() => setOrderType('dinein')}
              >
                <FaUtensils aria-hidden="true" /> Dine-In
              </button>
              <button
                type="button"
                className={`order-option ${orderType === 'takeaway' ? 'active' : ''}`}
                onClick={() => setOrderType('takeaway')}
              >
                <FaShoppingBag aria-hidden="true" /> Takeaway
              </button>
            </div>

            <div className="input-group">
              <label htmlFor="checkoutName" className="order-label">
                Full Name
              </label>
              <input
                id="checkoutName"
                type="text"
                name="name"
                autoComplete="name"
                placeholder="John Doe…"
                className={`order-input ${errors.name ? 'error' : ''}`}
                value={form.name}
                onChange={handleInputChange}
              />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>

            <div className="input-group">
              <label htmlFor="checkoutPhone" className="order-label">
                Phone Number (10 digits)
              </label>
              <input
                id="checkoutPhone"
                type="tel"
                name="phone"
                autoComplete="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9876543210…"
                className={`order-input ${errors.phone ? 'error' : ''}`}
                value={form.phone}
                onChange={handleInputChange}
              />
              {errors.phone && <p className="form-error">{errors.phone}</p>}
            </div>

            {orderType === 'dinein' && (
              <div className="input-group">
                <label htmlFor="checkoutTable" className="order-label">
                  Table Number
                </label>
                <div className="quick-chip-grid mb-2" role="group" aria-label="Quick table selection">
                  {QUICK_TABLES.map((tbl) => (
                    <button
                      key={tbl}
                      type="button"
                      className={`quick-chip ${form.tableNumber === tbl ? 'active' : ''}`}
                      onClick={() => {
                        setForm((prev) => ({ ...prev, tableNumber: tbl }));
                        setErrors((prev) => ({ ...prev, tableNumber: '' }));
                      }}
                    >
                      T{tbl}
                    </button>
                  ))}
                </div>
                <input
                  id="checkoutTable"
                  type="text"
                  name="tableNumber"
                  inputMode="numeric"
                  placeholder="Or enter table number…"
                  className={`order-input ${errors.tableNumber ? 'error' : ''}`}
                  value={form.tableNumber}
                  onChange={handleInputChange}
                />
                {errors.tableNumber && <p className="form-error">{errors.tableNumber}</p>}
              </div>
            )}

            {orderType === 'takeaway' && (
              <div className="input-group">
                <label htmlFor="checkoutPickup" className="order-label">
                  Pickup Time
                </label>
                <div className="quick-chip-grid mb-2" role="group" aria-label="Quick pickup presets">
                  {[15, 30, 45].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      className="quick-chip"
                      onClick={() => {
                        setForm((prev) => ({ ...prev, pickupTime: getFutureTimeString(mins) }));
                        setErrors((prev) => ({ ...prev, pickupTime: '' }));
                      }}
                    >
                      In {mins} min
                    </button>
                  ))}
                </div>
                <input
                  id="checkoutPickup"
                  type="time"
                  name="pickupTime"
                  className={`order-input ${errors.pickupTime ? 'error' : ''}`}
                  value={form.pickupTime}
                  onChange={handleInputChange}
                />
                {errors.pickupTime && <p className="form-error">{errors.pickupTime}</p>}
              </div>
            )}

            <div className="input-group">
              <label htmlFor="checkoutNotes" className="order-label">
                Kitchen Instructions (Optional)
              </label>
              <textarea
                id="checkoutNotes"
                name="specialInstructions"
                rows={2}
                maxLength={300}
                placeholder="Extra spicy, less oil, no onions, extra napkins…"
                className="order-input"
                value={form.specialInstructions}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, specialInstructions: e.target.value }))
                }
              />
            </div>

            <div className="input-group">
              <div className="d-flex justify-content-between align-items-center mb-1">
                <span className="order-label mb-0">Payment Method</span>
                <Link to="/payment" className="small">
                  Manage Saved
                </Link>
              </div>
              {savedMethods.length > 0 ? (
                <div className="quick-chip-grid mb-2" aria-label="Saved payment shortcuts">
                  {savedMethods.slice(0, 3).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      className={`quick-chip ${form.paymentMethod === pm.type ? 'active' : ''}`}
                      onClick={() => {
                        setForm((prev) => ({ ...prev, paymentMethod: pm.type || 'UPI' }));
                        setErrors((prev) => ({ ...prev, paymentMethod: '' }));
                      }}
                    >
                      {pm.label} · {pm.type}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="small text-muted mb-2">
                  No saved card or UPI? No problem — choose any option below and pay when served.
                </div>
              )}
              <div className="payment-tile-grid" role="group" aria-label="Payment method">
                {PAYMENT_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = form.paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`payment-tile ${active ? 'active' : ''}`}
                      onClick={() => {
                        setForm((prev) => ({ ...prev, paymentMethod: opt.id }));
                        setErrors((prev) => ({ ...prev, paymentMethod: '' }));
                      }}
                    >
                      <Icon aria-hidden="true" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
              {PAYMENT_HINTS[form.paymentMethod] && (
                <div className="small text-muted mt-1">{PAYMENT_HINTS[form.paymentMethod]}</div>
              )}
              {errors.paymentMethod && <p className="form-error">{errors.paymentMethod}</p>}
            </div>

            {hasSoldOut && (
              <p className="form-error mb-2">
                Please remove sold-out item(s) from your order summary above to place this order.
              </p>
            )}

            <button type="submit" className="place-order-btn w-100" disabled={submitting || hasSoldOut}>
              {submitting
                ? 'Placing Order…'
                : `Place Order · ${formatPrice(totalAmount, preferences.currency)}`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default Checkout;
