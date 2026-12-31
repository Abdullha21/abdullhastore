import { useEffect } from 'react';
import { ArrowRight, Megaphone, X } from 'lucide-react';
import type { AppRoute, StoreSettings } from '../types';
import { BRAND_LOGO_URL } from '../constants/brand';
import { SmartImage } from './SmartImage';

interface NoticePopupModalProps {
  settings: StoreSettings;
  open: boolean;
  onClose: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function NoticePopupModal({ settings, open, onClose, onNavigate }: NoticePopupModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || !settings.noticeEnabled) return null;
  const title = settings.noticeTitle?.trim();
  const message = settings.noticeMessage?.trim();
  if (!title && !message) return null;

  const target = settings.noticeButtonRoute ?? 'none';
  const hasCta = target !== 'none' && Boolean(settings.noticeButtonText?.trim());

  const handleCta = () => {
    onClose();
    if (target === 'products') onNavigate({ page: 'products' });
    else if (target === 'offers') onNavigate({ page: 'offers' });
    else if (target === 'track') onNavigate({ page: 'track' });
    else if (target === 'support') onNavigate({ page: 'support' });
  };

  return (
    <div
      className="fixed inset-0 z-[68] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="notice-popup-title"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md bg-white border-2 border-[#0a0a0a] rounded-2xl overflow-hidden shadow-2xl animate-modal-pop">
        {/* Notice Header */}
        <div className="bg-[#0a0a0a] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt={settings.storeName}
              className="w-8 h-8 rounded-lg bg-black object-contain shrink-0 border border-white/15"
            />
            <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide truncate">
              <Megaphone className="w-3.5 h-3.5 shrink-0" />
              <span>গুরুত্বপূর্ণ নোটিশ</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="নোটিশ বন্ধ করুন"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Optional Banner Image */}
        {settings.noticeImageUrl?.trim() && (
          <div className="w-full h-44 bg-[#f4f4f5] overflow-hidden border-b border-[#e5e5e5]">
            <SmartImage
              src={settings.noticeImageUrl}
              alt={title || 'নোটিশ'}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Notice Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="space-y-1.5">
            {title && (
              <h2
                id="notice-popup-title"
                className="font-display text-xl font-extrabold text-[#0a0a0a] leading-snug"
              >
                {title}
              </h2>
            )}
            {message && (
              <p className="text-sm font-semibold text-[#262626] leading-relaxed whitespace-pre-line">
                {message}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            {hasCta && (
              <button
                type="button"
                onClick={handleCta}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-xl transition-all active:scale-[0.98]"
              >
                <span>{settings.noticeButtonText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`${
                hasCta ? 'sm:w-auto' : 'w-full'
              } py-2.5 px-5 bg-white hover:bg-[#f4f4f5] border border-[#d4d4d8] text-[#0a0a0a] text-sm font-extrabold rounded-xl transition-colors`}
            >
              বন্ধ করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
