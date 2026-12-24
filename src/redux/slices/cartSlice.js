import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../../api/client';

const GUEST_CART_KEY = 'sf_guest_cart';

const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((e) => e?.item?._id && e.quantity > 0) : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items) => {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues silently
  }
  return { items };
};

const clearGuestCartStorage = () => {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch {
    // Ignore
  }
};

const extractItems = (payload) => {
  if (Array.isArray(payload?.cart?.items)) return payload.cart.items;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) return { items: readGuestCart() };
    try {
      const response = await apiClient.get('/cart');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error fetching cart');
    }
  }
);

export const syncGuestCartToServer = createAsyncThunk(
  'cart/syncGuestCartToServer',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) return { items: readGuestCart() };
    const guestItems = readGuestCart();
    try {
      if (guestItems.length > 0) {
        await Promise.allSettled(
          guestItems.map((entry) =>
            apiClient.post('/cart', { itemId: entry.item._id, quantity: entry.quantity })
          )
        );
        clearGuestCartStorage();
      }
      const response = await apiClient.get('/cart');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error syncing guest cart');
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ itemId, quantity = 1, itemData = null }, { rejectWithValue }) => {
    if (!itemId) {
      return rejectWithValue('This item cannot be added right now.');
    }
    const token = localStorage.getItem('token');
    if (!token) {
      if (!itemData) {
        return rejectWithValue('Item details unavailable for guest cart.');
      }
      const current = readGuestCart();
      const idx = current.findIndex((e) => (e.item?._id || e.item) === itemId);
      if (idx > -1) {
        current[idx] = { ...current[idx], quantity: current[idx].quantity + quantity };
      } else {
        current.push({ item: itemData, quantity });
      }
      return writeGuestCart(current);
    }
    try {
      const response = await apiClient.post('/cart', { itemId, quantity });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error adding item to cart');
    }
  }
);

export const updateCartQuantity = createAsyncThunk(
  'cart/updateCartQuantity',
  async ({ itemId, quantity }, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) {
      const current = readGuestCart()
        .map((e) => ((e.item?._id || e.item) === itemId ? { ...e, quantity } : e))
        .filter((e) => e.quantity > 0);
      return writeGuestCart(current);
    }
    try {
      const response = await apiClient.put(`/cart/${itemId}`, { quantity });
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error updating cart quantity');
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async (itemId, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) {
      const current = readGuestCart().filter((e) => (e.item?._id || e.item) !== itemId);
      return writeGuestCart(current);
    }
    try {
      const response = await apiClient.delete(`/cart/${itemId}`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error removing item from cart');
    }
  }
);

export const clearCartServer = createAsyncThunk(
  'cart/clearCartServer',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) {
      clearGuestCartStorage();
      return { items: [] };
    }
    try {
      const response = await apiClient.delete('/cart');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error clearing cart');
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {
    resetCart: (state) => {
      state.items = readGuestCart();
      state.status = 'idle';
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = extractItems(action.payload);
        state.error = null;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(syncGuestCartToServer.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = extractItems(action.payload);
        state.error = null;
      })
      .addCase(syncGuestCartToServer.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.payload;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.items = extractItems(action.payload);
        state.error = null;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(updateCartQuantity.fulfilled, (state, action) => {
        state.items = extractItems(action.payload);
        state.error = null;
      })
      .addCase(updateCartQuantity.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.items = extractItems(action.payload);
        state.error = null;
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(clearCartServer.fulfilled, (state) => {
        state.items = [];
        state.error = null;
      })
      .addCase(clearCartServer.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
