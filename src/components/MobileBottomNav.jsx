import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FaHome, FaUtensils, FaHeart, FaClipboardList, FaUser } from 'react-icons/fa';
import { useUser } from '../context/UserContext';

function MobileBottomNav() {
  const { user } = useUser();
  const location = useLocation();
  const navigate = useNavigate();

  // Scroll to menu section — SPA-safe, no full reload
  const handleMenuClick = (e) => {
    e.preventDefault();
    if (location.pathname === '/') {
      const el = document.getElementById('menu-explorer');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    } else {
      navigate('/', { state: { scrollTo: 'menu-explorer' } });
    }
  };

  // Hide inside admin workspace so tables have maximum vertical room
  if (location.pathname.startsWith('/admin')) {
    return null;
  }

  return (
    <nav className="mobile-bottom-nav d-lg-none" aria-label="Mobile quick navigation">
      <NavLink to="/" end className={({ isActive }) => `mbn-item ${isActive ? 'active' : ''}`}>
        <FaHome aria-hidden="true" />
        <span>Home</span>
      </NavLink>

      <button
        type="button"
        onClick={handleMenuClick}
        className={`mbn-item mbn-btn ${location.hash === '#menu-explorer' || location.pathname.startsWith('/category/') ? 'active' : ''}`}
        aria-label="Menu"
      >
        <FaUtensils aria-hidden="true" />
        <span>Menu</span>
      </button>

      <NavLink to="/favorites" className={({ isActive }) => `mbn-item ${isActive ? 'active' : ''}`}>
        <FaHeart aria-hidden="true" />
        <span>Saved</span>
      </NavLink>

      <NavLink to="/orders" className={({ isActive }) => `mbn-item ${isActive ? 'active' : ''}`}>
        <FaClipboardList aria-hidden="true" />
        <span>Orders</span>
      </NavLink>

      <NavLink
        to={user ? '/account' : '/login'}
        className={({ isActive }) => `mbn-item ${isActive ? 'active' : ''}`}
      >
        <FaUser aria-hidden="true" />
        <span>{user ? 'Account' : 'Login'}</span>
      </NavLink>
    </nav>
  );
}

export default MobileBottomNav;
