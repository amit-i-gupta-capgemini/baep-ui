import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { userService } from '../../services/userService';
import type { User } from '../../types/user';
import './ProfilePage.css';

export default function ProfilePage() {
  const { currentUser, dataMode, setMode } = useAuth();
  const [profileUser, setProfileUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUserProfile = async () => {
    if (!currentUser?.id) {
      setError('No user session found');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      const user = await userService.getCurrentUser(currentUser.id);
      setProfileUser(user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load profile';
      setError(message);
      // Fallback to currentUser from auth context
      setProfileUser(currentUser);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadUserProfile();

    // Reload profile when data mode changes
    const handleModeChange = () => {
      loadUserProfile();
    };
    window.addEventListener('baep_mode_change', handleModeChange);
    return () => window.removeEventListener('baep_mode_change', handleModeChange);
  }, [currentUser?.id]);

  const handleToggleMode = () => {
    const nextMode = dataMode === 'server' ? 'json' : 'server';
    setMode(nextMode);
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

  const getRoleBgColor = (role: string) => {
    const roleMap: Record<string, string> = {
      'Admin': '#dbeafe',
      'Trader': '#dcfce7',
      'Manager': '#fef3c7',
      'Auditor': '#ede9fe',
    };
    return roleMap[role] || '#f3f4f6';
  };

  const getRoleTextColor = (role: string) => {
    const roleMap: Record<string, string> = {
      'Admin': '#1e40af',
      'Trader': '#166534',
      'Manager': '#92400e',
      'Auditor': '#6d28d9',
    };
    return roleMap[role] || '#374151';
  };

  const getStatusBgColor = (status: string) => {
    return status === 'Active' ? '#dcfce7' : '#fee2e2';
  };

  const getStatusTextColor = (status: string) => {
    return status === 'Active' ? '#166534' : '#991b1b';
  };

  return (
    <div className="profile-page">
      <div className="profile-page__header">
        <h1 className="profile-page__title">User Profile</h1>
        <button
          type="button"
          className={`profile-page__mode-badge ${
            dataMode === 'server' ? 'profile-page__mode-badge--server' : 'profile-page__mode-badge--json'
          }`}
          onClick={handleToggleMode}
          title={`Currently using ${
            dataMode === 'server' ? 'Spring Boot Server API (port 8080)' : 'Local JSON File'
          }. Click to switch.`}
        >
          <span className="profile-page__mode-dot"></span>
          <span className="profile-page__mode-text">
            {dataMode === 'server' ? 'Server (8080)' : 'JSON File'}
          </span>
        </button>
      </div>

      {isLoading && (
        <div className="profile-page__loading">
          <span>Loading profile...</span>
        </div>
      )}

      {error && !profileUser && (
        <div className="profile-page__error">
          <span>{error}</span>
        </div>
      )}

      {profileUser && (
        <div className="profile-page__container">
          {/* Profile Card */}
          <div className="profile-page__card">
            {/* Avatar Section */}
            <div className="profile-page__avatar-section">
              {profileUser.avatar ? (
                <img
                  src={profileUser.avatar}
                  alt={profileUser.name}
                  className="profile-page__avatar"
                />
              ) : (
                <div className="profile-page__avatar profile-page__avatar--placeholder">
                  {getInitials(profileUser.name)}
                </div>
              )}
              <div className="profile-page__name-section">
                <h2 className="profile-page__name">{profileUser.name}</h2>
                <p className="profile-page__email">{profileUser.email}</p>
              </div>
            </div>

            {/* Info Grid */}
            <div className="profile-page__info-grid">
              {/* Role */}
              <div className="profile-page__info-item">
                <label className="profile-page__label">Role</label>
                <div
                  className="profile-page__badge"
                  style={{
                    backgroundColor: getRoleBgColor(profileUser.role),
                    color: getRoleTextColor(profileUser.role),
                  }}
                >
                  {profileUser.role}
                </div>
              </div>

              {/* Status */}
              <div className="profile-page__info-item">
                <label className="profile-page__label">Status</label>
                <div
                  className="profile-page__badge"
                  style={{
                    backgroundColor: getStatusBgColor(profileUser.status),
                    color: getStatusTextColor(profileUser.status),
                  }}
                >
                  {profileUser.status}
                </div>
              </div>

              {/* Wallet Address */}
              <div className="profile-page__info-item profile-page__info-item--full">
                <label className="profile-page__label">Wallet Address</label>
                <div className="profile-page__wallet">
                  <code className="profile-page__wallet-code">{profileUser.walletAddress}</code>
                  <button
                    className="profile-page__copy-btn"
                    onClick={() => {
                      navigator.clipboard.writeText(profileUser.walletAddress);
                    }}
                    title="Copy wallet address"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Phone Number */}
              {profileUser.phoneNumber && (
                <div className="profile-page__info-item">
                  <label className="profile-page__label">Phone</label>
                  <p className="profile-page__value">{profileUser.phoneNumber}</p>
                </div>
              )}

              {/* KYC Status */}
              {profileUser.kycVerified !== undefined && (
                <div className="profile-page__info-item">
                  <label className="profile-page__label">KYC Verified</label>
                  <div
                    className="profile-page__badge"
                    style={{
                      backgroundColor: profileUser.kycVerified ? '#dcfce7' : '#fee2e2',
                      color: profileUser.kycVerified ? '#166534' : '#991b1b',
                    }}
                  >
                    {profileUser.kycVerified ? 'Yes' : 'No'}
                  </div>
                </div>
              )}

              {/* Join Date */}
              <div className="profile-page__info-item">
                <label className="profile-page__label">Joined</label>
                <p className="profile-page__value">{profileUser.createdDate}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
