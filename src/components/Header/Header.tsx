import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import './Header.css';

interface HeaderProps {
  onToggleSidebar: () => void;
}

export default function Header({ onToggleSidebar }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { theme, toggleTheme } = useTheme();
  const { currentUser, logout, dataMode, setMode } = useAuth();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getFirstName = (fullName: string) => {
    return fullName.split(' ')[0] || fullName;
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .filter(Boolean)
      .map((n) => n[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  };

  const handleToggleMode = () => {
    const nextMode = dataMode === 'server' ? 'json' : 'server';
    setMode(nextMode);
  };

  return (
    <header className="header">
      <div className="header__left">
        <Link to="/dashboard" className="header__logo" title="BAEP Dashboard">
          BAEP
        </Link>
        <button
          className="header__hamburger"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <svg width="22" height="18" viewBox="0 0 22 18" fill="none">
            <rect y="0" width="22" height="2.5" rx="1.25" fill="currentColor" />
            <rect y="7.5" width="22" height="2.5" rx="1.25" fill="currentColor" />
            <rect y="15" width="22" height="2.5" rx="1.25" fill="currentColor" />
          </svg>
        </button>
      </div>

      <div className="header__right">
        {/* Data Mode Switcher Badge */}
        <button
          type="button"
          className={`header__mode-badge ${
            dataMode === 'server' ? 'header__mode-badge--server' : 'header__mode-badge--json'
          }`}
          onClick={handleToggleMode}
          title={`Currently using ${
            dataMode === 'server' ? 'Spring Boot Server API (port 8080)' : 'Local JSON File'
          }. Click to switch.`}
        >
          <span className="header__mode-dot"></span>
          <span className="header__mode-text">
            {dataMode === 'server' ? 'Server API' : 'JSON Mock'}
          </span>
        </button>

        <button
          className="header__theme-toggle"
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

        <div className="header__user" ref={dropdownRef}>
          <button
            className="header__user-btn"
            onClick={() => setDropdownOpen(!dropdownOpen)}
          >
            {currentUser?.avatar ? (
              <img src={currentUser.avatar} alt={currentUser.name} className="header__avatar-img" />
            ) : currentUser ? (
              <span className="header__avatar-placeholder">{getInitials(currentUser.name)}</span>
            ) : null}
            <span>Welcome {currentUser ? getFirstName(currentUser.name) : 'User'}</span>
            <svg
              className={`header__chevron ${dropdownOpen ? 'header__chevron--open' : ''}`}
              width="12" height="8" viewBox="0 0 12 8" fill="none"
            >
              <path d="M1 1.5L6 6.5L11 1.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          {dropdownOpen && (
            <div className="header__dropdown">
              {currentUser && (
                <div className="header__dropdown-user-info">
                  <div className="header__dropdown-user-details">
                    <span className="header__dropdown-name">{currentUser.name}</span>
                    <span className="header__dropdown-email">{currentUser.email}</span>
                  </div>
                  <span className="header__dropdown-role">{currentUser.role}</span>
                </div>
              )}

              <div className="header__dropdown-divider"></div>

              {/* Mode switch row inside dropdown */}
              <div className="header__dropdown-mode-row">
                <span className="header__dropdown-mode-label">Data Source</span>
                <div className="header__dropdown-mode-btns">
                  <button
                    type="button"
                    className={`header__mode-choice ${dataMode === 'server' ? 'header__mode-choice--active' : ''}`}
                    onClick={() => setMode('server')}
                  >
                    Server (8080)
                  </button>
                  <button
                    type="button"
                    className={`header__mode-choice ${dataMode === 'json' ? 'header__mode-choice--active' : ''}`}
                    onClick={() => setMode('json')}
                  >
                    JSON File
                  </button>
                </div>
              </div>

              <div className="header__dropdown-divider"></div>

              <Link to="/profile" className="header__dropdown-item" onClick={() => setDropdownOpen(false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
                Profile
              </Link>
              <button className="header__dropdown-item" onClick={() => setDropdownOpen(false)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
                Settings
              </button>

              <div className="header__dropdown-divider"></div>

              <button
                className="header__dropdown-item header__dropdown-item--logout"
                onClick={() => {
                  setDropdownOpen(false);
                  logout();
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
