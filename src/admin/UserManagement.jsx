import { useEffect, useState } from 'react';
import { Button, Table, Modal, Form, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from './api';
import './styles.css';

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [listLoading, setListLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [selectedUser, setSelectedUser] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [updateLoading, setUpdateLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchUsers = async () => {
    setListLoading(true);
    try {
      const res = await api.get('/users/all');
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to fetch users.');
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const openModal = (user) => {
    setSelectedUser({ ...user });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setSelectedUser(null);
  };

  const handleUpdateUser = async () => {
    if (!selectedUser) return;
    const updatedData = {
      name: selectedUser.name,
      email: selectedUser.email,
      phone: selectedUser.phone,
      isAdmin: selectedUser.isAdmin,
    };

    try {
      setUpdateLoading(true);
      await api.put(`/users/${selectedUser._id}`, updatedData);
      toast.success('User updated successfully');
      setUsers((prev) =>
        prev.map((user) => (user._id === selectedUser._id ? { ...user, ...updatedData } : user))
      );
      closeModal();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user');
    } finally {
      setUpdateLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteTarget) return;
    const userId = deleteTarget._id;
    const previousUsers = users;
    setUsers(users.filter((u) => u._id !== userId));
    setDeleteLoading(true);

    try {
      await api.delete(`/users/${userId}`);
      toast.success('User deleted successfully!');
    } catch (error) {
      setUsers(previousUsers);
      toast.error(error.response?.data?.message || 'Error deleting user.');
    } finally {
      setDeleteLoading(false);
      setDeleteTarget(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (u.name || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      (u.phone || '').includes(q);
    const matchesRole =
      roleFilter === 'all' ||
      (roleFilter === 'admin' && u.isAdmin) ||
      (roleFilter === 'customer' && !u.isAdmin);
    return matchesSearch && matchesRole;
  });

  return (
    <div className="admin-shell">
      <div className="admin-dashboard">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h1 className="mb-0">Manage Users</h1>
          <Link to="/admin" className="btn btn-outline-secondary btn-sm">
            &larr; Dashboard
          </Link>
        </div>

        <div className="admin-filter-bar mb-3">
          <Form.Control
            type="search"
            aria-label="Search users by name, email, or phone"
            placeholder="Search by name, email, or phone…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <Form.Select
            aria-label="Filter users by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="all">All Roles</option>
            <option value="admin">Admins</option>
            <option value="customer">Customers</option>
          </Form.Select>
        </div>

        <div className="table-container">
          {listLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" role="status" />
            </div>
          ) : (
            <Table striped bordered hover responsive>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((user) => (
                  <tr key={user._id}>
                    <td className="fw-semibold">{user.name}</td>
                    <td>{user.email}</td>
                    <td className="tabular-nums">{user.phone || '—'}</td>
                    <td>
                      <span className={`admin-status-pill ${user.isAdmin ? 'processing' : 'completed'}`}>
                        {user.isAdmin ? 'Admin' : 'Customer'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          type="button"
                          className="admin-action-btn"
                          onClick={() => openModal(user)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="admin-action-btn danger"
                          onClick={() => setDeleteTarget(user)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </div>

        <Modal show={showModal} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Edit User</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form>
              <Form.Group controlId="userName">
                <Form.Label>Name</Form.Label>
                <Form.Control
                  type="text"
                  value={selectedUser?.name || ''}
                  onChange={(e) => setSelectedUser({ ...selectedUser, name: e.target.value })}
                  required
                />
              </Form.Group>
              <Form.Group controlId="userEmail" className="mt-3">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  value={selectedUser?.email || ''}
                  onChange={(e) => setSelectedUser({ ...selectedUser, email: e.target.value })}
                  required
                />
              </Form.Group>
              <Form.Group controlId="userPhone" className="mt-3">
                <Form.Label>Phone</Form.Label>
                <Form.Control
                  type="tel"
                  value={selectedUser?.phone || ''}
                  onChange={(e) => setSelectedUser({ ...selectedUser, phone: e.target.value })}
                />
              </Form.Group>
              <Form.Group controlId="userIsAdmin" className="mt-3">
                <Form.Check
                  type="checkbox"
                  label="Administrator privileges"
                  checked={selectedUser?.isAdmin || false}
                  onChange={(e) => setSelectedUser({ ...selectedUser, isAdmin: e.target.checked })}
                />
              </Form.Group>
            </Form>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={closeModal}>
              Close
            </Button>
            <Button variant="primary" onClick={handleUpdateUser} disabled={updateLoading}>
              {updateLoading ? <Spinner animation="border" size="sm" /> : 'Update User'}
            </Button>
          </Modal.Footer>
        </Modal>

        <Modal show={Boolean(deleteTarget)} onHide={() => setDeleteTarget(null)} centered>
          <Modal.Header closeButton>
            <Modal.Title>Delete User</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            Permanently delete account for <strong>{deleteTarget?.name}</strong>?
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteUser} disabled={deleteLoading}>
              {deleteLoading ? 'Deleting…' : 'Delete User'}
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
};

export default UserManagement;
