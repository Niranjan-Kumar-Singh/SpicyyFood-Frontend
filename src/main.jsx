import ReactDOM from 'react-dom/client';
import App from './App';
import 'bootstrap/dist/css/bootstrap.min.css';
import './styles/tokens.css';
import './index.css';
import './styles/App.css';
import './styles/Header.css';
import './styles/MobileNav.css';
import './styles/Motion3D.css';

import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import cartReducer from './redux/slices/cartSlice';
import { PreferencesProvider } from './context/PreferencesContext';

const store = configureStore({
  reducer: {
    cart: cartReducer,
  },
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <Provider store={store}>
    <PreferencesProvider>
      <App />
    </PreferencesProvider>
  </Provider>
);
