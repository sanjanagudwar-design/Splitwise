import React, { useState, useEffect } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { HelpDrawer } from '../help/HelpDrawer';
import { GuidedTour } from '../help/GuidedTour';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [runTour, setRunTour] = useState(false);

  useEffect(() => {
    const hasSeen = localStorage.getItem('evenly_tour_seen');
    if (!hasSeen) {
      // Auto-launch tour on first visit
      const timer = setTimeout(() => {
        setRunTour(true);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleFinishTour = () => {
    setRunTour(false);
    localStorage.setItem('evenly_tour_seen', 'true');
  };

  const handleReplayTour = () => {
    setRunTour(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-bg text-text transition-colors duration-200 bg-grid-pattern relative selection:bg-primary/20 selection:text-primary">
      <Navbar />
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative z-10">
        {children}
      </main>
      <HelpDrawer onReplayTour={handleReplayTour} />
      <GuidedTour run={runTour} onFinish={handleFinishTour} />
      <Footer />
    </div>
  );
};
