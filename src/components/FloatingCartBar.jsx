import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FaShoppingBag, FaArrowRight } from 'react-icons/fa';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice } from '../utils/format';

function FloatingCartBar() {
  const location = useLocation();
  const { preferences } = usePreferences();
  const rawItems = useSelector((state) => state.cart?.items || []);

  const hiddenRoutes = ['/cart', '/checkout', '/login', '/register'];
  if (
    hiddenRoutes.includes(location.pathname) ||
    location.pathname.startsWith('/admin')
  ) {
    return null;
  }

  const validItems = rawItems.filter((entry) => Boolean(entry?.item));
  const totalQty = validItems.reduce((sum, entry) => sum + (entry.quantity || 0), 0);
  if (totalQty === 0) return null;

  const totalPrice = validItems.reduce(
    (sum, entry) => sum + (entry.item.price || 0) * (entry.quantity || 0),
    0
  );

  return (
    <div className="floating-cart-wrap" role="region" aria-label="Active cart summary">
      <div className="floating-cart-bar">
        <Link to="/cart" className="floating-cart-left">
          <span className="floating-cart-icon">
            <FaShoppingBag aria-hidden="true" />
          </span>
          <div>
            <div className="floating-cart-count tabular-nums">
              {totalQty} item{totalQty === 1 ? '' : 's'} &middot; View Cart
            </div>
            <div className="floating-cart-total tabular-nums">
              {formatPrice(totalPrice, preferences.currency)}
            </div>
          </div>
        </Link>
        <Link to="/checkout" className="floating-cart-cta">
          Checkout <FaArrowRight aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default FloatingCartBar;
