import { useContext, useEffect, useState } from 'react';
import { Button, Form, Spinner, InputGroup, Modal } from 'react-bootstrap';
import { useDispatch } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash, FaClipboardList, FaHeart, FaCreditCard } from 'react-icons/fa';
import apiClient from '../api/client';
import { UserContext } from '../context/UserContext';
import { resetCart } from '../redux/slices/cartSlice';
import '../styles/Account.css';

const Account = () => {
  const [userData, setUserData] = useState({ name: '', email: '', phone: '' });
  const [profileLoading, setProfileLoading] = useState(true);
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '' });
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const { user, handleUpdateUser, handleLogout } = useContext(UserContext);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const fetchProfile = async () => {
      try {
        const res = await apiClient.get('/users/profile');
        if (active) {
          setUserData({
            name: res.data.name || '',
            email: res.data.email || '',
            phone: res.data.phone || '',
          });
        }
      } catch (error) {
        if (error.response?.status !== 401) {
          toast.error('Failed to fetch user profile.');
        }
      } finally {
        if (active) setProfileLoading(false);
      }
    };
    fetchProfile();
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    setUserData({ ...userData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await apiClient.put('/users/profile', userData);
      toast.success('Profile updated successfully!');
      handleUpdateUser(res.data);
      setUserData({
        name: res.data.name || '',
        email: res.data.email || '',
        phone: res.data.phone || '',
      });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordData.currentPassword || !passwordData.newPassword) {
      toast.error('Both current and new passwords are required.');
      return;
    }
    setPasswordLoading(true);
    try {
      const res = await apiClient.put('/users/profile/change-password', passwordData);
      toast.success(res.data?.message || 'Password updated successfully');
      setPasswordData({ currentPassword: '', newPassword: '' });
      if (res.data?.token) {
        localStorage.setItem('token', res.data.token);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error updating password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await apiClient.delete('/users/profile/delete');
      handleLogout();
      dispatch(resetCart());
      setShowDeleteModal(false);
      toast.info('Your account has been deleted.');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not delete account.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const initials = (userData.name || user?.name || 'Diner')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  if (profileLoading) {
    return (
      <div className="account-page-wrapper">
        <div className="account-page" role="status" aria-live="polite" aria-label="Loading profile">
          <div className="shimmer-pulse mb-3" style={{ height: '56px' }} />
          <div className="shimmer-pulse mb-3" style={{ height: '44px' }} />
          <div className="shimmer-pulse mb-3" style={{ height: '44px' }} />
          <div className="shimmer-pulse" style={{ height: '44px' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="account-page-wrapper">
      <div className="account-page">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4 pb-3 border-bottom">
          <div className="d-flex align-items-center gap-3">
            <div className="account-avatar-badge" aria-hidden="true">
              {initials}
            </div>
            <div>
              <h1 className="mb-1">{userData.name || 'My Account'}</h1>
              <div className="small text-muted">
                {userData.email} &middot; {user?.isAdmin ? 'Kitchen Admin' : 'Diner Member'}
              </div>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <Link to="/orders" className="btn btn-outline-secondary btn-sm">
              <FaClipboardList aria-hidden="true" /> Orders
            </Link>
            <Link to="/favorites" className="btn btn-outline-secondary btn-sm">
              <FaHeart aria-hidden="true" /> Saved
            </Link>
            <Link to="/payment" className="btn btn-outline-secondary btn-sm">
              <FaCreditCard aria-hidden="true" /> Payments
            </Link>
          </div>
        </div>
        <Form onSubmit={handleUpdateProfile} className="text-start">
          <Form.Group controlId="userName" className="mb-3">
            <Form.Label>Full Name</Form.Label>
            <Form.Control
              type="text"
              name="name"
              autoComplete="name"
              value={userData.name}
              onChange={handleChange}
              required
            />
          </Form.Group>
          <Form.Group controlId="userEmail" className="mb-3">
            <Form.Label>Email</Form.Label>
            <Form.Control
              type="email"
              name="email"
              autoComplete="email"
              spellCheck={false}
              value={userData.email}
              onChange={handleChange}
              required
            />
          </Form.Group>
          <Form.Group controlId="userPhone" className="mb-3">
            <Form.Label>Phone</Form.Label>
            <Form.Control
              type="tel"
              name="phone"
              autoComplete="tel"
              value={userData.phone}
              onChange={handleChange}
            />
          </Form.Group>
          <Button variant="primary" type="submit" disabled={loading}>
            {loading ? <Spinner animation="border" size="sm" /> : 'Save Profile'}
          </Button>
        </Form>

        <hr className="my-4" />

        <h2 className="h4 text-start mb-3">Change Password</h2>
        <Form onSubmit={handleChangePassword} className="text-start">
          <Form.Group controlId="currentPassword" className="mb-3">
            <Form.Label>Current Password</Form.Label>
            <InputGroup>
              <Form.Control
                type={showCurrentPassword ? 'text' : 'password'}
                name="currentPassword"
                autoComplete="current-password"
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                required
              />
              <Button
                type="button"
                variant="outline-secondary"
                aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                onClick={() => setShowCurrentPassword((v) => !v)}
              >
                {showCurrentPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              </Button>
            </InputGroup>
          </Form.Group>
          <Form.Group controlId="newPassword" className="mb-3">
            <Form.Label>New Password</Form.Label>
            <InputGroup>
              <Form.Control
                type={showNewPassword ? 'text' : 'password'}
                name="newPassword"
                autoComplete="new-password"
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                required
              />
              <Button
                type="button"
                variant="outline-secondary"
                aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                onClick={() => setShowNewPassword((v) => !v)}
              >
                {showNewPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              </Button>
            </InputGroup>
            <Form.Text className="text-muted">
              At least 8 characters with uppercase, lowercase, number, and symbol.
            </Form.Text>
          </Form.Group>
          <Button variant="primary" type="submit" disabled={passwordLoading}>
            {passwordLoading ? <Spinner animation="border" size="sm" /> : 'Update Password'}
          </Button>
        </Form>

        <hr className="my-4" />

        <div className="danger-zone text-start">
          <h2 className="h5 text-danger">Danger Zone</h2>
          <p className="small text-muted mb-2">
            Permanently remove your account and clear your saved cart.
          </p>
          <Button variant="outline-danger" size="sm" onClick={() => setShowDeleteModal(true)}>
            Delete Account
          </Button>
        </div>
      </div>

      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Delete Account</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          Are you sure you want to permanently delete your account? This action cannot be undone.
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDeleteAccount} disabled={deleteLoading}>
            {deleteLoading ? 'Deleting…' : 'Delete Permanently'}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Account;
