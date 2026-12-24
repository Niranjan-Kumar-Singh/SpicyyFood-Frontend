import React, { Suspense, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { UserProvider, useUser } from './context/UserContext';
import { usePreferences } from './context/PreferencesContext';
import Header from './components/Header';
import Footer from './components/Footer';
import MobileBottomNav from './components/MobileBottomNav';
import FloatingCartBar from './components/FloatingCartBar';
import QuickBagDrawer from './components/QuickBagDrawer';
import ScrollProgressBar from './components/ScrollProgressBar';
import ScrollToTop from './hooks/ScrollToTop';
import NotFound from './pages/NotFound';
const LoginPage = React.lazy(() => import('./pages/LoginPage'));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
import ProtectedRoute from './components/ProtectedRoute';

const AdminRoutes = React.lazy(() => import('./admin/AdminRoutes'));

const Homepage = React.lazy(() => import('./pages/Homepage'));
const CategoryPage = React.lazy(() => import('./pages/CategoryPage'));
const Account = React.lazy(() => import('./pages/Account'));
const Favorite = React.lazy(() => import('./pages/Favorites'));
const HelpCenter = React.lazy(() => import('./pages/HelpCenter'));
const Legal = React.lazy(() => import('./pages/LegalPage'));
const Notification = React.lazy(() => import('./pages/Notifications'));
const Orders = React.lazy(() => import('./pages/Orders'));
const Payment = React.lazy(() => import('./pages/PaymentMethods'));
const Settings = React.lazy(() => import('./pages/Settings'));
const CartPage = React.lazy(() => import('./pages/CartPage'));
const Checkout = React.lazy(() => import('./pages/Checkout'));
const AboutUs = React.lazy(() => import('./pages/AboutUs'));
const Contact = React.lazy(() => import('./pages/Contact'));
const SearchResults = React.lazy(() => import('./pages/SearchResults'));

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="page-status-state" role="alert">
          <h2>Something went wrong</h2>
          <p>Please refresh the page or return home.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

ErrorBoundary.propTypes = {
  children: PropTypes.node.isRequired,
};

function TableQrHandler() {
  const location = useLocation();
  const { updatePreferences, preferences } = usePreferences();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const tableParam = params.get('table')?.trim();
    if (tableParam && /^\d+$/.test(tableParam) && preferences.lastTableNumber !== tableParam) {
      updatePreferences({ lastOrderType: 'dinein', lastTableNumber: tableParam });
      toast.success(`Table #${tableParam} selected for Dine-In ordering`);
    }
  }, [location.search, preferences.lastTableNumber, updatePreferences]);

  return null;
}

function AppContent() {
  const { loading } = useUser();
  const { preferences } = usePreferences();
  const [isCompactViewport, setIsCompactViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 992 : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 991.98px)');
    const onChange = (e) => setIsCompactViewport(e.matches);
    setIsCompactViewport(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (loading) {
    return (
      <div className="sf-boot-shell" role="status" aria-live="polite" aria-label="Loading SpicyyFood">
        <div className="sf-boot-bar" />
        <div className="sf-boot-body">
          <div className="sf-boot-strip shimmer-pulse" />
          <div className="sf-boot-grid">
            <div className="sf-boot-card shimmer-pulse" />
            <div className="sf-boot-card shimmer-pulse" />
            <div className="sf-boot-card shimmer-pulse" />
            <div className="sf-boot-card shimmer-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <TableQrHandler />
      <ScrollProgressBar />
      <ScrollToTop />
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <div className="app-shell">
        <Header />
        <ToastContainer
          position={isCompactViewport ? 'top-center' : 'top-right'}
          autoClose={2200}
          style={
            isCompactViewport
              ? { top: 'calc(var(--sf-nav-height) + 8px)', padding: '0 10px' }
              : { top: '72px' }
          }
          theme={preferences.darkMode ? 'dark' : 'light'}
        />
        <main id="main-content" className="app-main" role="main">
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="sf-route-skeleton" role="status" aria-live="polite" aria-label="Loading page">
                  <div className="sf-boot-strip shimmer-pulse" />
                  <div className="sf-boot-grid">
                    <div className="sf-boot-card shimmer-pulse" />
                    <div className="sf-boot-card shimmer-pulse" />
                    <div className="sf-boot-card shimmer-pulse" />
                    <div className="sf-boot-card shimmer-pulse" />
                  </div>
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<Homepage />} />
                <Route path="/category/:categoryId" element={<CategoryPage />} />
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <Account />
                    </ProtectedRoute>
                  }
                />
                <Route path="/profile" element={<Navigate to="/account" replace />} />
                <Route path="/favorites" element={<Favorite />} />
                <Route path="/help" element={<HelpCenter />} />
                <Route path="/legal" element={<Legal />} />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedRoute>
                      <Notification />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/orders"
                  element={
                    <ProtectedRoute>
                      <Orders />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/payment"
                  element={
                    <ProtectedRoute>
                      <Payment />
                    </ProtectedRoute>
                  }
                />
                <Route path="/settings" element={<Settings />} />
                <Route path="/cart" element={<CartPage />} />
                <Route
                  path="/checkout"
                  element={
                    <ProtectedRoute>
                      <Checkout />
                    </ProtectedRoute>
                  }
                />
                <Route path="/about" element={<AboutUs />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/search" element={<SearchResults />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ForgotPassword />} />
                <Route
                  path="/admin/*"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminRoutes />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </main>
        <FloatingCartBar />
        <QuickBagDrawer />
        <MobileBottomNav />
        <Footer />
      </div>
    </Router>
  );
}

function App() {
  return (
    <UserProvider>
      <AppContent />
    </UserProvider>
  );
}

export default App;
