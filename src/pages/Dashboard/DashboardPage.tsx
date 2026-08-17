import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../../components/StatCard/StatCard';
import { userService } from '../../services/userService';
import { assetService } from '../../services/assetService';
import './DashboardPage.css';

export default function DashboardPage() {
  const [userCount, setUserCount] = useState<number>(10);
  const [assetCount, setAssetCount] = useState<number>(25);

  const loadStats = () => {
    userService.getUsers().then((users) => {
      setUserCount(users.length);
    }).catch(() => {});

    assetService.getAssets().then((assets) => {
      setAssetCount(assets.length);
    }).catch(() => {});
  };

  useEffect(() => {
    loadStats();
    const handleModeChange = () => {
      loadStats();
    };
    window.addEventListener('baep_mode_change', handleModeChange);
    return () => window.removeEventListener('baep_mode_change', handleModeChange);
  }, []);

  return (
    <div className="dashboard-page">
      <h1 className="dashboard-page__title">Dashboard</h1>
      <div className="dashboard-page__cards">
        <Link
          to="/users"
          style={{ textDecoration: 'none', display: 'contents' }}
          title="View all users"
        >
          <StatCard
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
            }
            label="Total Users"
            value={userCount}
            accentColor="#2563eb"
          />
        </Link>

        <Link
          to="/assets"
          style={{ textDecoration: 'none', display: 'contents' }}
          title="View all assets"
        >
          <StatCard
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                <line x1="12" y1="22.08" x2="12" y2="12" />
              </svg>
            }
            label="Total Assets"
            value={assetCount}
            accentColor="#16a34a"
          />
        </Link>
      </div>
    </div>
  );
}
