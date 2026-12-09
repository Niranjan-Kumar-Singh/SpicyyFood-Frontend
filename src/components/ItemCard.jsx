import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { Card } from 'react-bootstrap';
import { toast } from 'react-toastify';
import { FaHeart, FaRegHeart } from 'react-icons/fa';
import { usePreferences } from '../context/PreferencesContext';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';
import { isItemFavorite, toggleFavoriteItem } from '../utils/favorites';
import VegBadge from './VegBadge';
import CartStepperButton from './CartStepperButton';
import DishQuickViewModal from './DishQuickViewModal';
import Tilt3DCard from './Tilt3DCard';
import '../styles/ItemCard.css';

function ItemCard({ item, onQuickView }) {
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
      <Tilt3DCard className="h-100" maxTilt={5}>
        <Card className={`item-card h-100 border-0 ${item.isAvailable === false ? 'is-sold-out' : ''}`} onClick={openDetails} role="article">
        <div className="item-card-media">
          {item.isAvailable === false && <span className="dish-soldout-badge">Sold Out</span>}
          <button
            type="button"
            className={`favorite-btn ${favorite ? 'active' : ''}`}
            onClick={handleToggleFavorite}
            aria-label={favorite ? `Remove ${item.name} from favorites` : `Add ${item.name} to favorites`}
          >
            {favorite ? <FaHeart aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
          </button>
          <Card.Img
            variant="top"
            src={resolveImageUrl(item.image, { width: 400 })}
            alt={item.name || 'Dish image'}
            width={300}
            height={190}
            loading="lazy"
            className="item-card-img"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_DISH_IMAGE;
            }}
          />
        </div>

        <Card.Body className="item-card-body">
          <div className="d-flex align-items-center justify-content-between gap-2">
            <VegBadge isVeg={item.isVeg !== false} spiceLevel={item.spiceLevel} />
          </div>
          <Card.Title className="item-title">{item.name}</Card.Title>
          <Card.Text className="item-description">
            {item.description || 'Freshly prepared with authentic herbs and spices.'}
          </Card.Text>
          <div className="item-card-footer">
            <span className="item-price tabular-nums">
              {item.price !== undefined ? formatPrice(item.price, preferences.currency) : 'N/A'}
            </span>
            <CartStepperButton item={item} label="Add" />
          </div>
        </Card.Body>
      </Card>
      </Tilt3DCard>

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

ItemCard.propTypes = {
  item: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    image: PropTypes.string,
    description: PropTypes.string,
    price: PropTypes.number,
    isAvailable: PropTypes.bool,
    isVeg: PropTypes.bool,
    spiceLevel: PropTypes.string,
    categoryId: PropTypes.oneOfType([PropTypes.string, PropTypes.object]),
  }).isRequired,
  onQuickView: PropTypes.func,
};

export default ItemCard;
