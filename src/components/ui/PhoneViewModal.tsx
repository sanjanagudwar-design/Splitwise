import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Smartphone, X, Wifi, BatteryCharging, RotateCcw } from 'lucide-react';

interface PhoneViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialHash?: string;
}

export const PhoneViewModal: React.FC<PhoneViewModalProps> = ({
  isOpen,
  onClose,
  initialHash,
}) => {
  const [deviceSize, setDeviceSize] = useState<'standard' | 'compact'>('standard');
  const [targetHash, setTargetHash] = useState<string>(() => {
    if (initialHash) return initialHash;
    if (typeof window !== 'undefined' && window.location.hash) {
      return window.location.hash;
    }
    return '#/';
  });
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  const widthPx = deviceSize === 'standard' ? 390 : 360;
  const iframeSrc = `${window.location.origin}${window.location.pathname}?phonePreview=1&v=${reloadNonce}${targetHash}`;

  const quickRoutes = [
    { label: 'Login', hash: '#/login' },
    { label: 'Dashboard', hash: '#/dashboard' },
    { label: 'Groups', hash: '#/groups' },
    { label: 'Friends', hash: '#/friends' },
    { label: 'Goa Group', hash: '#/group/g1' },
    { label: 'UPI Settle', hash: '#/settle-up' },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-md"
      onClick={onClose}
    >
      {/* Top Control Strip */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl mb-3 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 border border-slate-700/80 text-white shadow-xl"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#0F766E] text-white flex items-center justify-center">
            <Smartphone className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-black tracking-wide block">Android Phone View</span>
            <span className="text-[10px] text-slate-400">
              Live interactive mobile viewport ({widthPx}px)
            </span>
          </div>
        </div>

        {/* Quick Screen Jump Pills */}
        <div className="hidden lg:flex items-center gap-1 bg-slate-800/90 p-1 rounded-xl border border-slate-700">
          {quickRoutes.map((route) => (
            <button
              key={route.hash}
              type="button"
              onClick={() => setTargetHash(route.hash)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                targetHash === route.hash
                  ? 'bg-[#0F766E] text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              {route.label}
            </button>
          ))}
        </div>

        {/* Device Size & Close Controls */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setDeviceSize('standard')}
              className={`px-2 py-1 rounded-md transition-colors ${
                deviceSize === 'standard' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              390px
            </button>
            <button
              type="button"
              onClick={() => setDeviceSize('compact')}
              className={`px-2 py-1 rounded-md transition-colors ${
                deviceSize === 'compact' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              360px
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            title="Reload phone screen"
            aria-label="Reload phone screen"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-bold flex items-center gap-1 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Realistic Android Hardware Frame */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Android Phone Preview"
        onClick={(e) => e.stopPropagation()}
        className="relative flex flex-col items-center"
      >
        {/* Hardware Chassis */}
        <div
          className="relative rounded-[2.75rem] p-2.5 bg-slate-900 border-[3px] border-slate-700 shadow-[0_25px_70px_rgba(0,0,0,0.75)]"
          style={{ width: widthPx + 26 }}
        >
          {/* Hardware Side Buttons (Volume & Power) */}
          <div className="absolute -right-[6px] top-28 w-[3px] h-12 rounded-r bg-slate-600" />
          <div className="absolute -right-[6px] top-44 w-[3px] h-8 rounded-r bg-slate-600" />

          {/* Inner Screen */}
          <div className="relative rounded-[2.15rem] overflow-hidden bg-bg border border-slate-800 flex flex-col">
            {/* Android Status Bar + Punch-Hole Camera */}
            <div className="h-8 px-5 bg-[#0B1120] text-white flex items-center justify-between text-[11px] font-semibold select-none shrink-0 relative">
              <span className="font-mono">9:41</span>

              {/* Punch-hole front camera */}
              <div className="w-3.5 h-3.5 rounded-full bg-black ring-1 ring-slate-700 flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-slate-800" />
              </div>

              <div className="flex items-center gap-1.5 text-slate-200">
                <span className="text-[9px] font-bold">5G</span>
                <Wifi className="w-3 h-3" />
                <BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />
              </div>
            </div>

            {/* Live Mobile Viewport Iframe */}
            <iframe
              key={`${targetHash}-${reloadNonce}`}
              src={iframeSrc}
              title="Evenly Android Phone View"
              className="w-full border-0 bg-bg h-[min(700px,calc(100vh-175px))]"
            />

            {/* Android Gesture Bar */}
            <div className="h-5 bg-[#0B1120] flex items-center justify-center shrink-0">
              <div className="w-28 h-1 rounded-full bg-slate-500/70" />
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
