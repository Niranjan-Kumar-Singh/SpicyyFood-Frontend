import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Spinner } from 'react-bootstrap';
import { fetchCart } from '../redux/slices/cartSlice';
import CartList from '../components/CartList';
import '../styles/Cart.css';

const CartPage = () => {
  const dispatch = useDispatch();
  const { items: cartItems, status } = useSelector((state) => state.cart);

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const validItems = Array.isArray(cartItems)
    ? cartItems.filter((entry) => Boolean(entry?.item))
    : [];

  return (
    <div className="cart-page-wrapper">
      <div className="cart-page">
        <h1>Your Cart</h1>
        {status === 'loading' && validItems.length === 0 ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" role="status" />
          </div>
        ) : validItems.length === 0 ? (
          <div className="empty-cart">
            <h2>Your cart is empty</h2>
            <p>Explore our freshly prepared dishes and add something delicious.</p>
            <Link to="/#categories" className="checkout-btn d-inline-block text-decoration-none mt-3">
              Browse Menu
            </Link>
          </div>
        ) : (
          <CartList cartItems={validItems} />
        )}
      </div>
    </div>
  );
};

export default CartPage;
