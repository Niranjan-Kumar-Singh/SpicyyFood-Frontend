import { useCallback, useEffect, useState } from 'react';
import { Table, Button, Spinner, Modal, Form } from 'react-bootstrap';
import { FaSyncAlt, FaArrowRight } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from './api';
import AdminPagination from './AdminPagination';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice, formatShortDate } from '../utils/format';
import { subscribeOrderStream } from '../utils/orderStream';
import './styles.css';

const PAGE_LIMIT = 20;

const NEXT_STATUS = {
  pending: { next: 'processing', label: 'Accept & Prep' },
  processing: { next: 'shipped', label: 'Mark Ready' },
  shipped: { next: 'completed', label: 'Mark Served' },
};

const OrdersManagement = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [liveState, setLiveState] = useState('reconnecting');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [status, setStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [quickBusyId, setQuickBusyId] = useState(null);
  const [searchOrderID, setSearchOrderID] = useState('');
  const [filteredStatus, setFilteredStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const { preferences } = usePreferences();

  const fetchOrders = useCallback(async ({ silent = false, targetPage = page, statusQuery = filteredStatus } = {}) => {
    if (!silent) setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(targetPage), limit: String(PAGE_LIMIT) });
      if (statusQuery) params.set('status', statusQuery);
      const response = await api.get(`/orders/all?${params.toString()}`);
      if (Array.isArray(response.data)) {
        setOrders(response.data);
        setTotal(response.data.length);
        setTotalPages(1);
      } else {
        setOrders(Array.isArray(response.data?.items) ? response.data.items : []);
        setTotal(response.data?.total || 0);
        setTotalPages(response.data?.totalPages || 1);
      }
    } catch (error) {
      if (!silent) toast.error(error.response?.data?.message || 'Failed to fetch orders.');
    } finally {
      setLoading(false);
    }
  }, [page, filteredStatus]);

  useEffect(() => {
    fetchOrders({ targetPage: page, statusQuery: filteredStatus });
  }, [fetchOrders, page, filteredStatus]);

  // Real-time SSE live kitchen updates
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
          if (page === 1 && (!filteredStatus || incoming.status === filteredStatus)) {
            setTotal((t) => t + 1);
            return [incoming, ...prev].slice(0, PAGE_LIMIT);
          }
          return prev;
        });
        if (event.type === 'order.created') {
          toast.info(`New order #${String(incomingId).slice(-6).toUpperCase()} received!`);
        }
      },
    });
    return unsubscribe;
  }, [page, filteredStatus]);

  // Fallback polling only while SSE is disconnected
  useEffect(() => {
    if (liveState === 'live') return undefined;
    const timer = setInterval(() => {
      if (!document.hidden) {
        fetchOrders({ silent: true, targetPage: page, statusQuery: filteredStatus });
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [liveState, fetchOrders, page, filteredStatus]);

  const handleQuickAdvance = async (order, nextStatus) => {
    const id = order._id || order.id;
    setQuickBusyId(id);
    try {
      await api.put(`/orders/${id}/status`, { status: nextStatus });
      toast.success(`Order #${String(id).slice(-6).toUpperCase()} moved to ${nextStatus}`);
      setOrders((prev) =>
        prev.map((o) => ((o._id || o.id) === id ? { ...o, status: nextStatus } : o))
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status.');
    } finally {
      setQuickBusyId(null);
    }
  };

  const openModal = (order) => {
    setSelectedOrder(order);
    setStatus((order.status || 'pending').toLowerCase());
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedOrder(null);
    setStatus('');
  };

  const filterOrders = () => {
    return orders.filter((order) => {
      const id = String(order._id || order.id || '');
      const customer = (order.user?.name || order.customerName || '').toLowerCase();
      const query = searchOrderID.trim().toLowerCase();
      const matchesSearch = !query || id.toLowerCase().includes(query) || customer.includes(query);
      const matchesStatus =
        !filteredStatus || (order.status || '').toLowerCase() === filteredStatus.toLowerCase();
      return matchesSearch && matchesStatus;
    });
  };

  const handleStatusUpdate = async (e) => {
    if (e) e.preventDefault();
    if (!selectedOrder) return;
    const id = selectedOrder._id || selectedOrder.id;
    const nextStatus = status.toLowerCase();
    setUpdating(true);
    try {
      await api.put(`/orders/${id}/status`, { status: nextStatus });
      toast.success('Order status updated!');
      setOrders((prev) =>
        prev.map((o) => ((o._id || o.id) === id ? { ...o, status: nextStatus } : o))
      );
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  const visibleOrders = filterOrders();

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h1 className="mb-0">Kitchen Order Board</h1>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span
              className={`admin-status-pill ${liveState === 'live' ? 'completed' : 'pending'}`}
              aria-live="polite"
            >
              {liveState === 'live' ? 'Live SSE' : 'Syncing…'}
            </span>
            <button
              type="button"
              className="admin-action-btn"
              onClick={() => fetchOrders({ targetPage: page, statusQuery: filteredStatus })}
            >
              <FaSyncAlt aria-hidden="true" /> Refresh
            </button>
          </div>
        </div>

        <div className="admin-filter-bar mb-3">
          <Form.Control
            id="adminOrderSearch"
            name="orderSearch"
            type="search"
            autoComplete="off"
            aria-label="Search orders by ID or customer"
            placeholder="Search by Order ID or Customer…"
            value={searchOrderID}
            onChange={(e) => setSearchOrderID(e.target.value)}
          />
          <Form.Select
            id="adminOrderStatusFilter"
            name="statusFilter"
            aria-label="Filter orders by status"
            value={filteredStatus}
            onChange={(e) => {
              setFilteredStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Preparing</option>
            <option value="shipped">Ready</option>
            <option value="completed">Served</option>
            <option value="canceled">Canceled</option>
          </Form.Select>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" role="status" />
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="empty-section-state">No orders match the current filter.</div>
        ) : (
          <div className="table-container">
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Fulfillment</th>
                  <th>Status</th>
                  <th className="text-end">Total</th>
                  <th>Date</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleOrders.map((order) => {
                  const id = order._id || order.id;
                  const normalizedStatus = (order.status || 'pending').toLowerCase();
                  const nextAction = NEXT_STATUS[normalizedStatus];
                  return (
                    <tr key={id}>
                      <td className="tabular-nums fw-bold text-nowrap">#{String(id).slice(-6).toUpperCase()}</td>
                      <td>
                        <div>{order.user?.name || order.customerName || 'Guest'}</div>
                        {(order.customerPhone || order.user?.phone) && (
                          <small className="text-muted tabular-nums">
                            {order.customerPhone || order.user?.phone}
                          </small>
                        )}
                      </td>
                      <td>
                        <div className="text-capitalize fw-semibold">
                          {order.orderType}
                          {order.tableNumber ? ` · T${order.tableNumber}` : ''}
                          {order.pickupTime ? ` · ${order.pickupTime}` : ''}
                        </div>
                        <small className="text-muted">{order.paymentMethod}</small>
                        {order.specialInstructions && (
                          <div className="admin-note-badge">
                            Note: {order.specialInstructions}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`admin-status-pill ${normalizedStatus}`}>
                          {normalizedStatus === 'shipped'
                            ? 'Ready'
                            : normalizedStatus === 'completed'
                              ? 'Served'
                              : normalizedStatus}
                        </span>
                      </td>
                      <td className="tabular-nums fw-bold text-end text-nowrap">
                        {formatPrice(order.totalPrice, preferences.currency)}
                      </td>
                      <td className="text-nowrap">{formatShortDate(order.createdAt)}</td>
                      <td>
                        <div className="d-flex justify-content-center gap-2 flex-wrap">
                          {nextAction && (
                            <button
                              type="button"
                              className="admin-action-btn success"
                              disabled={quickBusyId === id}
                              onClick={() => handleQuickAdvance(order, nextAction.next)}
                            >
                              {quickBusyId === id ? 'Saving…' : nextAction.label}{' '}
                              <FaArrowRight aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-action-btn"
                            onClick={() => openModal(order)}
                          >
                            Details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <AdminPagination
              page={page}
              totalPages={totalPages}
              total={total}
              limit={PAGE_LIMIT}
              loading={loading}
              onPageChange={setPage}
            />
          </div>
        )}

        <Modal show={showModal} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Order Details</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {selectedOrder && (
              <>
                <p>
                  <strong>Order ID:</strong>{' '}
                  <span className="tabular-nums">{selectedOrder._id || selectedOrder.id}</span>
                </p>
                <p>
                  <strong>Customer:</strong>{' '}
                  {selectedOrder.user?.name || selectedOrder.customerName || 'Guest'}
                </p>
                <p>
                  <strong>Type:</strong> {selectedOrder.orderType}{' '}
                  {selectedOrder.tableNumber ? `(Table ${selectedOrder.tableNumber})` : ''}
                  {selectedOrder.pickupTime ? `(Pickup ${selectedOrder.pickupTime})` : ''}
                </p>
                <Form.Group controlId="orderStatusSelect" className="mb-3">
                  <Form.Label>
                    <strong>Status</strong>
                  </Form.Label>
                  <Form.Select name="status" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="pending">Pending</option>
                    <option value="processing">Preparing</option>
                    <option value="shipped">Ready</option>
                    <option value="completed">Served</option>
                    <option value="canceled">Canceled</option>
                  </Form.Select>
                </Form.Group>
                <p>
                  <strong>Total:</strong>{' '}
                  <span className="tabular-nums">
                    {formatPrice(selectedOrder.totalPrice, preferences.currency)}
                  </span>
                </p>
                <hr />
                <h5>Items</h5>
                <ul className="mb-0">
                  {(selectedOrder.orderItems || []).map((item, index) => (
                    <li key={item.productId || index}>
                      {item.name} (x{item.quantity}) —{' '}
                      {formatPrice(item.price * item.quantity, preferences.currency)}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={closeModal}>
              Close
            </Button>
            <Button variant="primary" onClick={handleStatusUpdate} disabled={updating}>
              {updating ? 'Updating…' : 'Update Status'}
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
};

export default OrdersManagement;
