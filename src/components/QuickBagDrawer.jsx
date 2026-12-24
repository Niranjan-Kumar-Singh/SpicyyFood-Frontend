import { useEffect, useState } from 'react';
import { Offcanvas } from 'react-bootstrap';
import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  FaPlus,
  FaMinus,
  FaTrashAlt,
  FaUtensils,
  FaShoppingBag,
  FaMobileAlt,
  FaCreditCard,
  FaMoneyBillWave,
  FaGlobe,
  FaArrowRight,
  FaTimes,
} from 'react-icons/fa';
import apiClient from '../api/client';
import { useUser } from '../context/UserContext';
import { usePreferences } from '../context/PreferencesContext';
import {
  updateCartQuantity,
  removeFromCart,
  clearCartServer,
  resetCart,
} from '../redux/slices/cartSlice';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';
import { estimateOrderPricing } from '../utils/pricing';
import '../styles/QuickBagDrawer.css';

const QUICK_TABLES = ['1', '2', '3', '4', '5', '6', '7', '8'];
const PAYMENT_OPTIONS = [
  { id: 'UPI', label: 'UPI', icon: FaMobileAlt },
  { id: 'Card', label: 'Card', icon: FaCreditCard },
  { id: 'Cash', label: 'Cash', icon: FaMoneyBillWave },
  { id: 'Online', label: 'Online', icon: FaGlobe },
];

const PAYMENT_HINTS = {
  Cash: 'Pay cash directly at your table or pickup counter when served.',
  UPI: 'No saved UPI needed — scan the table/counter QR after placing your order.',
  Card: 'No saved card needed — tap or swipe at your table or counter when served.',
  Online: 'Our staff will share a payment link or QR while confirming your order.',
};

function getFutureTimeString(minutesAhead) {
  const target = new Date(Date.now() + minutesAhead * 60000);
  const hh = String(target.getHours()).padStart(2, '0');
  const mm = String(target.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function QuickBagDrawer() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useUser();
  const { preferences, updatePreferences } = usePreferences();
  const rawItems = useSelector((state) => state.cart?.items || []);

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState('bag');
  const [busyId, setBusyId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [orderType, setOrderType] = useState(preferences.lastOrderType || 'dinein');
  const [tableNumber, setTableNumber] = useState(preferences.lastTableNumber || '1');
  const [pickupTime, setPickupTime] = useState(() => getFutureTimeString(20));
  const [paymentMethod, setPaymentMethod] = useState(preferences.defaultPaymentMethod || 'UPI');
  const [phone, setPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    const onOpen = (e) => {
      const requestedMode = e?.detail?.mode === 'checkout' ? 'checkout' : 'bag';
      setStep(requestedMode);
      setOrderType(preferences.lastOrderType || 'dinein');
      setTableNumber(preferences.lastTableNumber || '1');
      setPaymentMethod(preferences.defaultPaymentMethod || 'UPI');
      setPhone(user?.phone || '');
      setOpen(true);
    };
    window.addEventListener('sf:open-bag', onOpen);
    return () => window.removeEventListener('sf:open-bag', onOpen);
  }, [preferences.lastOrderType, preferences.lastTableNumber, preferences.defaultPaymentMethod, user?.phone]);

  const validItems = Array.isArray(rawItems)
    ? rawItems.filter((entry) => Boolean(entry?.item))
    : [];
  const hasSoldOut = validItems.some((entry) => entry.item.isAvailable === false);
  const totalQty = validItems.reduce((sum, entry) => sum + (entry.quantity || 0), 0);
  const subtotal = validItems.reduce(
    (sum, entry) => sum + (entry.item.price || 0) * (entry.quantity || 0),
    0
  );
  const pricing = estimateOrderPricing(subtotal, appliedCoupon);
  const totalAmount = pricing.totalPrice;

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await apiClient.post('/orders/validate-coupon', { code, subtotal });
      setAppliedCoupon(res.data);
      setCouponInput(res.data.code);
      toast.success(`Applied ${res.data.code}: -${formatPrice(res.data.discountAmount, preferences.currency)}`);
    } catch (error) {
      setAppliedCoupon(null);
      toast.error(error?.response?.data?.message || 'Invalid coupon code');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleQty = async (itemId, nextQty) => {
    setBusyId(itemId);
    try {
      if (nextQty <= 0) {
        await dispatch(removeFromCart(itemId)).unwrap();
      } else {
        await dispatch(updateCartQuantity({ itemId, quantity: nextQty })).unwrap();
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not update bag');
    } finally {
      setBusyId(null);
    }
  };

  const handleClear = async () => {
    try {
      await dispatch(clearCartServer()).unwrap();
      toast.info('Bag cleared');
    } catch {
      toast.error('Could not clear bag');
    }
  };

  const handleQuickCheckout = async (e) => {
    e.preventDefault();
    if (!user) {
      setOpen(false);
      navigate('/login?redirect=/checkout');
      return;
    }
    if (validItems.length === 0) return;
    if (hasSoldOut) {
      toast.error('Please remove sold-out item(s) from your bag before ordering.');
      return;
    }

    if (orderType === 'dinein' && !String(tableNumber).trim()) {
      toast.error('Please select or enter a table number');
      return;
    }
    if (orderType === 'takeaway' && !String(pickupTime).trim()) {
      toast.error('Please select a pickup time');
      return;
    }

    const effectivePhone = String(phone || user.phone || '').trim();
    if (!effectivePhone || effectivePhone.length < 7) {
      toast.error('Please enter a valid contact phone number');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        orderType: orderType === 'takeaway' ? 'takeaway' : 'dine-in',
        tableNumber: orderType === 'dinein' ? String(tableNumber).trim() : undefined,
        pickupTime: orderType === 'takeaway' ? pickupTime : undefined,
        paymentMethod,
        name: user.name || 'Guest',
        phone: effectivePhone,
        specialInstructions: specialInstructions.trim() || undefined,
        couponCode: appliedCoupon?.code || undefined,
      };
      const res = await apiClient.post('/orders/checkout', payload);
      updatePreferences({
        lastOrderType: orderType,
        lastTableNumber: orderType === 'dinein' ? String(tableNumber).trim() : preferences.lastTableNumber,
        defaultPaymentMethod: paymentMethod,
      });
      dispatch(resetCart());
      setSpecialInstructions('');
      setAppliedCoupon(null);
      setCouponInput('');
      setOpen(false);
      toast.success('Order placed! Kitchen is preparing your food.');
      navigate('/orders', { state: { justPlaced: res.data?.order || true } });
    } catch (error) {
      toast.error(error?.response?.data?.message || 'Unable to place order. Try full checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Offcanvas
      show={open}
      onHide={() => setOpen(false)}
      placement="end"
      className="sf-bag-drawer"
      aria-labelledby="sf-bag-drawer-title"
    >
      <div className="sf-bag-header">
        <div>
          <h2 id="sf-bag-drawer-title" className="sf-bag-title">
            Your Bag
            {totalQty > 0 && <span className="sf-bag-count tabular-nums">({totalQty})</span>}
          </h2>
          {!user && totalQty > 0 && (
            <span className="sf-bag-sub">Guest bag &middot; Sign in to place order</span>
          )}
        </div>
        <div className="d-flex align-items-center gap-2">
          {validItems.length > 0 && (
            <button type="button" className="sf-bag-clear" onClick={handleClear}>
              <FaTrashAlt aria-hidden="true" /> Clear
            </button>
          )}
          <button
            type="button"
            className="sf-bag-close"
            onClick={() => setOpen(false)}
            aria-label="Close bag"
          >
            <FaTimes aria-hidden="true" />
          </button>
        </div>
      </div>

      <Offcanvas.Body className="sf-bag-body">
        {validItems.length === 0 ? (
          <div className="sf-bag-empty">
            <FaShoppingBag size={28} aria-hidden="true" />
            <h3>Your bag is empty</h3>
            <p>Tap + Add on any dish to start your order in one click.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setOpen(false)}
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <>
            <div className="sf-bag-list">
              {validItems.map(({ item, quantity }) => {
                const isBusy = busyId === item._id;
                return (
                  <div key={item._id} className="sf-bag-row">
                    <img
                      src={resolveImageUrl(item.image, { width: 140 })}
                      alt={item.name}
                      width={56}
                      height={56}
                      className="sf-bag-thumb"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_DISH_IMAGE;
                      }}
                    />
                    <div className="sf-bag-info">
                      <div className="sf-bag-name">
                        {item.name}
                        {item.isAvailable === false && (
                          <span className="ms-1 text-danger small fw-bold">(Sold Out)</span>
                        )}
                      </div>
                      <div className="sf-bag-price tabular-nums">
                        {formatPrice(item.price * quantity, preferences.currency)}
                      </div>
                    </div>
                    <div className="sf-bag-stepper">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQty(item._id, quantity - 1)}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        <FaMinus aria-hidden="true" />
                      </button>
                      <span className="tabular-nums">{quantity}</span>
                      <button
                        type="button"
                        disabled={isBusy || item.isAvailable === false || quantity >= 50}
                        onClick={() => handleQty(item._id, quantity + 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        <FaPlus aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {step === 'checkout' && (
              <form id="sf-express-checkout" className="sf-express-form" onSubmit={handleQuickCheckout}>
                <div className="sf-express-block">
                  <span className="sf-express-label">Order Mode</span>
                  <div className="sf-chip-row">
                    <button
                      type="button"
                      className={`sf-chip ${orderType === 'dinein' ? 'active' : ''}`}
                      onClick={() => setOrderType('dinein')}
                    >
                      <FaUtensils aria-hidden="true" /> Dine-In
                    </button>
                    <button
                      type="button"
                      className={`sf-chip ${orderType === 'takeaway' ? 'active' : ''}`}
                      onClick={() => setOrderType('takeaway')}
                    >
                      <FaShoppingBag aria-hidden="true" /> Takeaway
                    </button>
                  </div>
                </div>

                {orderType === 'dinein' ? (
                  <div className="sf-express-block">
                    <span className="sf-express-label">Table Number</span>
                    <div className="sf-table-grid">
                      {QUICK_TABLES.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`sf-table-chip tabular-nums ${
                            String(tableNumber).trim() === t ? 'active' : ''
                          }`}
                          onClick={() => setTableNumber(t)}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    <input
                      id="sf-drawer-table"
                      name="tableNumber"
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      autoComplete="off"
                      className="form-control sf-drawer-input mt-1"
                      placeholder="Or enter table # (e.g. 12)…"
                      aria-label="Custom table number"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                    />
                  </div>
                ) : (
                  <div className="sf-express-block">
                    <span className="sf-express-label">Pickup Time</span>
                    <div className="sf-chip-row">
                      {[15, 25, 40].map((mins) => {
                        const val = getFutureTimeString(mins);
                        return (
                          <button
                            key={mins}
                            type="button"
                            className={`sf-chip tabular-nums ${pickupTime === val ? 'active' : ''}`}
                            onClick={() => setPickupTime(val)}
                          >
                            In {mins}m
                          </button>
                        );
                      })}
                    </div>
                    <input
                      id="sf-drawer-pickup"
                      name="pickupTime"
                      type="time"
                      className="form-control sf-drawer-input mt-1"
                      aria-label="Custom pickup time"
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                    />
                  </div>
                )}

                <div className="sf-express-block">
                  <span className="sf-express-label">Payment</span>
                  <div className="sf-chip-row">
                    {PAYMENT_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          className={`sf-chip ${paymentMethod === opt.id ? 'active' : ''}`}
                          onClick={() => setPaymentMethod(opt.id)}
                        >
                          <Icon aria-hidden="true" /> {opt.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="small text-muted">{PAYMENT_HINTS[paymentMethod]}</div>
                </div>

                {user && !user.phone && (
                  <div className="sf-express-block">
                    <label htmlFor="sf-drawer-phone" className="sf-express-label">
                      Contact Phone
                    </label>
                    <input
                      id="sf-drawer-phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      className="form-control sf-drawer-input"
                      placeholder="9876543210…"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="sf-express-block">
                  <label htmlFor="sf-drawer-note" className="sf-express-label">
                    Kitchen Note (optional)
                  </label>
                  <input
                    id="sf-drawer-note"
                    name="kitchenNote"
                    type="text"
                    autoComplete="off"
                    className="form-control sf-drawer-input"
                    placeholder="Less oil, extra chutney, no onion…"
                    value={specialInstructions}
                    maxLength={140}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                  />
                </div>
              </form>
            )}
          </>
        )}
      </Offcanvas.Body>

      {validItems.length > 0 && (
        <div className="sf-bag-footer">
          {step === 'checkout' && (
            <div className="mb-2">
              <div className="input-group input-group-sm">
                <input
                  id="sf-drawer-coupon"
                  name="couponCode"
                  type="text"
                  autoComplete="off"
                  className="form-control"
                  placeholder="Coupon (WELCOME10 / SPICY50)"
                  aria-label="Coupon code"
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
            </div>
          )}

          <div className="small d-flex flex-column gap-1 mb-1">
            <div className="d-flex justify-content-between text-muted">
              <span>Subtotal</span>
              <span className="tabular-nums">{formatPrice(pricing.subtotal, preferences.currency)}</span>
            </div>
            {pricing.discountAmount > 0 && (
              <div className="d-flex justify-content-between text-success fw-semibold">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="tabular-nums">-{formatPrice(pricing.discountAmount, preferences.currency)}</span>
              </div>
            )}
            <div className="d-flex justify-content-between text-muted">
              <span>GST (5%)</span>
              <span className="tabular-nums">{formatPrice(pricing.taxAmount, preferences.currency)}</span>
            </div>
          </div>

          <div className="sf-bag-total-row">
            <span>Total</span>
            <strong className="tabular-nums">
              {formatPrice(totalAmount, preferences.currency)}
            </strong>
          </div>

          {hasSoldOut && (
            <div className="small text-danger fw-semibold text-center">
              Remove sold-out item(s) to continue.
            </div>
          )}

          {step === 'bag' ? (
            <button
              type="button"
              disabled={hasSoldOut}
              className="btn btn-primary w-100 sf-pressable"
              onClick={() => setStep('checkout')}
            >
              Express Checkout <FaArrowRight aria-hidden="true" />
            </button>
          ) : user ? (
            <button
              type="submit"
              form="sf-express-checkout"
              disabled={submitting || hasSoldOut}
              className="btn btn-primary w-100 sf-pressable"
            >
              {submitting
                ? 'Placing Order…'
                : `Place Order · ${formatPrice(totalAmount, preferences.currency)}`}
            </button>
          ) : (
            <Link
              to="/login?redirect=/checkout"
              onClick={() => setOpen(false)}
              className="btn btn-primary w-100 sf-pressable"
            >
              Sign In to Place Order <FaArrowRight aria-hidden="true" />
            </Link>
          )}

          <div className="sf-bag-sublinks">
            {step === 'checkout' && (
              <button
                type="button"
                className="sf-text-link"
                onClick={() => setStep('bag')}
              >
                Edit items
              </button>
            )}
            <Link
              to="/checkout"
              className="sf-text-link ms-auto"
              onClick={() => setOpen(false)}
            >
              Full checkout page
            </Link>
          </div>
        </div>
      )}
    </Offcanvas>
  );
}

export default QuickBagDrawer;
