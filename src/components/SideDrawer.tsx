import { useEffect } from 'react';
import {
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  Headphones,
  Home,
  LayoutGrid,
  Mail,
  MapPin,
  PackageSearch,
  Phone,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import type { AppRoute, SocialLink, StoreSettings } from '../types';
import { BRAND_LOGO_URL } from '../constants/brand';
import { PWAInstallButton } from './PWAInstallModal';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: StoreSettings;
  route: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenInstallPopup?: () => void;
}

const PLATFORM_LABELS: Record<SocialLink['platform'], string> = {
  facebook: 'FB',
  whatsapp: 'WA',
  instagram: 'IG',
  youtube: 'YT',
  tiktok: 'TT',
  website: 'WEB',
  other: 'LINK',
};

function SocialBadge({ platform }: { platform: SocialLink['platform'] }) {
  return (
    <span className="w-8 h-8 rounded-lg bg-[#0a0a0a] text-white font-mono text-[10px] font-extrabold flex items-center justify-center shrink-0">
      {PLATFORM_LABELS[platform] ?? 'WEB'}
    </span>
  );
}

export function SideDrawer({
  open,
  onClose,
  settings,
  route,
  onNavigate,
  onOpenInstallPopup,
}: SideDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  const go = (next: AppRoute) => {
    onClose();
    onNavigate(next);
  };

  const navItems: { label: string; route: AppRoute; active: boolean; icon: typeof Home }[] = [
    { label: 'হোম পেজ', route: { page: 'home' }, active: route.page === 'home', icon: Home },
    { label: 'সকল ক্যাটাগরি', route: { page: 'categories' }, active: route.page === 'categories', icon: LayoutGrid },
    {
      label: 'সকল পণ্যসমূহ',
      route: { page: 'products' },
      active: route.page === 'products' || route.page === 'product',
      icon: ShoppingBag,
    },
    { label: 'অফার ও ছাড়', route: { page: 'offers' }, active: route.page === 'offers', icon: Tag },
    {
      label: 'অর্ডার ট্র্যাক করুন',
      route: { page: 'track' },
      active: route.page === 'track' || route.page === 'pay',
      icon: PackageSearch,
    },
    { label: 'সরাসরি সাপোর্ট', route: { page: 'support' }, active: route.page === 'support', icon: Headphones },
  ];

  const socialLinks = (settings.socialLinks ?? []).filter((s) => s.url?.trim() && s.label?.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex no-print"
      role="dialog"
      aria-modal="true"
      aria-label="সাইড মেনু"
    >
      {/* Dim backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />

      {/* Left slide-in drawer */}
      <aside className="relative z-10 w-[86vw] max-w-[340px] h-full bg-white border-r-2 border-[#0a0a0a] shadow-2xl flex flex-col animate-slide-in-left">
        {/* Drawer header */}
        <div className="px-5 py-4 bg-[#0a0a0a] text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt={settings.storeName}
              className="w-11 h-11 rounded-xl bg-black object-contain shrink-0 border border-white/20"
            />
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => go({ page: 'home' })}
                className="font-display text-xl font-extrabold tracking-tight text-white block text-left leading-tight"
              >
                {settings.storeName}
              </button>
              <p className="text-[11px] font-bold text-[#d4d4d4] mt-0.5 leading-snug">
                {settings.tagline}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="মেনু বন্ধ করুন"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* App Download Button */}
          {onOpenInstallPopup && (
            <PWAInstallButton
              mode="store"
              onTrigger={() => {
                onClose();
                onOpenInstallPopup();
              }}
            />
          )}

          {/* Admin editable welcome note */}
          {settings.drawerNote && (
            <div className="bg-[#f5f5f5] border border-[#0a0a0a]/15 rounded-xl p-3.5 text-xs font-bold text-[#0a0a0a] leading-relaxed">
              {settings.drawerNote}
            </div>
          )}

          {/* Navigation menu */}
          <nav aria-label="সাইড ন্যাভিগেশন" className="space-y-1">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#525252] px-2 mb-1.5">
              দ্রুত নেভিগেশন
            </div>
            {navItems.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => go(item.route)}
                  style={{ animationDelay: `${idx * 25}ms` }}
                  className={`animate-card-rise w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl text-sm font-extrabold transition-all active:scale-[0.98] ${
                    item.active
                      ? 'bg-[#0a0a0a] text-white shadow-sm'
                      : 'text-[#0a0a0a] hover:bg-[#f4f4f5]'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  <ChevronRight className={`w-4 h-4 shrink-0 ${item.active ? 'text-white/70' : 'text-[#a3a3a3]'}`} />
                </button>
              );
            })}
          </nav>

          {/* Store Contact Info */}
          <div className="border-t border-[#e5e5e5] pt-4 space-y-2.5">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#525252] px-1">
              দোকানের তথ্য ও যোগাযোগ
            </div>
            <div className="space-y-2 text-xs font-bold text-[#171717]">
              <a
                href={`tel:${settings.phone}`}
                className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] transition-colors"
              >
                <Phone className="w-4 h-4 shrink-0 text-[#0a0a0a]" />
                <span className="font-mono text-sm font-extrabold">{settings.phone}</span>
              </a>
              {settings.email && (
                <a
                  href={`mailto:${settings.email}`}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] transition-colors"
                >
                  <Mail className="w-4 h-4 shrink-0 text-[#0a0a0a]" />
                  <span className="truncate font-bold">{settings.email}</span>
                </a>
              )}
              <div className="flex items-start gap-2.5 px-2 py-1 text-[#262626]">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#0a0a0a]" />
                <span className="leading-snug">{settings.address}</span>
              </div>
              <div className="flex items-center gap-2.5 px-2 py-1 text-[#262626]">
                <Clock className="w-4 h-4 shrink-0 text-[#0a0a0a]" />
                <span>{settings.openingHours}</span>
              </div>
            </div>
          </div>

          {/* Admin-Editable Social Media Links */}
          {socialLinks.length > 0 && (
            <div className="border-t border-[#e5e5e5] pt-4 space-y-2.5">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#525252] px-1">
                সোশ্যাল মিডিয়া ও লিংকসমূহ
              </div>
              <div className="grid grid-cols-1 gap-2">
                {socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-[#e5e5e5] bg-white hover:border-[#0a0a0a] hover:bg-[#fafafa] transition-all"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <SocialBadge platform={link.platform} />
                      <span className="text-sm font-extrabold text-[#0a0a0a] truncate">
                        {link.label}
                      </span>
                    </span>
                    <ExternalLink className="w-4 h-4 text-[#737373] group-hover:text-[#0a0a0a] shrink-0 transition-colors" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {socialLinks.length === 0 && (
            <div className="border-t border-[#e5e5e5] pt-4 text-xs font-bold text-[#525252] flex items-center gap-2 px-1">
              <Globe className="w-4 h-4" />
              এই মুহূর্তে কোনো সোশ্যাল মিডিয়া লিংক যুক্ত নেই।
            </div>
          )}
        </div>

        {/* Footer note */}
        <div className="px-4 py-3 border-t border-[#e5e5e5] bg-[#fafafa] text-[11px] font-bold text-[#262626] flex items-center justify-between">
          <span>ডেলিভারি: {settings.deliveryRadiusKm} কিমি এলাকা</span>
          <span className="font-mono font-extrabold text-[#0a0a0a]">৳{settings.deliveryFee}</span>
        </div>
      </aside>
    </div>
  );
}
