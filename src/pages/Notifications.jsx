import { useEffect, useState } from 'react';
import { Container, Card, Spinner, Badge } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { FaBell, FaCheckCircle, FaClock, FaTimesCircle } from 'react-icons/fa';
import apiClient from '../api/client';
import { formatDateTime } from '../utils/format';

function Notifications() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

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

  const renderIcon = (status) => {
    if (status === 'completed') return <FaCheckCircle className="text-success" aria-hidden="true" />;
    if (status === 'canceled') return <FaTimesCircle className="text-danger" aria-hidden="true" />;
    return <FaClock className="text-warning" aria-hidden="true" />;
  };

  return (
    <Container className="py-4" style={{ maxWidth: '820px', marginTop: '88px' }}>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h1 className="h2 mb-0 d-flex align-items-center gap-2">
          <FaBell aria-hidden="true" /> Notifications
        </h1>
        <Link to="/orders" className="btn btn-outline-primary btn-sm">
          View All Orders
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" role="status" />
        </div>
      ) : orders.length === 0 ? (
        <Card className="p-4 text-center">
          <p className="mb-2">No order updates yet.</p>
          <Link to="/#categories" className="btn btn-primary mx-auto">
            Browse Menu
          </Link>
        </Card>
      ) : (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => {
            const id = order._id || order.id;
            const shortId = id ? String(id).slice(-6).toUpperCase() : 'ORDER';
            return (
              <Card key={id} className="p-3">
                <div className="d-flex align-items-start justify-content-between gap-3">
                  <div className="d-flex align-items-start gap-3">
                    <div className="fs-4 mt-1">{renderIcon(order.status)}</div>
                    <div>
                      <div className="fw-semibold">
                        Order #{shortId} — Status: <span className="text-capitalize">{order.status}</span>
                      </div>
                      <div className="small text-muted">
                        {order.orderItems?.length || 0} item(s) · {order.orderType} ·{' '}
                        {formatDateTime(order.createdAt)}
                      </div>
                    </div>
                  </div>
                  <Badge bg="secondary" className="text-capitalize">
                    {order.status}
                  </Badge>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Container>
  );
}

export default Notifications;
