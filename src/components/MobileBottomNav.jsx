import { NavLink, useLocation } from 'react-router-dom';
import { FaHome, FaUtensils, FaHeart, FaClipboardList, FaUser } from 'react-icons/fa';
import { useUser } from '../context/UserContext';

function MobileBottomNav() {
  const { user } = useUser();
  const location = useLocation();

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

      <a
        href="/#menu-explorer"
        className={`mbn-item ${location.hash === '#menu-explorer' || location.pathname.startsWith('/category/') ? 'active' : ''}`}
      >
        <FaUtensils aria-hidden="true" />
        <span>Menu</span>
      </a>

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
