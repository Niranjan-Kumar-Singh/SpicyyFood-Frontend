import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash, FaFire, FaUtensils, FaClock, FaCheckCircle } from 'react-icons/fa';
import apiClient from '../api/client';
import { syncGuestCartToServer } from '../redux/slices/cartSlice';
import { useUser } from '../context/UserContext';
import '../styles/LoginPage.css';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { handleLogin } = useUser();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      toast.error('Please enter a valid email address.');
      setLoading(false);
      return;
    }

    if (!password) {
      toast.error('Please enter your password.');
      setLoading(false);
      return;
    }

    try {
      const response = await apiClient.post('/auth/login', {
        email: email.trim(),
        password,
      });

      handleLogin(response.data);
      await dispatch(syncGuestCartToServer());
      toast.success(`Welcome back, ${response.data.name}!`);
      const redirectParam = new URLSearchParams(location.search).get('redirect');
      const safeRedirect =
        redirectParam &&
        redirectParam.startsWith('/') &&
        !redirectParam.startsWith('//') &&
        !redirectParam.includes('\\') &&
        !/[\t\r\n]/.test(redirectParam)
          ? redirectParam
          : null;
      const from = location.state?.from?.pathname || safeRedirect;
      if (from && from !== '/login' && from !== '/register') {
        navigate(from, { replace: true });
      } else {
        navigate(response.data.isAdmin ? '/admin' : '/');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page-wrapper">
      <div className="auth-split-shell">
        <aside className="auth-brand-panel">
          <div className="auth-brand-top">
            <div className="auth-brand-mark" translate="no">
              <FaFire aria-hidden="true" />
              <span>SpicyyFood</span>
            </div>
            <h2>Fresh from Our Open Hearth</h2>
            <p>
              Sign in to sync your table bag, customize dishes for the chef, and track every order live.
            </p>
          </div>
          <ul className="auth-perks-list">
            <li>
              <FaUtensils aria-hidden="true" />
              <span>Table-side Dine-In &amp; Timed Takeaway</span>
            </li>
            <li>
              <FaClock aria-hidden="true" />
              <span>Real-time kitchen progress &amp; 1-click reorder</span>
            </li>
            <li>
              <FaCheckCircle aria-hidden="true" />
              <span>Saved UPI, cards, and dining preferences</span>
            </li>
          </ul>
        </aside>

        <div className="login-container">
          <h1>Welcome Back</h1>
          <p className="auth-subtitle">Sign in to order and track your meals</p>
          <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="loginEmail">Email</label>
            <input
              id="loginEmail"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="you@example.com…"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group password-container">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <label htmlFor="loginPassword" className="mb-0">Password</label>
              <Link to="/forgot-password" className="small text-decoration-none">
                Forgot password?
              </Link>
            </div>
            <div className="password-input-wrapper">
              <input
                id="loginPassword"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password…"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
              </button>
            </div>
          </div>

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>

        <p className="register-link">
          Don&rsquo;t have an account?{' '}
          <Link to={`/register${location.search || ''}`} state={location.state}>
            Create Account
          </Link>
        </p>
        <p className="text-center small text-muted mt-2 mb-0">
          Trouble signing in?{' '}
          <Link to="/contact">Contact support</Link> for help.
        </p>
      </div>
    </div>
  </div>
  );
};

export default LoginPage;
