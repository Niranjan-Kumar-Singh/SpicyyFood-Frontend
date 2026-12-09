import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Spinner, Table } from 'react-bootstrap';
import { FaEnvelope, FaSyncAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from './api';
import { formatDateTime } from '../utils/format';
import './styles.css';

const SupportInquiries = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchMessages = async () => {
    setLoading(true);
    try {
      const res = await api.get('/support/contact');
      setMessages(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <h1 className="mb-1 d-flex align-items-center gap-2">
              <FaEnvelope aria-hidden="true" /> Customer Inquiries
            </h1>
            <p className="text-muted mb-0">
              Messages submitted from the public Contact page.
            </p>
          </div>
          <div className="d-flex gap-2">
            <button type="button" className="admin-action-btn" onClick={fetchMessages}>
              <FaSyncAlt aria-hidden="true" /> Refresh
            </button>
            <Link to="/admin" className="btn btn-outline-secondary btn-sm">
              &larr; Dashboard
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" role="status" />
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-section-state">No customer inquiries submitted yet.</div>
        ) : (
          <div className="table-container">
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Message</th>
                  <th>Received</th>
                </tr>
              </thead>
              <tbody>
                {messages.map((msg) => (
                  <tr key={msg._id}>
                    <td className="fw-semibold">{msg.name}</td>
                    <td>
                      <a href={`mailto:${msg.email}`}>{msg.email}</a>
                    </td>
                    <td className="text-start" style={{ maxWidth: '420px' }}>
                      {msg.message}
                    </td>
                    <td className="tabular-nums">{formatDateTime(msg.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </div>
    </div>
  );
};

export default SupportInquiries;
