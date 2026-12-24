import { useState } from 'react';
import PropTypes from 'prop-types';
import { Nav } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { toast } from 'react-toastify';
import {
  FaShoppingCart,
  FaUserAlt,
  FaListAlt,
  FaInfoCircle,
  FaEnvelope,
  FaHandsHelping,
  FaFileAlt,
  FaSignOutAlt,
  FaSignInAlt,
  FaCreditCard,
  FaCog,
  FaHeart,
  FaClipboardList,
  FaShieldAlt,
  FaUtensils,
  FaUsers,
  FaMoon,
  FaSun,
} from 'react-icons/fa';
import LogoutModal from './LogOut';
import { useUser } from '../context/UserContext';
import { usePreferences } from '../context/PreferencesContext';
import { resetCart } from '../redux/slices/cartSlice';

function SidebarContent({ handleClose, isLoggedIn, isAdmin }) {
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { handleLogout } = useUser();
  const { preferences, toggleDarkMode } = usePreferences();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleConfirmLogout = () => {
    handleLogout();
    dispatch(resetCart());
    setShowLogoutModal(false);
    handleClose();
    toast.success('Logged out successfully.');
    navigate('/');
  };

  return (
    <>
      <Nav className="flex-column sidebar-nav">
        <div className="sidebar-section-label">Menu & Orders</div>
        <Nav.Link as={Link} to="/#categories" onClick={handleClose} className="nav-item">
          <FaListAlt aria-hidden="true" /> <span>All Categories</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/orders" onClick={handleClose} className="nav-item">
          <FaClipboardList aria-hidden="true" /> <span>My Orders</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/cart" onClick={handleClose} className="nav-item">
          <FaShoppingCart aria-hidden="true" /> <span>My Cart</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/account" onClick={handleClose} className="nav-item">
          <FaUserAlt aria-hidden="true" /> <span>My Account</span>
        </Nav.Link>

        {isAdmin && (
          <>
            <div className="sidebar-divider" />
            <div className="sidebar-section-label">Admin Panel</div>
            <Nav.Link as={Link} to="/admin" onClick={handleClose} className="nav-item">
              <FaShieldAlt aria-hidden="true" /> <span>Dashboard</span>
            </Nav.Link>
            <Nav.Link as={Link} to="/admin/orders" onClick={handleClose} className="nav-item">
              <FaClipboardList aria-hidden="true" /> <span>Manage Orders</span>
            </Nav.Link>
            <Nav.Link as={Link} to="/admin/items" onClick={handleClose} className="nav-item">
              <FaUtensils aria-hidden="true" /> <span>Manage Menu Items</span>
            </Nav.Link>
            <Nav.Link as={Link} to="/admin/categories" onClick={handleClose} className="nav-item">
              <FaListAlt aria-hidden="true" /> <span>Manage Categories</span>
            </Nav.Link>
            <Nav.Link as={Link} to="/admin/users" onClick={handleClose} className="nav-item">
              <FaUsers aria-hidden="true" /> <span>Manage Users</span>
            </Nav.Link>
            <Nav.Link as={Link} to="/admin/inquiries" onClick={handleClose} className="nav-item">
              <FaEnvelope aria-hidden="true" /> <span>Customer Inquiries</span>
            </Nav.Link>
          </>
        )}

        <div className="sidebar-divider" />
        <div className="sidebar-section-label">Personal</div>
        <Nav.Link as={Link} to="/favorites" onClick={handleClose} className="nav-item">
          <FaHeart aria-hidden="true" /> <span>My Favorites</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/payment" onClick={handleClose} className="nav-item">
          <FaCreditCard aria-hidden="true" /> <span>Payment Methods</span>
        </Nav.Link>
        <button type="button" onClick={toggleDarkMode} className="nav-item border-0 bg-transparent text-start w-100">
          {preferences.darkMode ? <FaSun aria-hidden="true" /> : <FaMoon aria-hidden="true" />}
          <span>{preferences.darkMode ? 'Light Theme' : 'Dark Theme'}</span>
        </button>
        <Nav.Link as={Link} to="/settings" onClick={handleClose} className="nav-item">
          <FaCog aria-hidden="true" /> <span>Settings</span>
        </Nav.Link>

        <div className="sidebar-divider" />
        <div className="sidebar-section-label">Support</div>
        <Nav.Link as={Link} to="/about" onClick={handleClose} className="nav-item">
          <FaInfoCircle aria-hidden="true" /> <span>About Us</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/contact" onClick={handleClose} className="nav-item">
          <FaEnvelope aria-hidden="true" /> <span>Contact</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/help" onClick={handleClose} className="nav-item">
          <FaHandsHelping aria-hidden="true" /> <span>Help Center</span>
        </Nav.Link>
        <Nav.Link as={Link} to="/legal" onClick={handleClose} className="nav-item">
          <FaFileAlt aria-hidden="true" /> <span>Legal</span>
        </Nav.Link>

        <div className="sidebar-divider" />
        {isLoggedIn ? (
          <button
            type="button"
            onClick={() => setShowLogoutModal(true)}
            className="nav-item logout-link border-0 w-100 text-start"
          >
            <FaSignOutAlt aria-hidden="true" /> <span>Logout</span>
          </button>
        ) : (
          <Nav.Link as={Link} to="/login" onClick={handleClose} className="nav-item">
            <FaSignInAlt aria-hidden="true" /> <span>Login / Sign Up</span>
          </Nav.Link>
        )}
      </Nav>

      <LogoutModal
        show={showLogoutModal}
        handleClose={() => setShowLogoutModal(false)}
        handleConfirm={handleConfirmLogout}
      />
    </>
  );
}

SidebarContent.propTypes = {
  handleClose: PropTypes.func.isRequired,
  isLoggedIn: PropTypes.bool.isRequired,
  isAdmin: PropTypes.bool,
};

export default SidebarContent;
