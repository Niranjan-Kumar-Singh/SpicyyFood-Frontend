import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash, FaFire, FaUtensils, FaClock, FaCheckCircle } from 'react-icons/fa';
import apiClient from '../api/client';
import { syncGuestCartToServer } from '../redux/slices/cartSlice';
import { useUser } from '../context/UserContext';
import '../styles/LoginPage.css';

const RegisterPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    adminCode: '',
  });
  const [registerAsAdmin, setRegisterAsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { handleLogin } = useUser();

  // Admin registration is hidden — only accessible via ?admin=1 (invite link)
  const isAdminInvite = new URLSearchParams(location.search).get('admin') === '1';

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);

    const { name, email, phone, password, adminCode } = formData;

    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      toast.error('Please fill in all required fields.');
      setLoading(false);
      return;
    }

    if (registerAsAdmin && !adminCode.trim()) {
      toast.error('Please enter the admin invite code.');
      setLoading(false);
      return;
    }

    try {
      const res = await apiClient.post('/auth/register', {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        isAdmin: registerAsAdmin,
        adminCode: registerAsAdmin ? adminCode.trim() : undefined,
      });

      handleLogin(res.data);
      await dispatch(syncGuestCartToServer());

      toast.success(
        res.data.isAdmin ? 'Admin account created!' : 'Account created successfully!'
      );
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
      if (from && from !== '/register' && from !== '/login') {
        navigate(from, { replace: true });
      } else {
        navigate(res.data.isAdmin ? '/admin' : '/');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed.');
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
            <h2>Dine Smarter, Freshly Served</h2>
            <p>
              Create your diner profile in seconds to place dine-in table orders or timed takeaways.
            </p>
          </div>
          <ul className="auth-perks-list">
            <li>
              <FaUtensils aria-hidden="true" />
              <span>Any items in your Guest Bag transfer automatically</span>
            </li>
            <li>
              <FaClock aria-hidden="true" />
              <span>Fast checkout with saved table numbers &amp; UPI</span>
            </li>
            <li>
              <FaCheckCircle aria-hidden="true" />
              <span>Track live kitchen prep from counter to table</span>
            </li>
          </ul>
        </aside>

        <div className="login-container">
          <h1>Create Account</h1>
          <p className="auth-subtitle">Join SpicyyFood for faster checkout &amp; order tracking</p>
          <form onSubmit={handleRegister} className="login-form">
          <div className="form-group">
            <label htmlFor="regName">Full Name</label>
            <input
              id="regName"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Aarav Singh…"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="regEmail">Email</label>
            <input
              id="regEmail"
              type="email"
              name="email"
              autoComplete="email"
              spellCheck={false}
              placeholder="you@example.com…"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="regPhone">Phone</label>
            <input
              id="regPhone"
              type="tel"
              name="phone"
              autoComplete="tel"
              inputMode="tel"
              placeholder="9876543210…"
              value={formData.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group password-container">
            <label htmlFor="regPassword">Password</label>
            <div className="password-input-wrapper">
              <input
                id="regPassword"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="new-password"
                placeholder="8+ chars: A–Z, a–z, 0–9, symbol…"
                value={formData.password}
                onChange={handleChange}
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

          {isAdminInvite && (
          <div className="form-group checkbox-group">
            <input
              type="checkbox"
              id="adminCheckbox"
              name="registerAsAdmin"
              checked={registerAsAdmin}
              onChange={() => setRegisterAsAdmin((v) => !v)}
            />
            <label htmlFor="adminCheckbox">Register as Admin</label>
          </div>
          )}

          {isAdminInvite && registerAsAdmin && (
            <div className="form-group">
              <label htmlFor="adminCode">Admin Invite Code</label>
              <input
                id="adminCode"
                type="password"
                name="adminCode"
                autoComplete="off"
                value={formData.adminCode}
                onChange={handleChange}
                placeholder="Enter server admin code…"
              />
            </div>
          )}

          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Creating Account…' : 'Create Account'}
          </button>
        </form>
        <p className="register-link">
          Already have an account?{' '}
          <Link to={`/login${location.search || ''}`} state={location.state}>
            Sign In
          </Link>
        </p>
      </div>
    </div>
  </div>
  );
};

export default RegisterPage;
