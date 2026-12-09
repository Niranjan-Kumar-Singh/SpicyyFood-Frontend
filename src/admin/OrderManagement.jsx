import { useCallback, useEffect, useState } from 'react';
import { Table, Button, Spinner, Modal, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaSyncAlt, FaArrowRight } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from './api';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice, formatShortDate } from '../utils/format';
import './styles.css';

const NEXT_STATUS = {
  pending: { next: 'processing', label: 'Accept & Prep' },
  processing: { next: 'shipped', label: 'Mark Ready' },
  shipped: { next: 'completed', label: 'Mark Served' },
};

const OrdersManagement = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [status, setStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [quickBusyId, setQuickBusyId] = useState(null);
  const [searchOrderID, setSearchOrderID] = useState('');
  const [filteredStatus, setFilteredStatus] = useState('');
  const { preferences } = usePreferences();

  const fetchOrders = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const response = await api.get('/orders/all');
      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      if (!silent) toast.error(error.response?.data?.message || 'Failed to fetch orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      fetchOrders({ silent: true });
    }, 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchOrders]);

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

  const handleStatusUpdate = async () => {
    if (!selectedOrder) return;
    const id = selectedOrder._id || selectedOrder.id;
    setUpdating(true);
    try {
      await api.put(`/orders/${id}/status`, { status: status.toLowerCase() });
      toast.success('Order status updated successfully!');
      fetchOrders();
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update order status.');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h1 className="mb-0">Kitchen Order Board</h1>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <Form.Check
              type="switch"
              id="adminLiveRefresh"
              label="Live (15s)"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <button
              type="button"
              className="admin-action-btn"
              onClick={() => fetchOrders()}
            >
              <FaSyncAlt aria-hidden="true" /> Refresh
            </button>
            <Link to="/admin" className="btn btn-outline-secondary btn-sm">
              &larr; Dashboard
            </Link>
          </div>
        </div>

        <div className="admin-filter-bar mb-3">
          <Form.Control
            type="search"
            aria-label="Search orders by ID or customer"
            placeholder="Search by Order ID or Customer…"
            value={searchOrderID}
            onChange={(e) => setSearchOrderID(e.target.value)}
          />
          <Form.Select
            aria-label="Filter orders by status"
            value={filteredStatus}
            onChange={(e) => setFilteredStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="completed">Completed</option>
            <option value="canceled">Canceled</option>
          </Form.Select>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" role="status" />
          </div>
        ) : (
          <div className="table-container">
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Fulfillment</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filterOrders().map((order) => {
                  const id = order._id || order.id;
                  const normalizedStatus = (order.status || 'pending').toLowerCase();
                  const nextAction = NEXT_STATUS[normalizedStatus];
                  return (
                    <tr key={id}>
                      <td className="tabular-nums fw-bold">#{String(id).slice(-6).toUpperCase()}</td>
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
                          <div className="small fst-italic text-warning">
                            Note: {order.specialInstructions}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className={`admin-status-pill ${normalizedStatus}`}>
                          {normalizedStatus === 'shipped' ? 'Ready' : normalizedStatus}
                        </span>
                      </td>
                      <td className="tabular-nums fw-bold">
                        {formatPrice(order.totalPrice, preferences.currency)}
                      </td>
                      <td>{formatShortDate(order.createdAt)}</td>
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
                  <Form.Select value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="pending">Pending</option>
                    <option value="processing">Processing</option>
                    <option value="shipped">Shipped</option>
                    <option value="completed">Completed</option>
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
                  {selectedOrder.orderItems.map((item, index) => (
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
