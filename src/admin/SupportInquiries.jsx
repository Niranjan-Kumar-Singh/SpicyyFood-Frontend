import { useEffect, useMemo, useState } from 'react';
import { Spinner, Table, Form } from 'react-bootstrap';
import { FaEnvelope, FaSyncAlt, FaCheck, FaTrashAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import api from './api';
import AdminPagination from './AdminPagination';
import { formatDateTime } from '../utils/format';
import './styles.css';

const PAGE_LIMIT = 20;

const STATUS_PILL_CLASS = {
  new: 'pending',
  read: 'processing',
  resolved: 'completed',
};

const SupportInquiries = () => {
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const fetchMessages = async (targetPage = page, statusQuery = statusFilter) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(targetPage), limit: String(PAGE_LIMIT) });
      if (statusQuery && statusQuery !== 'all') params.set('status', statusQuery);
      const res = await api.get(`/support/contact?${params.toString()}`);
      if (Array.isArray(res.data)) {
        setMessages(res.data);
        setTotal(res.data.length);
        setTotalPages(1);
      } else {
        setMessages(Array.isArray(res.data?.items) ? res.data.items : []);
        setTotal(res.data?.total || 0);
        setTotalPages(res.data?.totalPages || 1);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load inquiries.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages(page, statusFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter]);

  const handleUpdateStatus = async (id, nextStatus) => {
    setBusyId(id);
    try {
      await api.patch(`/support/contact/${id}`, { status: nextStatus });
      setMessages((prev) =>
        prev.map((m) => (m._id === id ? { ...m, status: nextStatus } : m))
      );
      toast.success(`Inquiry marked ${nextStatus}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id) => {
    setBusyId(id);
    try {
      await api.delete(`/support/contact/${id}`);
      setMessages((prev) => prev.filter((m) => m._id !== id));
      toast.info('Inquiry deleted');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to delete inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return messages.filter((msg) => {
      const status = (msg.status || 'new').toLowerCase();
      const matchesStatus = statusFilter === 'all' || status === statusFilter;
      const matchesQuery =
        !q ||
        (msg.name || '').toLowerCase().includes(q) ||
        (msg.email || '').toLowerCase().includes(q) ||
        (msg.message || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [messages, query, statusFilter]);

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <div>
            <h1 className="mb-1 d-flex align-items-center gap-2">
              <FaEnvelope aria-hidden="true" /> Customer Inquiries
            </h1>
            <p className="text-muted small mb-0">
              Messages submitted from the public Contact page.
            </p>
          </div>
          <button type="button" className="admin-action-btn" onClick={() => fetchMessages(page, statusFilter)}>
            <FaSyncAlt aria-hidden="true" /> Refresh
          </button>
        </div>

        <div className="admin-filter-bar mb-3">
          <Form.Control
            id="inquirySearch"
            name="inquirySearch"
            type="search"
            autoComplete="off"
            aria-label="Search inquiries"
            placeholder="Search by name, email, or message…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <Form.Select
            id="inquiryStatusFilter"
            name="inquiryStatusFilter"
            aria-label="Filter inquiries by status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All Statuses</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="resolved">Resolved</option>
          </Form.Select>
        </div>

        {loading ? (
          <div className="text-center py-4">
            <Spinner animation="border" role="status" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-section-state">
            {query || statusFilter !== 'all'
              ? 'No inquiries match the current filter.'
              : 'No customer inquiries submitted yet.'}
          </div>
        ) : (
          <div className="table-container">
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((msg) => {
                  const status = (msg.status || 'new').toLowerCase();
                  const isBusy = busyId === msg._id;
                  return (
                    <tr key={msg._id}>
                      <td className="fw-semibold">{msg.name}</td>
                      <td>
                        <a href={`mailto:${msg.email}`}>{msg.email}</a>
                      </td>
                      <td className="admin-inquiry-msg">{msg.message}</td>
                      <td>
                        <span className={`admin-status-pill ${STATUS_PILL_CLASS[status] || 'pending'}`}>
                          {status}
                        </span>
                      </td>
                      <td className="tabular-nums text-nowrap">{formatDateTime(msg.createdAt)}</td>
                      <td>
                        <div className="d-flex justify-content-center gap-1 flex-wrap">
                          {status !== 'resolved' && (
                            <button
                              type="button"
                              className="admin-action-btn success"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(msg._id, 'resolved')}
                            >
                              <FaCheck aria-hidden="true" /> Resolve
                            </button>
                          )}
                          {status === 'new' && (
                            <button
                              type="button"
                              className="admin-action-btn"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(msg._id, 'read')}
                            >
                              Mark Read
                            </button>
                          )}
                          <button
                            type="button"
                            className="admin-action-btn danger"
                            disabled={isBusy}
                            aria-label={`Delete inquiry from ${msg.name}`}
                            onClick={() => handleDelete(msg._id)}
                          >
                            <FaTrashAlt aria-hidden="true" />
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
      </div>
    </div>
  );
};

export default SupportInquiries;
