import { useEffect } from 'react';
import { ArrowLeft, ChevronRight, LogOut, X } from 'lucide-react';
import type { AdminTab } from '../../types';
import { ADMIN_ICON_192 } from '../../constants/brand';
import { PWAInstallButton } from '../PWAInstallModal';
import type { LucideIcon } from 'lucide-react';

export interface AdminNavGroup {
  heading: string;
  items: { id: AdminTab; label: string; description: string; icon: LucideIcon }[];
}

interface AdminSideDrawerProps {
  open: boolean;
  storeName: string;
  activeTab: AdminTab;
  groups: AdminNavGroup[];
  getBadge: (id: AdminTab) => number;
  onClose: () => void;
  onSelectTab: (tab: AdminTab) => void;
  onExit: () => void;
  onLogout: () => void;
  onOpenInstallPopup?: () => void;
}

export function AdminSideDrawer({
  open,
  storeName,
  activeTab,
  groups,
  getBadge,
  onClose,
  onSelectTab,
  onExit,
  onLogout,
  onOpenInstallPopup,
}: AdminSideDrawerProps) {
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

  const go = (tab: AdminTab) => {
    onClose();
    onSelectTab(tab);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex no-print"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাডমিন সাইড মেনু"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />

      <aside className="relative z-10 w-[86vw] max-w-[330px] h-full bg-white border-r-2 border-[#0a0a0a] shadow-2xl flex flex-col animate-slide-in-left">
        {/* Drawer Header */}
        <div className="px-4 py-4 bg-[#0a0a0a] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={ADMIN_ICON_192}
              alt="Admin"
              className="w-11 h-11 rounded-xl bg-black object-contain shrink-0 border border-white/20"
            />
            <div className="min-w-0">
              <div className="font-display text-lg font-extrabold leading-tight truncate">
                {storeName}
              </div>
              <div className="text-[11px] font-bold text-[#f5b700] tracking-wide">
                ADMIN CONTROL PANEL
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="অ্যাডমিন মেনু বন্ধ করুন"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Admin Navigation Groups */}
        <div className="flex-1 overflow-y-auto px-3.5 py-4 space-y-5">
          {onOpenInstallPopup && (
            <PWAInstallButton
              mode="admin"
              onTrigger={() => {
                onClose();
                onOpenInstallPopup();
              }}
            />
          )}

          {groups.map((group) => (
            <div key={group.heading} className="space-y-1">
              <div className="px-2 text-[11px] font-extrabold uppercase tracking-wider text-[#525252]">
                {group.heading}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const badge = getBadge(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-extrabold transition-all active:scale-[0.98] ${
                      active
                        ? 'bg-[#0a0a0a] text-white shadow-sm'
                        : 'text-[#0a0a0a] hover:bg-[#f4f4f5]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="flex items-center gap-1.5 shrink-0">
                      {badge > 0 && (
                        <span
                          className={`text-[10px] font-mono font-extrabold px-1.5 py-0.5 rounded-full ${
                            active ? 'bg-white text-[#0a0a0a]' : 'bg-[#0a0a0a] text-white'
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                      <ChevronRight
                        className={`w-4 h-4 ${active ? 'text-white/70' : 'text-[#a3a3a3]'}`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer actions */}
        <div className="p-3.5 border-t border-[#e5e5e5] bg-[#fafafa] grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onExit();
            }}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-[#d4d4d8] bg-white hover:border-[#0a0a0a] text-xs font-extrabold text-[#0a0a0a]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> স্টোরফ্রন্ট
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onLogout();
            }}
            className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#0a0a0a] hover:bg-[#262626] text-xs font-extrabold text-white"
          >
            <LogOut className="w-3.5 h-3.5" /> লগআউট
          </button>
        </div>
      </aside>
    </div>
  );
}
