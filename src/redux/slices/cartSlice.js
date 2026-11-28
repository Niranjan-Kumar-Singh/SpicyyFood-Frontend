import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import apiClient from '../../api/client';

const extractItems = (payload) => {
  if (Array.isArray(payload?.cart?.items)) return payload.cart.items;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
};

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) return { items: [] };
    try {
      const response = await apiClient.get('/cart');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Error fetching cart');
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ itemId, quantity = 1 }, { rejectWithValue }) => {
    const token = localStorage.getItem('token');
    if (!token) {
      return rejectWithValue('Please log in to add items to your cart.');
    }
    if (!itemId) {
      return rejectWithValue('This item cannot be added right now.');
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
      state.items = [];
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
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.items = extractItems(action.payload);
        state.error = null;
      })
      .addCase(clearCartServer.fulfilled, (state) => {
        state.items = [];
        state.error = null;
      });
  },
});

export const { resetCart } = cartSlice.actions;
export default cartSlice.reducer;
