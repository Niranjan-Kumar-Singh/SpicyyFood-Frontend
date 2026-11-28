import { useEffect, useState } from 'react';
import { Table, Button, Spinner, Modal, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from './api';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice, formatShortDate } from '../utils/format';
import './styles.css';

const OrdersManagement = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [status, setStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [searchOrderID, setSearchOrderID] = useState('');
  const [filteredStatus, setFilteredStatus] = useState('');
  const { preferences } = usePreferences();

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const response = await api.get('/orders/all');
      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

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
          <h1 className="mb-0">Manage Orders</h1>
          <Link to="/admin" className="btn btn-outline-secondary btn-sm">
            &larr; Dashboard
          </Link>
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
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Total</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filterOrders().map((order) => {
                  const id = order._id || order.id;
                  return (
                    <tr key={id}>
                      <td className="tabular-nums">#{String(id).slice(-6).toUpperCase()}</td>
                      <td>{order.user?.name || order.customerName || 'Guest'}</td>
                      <td className="text-capitalize">{order.orderType}</td>
                      <td className="text-capitalize">{order.status}</td>
                      <td className="tabular-nums">
                        {formatPrice(order.totalPrice, preferences.currency)}
                      </td>
                      <td>{formatShortDate(order.createdAt)}</td>
                      <td>
                        <Button variant="primary" size="sm" onClick={() => openModal(order)}>
                          Manage
                        </Button>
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
