import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Button } from 'react-bootstrap';
import { toast } from 'react-toastify';
import {
  FaReceipt,
  FaFire,
  FaMotorcycle,
  FaCheckCircle,
  FaTimesCircle,
  FaRedo,
} from 'react-icons/fa';
import apiClient from '../api/client';
import { addToCart } from '../redux/slices/cartSlice';
import { usePreferences } from '../context/PreferencesContext';
import { SkeletonOrderCard } from '../components/SkeletonLoader';
import { formatPrice, formatDateTime } from '../utils/format';
import '../styles/Orders.css';

const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : 'N/A');

const ORDER_STEPS = [
  { key: 'pending', label: 'Placed', icon: FaReceipt },
  { key: 'processing', label: 'Preparing', icon: FaFire },
  { key: 'shipped', label: 'Ready', icon: FaMotorcycle },
  { key: 'completed', label: 'Served', icon: FaCheckCircle },
];

const STEP_INDEX = {
  pending: 0,
  processing: 1,
  shipped: 2,
  completed: 3,
};

const formatPaymentMethod = (method) => {
  switch ((method || '').toLowerCase()) {
    case 'cash':
      return 'Cash';
    case 'card':
      return 'Card';
    case 'upi':
      return 'UPI';
    case 'online':
      return 'Online Payment';
    default:
      return capitalize(method);
  }
};

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cancelingId, setCancelingId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);
  const { preferences } = usePreferences();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [justPlacedOrder, setJustPlacedOrder] = useState(() => location.state?.justPlaced || null);

  useEffect(() => {
    if (location.state?.justPlaced) {
      setJustPlacedOrder(location.state.justPlaced);
      // Clear state so browser refresh doesn't replay celebration banner
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/orders');
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast.error('Failed to load order history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleCancelOrder = async (orderId) => {
    setCancelingId(orderId);
    try {
      await apiClient.patch(`/orders/${orderId}/cancel`);
      toast.success('Order canceled.');
      setOrders((prev) =>
        prev.map((o) => ((o._id || o.id) === orderId ? { ...o, status: 'canceled' } : o))
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not cancel order.');
    } finally {
      setCancelingId(null);
    }
  };

  const handleReorder = async (order) => {
    const orderId = order._id || order.id;
    const validItems = (order.orderItems || []).filter((oi) => oi.productId);
    if (validItems.length === 0) {
      toast.error('Items in this past order are no longer available.');
      return;
    }

    setReorderingId(orderId);
    try {
      let addedCount = 0;
      for (const oi of validItems) {
        const itemId = oi.productId?._id || oi.productId;
        if (!itemId) continue;
        await dispatch(addToCart({ itemId, quantity: oi.quantity || 1 })).unwrap();
        addedCount += 1;
      }
      if (addedCount > 0) {
        toast.success(`Added ${addedCount} dish${addedCount === 1 ? '' : 'es'} to your cart`);
        navigate('/checkout');
      } else {
        toast.error('Could not add items to cart.');
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Failed to reorder items.');
    } finally {
      setReorderingId(null);
    }
  };

  if (loading) {
    return (
      <div className="orders-container">
        <h1 className="orders-heading">My Orders</h1>
        <SkeletonOrderCard count={3} />
      </div>
    );
  }

  return (
    <div className="orders-container">
      <h1 className="orders-heading">My Orders</h1>

      {justPlacedOrder && (
        <div className="order-celebration-banner" role="status" aria-live="polite">
          <div className="order-celebration-left">
            <div className="order-celebration-icon">
              <FaCheckCircle aria-hidden="true" />
            </div>
            <div>
              <h2 className="order-celebration-title">Order Sent to the Kitchen!</h2>
              <p className="order-celebration-sub">
                {justPlacedOrder._id
                  ? `Order #${String(justPlacedOrder._id).slice(-6).toUpperCase()} is now queued for fresh preparation.`
                  : 'Your order is confirmed and queued for fresh preparation.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn-close"
            aria-label="Dismiss order confirmation"
            onClick={() => setJustPlacedOrder(null)}
          />
        </div>
      )}

      {orders.length === 0 ? (
        <div className="no-orders">
          <p>You haven&rsquo;t placed any orders yet.</p>
          <Link to="/#menu-explorer" className="btn btn-primary mt-2">
            Browse Menu
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => {
            const orderId = order._id || order.id;
            const shortId = orderId ? String(orderId).slice(-6).toUpperCase() : 'N/A';
            const normalizedStatus = (order.status || 'pending').toLowerCase();
            const activeStep = STEP_INDEX[normalizedStatus] ?? 0;

            return (
              <div key={orderId || order.createdAt} className="order-card">
                <div className="order-header">
                  <div>
                    <span className="label">Order ID: </span>
                    <span className="value tabular-nums">#{shortId}</span>
                  </div>
                  <span className={`status ${normalizedStatus}`}>
                    {capitalize(order.status)}
                  </span>
                </div>

                {normalizedStatus === 'canceled' ? (
                  <div className="order-canceled-banner">
                    <FaTimesCircle aria-hidden="true" />
                    <span>This order was canceled.</span>
                  </div>
                ) : (
                  <div className="order-tracker" aria-label="Order progress">
                    {ORDER_STEPS.map((step, idx) => {
                      const Icon = step.icon;
                      const reached = idx <= activeStep;
                      return (
                        <div
                          key={step.key}
                          className={`tracker-step ${reached ? 'reached' : ''} ${
                            idx === activeStep ? 'current' : ''
                          }`}
                        >
                          <div className="tracker-dot">
                            <Icon aria-hidden="true" />
                          </div>
                          <span className="tracker-label">{step.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="order-details">
                  <p>
                    <span className="label">Type:</span> {capitalize(order.orderType)}
                  </p>
                  <p>
                    <span className="label">Payment:</span> {formatPaymentMethod(order.paymentMethod)}
                  </p>
                  {order.tableNumber && (
                    <p>
                      <span className="label">Table No.:</span> {order.tableNumber}
                    </p>
                  )}
                  {order.pickupTime && (
                    <p>
                      <span className="label">Pickup Time:</span> {order.pickupTime}
                    </p>
                  )}
                  <p>
                    <span className="label">Placed:</span> {formatDateTime(order.createdAt)}
                  </p>
                  <p>
                    <span className="label">Total:</span>{' '}
                    <strong className="tabular-nums">
                      {formatPrice(order.totalPrice, preferences.currency)}
                    </strong>
                  </p>
                </div>

                <div className="order-items">
                  <h4>Items Ordered</h4>
                  <div className="item-table-header">
                    <span>Item</span>
                    <span>Qty</span>
                    <span>Subtotal</span>
                  </div>
                  <div className="item-table-body">
                    {order.orderItems.map((item, idx) => (
                      <div key={item.productId || idx} className="item-row">
                        <span className="item-name">{item.name}</span>
                        <span className="tabular-nums">{item.quantity}</span>
                        <span className="item-total tabular-nums">
                          {formatPrice(item.price * item.quantity, preferences.currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="item-total-summary">
                    <span>Total Amount</span>
                    <span className="tabular-nums">
                      {formatPrice(order.totalPrice, preferences.currency)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 d-flex justify-content-end gap-2 flex-wrap">
                  {normalizedStatus === 'pending' && (
                    <Button
                      variant="outline-danger"
                      size="sm"
                      disabled={cancelingId === orderId}
                      onClick={() => handleCancelOrder(orderId)}
                    >
                      {cancelingId === orderId ? 'Canceling…' : 'Cancel Order'}
                    </Button>
                  )}
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={reorderingId === orderId}
                    onClick={() => handleReorder(order)}
                  >
                    <FaRedo aria-hidden="true" className="me-1" />
                    {reorderingId === orderId ? 'Adding…' : 'Reorder to Checkout'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Orders;
