import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Share, ShieldCheck, Smartphone, X } from 'lucide-react';
import { ADMIN_ICON_192, BRAND_LOGO_URL, STORE_ICON_192 } from '../constants/brand';
import { usePWAInstall } from '../hooks/usePWAInstall';

export type AppInstallMode = 'store' | 'admin';

interface PWAInstallPopupProps {
  mode: AppInstallMode;
  open: boolean;
  onClose: () => void;
}

export function PWAInstallPopup({ mode, open, onClose }: PWAInstallPopupProps) {
  const { canPromptInstall, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [installedNow, setInstalledNow] = useState(false);

  useEffect(() => {
    if (!open) {
      setShowGuide(false);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open || isInstalled) return null;

  const isAdmin = mode === 'admin';
  const title = isAdmin ? 'আব্দুল্লাহ অ্যাডমিন অ্যাপ' : 'আব্দুল্লাহ স্টোর অ্যাপ';
  const subtitle = isAdmin
    ? 'আপনার ফোনে আলাদা অ্যাডমিন অ্যাপ ইনস্টল করে দ্রুত অর্ডার, পণ্য ও হিসাব পরিচালনা করুন।'
    : 'ফোনের হোম স্ক্রিনে অ্যাপ ইনস্টল করুন — এক ট্যাপেই দ্রুত অর্ডার ও অফার দেখুন।';
  const iconSrc = isAdmin ? ADMIN_ICON_192 : STORE_ICON_192;

  const handleDownloadClick = async () => {
    if (canPromptInstall) {
      setInstalling(true);
      const outcome = await install();
      setInstalling(false);
      if (outcome === 'accepted') {
        setInstalledNow(true);
        window.setTimeout(() => onClose(), 1200);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-popup-title"
    >
      <div
        className="fixed inset-0 bg-black/65 backdrop-blur-[3px] animate-fade-in"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-sm bg-white border-2 border-[#0a0a0a] rounded-2xl overflow-hidden shadow-2xl animate-modal-pop">
        {/* Top black header strip with Abdullah Store logo */}
        <div className="bg-[#0a0a0a] text-white px-5 pt-6 pb-5 text-center relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="পপআপ বন্ধ করুন"
            className="absolute right-3 top-3 p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="mx-auto w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/20 bg-black shadow-lg flex items-center justify-center animate-logo-float">
            <img
              src={isAdmin ? iconSrc : BRAND_LOGO_URL}
              alt={title}
              className="w-full h-full object-contain"
            />
          </div>

          <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold tracking-wide text-white">
            {isAdmin ? (
              <>
                <ShieldCheck className="w-3 h-3" /> ADMIN APP
              </>
            ) : (
              <>
                <Smartphone className="w-3 h-3" /> MOBILE APP
              </>
            )}
          </div>

          <h2 id="pwa-popup-title" className="font-display text-xl font-extrabold text-white mt-2">
            {title}
          </h2>
          <p className="text-xs font-semibold text-white/75 mt-1 leading-relaxed">
            {subtitle}
          </p>
        </div>

        <div className="p-5 space-y-3 bg-white">
          {installedNow ? (
            <div className="py-4 text-center space-y-2 animate-fade-in">
              <CheckCircle2 className="w-10 h-10 text-[#0a0a0a] mx-auto" />
              <div className="font-extrabold text-sm text-[#0a0a0a]">
                অ্যাপ সফলভাবে ইনস্টল হয়েছে!
              </div>
            </div>
          ) : showGuide ? (
            <div className="space-y-3 animate-fade-in">
              <div className="bg-[#fafafa] border border-[#e5e5e5] rounded-xl p-3.5 text-xs font-bold text-[#171717] space-y-2">
                <div className="font-extrabold text-[#0a0a0a] flex items-center gap-1.5">
                  <Share className="w-4 h-4 shrink-0" />
                  {isIOS ? 'iPhone / iPad-এ ইনস্টল করুন:' : 'ব্রাউজার থেকে ইনস্টল করুন:'}
                </div>
                {isIOS ? (
                  <ol className="list-decimal list-inside space-y-1 text-[#404040] leading-relaxed">
                    <li>Safari-এর নিচের <strong>Share (শেয়ার)</strong> আইকনে ট্যাপ করুন।</li>
                    <li><strong>“Add to Home Screen”</strong> বেছে নিন।</li>
                    <li>উপরের ডানদিকে <strong>“Add”</strong> বাটনে চাপ দিন।</li>
                  </ol>
                ) : (
                  <ol className="list-decimal list-inside space-y-1 text-[#404040] leading-relaxed">
                    <li>ব্রাউজারের উপরের ডানদিকের <strong>⋮ (মেনু)</strong> বাটনে চাপ দিন।</li>
                    <li><strong>“Install app”</strong> অথবা <strong>“Add to Home screen”</strong> সিলেক্ট করুন।</li>
                    <li>কনফার্ম করলেই ফোনে অ্যাপ আইকন চলে আসবে।</li>
                  </ol>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-xl active:scale-[0.98] transition-all"
              >
                বুঝেছি, বন্ধ করুন
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-[#262626]">
                <div className="rounded-lg border border-[#e5e5e5] bg-[#fafafa] py-2 px-1">
                  দ্রুত ওপেন
                </div>
                <div className="rounded-lg border border-[#e5e5e5] bg-[#fafafa] py-2 px-1">
                  অফলাইন সাপোর্ট
                </div>
                <div className="rounded-lg border border-[#e5e5e5] bg-[#fafafa] py-2 px-1">
                  {isAdmin ? 'আলাদা অ্যাডমিন' : 'হোম স্ক্রিন অ্যাপ'}
                </div>
              </div>

              <button
                type="button"
                onClick={handleDownloadClick}
                disabled={installing}
                className="w-full py-3 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-xl inline-flex items-center justify-center gap-2 shadow-md active:scale-[0.98] transition-all animate-install-pulse disabled:opacity-60"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>{installing ? 'প্রস্তুত হচ্ছে...' : 'অ্যাপ ডাউনলোড করুন'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 bg-white hover:bg-[#f4f4f5] border border-[#d4d4d8] text-[#0a0a0a] text-xs font-extrabold rounded-xl transition-colors"
              >
                পরে করব (বন্ধ করুন)
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface PWAInstallButtonProps {
  mode: AppInstallMode;
  onTrigger?: () => void;
  className?: string;
}

export function PWAInstallButton({ mode, onTrigger, className = '' }: PWAInstallButtonProps) {
  const { isInstalled } = usePWAInstall();
  const isAdmin = mode === 'admin';

  if (isInstalled) {
    return (
      <div
        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border border-[#e5e5e5] bg-[#fafafa] text-xs font-bold text-[#0a0a0a] ${className}`}
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>{isAdmin ? 'অ্যাডমিন অ্যাপ ইনস্টল করা আছে' : 'স্টোর অ্যাপ ইনস্টল করা আছে'}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={onTrigger}
      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-[#0a0a0a] hover:bg-[#262626] text-white text-xs font-extrabold transition-all active:scale-[0.98] shadow-sm ${className}`}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        <img
          src={isAdmin ? ADMIN_ICON_192 : STORE_ICON_192}
          alt=""
          className="w-7 h-7 rounded-lg bg-black object-contain shrink-0 border border-white/15"
        />
        <span className="truncate">
          {isAdmin ? 'অ্যাডমিন অ্যাপ ডাউনলোড করুন' : 'স্টোর অ্যাপ ডাউনলোড করুন'}
        </span>
      </span>
      <Download className="w-4 h-4 shrink-0" />
    </button>
  );
}
