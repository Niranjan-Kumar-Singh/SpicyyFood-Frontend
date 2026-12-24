import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Modal } from 'react-bootstrap';
import { FaHeart, FaRegHeart, FaTag, FaArrowRight, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { usePreferences } from '../context/PreferencesContext';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';
import { isItemFavorite, toggleFavoriteItem } from '../utils/favorites';
import VegBadge from './VegBadge';
import CartStepperButton from './CartStepperButton';

function DishQuickViewModal({ item, show, onHide }) {
  const { preferences } = usePreferences();
  const [favorite, setFavorite] = useState(false);
  const cartItems = useSelector((state) => state.cart.items || []);

  useEffect(() => {
    if (!item) return undefined;
    const syncFav = () => setFavorite(isItemFavorite(item));
    syncFav();
    window.addEventListener('favorites:updated', syncFav);
    return () => window.removeEventListener('favorites:updated', syncFav);
  }, [item]);

  if (!item) return null;

  const handleToggleFavorite = () => {
    const { added } = toggleFavoriteItem(item);
    setFavorite(added);
    toast.success(added ? `Saved ${item.name} to favorites` : `Removed ${item.name} from favorites`);
  };

  const categoryName = item.categoryId?.name;

  return (
    <Modal show={show} onHide={onHide} centered className="quick-view-modal">
      <div className="quick-view-hero">
        <img
          src={resolveImageUrl(item.image, { width: 600 })}
          alt={item.name}
          width={520}
          height={280}
          className="quick-view-img"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = FALLBACK_DISH_IMAGE;
          }}
        />
        <button
          type="button"
          className={`quick-view-fav ${favorite ? 'active' : ''}`}
          onClick={handleToggleFavorite}
          aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          {favorite ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="quick-view-close"
          aria-label="Close dish preview"
          onClick={onHide}
        >
          <FaTimes aria-hidden="true" />
        </button>
      </div>

      <Modal.Body className="quick-view-body">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <VegBadge isVeg={item.isVeg !== false} spiceLevel={item.spiceLevel} />
          {categoryName && (
            <span className="quick-view-cat">
              <FaTag aria-hidden="true" /> {categoryName}
            </span>
          )}
        </div>

        <h2 className="quick-view-title">{item.name}</h2>
        <p className="quick-view-desc">
          {item.description || 'Freshly prepared to order with house-ground spices and crisp ingredients.'}
        </p>

        <div className="quick-view-footer">
          <div>
            <span className="quick-view-price-label">Price</span>
            <div className="quick-view-price tabular-nums">
              {formatPrice(item.price, preferences.currency)}
            </div>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap justify-content-end">
            <CartStepperButton item={item} label="Add to Cart" />
            {cartItems.length > 0 && (
              <Link
                to="/checkout"
                onClick={onHide}
                className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
              >
                Checkout <FaArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
}

DishQuickViewModal.propTypes = {
  item: PropTypes.shape({
    _id: PropTypes.string,
    name: PropTypes.string,
    description: PropTypes.string,
    price: PropTypes.number,
    image: PropTypes.string,
    isVeg: PropTypes.bool,
    spiceLevel: PropTypes.string,
    categoryId: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  }),
  show: PropTypes.bool.isRequired,
  onHide: PropTypes.func.isRequired,
};

export default DishQuickViewModal;
