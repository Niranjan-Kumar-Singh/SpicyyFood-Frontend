import PropTypes from 'prop-types';
import { Card } from 'react-bootstrap';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import Tilt3DCard from './Tilt3DCard';
import '../styles/CategoryCard.css';

function CategoryCard({ category }) {
  return (
    <Tilt3DCard className="h-100" maxTilt={6}>
      <Card className="category-card h-100 border-0">
        <div className="category-card-img-wrapper">
          <Card.Img
            variant="top"
            src={resolveImageUrl(category.image, { width: 350 })}
            alt={category.name}
            width={300}
            height={200}
            loading="lazy"
            className="category-card-img"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_DISH_IMAGE;
            }}
          />
          <div className="category-card-overlay">
            <Card.Title className="category-card-title">{category.name}</Card.Title>
          </div>
        </div>
      </Card>
    </Tilt3DCard>
  );
}

CategoryCard.propTypes = {
  category: PropTypes.shape({
    id: PropTypes.string,
    _id: PropTypes.string,
    name: PropTypes.string.isRequired,
    image: PropTypes.string,
  }).isRequired,
};

export default CategoryCard;
