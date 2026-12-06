import React, { useState, useEffect, Suspense, lazy } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { MobileBottomNav } from './MobileBottomNav';
import { SplitwiseSidebar } from './SplitwiseSidebar';
import { HelpDrawer } from '../help/HelpDrawer';
import { GuidedTour } from '../help/GuidedTour';
import { useAuth } from '../../context/AuthContext';
import { useEvenlyData } from '../../lib/useEvenlyData';

const AddExpenseModal = lazy(() =>
  import('../expense/AddExpenseModal').then((m) => ({ default: m.AddExpenseModal }))
);
const SplitwiseRightRail = lazy(() =>
  import('./SplitwiseRightRail').then((m) => ({ default: m.SplitwiseRightRail }))
);

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [runTour, setRunTour] = useState(false);
  const [mobileAddOpen, setMobileAddOpen] = useState(false);
  const { isAuthenticated } = useAuth();
  const { groups } = useEvenlyData();
  const location = useLocation();

  useEffect(() => {
    const hasSeen = localStorage.getItem('evenly_tour_seen');
    if (!hasSeen && isAuthenticated && location.pathname === '/dashboard') {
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

      {isAuthenticated ? (
        <>
          <main className="flex-1 w-full max-w-5xl mx-auto px-2.5 sm:px-4 py-4 pb-28 md:pb-8 relative z-10">
            {/* Exact Splitwise 3-Column Web Workspace */}
            <div className="flex items-start gap-4 lg:gap-5">
              <SplitwiseSidebar />
              <div className="flex-1 min-w-0">{children}</div>
              <Suspense fallback={null}>
                <SplitwiseRightRail />
              </Suspense>
            </div>
          </main>

          {/* Compact Splitwise-style App Footer (No bulky marketing block when logged in) */}
          <footer className="hidden md:block border-t border-border/70 py-3 px-4 text-center text-[11px] text-muted">
            Evenly — Split expenses. Stay even. • Built with integer paise precision &amp; instant UPI QR
          </footer>
        </>
      ) : (
        <>
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 relative z-10">
            {children}
          </main>
          <Footer />
        </>
      )}

      {/* Splitwise Android Global Floating "+ Add expense" Pill FAB on Mobile */}
      {isAuthenticated && (
        <button
          type="button"
          onClick={() => setMobileAddOpen(true)}
          className="md:hidden fixed bottom-20 right-4 z-40 px-4 py-3 rounded-full bg-[#0F766E] hover:bg-[#115E59] text-white font-bold text-xs shadow-xl flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add expense</span>
        </button>
      )}

      {mobileAddOpen && (
        <Suspense fallback={null}>
          <AddExpenseModal
            availableGroups={groups}
            isOpen={mobileAddOpen}
            onClose={() => setMobileAddOpen(false)}
          />
        </Suspense>
      )}

      <MobileBottomNav />
      <HelpDrawer onReplayTour={handleReplayTour} />
      <GuidedTour run={runTour} onFinish={handleFinishTour} />
    </div>
  );
};
