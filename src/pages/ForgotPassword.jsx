import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaEye, FaEyeSlash, FaFire, FaShieldAlt, FaKey, FaArrowLeft } from 'react-icons/fa';
import apiClient from '../api/client';
import '../styles/LoginPage.css';

const STRONG_PASSWORD_REGEX = /^(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*\W).{8,}$/;

const ForgotPassword = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(location.search);
  const initialEmail = params.get('email') || '';
  const initialCode = params.get('code') || '';

  const [step, setStep] = useState(initialEmail && initialCode ? 'reset' : 'request');
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState(initialCode);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [devNote, setDevNote] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setDevNote('');
    try {
      const res = await apiClient.post('/auth/forgot-password', { email: cleaned });
      toast.success(res.data?.message || 'Reset code sent if that email is registered.');
      if (res.data?.devNote) setDevNote(res.data.devNote);
      setStep('reset');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Could not start password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    const cleanedEmail = email.trim().toLowerCase();
    const cleanedCode = code.trim();

    if (!/^\d{6}$/.test(cleanedCode)) {
      toast.error('Enter the 6-digit reset code.');
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      toast.error(
        'Password must be 8+ characters with uppercase, lowercase, number, and special character.'
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post('/auth/reset-password', {
        email: cleanedEmail,
        code: cleanedCode,
        newPassword,
      });
      toast.success(res.data?.message || 'Password updated! Please sign in.');
      navigate('/login', { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired reset code.');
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
            <h2>Account Recovery</h2>
            <p>
              Reset your password securely with a one-time 6-digit verification code that expires
              in 15 minutes.
            </p>
          </div>
          <ul className="auth-perks-list">
            <li>
              <FaKey aria-hidden="true" />
              <span>Codes are hashed with SHA-256 and never stored in plain text</span>
            </li>
            <li>
              <FaShieldAlt aria-hidden="true" />
              <span>Previous sessions are signed out automatically after reset</span>
            </li>
          </ul>
        </aside>

        <div className="login-container">
          <h1>{step === 'request' ? 'Forgot Password' : 'Set New Password'}</h1>
          <p className="auth-subtitle">
            {step === 'request'
              ? 'Enter your account email to receive a 6-digit reset code.'
              : 'Enter the 6-digit code and choose a strong new password.'}
          </p>

          {devNote && (
            <div className="alert alert-warning py-2 px-3 small" role="status">
              {devNote}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestCode} className="login-form">
              <div className="form-group">
                <label htmlFor="forgotEmail">Account Email</label>
                <input
                  id="forgotEmail"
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
              <button type="submit" className="login-button" disabled={loading}>
                {loading ? 'Sending code…' : 'Send Reset Code'}
              </button>
              <button
                type="button"
                className="btn btn-link btn-sm text-decoration-none p-0 mt-1"
                onClick={() => setStep('reset')}
              >
                Already have a 6-digit code?
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="login-form">
              <div className="form-group">
                <label htmlFor="resetEmail">Account Email</label>
                <input
                  id="resetEmail"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="resetCode">6-Digit Code</label>
                <input
                  id="resetCode"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="one-time-code"
                  placeholder="123456"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />
              </div>

              <div className="form-group password-container">
                <label htmlFor="resetNewPassword">New Password</label>
                <div className="password-input-wrapper">
                  <input
                    id="resetNewPassword"
                    name="newPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="8+ chars, A-z, 0-9, symbol…"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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

              <div className="form-group">
                <label htmlFor="resetConfirmPassword">Confirm New Password</label>
                <input
                  id="resetConfirmPassword"
                  name="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter new password…"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="login-button" disabled={loading}>
                {loading ? 'Updating password…' : 'Reset Password'}
              </button>
              <button
                type="button"
                className="btn btn-link btn-sm text-decoration-none p-0 mt-1"
                onClick={() => setStep('request')}
              >
                Resend code
              </button>
            </form>
          )}

          <p className="register-link mt-3 mb-0">
            <Link to="/login" className="d-inline-flex align-items-center gap-1">
              <FaArrowLeft aria-hidden="true" /> Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
