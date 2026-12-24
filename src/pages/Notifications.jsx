import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaBell, FaCheckCircle, FaClock, FaTimesCircle, FaCheckDouble } from 'react-icons/fa';
import apiClient from '../api/client';
import { SkeletonOrderCard } from '../components/SkeletonLoader';
import { formatDateTime } from '../utils/format';
import '../styles/Notifications.css';

const READ_IDS_KEY = 'sf_read_notifications';

function Notifications() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [readIds, setReadIds] = useState(() => {
    try {
      const saved = localStorage.getItem(READ_IDS_KEY);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  useEffect(() => {
    let active = true;
    apiClient
      .get('/orders')
      .then((res) => {
        if (active) setOrders(Array.isArray(res.data) ? res.data : []);
      })
      .catch(() => {
        if (active) setOrders([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const markAllRead = () => {
    const next = new Set([...readIds, ...orders.map((o) => o._id || o.id)]);
    setReadIds(next);
    try {
      localStorage.setItem(READ_IDS_KEY, JSON.stringify([...next]));
      window.dispatchEvent(new Event('notifications:updated'));
    } catch {
      // Ignore storage error
    }
  };

  const renderIcon = (status) => {
    if (status === 'completed') {
      return (
        <span className="notification-icon-wrap completed">
          <FaCheckCircle aria-hidden="true" />
        </span>
      );
    }
    if (status === 'canceled') {
      return (
        <span className="notification-icon-wrap canceled">
          <FaTimesCircle aria-hidden="true" />
        </span>
      );
    }
    return (
      <span className="notification-icon-wrap active">
        <FaClock aria-hidden="true" />
      </span>
    );
  };

  return (
    <div className="notifications-page">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <h1 className="d-flex align-items-center gap-2">
          <FaBell aria-hidden="true" /> Notifications
        </h1>
        <div className="d-flex align-items-center gap-2">
          {orders.length > 0 && (
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={markAllRead}>
              <FaCheckDouble aria-hidden="true" /> Mark All Read
            </button>
          )}
          <Link to="/orders" className="btn btn-outline-primary btn-sm">
            View Orders
          </Link>
        </div>
      </div>

      {loading ? (
        <SkeletonOrderCard count={3} />
      ) : orders.length === 0 ? (
        <div className="empty-section-state">
          <p className="mb-3">No order updates yet.</p>
          <Link to="/#categories" className="btn btn-primary">
            Browse Menu
          </Link>
        </div>
      ) : (
        <div className="notifications-list">
          {orders.map((order) => {
            const id = order._id || order.id;
            const shortId = id ? String(id).slice(-6).toUpperCase() : 'ORDER';
            const normalizedStatus = (order.status || 'pending').toLowerCase();
            const isUnread = !readIds.has(id) && normalizedStatus !== 'completed' && normalizedStatus !== 'canceled';
            return (
              <div key={id} className={`notification-card ${isUnread ? 'unread' : ''}`}>
                <div className="d-flex align-items-center gap-3 min-w-0">
                  {renderIcon(normalizedStatus)}
                  <div className="min-w-0">
                    <div className="fw-bold">
                      Order #{shortId} — Status:{' '}
                      <span className="text-capitalize">{normalizedStatus === 'shipped' ? 'Ready' : order.status}</span>
                    </div>
                    <div className="notification-meta tabular-nums">
                      {order.orderItems?.length || 0} item(s) &middot; {order.orderType} &middot;{' '}
                      {formatDateTime(order.createdAt)}
                    </div>
                  </div>
                </div>
                <span className={`notification-pill ${normalizedStatus}`}>
                  {normalizedStatus === 'shipped' ? 'Ready' : order.status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Notifications;
