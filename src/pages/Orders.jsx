import { useCallback, useEffect, useMemo, useState } from 'react';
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
  FaSyncAlt,
  FaPrint,
} from 'react-icons/fa';
import apiClient from '../api/client';
import { fetchCart } from '../redux/slices/cartSlice';
import { openQuickBag } from '../utils/bagDrawer';
import { usePreferences } from '../context/PreferencesContext';
import { SkeletonOrderCard } from '../components/SkeletonLoader';
import { formatPrice, formatDateTime } from '../utils/format';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { subscribeOrderStream } from '../utils/orderStream';
import '../styles/Orders.css';

const capitalize = (str) => (str ? str.charAt(0).toUpperCase() + str.slice(1) : 'N/A');

const DISPLAY_STATUS_LABEL = {
  pending: 'Placed',
  processing: 'Preparing',
  shipped: 'Ready',
  completed: 'Served',
  canceled: 'Canceled',
};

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
  const [refreshing, setRefreshing] = useState(false);
  const [cancelingId, setCancelingId] = useState(null);
  const [reorderingId, setReorderingId] = useState(null);
  const [printingOrderId, setPrintingOrderId] = useState(null);
  const [liveState, setLiveState] = useState('reconnecting');
  const [statusFilter, setStatusFilter] = useState('all');
  const { preferences } = usePreferences();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const [justPlacedOrder, setJustPlacedOrder] = useState(() => location.state?.justPlaced || null);

  useEffect(() => {
    if (location.state?.justPlaced) {
      setJustPlacedOrder(location.state.justPlaced);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const fetchOrders = useCallback(async ({ silent = false } = {}) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const res = await apiClient.get('/orders');
      setOrders(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      console.error('Error fetching orders:', error);
      if (!silent) toast.error('Failed to load order history.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const hasActiveOrders = useMemo(
    () => orders.some((o) => ['pending', 'processing', 'shipped'].includes((o.status || '').toLowerCase())),
    [orders]
  );

  // Instant SSE live order updates (replaces 15s polling when connected)
  useEffect(() => {
    const unsubscribe = subscribeOrderStream({
      onStatusChange: (next) => setLiveState(next),
      onOrderEvent: (event) => {
        const incoming = event?.order;
        if (!incoming) return;
        const incomingId = incoming._id || incoming.id;
        setOrders((prev) => {
          const idx = prev.findIndex((o) => (o._id || o.id) === incomingId);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], ...incoming };
            return next;
          }
          return [incoming, ...prev];
        });
        if (event.type === 'order.updated' && incoming.status) {
          const label = DISPLAY_STATUS_LABEL[incoming.status] || capitalize(incoming.status);
          toast.info(`Order #${String(incomingId).slice(-6).toUpperCase()} is now ${label}`);
        }
      },
    });
    return unsubscribe;
  }, []);

  // Fallback polling only if SSE is disconnected while active orders exist
  useEffect(() => {
    if (!hasActiveOrders || liveState === 'live') return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) {
        fetchOrders({ silent: true });
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [hasActiveOrders, liveState, fetchOrders]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    if (statusFilter === 'active') {
      return orders.filter((o) => ['pending', 'processing', 'shipped'].includes((o.status || '').toLowerCase()));
    }
    return orders.filter((o) => (o.status || '').toLowerCase() === statusFilter);
  }, [orders, statusFilter]);

  const filterCounts = useMemo(
    () => ({
      all: orders.length,
      active: orders.filter((o) => ['pending', 'processing', 'shipped'].includes((o.status || '').toLowerCase())).length,
      completed: orders.filter((o) => (o.status || '').toLowerCase() === 'completed').length,
      canceled: orders.filter((o) => (o.status || '').toLowerCase() === 'canceled').length,
    }),
    [orders]
  );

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
      // Refresh live status immediately (e.g. if kitchen just started preparing)
      fetchOrders({ silent: true });
    } finally {
      setCancelingId(null);
    }
  };

  const handleReorder = async (order) => {
    const orderId = order._id || order.id;
    setReorderingId(orderId);
    try {
      const res = await apiClient.post(`/orders/${orderId}/reorder`);
      await dispatch(fetchCart());
      const skipped = res.data?.skippedItems || [];
      if (skipped.length > 0) {
        toast.info(`${res.data.message}. Skipped unavailable: ${skipped.join(', ')}`);
      } else {
        toast.success(res.data?.message || 'Dishes added to your bag');
      }
      openQuickBag('checkout');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to reorder items.');
    } finally {
      setReorderingId(null);
    }
  };

  const handlePrintReceipt = (orderId) => {
    setPrintingOrderId(orderId);
    const cleanup = () => {
      setPrintingOrderId(null);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    requestAnimationFrame(() => {
      window.print();
      setTimeout(cleanup, 1000);
    });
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
    <div className={`orders-container ${printingOrderId ? 'is-printing-receipt' : ''}`}>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3 no-print">
        <div className="d-flex align-items-center gap-2">
          <h1 className="orders-heading mb-0">My Orders</h1>
          <span
            className={`sf-live-pill ${liveState === 'live' ? 'is-live' : ''}`}
            aria-live="polite"
          >
            <span className="sf-live-dot" aria-hidden="true" />
            {liveState === 'live' ? 'Live' : 'Syncing'}
          </span>
        </div>
        <Button
          variant="outline-secondary"
          size="sm"
          disabled={refreshing}
          onClick={() => fetchOrders({ silent: true })}
        >
          <FaSyncAlt aria-hidden="true" /> {refreshing ? 'Refreshing…' : 'Refresh'}
        </Button>
      </div>

      {orders.length > 0 && (
        <div className="menu-filter-pills mb-4 no-print" role="tablist" aria-label="Filter orders by status">
          {[
            { id: 'all', label: `All (${filterCounts.all})` },
            { id: 'active', label: `Active (${filterCounts.active})` },
            { id: 'completed', label: `Served (${filterCounts.completed})` },
            { id: 'canceled', label: `Canceled (${filterCounts.canceled})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              className={`filter-pill ${statusFilter === tab.id ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {justPlacedOrder && (
        <div className="order-celebration-banner no-print" role="status" aria-live="polite">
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
      ) : filteredOrders.length === 0 ? (
        <div className="no-orders">
          <p>No orders match that filter.</p>
          <button type="button" className="btn btn-outline-primary mt-2" onClick={() => setStatusFilter('all')}>
            Show All Orders
          </button>
        </div>
      ) : (
        <div className="orders-list">
          {filteredOrders.map((order) => {
            const orderId = order._id || order.id;
            const shortId = orderId ? String(orderId).slice(-6).toUpperCase() : 'N/A';
            const normalizedStatus = (order.status || 'pending').toLowerCase();
            const activeStep = STEP_INDEX[normalizedStatus] ?? 0;

            const isPrintTarget = printingOrderId === orderId;

            return (
              <div
                key={orderId || order.createdAt}
                className={`order-card ${isPrintTarget ? 'print-target' : ''}`}
              >
                <div className="print-receipt-brand" aria-hidden="true">
                  <strong>SpicyyFood</strong>
                  <span>Salt Lake, Kolkata · Order Receipt</span>
                </div>
                <div className="order-header">
                  <div>
                    <span className="label">Order ID: </span>
                    <span className="value tabular-nums">#{shortId}</span>
                  </div>
                  <span className={`status ${normalizedStatus}`}>
                    {DISPLAY_STATUS_LABEL[normalizedStatus] || capitalize(order.status)}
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
                  {order.specialInstructions && (
                    <p className="order-notes-note">
                      <span className="label">Kitchen Note:</span> {order.specialInstructions}
                    </p>
                  )}
                </div>

                <div className="order-items">
                  <h4>Items Ordered</h4>
                  <div className="item-table-header">
                    <span>Item</span>
                    <span>Qty</span>
                    <span>Subtotal</span>
                  </div>
                  <div className="item-table-body">
                    {(order.orderItems || []).map((item, idx) => (
                      <div key={item.productId || idx} className="item-row">
                        <span className="item-name d-flex align-items-center gap-2 min-w-0">
                          {item.image && (
                            <img
                              src={resolveImageUrl(item.image, { width: 80 })}
                              alt=""
                              width={32}
                              height={32}
                              className="order-item-thumb"
                              onError={(e) => {
                                e.currentTarget.onerror = null;
                                e.currentTarget.src = FALLBACK_DISH_IMAGE;
                              }}
                            />
                          )}
                          <span className="text-truncate">{item.name}</span>
                        </span>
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
                  {(order.taxAmount > 0 || order.discountAmount > 0) && (
                    <div className="order-billing-breakdown">
                      <div>
                        <span>Subtotal</span>
                        <span className="tabular-nums">
                          {formatPrice(order.subtotal ?? order.totalPrice, preferences.currency)}
                        </span>
                      </div>
                      {order.taxAmount > 0 && (
                        <div>
                          <span>Taxes</span>
                          <span className="tabular-nums">
                            {formatPrice(order.taxAmount, preferences.currency)}
                          </span>
                        </div>
                      )}
                      {order.discountAmount > 0 && (
                        <div>
                          <span>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</span>
                          <span className="tabular-nums">
                            -{formatPrice(order.discountAmount, preferences.currency)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-3 d-flex justify-content-end gap-2 flex-wrap no-print">
                  <Button
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => handlePrintReceipt(orderId)}
                  >
                    <FaPrint aria-hidden="true" className="me-1" />
                    Print Receipt
                  </Button>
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
