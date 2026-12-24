import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Card, Spinner, Button } from 'react-bootstrap';
import {
  FaClipboardList,
  FaRupeeSign,
  FaUtensils,
  FaUsers,
  FaLayerGroup,
  FaClock,
  FaEnvelope,
  FaSyncAlt,
  FaArrowRight,
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import apiClient from './api';
import { formatPrice, formatDateTime } from '../utils/format';
import { usePreferences } from '../context/PreferencesContext';
import './styles.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [pendingOrders, setPendingOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const { preferences } = usePreferences();

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setStatsError('');
    const [statsRes, ordersRes] = await Promise.allSettled([
      apiClient.get('/orders/stats'),
      apiClient.get('/orders/all'),
    ]);

    if (statsRes.status === 'fulfilled') {
      setStats(statsRes.value.data);
    } else {
      setStats(null);
      setStatsError(statsRes.reason?.response?.data?.message || 'Could not load KPI metrics.');
    }

    if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value.data)) {
      setPendingOrders(
        ordersRes.value.data
          .filter((o) => (o.status || '').toLowerCase() === 'pending')
          .slice(0, 5)
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickAccept = async (order) => {
    const id = order._id || order.id;
    setBusyId(id);
    try {
      await apiClient.put(`/orders/${id}/status`, { status: 'processing' });
      toast.success(`Order #${String(id).slice(-6).toUpperCase()} accepted for prep`);
      setPendingOrders((prev) => prev.filter((o) => (o._id || o.id) !== id));
      setStats((prev) =>
        prev ? { ...prev, pendingOrders: Math.max(0, (prev.pendingOrders || 1) - 1) } : prev
      );
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to accept order.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <h1>Admin Overview</h1>
            <p className="text-muted small mb-0">
              Live kitchen queue, revenue metrics, and catalog controls.
            </p>
          </div>
          <button type="button" className="admin-action-btn" onClick={loadDashboard} disabled={loading}>
            <FaSyncAlt aria-hidden="true" /> Refresh
          </button>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" variant="primary" role="status" />
          </div>
        ) : statsError ? (
          <div className="empty-section-state mb-3">
            <p className="mb-2">{statsError}</p>
            <Button variant="outline-primary" size="sm" onClick={loadDashboard}>
              Retry
            </Button>
          </div>
        ) : stats ? (
          <Row className="g-2 g-md-3 mb-3">
            <Col xs={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-top">
                  <span className="admin-kpi-label">Orders (Today / All)</span>
                  <span className="admin-kpi-icon">
                    <FaClipboardList aria-hidden="true" />
                  </span>
                </div>
                <div className="admin-kpi-value tabular-nums">
                  {stats.todayOrders ?? 0} / {stats.totalOrders}
                </div>
              </Card>
            </Col>
            <Col xs={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-top">
                  <span className="admin-kpi-label">Active Queue</span>
                  <span className="admin-kpi-icon warning">
                    <FaClock aria-hidden="true" />
                  </span>
                </div>
                <div className="admin-kpi-value tabular-nums">{stats.pendingOrders}</div>
                <div className="small text-muted tabular-nums">
                  Dine: {stats.dineInCount ?? 0} &middot; Takeaway: {stats.takeawayCount ?? 0}
                </div>
              </Card>
            </Col>
            <Col xs={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-top">
                  <span className="admin-kpi-label">Revenue</span>
                  <span className="admin-kpi-icon success">
                    <FaRupeeSign aria-hidden="true" />
                  </span>
                </div>
                <div className="admin-kpi-value tabular-nums">
                  {formatPrice(stats.totalRevenue, preferences.currency)}
                </div>
                <div className="small text-muted tabular-nums">
                  Today: {formatPrice(stats.todayRevenue ?? 0, preferences.currency)}
                </div>
              </Card>
            </Col>
            <Col xs={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-top">
                  <span className="admin-kpi-label">Items / Users</span>
                  <span className="admin-kpi-icon info">
                    <FaUtensils aria-hidden="true" />
                  </span>
                </div>
                <div className="admin-kpi-value tabular-nums">
                  {stats.totalItems} / {stats.totalUsers}
                </div>
              </Card>
            </Col>
          </Row>
        ) : null}

        {/* Live Pending Orders Quick-Action Strip (1-click Accept!) */}
        {!loading && pendingOrders.length > 0 && (
          <div className="admin-pending-panel mb-3">
            <div className="d-flex justify-content-between align-items-center mb-2 gap-2">
              <h2 className="h6 mb-0 fw-bold">Needs Kitchen Acceptance ({pendingOrders.length})</h2>
              <Link to="/admin/orders" className="small fw-semibold">
                Full board &rarr;
              </Link>
            </div>
            <div className="admin-pending-list">
              {pendingOrders.map((order) => {
                const id = order._id || order.id;
                return (
                  <div key={id} className="admin-pending-row">
                    <div className="min-w-0">
                      <div className="fw-bold small tabular-nums">
                        #{String(id).slice(-6).toUpperCase()} &middot;{' '}
                        {order.user?.name || order.customerName || 'Guest'}
                      </div>
                      <div className="small text-muted tabular-nums">
                        {order.orderType}
                        {order.tableNumber ? ` T${order.tableNumber}` : ''} &middot;{' '}
                        {formatPrice(order.totalPrice, preferences.currency)} &middot;{' '}
                        {formatDateTime(order.createdAt)}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="admin-action-btn success text-nowrap"
                      disabled={busyId === id}
                      onClick={() => handleQuickAccept(order)}
                    >
                      {busyId === id ? 'Saving…' : 'Accept & Prep'}{' '}
                      <FaArrowRight aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <Row className="g-2 g-md-3">
          <Col xs={6} lg={4}>
            <Link to="/admin/orders" className="admin-nav-card">
              <FaClipboardList className="mb-1" aria-hidden="true" />
              <h3>Order Board</h3>
              <p>Advance live orders in 1 click.</p>
            </Link>
          </Col>
          <Col xs={6} lg={4}>
            <Link to="/admin/items" className="admin-nav-card">
              <FaUtensils className="mb-1" aria-hidden="true" />
              <h3>Menu Items</h3>
              <p>Pricing, stock, veg tags &amp; specials.</p>
            </Link>
          </Col>
          <Col xs={6} lg={4}>
            <Link to="/admin/categories" className="admin-nav-card">
              <FaLayerGroup className="mb-1" aria-hidden="true" />
              <h3>Categories</h3>
              <p>Menu sections &amp; cover photos.</p>
            </Link>
          </Col>
          <Col xs={6} lg={6}>
            <Link to="/admin/users" className="admin-nav-card">
              <FaUsers className="mb-1" aria-hidden="true" />
              <h3>Users</h3>
              <p>Accounts, phone numbers &amp; roles.</p>
            </Link>
          </Col>
          <Col xs={12} lg={6}>
            <Link to="/admin/inquiries" className="admin-nav-card">
              <FaEnvelope className="mb-1" aria-hidden="true" />
              <h3>
                Inquiries{' '}
                {stats?.unreadContactCount > 0
                  ? `(${stats.unreadContactCount} new)`
                  : stats?.contactCount
                    ? `(${stats.contactCount})`
                    : ''}
              </h3>
              <p>Public Contact form messages.</p>
            </Link>
          </Col>
        </Row>
      </div>
    </div>
  );
};

export default AdminDashboard;
