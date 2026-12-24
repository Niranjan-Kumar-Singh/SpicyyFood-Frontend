import { useEffect, useMemo, useState } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import BestSellingCard from '../components/BestSellingCard';
import DishQuickViewModal from '../components/DishQuickViewModal';
import { useUser } from '../context/UserContext';
import apiClient from '../api/client';
import { getFavorites } from '../utils/favorites';
import '../styles/Favorites.css';

function FavoritesPage() {
  const { user } = useUser();
  const [savedRaw, setSavedRaw] = useState(() => getFavorites());
  const [liveItemsMap, setLiveItemsMap] = useState(null);
  const [quickViewItem, setQuickViewItem] = useState(null);

  useEffect(() => {
    const sync = () => setSavedRaw(getFavorites());
    sync();
    window.addEventListener('favorites:updated', sync);
    return () => window.removeEventListener('favorites:updated', sync);
  }, [user]);

  // Hydrate live prices, images, dietary badges & availability from MongoDB
  useEffect(() => {
    let active = true;
    if (savedRaw.length === 0) return undefined;
    apiClient
      .get('/items')
      .then((res) => {
        if (!active || !Array.isArray(res.data)) return;
        const map = new Map();
        res.data.forEach((item) => map.set(item._id || item.id, item));
        setLiveItemsMap(map);
      })
      .catch(() => {
        // Keep local bookmarks silently if offline
      });
    return () => {
      active = false;
    };
  }, [savedRaw.length]);

  const favorites = useMemo(() => {
    if (!liveItemsMap) return savedRaw;
    return savedRaw
      .map((entry) => liveItemsMap.get(entry._id || entry.id) || null)
      .filter(Boolean);
  }, [savedRaw, liveItemsMap]);

  return (
    <div className="favorites-page-wrapper">
      <Container fluid className="favorites-page">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <h1 className="mb-0">Saved Dishes</h1>
            <p className="text-muted small mb-0 tabular-nums">
              {favorites.length} dish{favorites.length === 1 ? '' : 'es'} bookmarked for quick reordering
            </p>
          </div>
          {favorites.length > 0 && (
            <Link to="/#menu-explorer" className="btn btn-outline-primary btn-sm">
              Explore Menu
            </Link>
          )}
        </div>

        {!user && (
          <div className="favorites-guest-bar mb-3">
            <span>
              {favorites.length > 0
                ? 'Saved on this device only. Sign in to keep your favorites across devices.'
                : 'Sign in to sync your saved dishes across devices.'}
            </span>
            <Link to="/login?redirect=/favorites" className="btn btn-primary btn-sm text-nowrap">
              Sign In
            </Link>
          </div>
        )}

        {favorites.length === 0 ? (
          <div className="empty-section-state">
            <p className="mb-3">
              No saved dishes yet. Tap the heart on any dish to bookmark it here.
            </p>
            <Link to="/#menu-explorer" className="btn btn-primary btn-sm">
              Browse Menu
            </Link>
          </div>
        ) : (
          <Row className="g-2 g-sm-3">
            {favorites.map((item) => (
              <Col key={item._id || item.id} xs={6} md={4} lg={3}>
                <BestSellingCard item={item} onQuickView={setQuickViewItem} />
              </Col>
            ))}
          </Row>
        )}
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
