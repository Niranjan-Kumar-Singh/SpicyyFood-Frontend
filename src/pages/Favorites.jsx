import { useEffect, useState } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import BestSellingCard from '../components/BestSellingCard';
import DishQuickViewModal from '../components/DishQuickViewModal';
import { getFavorites } from '../utils/favorites';
import '../styles/Favorites.css';

function FavoritesPage() {
  const [favorites, setFavorites] = useState(() => getFavorites());
  const [quickViewItem, setQuickViewItem] = useState(null);

  useEffect(() => {
    const sync = () => setFavorites(getFavorites());
    window.addEventListener('favorites:updated', sync);
    return () => window.removeEventListener('favorites:updated', sync);
  }, []);

  return (
    <div className="favorites-page-wrapper">
      <Container className="favorites-page">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4">
          <div>
            <h1 className="mb-1">Saved Dishes</h1>
            <p className="text-muted mb-0 tabular-nums">
              {favorites.length} dish{favorites.length === 1 ? '' : 'es'} bookmarked for quick reordering
            </p>
          </div>
          <Link to="/#menu-explorer" className="btn btn-outline-primary btn-sm">
            Explore Full Menu
          </Link>
        </div>

        <div className="favorites-box">
          {favorites.length === 0 ? (
            <div className="text-center py-4">
              <p className="mb-3">No favorite dishes saved yet. Tap the heart on any dish to save it here.</p>
              <Link to="/#categories" className="btn btn-primary">
                Explore Menu
              </Link>
            </div>
          ) : (
            <Row className="g-3 g-md-4">
              {favorites.map((item) => (
                <Col key={item._id || item.id} xs={6} md={4} lg={3}>
                  <BestSellingCard item={item} onQuickView={setQuickViewItem} />
                </Col>
              ))}
            </Row>
          )}
        </div>
      </Container>

      <DishQuickViewModal
        item={quickViewItem}
        show={Boolean(quickViewItem)}
        onHide={() => setQuickViewItem(null)}
      />
    </div>
  );
}

export default FavoritesPage;
