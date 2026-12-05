import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { HelpDrawer } from '../help/HelpDrawer';
import { GuidedTour } from '../help/GuidedTour';
import { useAuth } from '../../context/AuthContext';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [runTour, setRunTour] = useState(false);
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const hasSeen = localStorage.getItem('evenly_tour_seen');
    if (!hasSeen && isAuthenticated && location.pathname === '/dashboard') {
      // Auto-launch tour once user reaches the dashboard on first visit
      const timer = setTimeout(() => {
        setRunTour(true);
      }, 900);
      return () => clearTimeout(timer);
    }
  }, [isAuthenticated, location.pathname]);

  const handleFinishTour = () => {
    setRunTour(false);
    localStorage.setItem('evenly_tour_seen', 'true');
  };

  const handleReplayTour = () => {
    setRunTour(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text transition-colors duration-200 relative selection:bg-primary/20 selection:text-primary">
      <Navbar />
      <main
        className={`flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative z-10 ${
          isAuthenticated ? 'pb-24 md:pb-8' : ''
        }`}
      >
        {children}
      </main>
      <MobileBottomNav />
      <HelpDrawer onReplayTour={handleReplayTour} />
      <GuidedTour run={runTour} onFinish={handleFinishTour} />
      <Footer />
    </div>
  );
};
