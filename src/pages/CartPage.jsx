import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Button, Badge } from 'react-bootstrap';
import { FaTrashAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { fetchCart, clearCartServer } from '../redux/slices/cartSlice';
import { useUser } from '../context/UserContext';
import CartList from '../components/CartList';
import { SkeletonOrderCard } from '../components/SkeletonLoader';
import '../styles/Cart.css';

const CartPage = () => {
  const dispatch = useDispatch();
  const { user } = useUser();
  const { items: cartItems, status } = useSelector((state) => state.cart);
  const [clearing, setClearing] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const validItems = Array.isArray(cartItems)
    ? cartItems.filter((entry) => Boolean(entry?.item))
    : [];

  const handleClearCart = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    setClearing(true);
    try {
      await dispatch(clearCartServer()).unwrap();
      setConfirmClear(false);
      toast.info('Cart cleared');
    } catch {
      toast.error('Unable to clear cart right now');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="cart-page-wrapper">
      <div className="cart-page">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <h1 className="mb-0">Your Cart</h1>
            {!user && validItems.length > 0 && (
              <Badge bg="warning" text="dark">
                Guest Bag · Sign in at checkout
              </Badge>
            )}
          </div>
          {validItems.length > 0 && (
            <Button
              variant={confirmClear ? 'danger' : 'outline-secondary'}
              size="sm"
              disabled={clearing}
              onClick={handleClearCart}
            >
              <FaTrashAlt aria-hidden="true" />{' '}
              {clearing ? 'Clearing…' : confirmClear ? 'Tap again to clear' : 'Clear Cart'}
            </Button>
          )}
        </div>
        {status === 'loading' && validItems.length === 0 ? (
          <SkeletonOrderCard count={2} />
        ) : validItems.length === 0 ? (
          <div className="empty-cart">
            <h2>Your cart is empty</h2>
            <p>Explore our freshly prepared dishes and add something delicious.</p>
            <Link to="/#menu-explorer" className="checkout-btn d-inline-block text-decoration-none mt-3">
              Browse Menu
            </Link>
          </div>
        ) : (
          <CartList cartItems={validItems} isGuest={!user} />
        )}
      </div>
    </div>
  );
};

export default CartPage;
