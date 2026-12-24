import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { FaShoppingBag, FaArrowRight } from 'react-icons/fa';
import { usePreferences } from '../context/PreferencesContext';
import { formatPrice } from '../utils/format';
import { openQuickBag } from '../utils/bagDrawer';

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
    <div className="floating-cart-wrap" role="region" aria-label="Active bag summary">
      <div className="floating-cart-bar">
        <button
          type="button"
          className="floating-cart-left"
          onClick={() => openQuickBag('bag')}
          aria-label={`Open bag with ${totalQty} item${totalQty === 1 ? '' : 's'}`}
        >
          <span className="floating-cart-icon">
            <FaShoppingBag aria-hidden="true" />
          </span>
          <div className="text-start">
            <div className="floating-cart-count tabular-nums">
              {totalQty} item{totalQty === 1 ? '' : 's'}
            </div>
            <div className="floating-cart-total tabular-nums">
              {formatPrice(totalPrice, preferences.currency)}
            </div>
          </div>
        </button>
        <button
          type="button"
          className="floating-cart-cta sf-pressable"
          onClick={() => openQuickBag('checkout')}
        >
          Checkout <FaArrowRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default FloatingCartBar;
