import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import './LoginPage.css';

const SERVER_DEMO_USERS = [
  { name: 'Amit Bharat', email: 'amit.bharat@baep.in', role: 'ADMIN' },
  { name: 'Priya Sharma', email: 'priya.sharma@baep.in', role: 'ADMIN' },
  { name: 'Test User', email: 'test101@example.com', role: 'INVESTOR' },
];

const JSON_DEMO_USERS = [
  { name: 'Amit Bharat', email: 'amit.bharat@baep.in', role: 'Admin' },
  { name: 'Priya Sharma', email: 'priya.sharma@baep.in', role: 'Admin' },
  { name: 'Amit Adiman', email: 'amittrader@gmail.com', role: 'Trader' },
  { name: 'Vikram Patel', email: 'vikram.patel@exchange.in', role: 'Trader' },
  { name: 'Ananya Iyer', email: 'ananya.iyer@assetcore.io', role: 'Auditor' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { login, isAuthenticated, dataMode, setMode } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!email.trim()) {
      setErrorMessage('Please enter your email address');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login(email.trim());
      if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        setErrorMessage(result.error || 'Failed to sign in');
      }
    } catch {
      setErrorMessage('An unexpected error occurred. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setErrorMessage('');
  };

  const currentDemoUsers = dataMode === 'server' ? SERVER_DEMO_USERS : JSON_DEMO_USERS;

  return (
    <div className="login-wrapper">
      {/* Top Bar with Brand & Switchers */}
      <header className="login-top-bar">
        <div className="login-logo-brand">
          <span className="login-logo-text">BAEP</span>
          <span className="login-logo-tag">Bharat Asset Exchange</span>
        </div>

        <div className="login-top-controls">
          {/* Data Mode Switcher */}
          <div className="login-mode-switch">
            <button
              type="button"
              className={`login-mode-btn ${dataMode === 'server' ? 'login-mode-btn--active' : ''}`}
              onClick={() => setMode('server')}
              title="Connect to Spring Boot backend API at http://localhost:8080"
            >
              <span className="login-mode-dot login-mode-dot--server"></span>
              Server API
            </button>
            <button
              type="button"
              className={`login-mode-btn ${dataMode === 'json' ? 'login-mode-btn--active' : ''}`}
              onClick={() => setMode('json')}
              title="Use local JSON file mock data"
            >
              <span className="login-mode-dot login-mode-dot--json"></span>
              JSON Mock
            </button>
          </div>

          <button
            type="button"
            className="login-theme-toggle"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
          >
            {theme === 'light' ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5" />
                <line x1="12" y1="1" x2="12" y2="3" />
                <line x1="12" y1="21" x2="12" y2="23" />
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                <line x1="1" y1="12" x2="3" y2="12" />
                <line x1="21" y1="12" x2="23" y2="12" />
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Main Login Card Container */}
      <main className="login-main-container">
        <div className="login-card">
          {/* Card Header */}
          <div className="login-card-header">
            <div className="login-icon-badge">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
            </div>
            <h1 className="login-title">Sign in to BAEP</h1>
            <p className="login-subtitle">
              {dataMode === 'server'
                ? 'Connected to Spring Boot API (port 8080). Enter your registered email ID.'
                : 'Local JSON Mode. Enter your registered email ID to continue.'}
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div className="login-error-alert" role="alert">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleLoginSubmit} className="login-form">
            <div className="login-form-group">
              <label htmlFor="login-email" className="login-label">
                Email Address
              </label>
              <div className="login-input-wrap">
                <svg className="login-input-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
                <input
                  id="login-email"
                  type="email"
                  className="login-input"
                  placeholder="e.g. amit.bharat@baep.in"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  autoFocus
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn btn--primary login-submit-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="login-btn-loading">
                  <span className="login-spinner"></span>
                  Authenticating...
                </span>
              ) : (
                <>
                  <span>Sign In with Email</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="5" y1="12" x2="19" y2="12" />
                    <polyline points="12 5 19 12 12 19" />
                  </svg>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="login-divider">
            <span>or select quick demo account</span>
          </div>

          {/* Quick Demo Accounts */}
          <div className="demo-accounts-section">
            <div className="demo-accounts-list">
              {currentDemoUsers.map((demo) => (
                <button
                  key={demo.email}
                  type="button"
                  className={`demo-user-pill ${
                    email.toLowerCase() === demo.email.toLowerCase() ? 'demo-user-pill--selected' : ''
                  }`}
                  onClick={() => handleQuickLogin(demo.email)}
                >
                  <div className="demo-user-left">
                    <span className="demo-user-name">{demo.name}</span>
                    <span className="demo-user-email">{demo.email}</span>
                  </div>
                  <span className="demo-user-role">{demo.role}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Security Note */}
          <div className="login-footer-note">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span>
              Mode: <strong>{dataMode === 'server' ? 'Spring Boot Server API (port 8080)' : 'Local JSON Data'}</strong>
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
