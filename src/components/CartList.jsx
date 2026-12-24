import { useState } from 'react';
import PropTypes from 'prop-types';
import { FaPlus, FaMinus, FaTrashAlt } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { updateCartQuantity, removeFromCart } from '../redux/slices/cartSlice';
import { usePreferences } from '../context/PreferencesContext';
import { resolveImageUrl, FALLBACK_DISH_IMAGE } from '../utils/media';
import { formatPrice } from '../utils/format';

const CartList = ({ cartItems, isGuest = false }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { preferences } = usePreferences();
  const [busyId, setBusyId] = useState(null);

  const validItems = cartItems.filter((entry) => Boolean(entry?.item));

  const handleUpdateQuantity = async (itemId, nextQuantity) => {
    setBusyId(itemId);
    try {
      if (nextQuantity <= 0) {
        await dispatch(removeFromCart(itemId)).unwrap();
        toast.info('Item removed from cart');
      } else {
        await dispatch(updateCartQuantity({ itemId, quantity: nextQuantity })).unwrap();
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not update quantity');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveItem = async (itemId, name) => {
    setBusyId(itemId);
    try {
      await dispatch(removeFromCart(itemId)).unwrap();
      toast.info(`${name} removed from cart`);
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not remove item');
    } finally {
      setBusyId(null);
    }
  };

  const totalAmount = validItems.reduce(
    (total, entry) => total + entry.item.price * entry.quantity,
    0
  );

  return (
    <>
      <div className="cart-items">
        {validItems.map((entry) => {
          const { item, quantity } = entry;
          const isBusy = busyId === item._id;

          return (
            <div key={item._id} className="cart-item-card">
              <img
                src={resolveImageUrl(item.image, { width: 320 })}
                alt={item.name}
                width={300}
                height={190}
                className="cart-item-img"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = FALLBACK_DISH_IMAGE;
                }}
              />
              <div className="cart-item-details">
                <h2>{item.name}</h2>
                <p className="price tabular-nums">
                  {formatPrice(item.price, preferences.currency)} each
                </p>
                <p className="total-item-price tabular-nums">
                  Subtotal: {formatPrice(item.price * quantity, preferences.currency)}
                </p>

                <div className="quantity-control">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleUpdateQuantity(item._id, quantity - 1)}
                    aria-label={`Decrease quantity of ${item.name}`}
                  >
                    <FaMinus aria-hidden="true" />
                  </button>
                  <span className="quantity-value tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    disabled={isBusy || item.isAvailable === false || quantity >= 50}
                    onClick={() => handleUpdateQuantity(item._id, quantity + 1)}
                    aria-label={`Increase quantity of ${item.name}`}
                  >
                    <FaPlus aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  className="remove-btn"
                  onClick={() => handleRemoveItem(item._id, item.name)}
                >
                  <FaTrashAlt aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="total-section">
        <div>
          <span className="total-label">Order Subtotal</span>
          <h3 className="tabular-nums">{formatPrice(totalAmount, preferences.currency)}</h3>
        </div>
        <button
          type="button"
          className="checkout-btn"
          onClick={() => navigate('/checkout')}
        >
          {isGuest ? 'Sign In & Checkout' : 'Proceed to Checkout'}
        </button>
      </div>
    </>
  );
};

CartList.propTypes = {
  isGuest: PropTypes.bool,
  cartItems: PropTypes.arrayOf(
    PropTypes.shape({
      item: PropTypes.shape({
        _id: PropTypes.string,
        name: PropTypes.string,
        price: PropTypes.number,
        image: PropTypes.string,
      }),
      quantity: PropTypes.number,
    })
  ).isRequired,
};

export default CartList;
