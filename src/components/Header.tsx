import { useEffect, useState } from 'react';
import { Menu, ShoppingCart, X } from 'lucide-react';
import type { AppRoute, StoreSettings } from '../types';
import { SideDrawer } from './SideDrawer';
import { BRAND_LOGO_URL } from '../constants/brand';

interface HeaderProps {
  settings: StoreSettings;
  cartCount: number;
  route: AppRoute;
  drawerOpen?: boolean;
  onDrawerOpenChange?: (open: boolean) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
  onOpenInstallPopup?: () => void;
}

export function Header({
  settings,
  cartCount,
  route,
  drawerOpen: controlledDrawerOpen,
  onDrawerOpenChange,
  onNavigate,
  onOpenCart,
  onOpenInstallPopup,
}: HeaderProps) {
  const [internalDrawerOpen, setInternalDrawerOpen] = useState(false);
  const drawerOpen = controlledDrawerOpen ?? internalDrawerOpen;
  const setDrawerOpen = onDrawerOpenChange ?? setInternalDrawerOpen;
  const [announcementHidden, setAnnouncementHidden] = useState(false);
  const [bump, setBump] = useState(false);

  useEffect(() => {
    if (cartCount <= 0) return;
    setBump(true);
    const t = window.setTimeout(() => setBump(false), 380);
    return () => window.clearTimeout(t);
  }, [cartCount]);

  const go = (next: AppRoute) => {
    setDrawerOpen(false);
    onNavigate(next);
  };

  const navItems: { label: string; route: AppRoute; active: boolean }[] = [
    { label: 'হোম', route: { page: 'home' }, active: route.page === 'home' },
    { label: 'ক্যাটাগরি', route: { page: 'categories' }, active: route.page === 'categories' },
    {
      label: 'পণ্যসমূহ',
      route: { page: 'products' },
      active: route.page === 'products' || route.page === 'product',
    },
    { label: 'অফার', route: { page: 'offers' }, active: route.page === 'offers' },
    {
      label: 'অর্ডার ট্র্যাক',
      route: { page: 'track' },
      active: route.page === 'track' || route.page === 'pay',
    },
    { label: 'সাপোর্ট', route: { page: 'support' }, active: route.page === 'support' },
  ];

  return (
    <>
      <div className="sticky top-0 z-40 no-print">
        {/* Slim Monochrome Marquee Announcement Strip */}
        {settings.announcementEnabled && settings.announcementText && !announcementHidden && route.page !== 'admin' && (
          <div
            className="text-white text-[11px] sm:text-xs py-1.5 px-8 relative overflow-hidden"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            <div className="overflow-hidden">
              <div className="animate-marquee gap-12">
                <span className="font-bold tracking-wide px-6">{settings.announcementText}</span>
                <span aria-hidden="true" className="opacity-40">•</span>
                <span aria-hidden="true" className="font-bold tracking-wide px-6">{settings.announcementText}</span>
                <span aria-hidden="true" className="opacity-40">•</span>
                <span aria-hidden="true" className="font-bold tracking-wide px-6">{settings.announcementText}</span>
                <span aria-hidden="true" className="opacity-40">•</span>
                <span aria-hidden="true" className="font-bold tracking-wide px-6">{settings.announcementText}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAnnouncementHidden(true)}
              aria-label="ঘোষণা বন্ধ করুন"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-white/20 transition-colors"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <header className="bg-white/95 backdrop-blur-md border-b-2 border-[#0a0a0a]/10 transition-shadow">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 md:gap-6">
            {/* Zone 1: Always-visible 3-Line Side Menu Trigger + Bold Wordmark */}
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="সাইড মেনু খুলুন"
                aria-expanded={drawerOpen}
                className="p-2 rounded-lg border border-[#e5e5e5] bg-white text-[#0a0a0a] hover:border-[#0a0a0a] hover:bg-[#f4f4f5] active:scale-95 transition-all shrink-0"
              >
                <Menu className="w-5 h-5 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={() => go({ page: 'home' })}
                className="inline-flex items-center gap-2 shrink-0 group hover:opacity-85 transition-opacity"
              >
                <img
                  src={BRAND_LOGO_URL}
                  alt={settings.storeName}
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-black object-contain shrink-0 border border-[#0a0a0a]/15 shadow-xs transition-transform duration-200 group-hover:scale-105"
                />
                <span className="font-display text-lg sm:text-[22px] font-extrabold tracking-tight whitespace-nowrap text-[#0a0a0a]">
                  {settings.storeName}
                </span>
              </button>
            </div>

            {/* Zone 2: Clean Bold Desktop Nav Links */}
            <nav
              aria-label="প্রধান মেনু"
              className="hidden lg:flex items-center gap-5 text-[14px] font-bold text-[#404040]"
            >
              {navItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  data-active={item.active}
                  onClick={() => go(item.route)}
                  className={`nav-link-underline whitespace-nowrap shrink-0 py-1.5 transition-colors duration-150 ${
                    item.active
                      ? 'text-[#0a0a0a] font-extrabold'
                      : 'hover:text-[#0a0a0a]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: Crisp Black Cart CTA */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`কার্ট খুলুন, ${cartCount}টি পণ্য`}
                className="group inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-white rounded-lg transition-all duration-200 hover:opacity-90 active:scale-95 whitespace-nowrap shrink-0 shadow-sm"
                style={{ backgroundColor: 'var(--brand-primary)' }}
              >
                <ShoppingCart className="w-4 h-4 stroke-[2.4] transition-transform duration-200 group-hover:-rotate-6" />
                <span>কার্ট</span>
                <span
                  className={`font-mono tabular-nums bg-white text-[#0a0a0a] px-1.5 py-0.5 rounded text-[11px] font-extrabold leading-none ${
                    bump ? 'animate-badge-bump' : ''
                  }`}
                >
                  {cartCount}
                </span>
              </button>
            </div>
          </div>
        </header>
      </div>

      {/* 3-line Slide-Out Side Menu (Desktop & Mobile) */}
      <SideDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        settings={settings}
        route={route}
        onNavigate={onNavigate}
        onOpenInstallPopup={onOpenInstallPopup}
      />
    </>
  );
}
