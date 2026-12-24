import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Card, Badge } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { FaHeart, FaRegHeart } from 'react-icons/fa';
import { usePreferences } from '../context/PreferencesContext';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';
import { isItemFavorite, toggleFavoriteItem } from '../utils/favorites';
import VegBadge from './VegBadge';
import CartStepperButton from './CartStepperButton';
import DishQuickViewModal from './DishQuickViewModal';
import '../styles/BestSellingCard.css';

function BestSellingCard({ item, onQuickView }) {
  const { preferences } = usePreferences();
  const [favorite, setFavorite] = useState(() => isItemFavorite(item));
  const [showQuickView, setShowQuickView] = useState(false);

  useEffect(() => {
    const syncFav = () => setFavorite(isItemFavorite(item));
    syncFav();
    window.addEventListener('favorites:updated', syncFav);
    return () => window.removeEventListener('favorites:updated', syncFav);
  }, [item]);

  const handleToggleFavorite = (e) => {
    e.stopPropagation();
    const { added } = toggleFavoriteItem(item);
    setFavorite(added);
    toast.success(added ? `Saved ${item.name} to favorites` : `Removed ${item.name} from favorites`);
  };

  const openDetails = () => {
    if (onQuickView) {
      onQuickView(item);
    } else {
      setShowQuickView(true);
    }
  };

  return (
    <>
      <Card
        className={`best-selling-card h-100 border-0 ${item.isAvailable === false ? 'is-sold-out' : ''}`}
        onClick={openDetails}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openDetails();
          }
        }}
        tabIndex={0}
        role="article"
      >
        <div className="best-selling-card-img-wrapper">
          <Card.Img
            variant="top"
            src={resolveImageUrl(item.image, { width: 400 })}
            alt={item.name}
            width={320}
            height={210}
            loading="lazy"
            className="best-selling-card-img"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_DISH_IMAGE;
            }}
          />
          {item.isAvailable === false && (
            <span className="dish-soldout-badge">Sold Out</span>
          )}
          <button
            type="button"
            className={`favorite-btn ${favorite ? 'active' : ''}`}
            onClick={handleToggleFavorite}
            aria-label={favorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`}
          >
            {favorite ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
          </button>
        </div>

        <Card.Body className="best-selling-card-body d-flex flex-column">
          <div className="best-selling-meta-row">
            <VegBadge isVeg={item.isVeg !== false} spiceLevel={item.spiceLevel} />
            {item.isSpecial && item.isAvailable !== false && (
              <Badge className="dish-special-badge">Special</Badge>
            )}
          </div>
          <Card.Title className="best-selling-card-title">{item.name}</Card.Title>
          <Card.Text className="best-selling-card-description flex-grow-1">
            {item.description || 'Crafted fresh to order with signature spices.'}
          </Card.Text>
          <div className="best-selling-card-actions">
            <span className="price-tag tabular-nums">
              {formatPrice(item.price, preferences.currency)}
            </span>
            <CartStepperButton item={item} label="Add" />
          </div>
        </Card.Body>
      </Card>

      {!onQuickView && (
        <DishQuickViewModal
          item={item}
          show={showQuickView}
          onHide={() => setShowQuickView(false)}
        />
      )}
    </>
  );
}

BestSellingCard.propTypes = {
  item: PropTypes.shape({
    _id: PropTypes.string,
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    name: PropTypes.string.isRequired,
    description: PropTypes.string,
    price: PropTypes.number.isRequired,
    image: PropTypes.string,
    isSpecial: PropTypes.bool,
    isAvailable: PropTypes.bool,
    isVeg: PropTypes.bool,
    spiceLevel: PropTypes.string,
    categoryId: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  }).isRequired,
  onQuickView: PropTypes.func,
};

export default BestSellingCard;
