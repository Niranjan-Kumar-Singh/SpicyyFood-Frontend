import { useState } from 'react';
import PropTypes from 'prop-types';
import { useDispatch, useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { FaPlus, FaMinus, FaShoppingBag } from 'react-icons/fa';
import { addToCart, updateCartQuantity, removeFromCart } from '../redux/slices/cartSlice';

function CartStepperButton({ item, label = 'Add', fullWidth = false }) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);

  const cartItems = useSelector((state) => state.cart?.items || []);
  const entry = item?._id
    ? cartItems.find((c) => (c.item?._id || c.item) === item._id)
    : null;
  const quantity = entry?.quantity || 0;
  const isSoldOut = item?.isAvailable === false;

  const ensureValidItem = () => {
    if (!item?._id) {
      toast.info('Select this dish from a menu category to order.');
      return false;
    }
    if (isSoldOut) {
      toast.info(`${item.name} is currently sold out.`);
      return false;
    }
    return true;
  };

  const handleAdd = async (e) => {
    e.stopPropagation();
    if (!ensureValidItem()) return;
    setBusy(true);
    try {
      await dispatch(addToCart({ itemId: item._id, quantity: 1, itemData: item })).unwrap();
      toast.success(`${item.name} added to cart`);
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not add item to cart');
    } finally {
      setBusy(false);
    }
  };

  const handleStep = async (e, delta) => {
    e.stopPropagation();
    if (!item?._id) return;
    const nextQty = quantity + delta;
    setBusy(true);
    try {
      if (nextQty <= 0) {
        await dispatch(removeFromCart(item._id)).unwrap();
        toast.info(`${item.name} removed from cart`);
      } else {
        await dispatch(updateCartQuantity({ itemId: item._id, quantity: nextQty })).unwrap();
      }
    } catch (error) {
      toast.error(typeof error === 'string' ? error : 'Could not update cart');
    } finally {
      setBusy(false);
    }
  };

  if (isSoldOut && quantity === 0) {
    return (
      <button
        type="button"
        className={`card-add-btn ${fullWidth ? 'w-100' : ''}`}
        disabled
        onClick={(e) => e.stopPropagation()}
      >
        <span>Sold Out</span>
      </button>
    );
  }

  if (quantity > 0) {
    return (
      <div
        className={`card-stepper ${fullWidth ? 'w-100' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="group"
        aria-label={`Quantity in cart for ${item.name}`}
      >
        <button
          type="button"
          className="card-stepper-btn"
          disabled={busy}
          onClick={(e) => handleStep(e, -1)}
          aria-label={`Decrease quantity of ${item.name}`}
        >
          <FaMinus aria-hidden="true" />
        </button>
        <span className="card-stepper-qty tabular-nums">{quantity}</span>
        <button
          type="button"
          className="card-stepper-btn"
          disabled={busy || isSoldOut || quantity >= 50}
          onClick={(e) => handleStep(e, 1)}
          aria-label={`Increase quantity of ${item.name}`}
        >
          <FaPlus aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`card-add-btn ${fullWidth ? 'w-100' : ''}`}
      disabled={busy}
      onClick={handleAdd}
    >
      <FaShoppingBag aria-hidden="true" />
      <span>{busy ? 'Adding…' : label}</span>
    </button>
  );
}

CartStepperButton.propTypes = {
  item: PropTypes.shape({
    _id: PropTypes.string,
    name: PropTypes.string.isRequired,
    isAvailable: PropTypes.bool,
  }).isRequired,
  label: PropTypes.string,
  fullWidth: PropTypes.bool,
};

export default CartStepperButton;
