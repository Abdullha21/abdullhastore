import { useEffect, useState } from 'react';
import { BRAND_LOGO_URL } from '../constants/brand';

interface SplashLoaderProps {
  storeName: string;
  onDone: () => void;
}

export function SplashLoader({ storeName, onDone }: SplashLoaderProps) {
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 680);
    const doneTimer = window.setTimeout(() => onDone(), 1020);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-[#000000] text-white flex flex-col items-center justify-center p-6 transition-all duration-300 ease-out no-print ${
        leaving ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="w-32 h-32 sm:w-36 sm:h-36 rounded-3xl overflow-hidden bg-black flex items-center justify-center animate-splash-logo">
        <img
          src={BRAND_LOGO_URL}
          alt={storeName}
          className="w-full h-full object-contain"
        />
      </div>

      <div className="mt-4 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-white animate-hero-text">
        {storeName}
      </div>
      <div className="text-[11px] font-bold tracking-[0.18em] uppercase text-white/55 mt-1">
        লোড হচ্ছে...
      </div>

      <div className="mt-6 w-44 h-1 rounded-full bg-white/15 overflow-hidden">
        <div className="h-full bg-gradient-to-r from-[#f5b700] via-white to-[#f5b700] animate-splash-bar" />
      </div>
    </div>
  );
}
