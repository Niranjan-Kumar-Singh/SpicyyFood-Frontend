import { useEffect, useState } from 'react';
import { Container, Row, Col, Card, Button } from 'react-bootstrap';
import { FaHeart, FaShoppingCart } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { addToCart } from '../redux/slices/cartSlice';
import { useUser } from '../context/UserContext';
import { usePreferences } from '../context/PreferencesContext';
import { getFavorites, toggleFavoriteItem } from '../utils/favorites';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';
import '../styles/Favorites.css';

function FavoritesPage() {
  const [favorites, setFavorites] = useState(() => getFavorites());
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useUser();
  const { preferences } = usePreferences();

  useEffect(() => {
    const sync = () => setFavorites(getFavorites());
    window.addEventListener('favorites:updated', sync);
    return () => window.removeEventListener('favorites:updated', sync);
  }, []);

  const handleRemoveFavorite = (item) => {
    const { list } = toggleFavoriteItem(item);
    setFavorites(list);
    toast.info(`Removed ${item.name} from favorites`);
  };

  const handleAddToCart = async (item) => {
    if (!user) {
      toast.info('Please log in to add items to your cart.');
      navigate('/login');
      return;
    }
    if (!item?._id) {
      toast.info('Browse this dish from a menu category to order.');
      return;
    }
    try {
      await dispatch(addToCart({ itemId: item._id, quantity: 1 })).unwrap();
      toast.success(`${item.name} added to cart`);
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not add item to cart');
    }
  };

  return (
    <div className="favorites-page-wrapper">
      <Container className="favorites-page">
        <h1 className="text-center mb-4">Your Favorites</h1>

        <div className="favorites-box">
          {favorites.length === 0 ? (
            <div className="text-center py-4">
              <p className="mb-3">No favorite dishes saved yet.</p>
              <Link to="/#categories" className="btn btn-primary">
                Explore Menu
              </Link>
            </div>
          ) : (
            <Row className="g-4">
              {favorites.map((item) => (
                <Col key={item._id || item.id} sm={6} lg={4}>
                  <Card className="favorite-card h-100 border-0">
                    <Card.Img
                      variant="top"
                      src={resolveImageUrl(item.image, { width: 400 })}
                      alt={item.name}
                      width={320}
                      height={200}
                      className="favorite-img"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = FALLBACK_DISH_IMAGE;
                      }}
                    />
                    <Card.Body className="d-flex flex-column">
                      <Card.Title>{item.name}</Card.Title>
                      <Card.Text className="flex-grow-1">
                        {item.description || 'Signature SpicyyFood dish.'}
                      </Card.Text>
                      <Card.Text className="price tabular-nums">
                        {formatPrice(item.price, preferences.currency)}
                      </Card.Text>
                      <div className="d-flex gap-2 mt-2">
                        <Button
                          variant="outline-danger"
                          className="flex-fill"
                          onClick={() => handleRemoveFavorite(item)}
                        >
                          <FaHeart className="me-1" aria-hidden="true" /> Remove
                        </Button>
                        <Button
                          variant="primary"
                          className="flex-fill"
                          onClick={() => handleAddToCart(item)}
                        >
                          <FaShoppingCart className="me-1" aria-hidden="true" /> Add
                        </Button>
                      </div>
                    </Card.Body>
                  </Card>
                </Col>
              ))}
            </Row>
          )}
        </div>
      </Container>
    </div>
  );
}

export default FavoritesPage;
