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
import { fetchCart, resetCart } from '../redux/slices/cartSlice';
import { formatPrice } from '../utils/format';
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

  const totalAmount = cart.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  );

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
                      <div className="d-flex align-items-center gap-2">
                        <VegBadge isVeg={entry.item.isVeg !== false} />
                        <span className="item-name">{entry.item.name}</span>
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
              <div className="checkout-breakdown-row">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatPrice(totalAmount, preferences.currency)}</span>
              </div>
              <div className="checkout-breakdown-row">
                <span>Kitchen Packaging &amp; Service</span>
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
                onClick={() => {
                  setOrderType('dinein');
                  setForm((prev) => ({ ...prev, pickupTime: '' }));
                }}
              >
                <FaUtensils aria-hidden="true" /> Dine-In
              </button>
              <button
                type="button"
                className={`order-option ${orderType === 'takeaway' ? 'active' : ''}`}
                onClick={() => {
                  setOrderType('takeaway');
                  setForm((prev) => ({ ...prev, tableNumber: '' }));
                }}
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
              {savedMethods.length > 0 && (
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
              {errors.paymentMethod && <p className="form-error">{errors.paymentMethod}</p>}
            </div>

            <button type="submit" className="place-order-btn w-100" disabled={submitting}>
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
