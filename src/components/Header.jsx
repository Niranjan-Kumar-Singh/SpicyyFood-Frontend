import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCart, resetCart } from '../redux/slices/cartSlice';
import {
  FaBars,
  FaTimes,
  FaBell,
  FaUserCircle,
  FaShoppingCart,
  FaSearch,
  FaCheckCircle,
  FaFire,
  FaHeart,
  FaCog,
  FaMoon,
  FaSun,
  FaShieldAlt,
} from 'react-icons/fa';
import {
  Navbar,
  Nav,
  Form,
  FormControl,
  Container,
  Dropdown,
  Badge,
} from 'react-bootstrap';
import Sidebar from './Sidebar';
import DishQuickViewModal from './DishQuickViewModal';
import { openQuickBag } from '../utils/bagDrawer';
import { useUser } from '../context/UserContext';
import { usePreferences } from '../context/PreferencesContext';
import apiClient from '../api/client';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';
import CartStepperButton from './CartStepperButton';
import '../styles/Header.css';

const READ_IDS_KEY = 'sf_read_notifications';

const readSavedNotificationIds = () => {
  try {
    const saved = localStorage.getItem(READ_IDS_KEY);
    return saved ? new Set(JSON.parse(saved)) : new Set();
  } catch {
    return new Set();
  }
};

function Header() {
  const { user, loading } = useUser();
  const { preferences, toggleDarkMode } = usePreferences();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [showSidebar, setShowSidebar] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const [quickViewItem, setQuickViewItem] = useState(null);
  const [notifications, setNotifications] = useState([
    {
      id: 'welcome',
      type: 'promo',
      message: 'Explore our chef specials & freshly grilled dishes today.',
      read: false,
    },
  ]);

  const searchTimerRef = useRef(null);
  const searchBoxRef = useRef(null);
  const searchBoxMobileRef = useRef(null);

  useEffect(() => {
    dispatch(fetchCart());
    if (!user) {
      dispatch(resetCart());
      setNotifications([
        {
          id: 'welcome',
          type: 'promo',
          message: 'Sign in to get live order updates & kitchen prep alerts.',
          read: false,
        },
      ]);
      return undefined;
    }

    const syncOrders = () => {
      const readSet = readSavedNotificationIds();
      apiClient
        .get('/orders')
        .then((res) => {
          const orders = Array.isArray(res.data) ? res.data.slice(0, 5) : [];
          if (orders.length > 0) {
            setNotifications(
              orders.map((order) => {
                const id = order._id || order.id;
                const status = (order.status || 'pending').toLowerCase();
                const displayStatus = status === 'shipped' ? 'ready' : status;
                return {
                  id,
                  type: 'info',
                  message: `Order #${String(id).slice(-6).toUpperCase()} is ${displayStatus}.`,
                  read: readSet.has(id) || status === 'completed' || status === 'canceled',
                };
              })
            );
          }
        })
        .catch(() => {
          // Keep default notification silently if orders cannot be fetched
        });
    };

    const syncReadState = () => {
      const readSet = readSavedNotificationIds();
      setNotifications((prev) =>
        prev.map((n) => (readSet.has(n.id) ? { ...n, read: true } : n))
      );
    };

    syncOrders();
    window.addEventListener('notifications:updated', syncReadState);
    return () => window.removeEventListener('notifications:updated', syncReadState);
  }, [user, dispatch]);

  useEffect(() => () => {
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      const inDesktop = searchBoxRef.current && searchBoxRef.current.contains(e.target);
      const inMobile = searchBoxMobileRef.current && searchBoxMobileRef.current.contains(e.target);
      if (!inDesktop && !inMobile) {
        setShowSearchDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const cart = useSelector((state) => state.cart || { items: [] });
  const cartItemCount = Array.isArray(cart.items)
    ? cart.items.reduce((total, item) => total + (item.quantity || 0), 0)
    : 0;

  const toggleSidebar = () => setShowSidebar((prev) => !prev);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAsRead = (id) => {
    const readSet = readSavedNotificationIds();
    readSet.add(id);
    try {
      localStorage.setItem(READ_IDS_KEY, JSON.stringify([...readSet]));
      window.dispatchEvent(new Event('notifications:updated'));
    } catch {
      // Ignore storage errors
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllRead = () => {
    const readSet = readSavedNotificationIds();
    notifications.forEach((n) => readSet.add(n.id));
    try {
      localStorage.setItem(READ_IDS_KEY, JSON.stringify([...readSet]));
      window.dispatchEvent(new Event('notifications:updated'));
    } catch {
      // Ignore storage errors
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const fetchSearchResults = async (query) => {
    if (!query || query.trim().length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setShowSearchDropdown(false);
      return;
    }
    try {
      setIsSearching(true);
      const response = await apiClient.get('/items', {
        params: { q: query.trim() },
      });
      const rawItems = Array.isArray(response.data) ? response.data : [];
      const normalized = query.trim().toLowerCase();
      const items = rawItems.filter((item) => {
        const name = (item.name || '').toLowerCase();
        const desc = (item.description || '').toLowerCase();
        return name.includes(normalized) || desc.includes(normalized);
      });
      setSearchResults(items.slice(0, 6));
      setShowSearchDropdown(true);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    searchTimerRef.current = setTimeout(() => {
      fetchSearchResults(value);
    }, 250);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    setShowSearchDropdown(false);
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleSelectResult = (item) => {
    setShowSearchDropdown(false);
    setQuickViewItem(item);
  };

  const renderSearchDropdown = (isMobile = false) =>
    showSearchDropdown && (
      <div className={`search-dropdown ${isMobile ? 'mobile' : ''}`}>
        {isSearching ? (
          <div className="search-dropdown-item muted">Searching…</div>
        ) : searchResults.length > 0 ? (
          <>
            {searchResults.map((item) => (
              <div key={item._id} className="search-dropdown-item">
                <button
                  type="button"
                  className="search-dropdown-main"
                  onClick={() => handleSelectResult(item)}
                >
                  <img
                    src={resolveImageUrl(item.image, { width: 100 })}
                    alt={item.name}
                    width={44}
                    height={44}
                    className="search-item-img"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DISH_IMAGE;
                    }}
                  />
                  <div className="search-item-info">
                    <div className="search-item-name">{item.name}</div>
                    <div className="search-item-desc">
                      {item.description || 'Freshly prepared dish'}
                    </div>
                  </div>
                  <div className="search-item-price tabular-nums">
                    {formatPrice(item.price, preferences.currency)}
                  </div>
                </button>
                <div className="search-item-add">
                  <CartStepperButton item={item} label="Add" />
                </div>
              </div>
            ))}
            <button
              type="button"
              className="search-dropdown-item view-all"
              onClick={handleSearchSubmit}
            >
              View all results
            </button>
          </>
        ) : (
          <div className="search-dropdown-item muted">No dishes matched your search</div>
        )}
      </div>
    );

  return (
    <>
      <Navbar expand="lg" fixed="top" className="sf-navbar">
        <Container fluid className="sf-navbar-inner">
          <div className="d-flex align-items-center gap-1 gap-sm-2 flex-shrink-1 min-w-0">
            <button
              type="button"
              onClick={toggleSidebar}
              className={`hamburger-btn ${showSidebar ? 'is-open' : ''}`}
              aria-label={showSidebar ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {showSidebar ? (
                <FaTimes size={18} aria-hidden="true" className="hamburger-icon" />
              ) : (
                <FaBars size={18} aria-hidden="true" className="hamburger-icon" />
              )}
            </button>

            <Navbar.Brand as={Link} to="/" className="sf-brand">
              <span className="brand-logo">
                <FaFire className="brand-flame" aria-hidden="true" />
                <span className="brand-text" translate="no">
                  SpicyyFood
                </span>
              </span>
            </Navbar.Brand>
          </div>

          <Form
            className="d-none d-lg-flex search-form"
            onSubmit={handleSearchSubmit}
            ref={searchBoxRef}
          >
            <FormControl
              type="search"
              name="search"
              placeholder="Search biryani, pizza, burgers…"
              aria-label="Search dishes"
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => searchResults.length && setShowSearchDropdown(true)}
            />
            <button
              type="submit"
              className="search-icon-btn"
              aria-label="Submit search"
            >
              <FaSearch size={16} aria-hidden="true" />
            </button>
            {renderSearchDropdown(false)}
          </Form>

          <Nav className="d-flex flex-row align-items-center navbar-icons">
            {user?.isAdmin && (
              <Nav.Link
                as={NavLink}
                to="/admin"
                className="nav-pill-link d-none d-md-inline-flex"
                aria-label="Admin Dashboard"
              >
                <FaShieldAlt size={16} aria-hidden="true" />
                <span>Admin</span>
              </Nav.Link>
            )}

            <button
              type="button"
              className="nav-icon-btn d-lg-none"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? (
                <FaTimes size={17} aria-hidden="true" />
              ) : (
                <FaSearch size={17} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className="nav-icon-btn d-none d-sm-inline-flex"
              onClick={toggleDarkMode}
              aria-label={preferences.darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={preferences.darkMode ? 'Light mode' : 'Dark mode'}
            >
              {preferences.darkMode ? (
                <FaSun size={18} aria-hidden="true" />
              ) : (
                <FaMoon size={18} aria-hidden="true" />
              )}
            </button>

            <Dropdown
              align="end"
              show={notifOpen}
              onToggle={(nextShow) => setNotifOpen(nextShow)}
            >
              <Dropdown.Toggle
                as="button"
                type="button"
                className="nav-icon-btn notification-toggle"
                aria-label="Notifications"
                aria-expanded={notifOpen}
              >
                <FaBell size={17} aria-hidden="true" />
                {unreadCount > 0 && (
                  <span
                    className="notification-dot"
                    aria-label={`${unreadCount} unread notifications`}
                  />
                )}
              </Dropdown.Toggle>

              <Dropdown.Menu className="notification-menu" popperConfig={{ strategy: 'fixed' }}>
                <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
                  <span className="fw-bold">Notifications</span>
                  {user && unreadCount > 0 && (
                    <button
                      type="button"
                      className="mark-all-read-btn"
                      onClick={handleMarkAllRead}
                    >
                      Mark all read
                    </button>
                  )}
                </div>
                {notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <Dropdown.Item
                      key={notification.id}
                      className={`notification-item ${notification.read ? 'read' : 'unread'}`}
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      <FaCheckCircle className="notification-icon me-2" aria-hidden="true" />
                      <div className="notification-text">{notification.message}</div>
                    </Dropdown.Item>
                  ))
                ) : (
                  <div className="p-3 text-center text-muted">No notifications</div>
                )}
                <div className="border-top p-2 text-center">
                  {user ? (
                    <Link
                      to="/notifications"
                      className="small fw-semibold"
                      onClick={() => setNotifOpen(false)}
                    >
                      View all notifications
                    </Link>
                  ) : (
                    <Link
                      to="/login?redirect=/notifications"
                      className="small fw-semibold"
                      onClick={() => setNotifOpen(false)}
                    >
                      Sign in for order alerts
                    </Link>
                  )}
                </div>
              </Dropdown.Menu>
            </Dropdown>

            <Nav.Link
              as={NavLink}
              to="/favorites"
              className="nav-icon-link d-none d-md-inline-flex"
              aria-label="Favorites"
              title="Favorites"
            >
              <FaHeart size={18} aria-hidden="true" />
            </Nav.Link>

            <Nav.Link
              as={NavLink}
              to="/settings"
              className="nav-icon-link d-none d-md-inline-flex"
              aria-label="Settings"
              title="Settings"
            >
              <FaCog size={18} aria-hidden="true" />
            </Nav.Link>

            <button
              type="button"
              onClick={() => openQuickBag('bag')}
              className="nav-icon-btn position-relative"
              aria-label={`Open bag with ${cartItemCount} item${cartItemCount === 1 ? '' : 's'}`}
            >
              <FaShoppingCart size={18} aria-hidden="true" />
              {cartItemCount > 0 && (
                <Badge bg="danger" pill className="cart-badge tabular-nums">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </Badge>
              )}
            </button>

            <Nav.Link
              as={Link}
              to={user ? '/account' : '/login'}
              className="username-link"
              aria-label={user ? `Account for ${user.name}` : 'Login'}
            >
              <FaUserCircle size={20} aria-hidden="true" />
              <span className="d-none d-sm-inline">
                {loading ? 'Loading…' : user?.name || 'Login'}
              </span>
            </Nav.Link>
          </Nav>
        </Container>
      </Navbar>

      {mobileSearchOpen && (
        <div className="mobile-search-bar d-lg-none">
          <Form
            className="search-form-mobile"
            onSubmit={(e) => {
              handleSearchSubmit(e);
              setMobileSearchOpen(false);
            }}
            ref={searchBoxMobileRef}
          >
            <FormControl
              type="search"
              name="mobileSearch"
              placeholder="Search biryani, pizza, burgers…"
              aria-label="Search dishes"
              autoFocus
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => searchResults.length && setShowSearchDropdown(true)}
            />
            <button
              type="submit"
              className="search-icon-btn"
              aria-label="Submit search"
            >
              <FaSearch size={16} aria-hidden="true" />
            </button>
            {renderSearchDropdown(true)}
          </Form>
        </div>
      )}

      <Sidebar show={showSidebar} handleClose={toggleSidebar} />
      <DishQuickViewModal
        item={quickViewItem}
        show={Boolean(quickViewItem)}
        onHide={() => setQuickViewItem(null)}
      />
    </>
  );
}

export default Header;
