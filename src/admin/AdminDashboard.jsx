import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Row, Col, Card, Spinner } from 'react-bootstrap';
import {
  FaClipboardList,
  FaRupeeSign,
  FaUtensils,
  FaUsers,
  FaLayerGroup,
  FaClock,
  FaEnvelope,
} from 'react-icons/fa';
import apiClient from './api';
import { formatPrice } from '../utils/format';
import { usePreferences } from '../context/PreferencesContext';
import './styles.css';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const { preferences } = usePreferences();

  useEffect(() => {
    apiClient
      .get('/orders/stats')
      .then((res) => setStats(res.data))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4">
          <div>
            <h1>Admin Dashboard</h1>
            <p className="text-muted mb-0">
              Monitor orders, revenue, menu catalog, and customer accounts.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" variant="primary" role="status" />
          </div>
        ) : stats ? (
          <Row className="g-3 mb-4">
            <Col sm={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-icon">
                  <FaClipboardList aria-hidden="true" />
                </div>
                <div className="admin-kpi-label">Orders (Today / All)</div>
                <div className="admin-kpi-value tabular-nums">
                  {stats.todayOrders ?? 0} / {stats.totalOrders}
                </div>
              </Card>
            </Col>
            <Col sm={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-icon warning">
                  <FaClock aria-hidden="true" />
                </div>
                <div className="admin-kpi-label">Active Queue (Dine / Takeaway)</div>
                <div className="admin-kpi-value tabular-nums">
                  {stats.pendingOrders}
                </div>
                <div className="small text-muted tabular-nums">
                  Dine-In: {stats.dineInCount ?? 0} &middot; Takeaway: {stats.takeawayCount ?? 0}
                </div>
              </Card>
            </Col>
            <Col sm={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-icon success">
                  <FaRupeeSign aria-hidden="true" />
                </div>
                <div className="admin-kpi-label">Revenue (Total)</div>
                <div className="admin-kpi-value tabular-nums">
                  {formatPrice(stats.totalRevenue, preferences.currency)}
                </div>
                <div className="small text-muted tabular-nums">
                  Today: {formatPrice(stats.todayRevenue ?? 0, preferences.currency)}
                </div>
              </Card>
            </Col>
            <Col sm={6} lg={3}>
              <Card className="admin-kpi-card">
                <div className="admin-kpi-icon info">
                  <FaUtensils aria-hidden="true" />
                </div>
                <div className="admin-kpi-label">Menu Items / Users</div>
                <div className="admin-kpi-value tabular-nums">
                  {stats.totalItems} / {stats.totalUsers}
                </div>
              </Card>
            </Col>
          </Row>
        ) : null}

        <Row className="g-3">
          <Col sm={6} lg={4}>
            <Link to="/admin/orders" className="admin-nav-card">
              <FaClipboardList className="fs-3 mb-2" aria-hidden="true" />
              <h3>Kitchen Order Board</h3>
              <p>Review live orders and advance kitchen status with 1 click.</p>
            </Link>
          </Col>
          <Col sm={6} lg={4}>
            <Link to="/admin/items" className="admin-nav-card">
              <FaUtensils className="fs-3 mb-2" aria-hidden="true" />
              <h3>Manage Items</h3>
              <p>Add dishes, pricing, stock availability, veg tags &amp; specials.</p>
            </Link>
          </Col>
          <Col sm={6} lg={4}>
            <Link to="/admin/categories" className="admin-nav-card">
              <FaLayerGroup className="fs-3 mb-2" aria-hidden="true" />
              <h3>Manage Categories</h3>
              <p>Organize menu categories and cover imagery.</p>
            </Link>
          </Col>
          <Col sm={6} lg={6}>
            <Link to="/admin/users" className="admin-nav-card">
              <FaUsers className="fs-3 mb-2" aria-hidden="true" />
              <h3>Manage Users</h3>
              <p>Search diner accounts, update details, and toggle admin access.</p>
            </Link>
          </Col>
          <Col sm={6} lg={6}>
            <Link to="/admin/inquiries" className="admin-nav-card">
              <FaEnvelope className="fs-3 mb-2" aria-hidden="true" />
              <h3>
                Customer Inquiries{' '}
                {stats?.contactCount ? `(${stats.contactCount})` : ''}
              </h3>
              <p>Read messages submitted via the public Contact form.</p>
            </Link>
          </Col>
        </Row>
      </div>
    </div>
  );
};

export default AdminDashboard;
