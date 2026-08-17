import { useState, useEffect, type ReactNode } from 'react';
import Header from '../Header/Header';
import Sidebar from '../Sidebar/Sidebar';
import './DashboardLayout.css';

interface DashboardLayoutProps {
  children?: ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const handleToggleSidebar = () => {
    if (isMobile) {
      setMobileOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  const handleCloseMobile = () => {
    setMobileOpen(false);
  };

  const contentClass = [
    'layout__content',
    sidebarCollapsed ? 'layout__content--collapsed' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className="layout">
      <Header onToggleSidebar={handleToggleSidebar} />
      <div className="layout__body">
        <Sidebar
          isCollapsed={!isMobile && sidebarCollapsed}
          isMobileOpen={isMobile && mobileOpen}
          onCloseMobile={handleCloseMobile}
        />
        <main className={contentClass}>{children}</main>
      </div>
    </div>
  );
}
