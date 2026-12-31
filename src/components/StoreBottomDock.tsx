import { History, Home, Menu, Package, ShoppingCart } from 'lucide-react';
import type { AppRoute } from '../types';

interface StoreBottomDockProps {
  route: AppRoute;
  cartCount: number;
  menuOpen: boolean;
  cartOpen: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenCart: () => void;
  onOpenMenu: () => void;
}

export function StoreBottomDock({
  route,
  cartCount,
  menuOpen,
  cartOpen,
  onNavigate,
  onOpenCart,
  onOpenMenu,
}: StoreBottomDockProps) {
  const items = [
    {
      key: 'home',
      label: 'হোম',
      icon: Home,
      active: !menuOpen && !cartOpen && route.page === 'home',
      badge: 0,
      onClick: () => onNavigate({ page: 'home' }),
    },
    {
      key: 'products',
      label: 'পণ্য',
      icon: Package,
      active:
        !menuOpen &&
        !cartOpen &&
        (route.page === 'products' || route.page === 'product' || route.page === 'categories'),
      badge: 0,
      onClick: () => onNavigate({ page: 'products' }),
    },
    {
      key: 'history',
      label: 'হিস্টরি',
      icon: History,
      active: !menuOpen && !cartOpen && (route.page === 'track' || route.page === 'pay'),
      badge: 0,
      onClick: () => onNavigate({ page: 'track' }),
    },
    {
      key: 'cart',
      label: 'কার্ট',
      icon: ShoppingCart,
      active: cartOpen,
      badge: cartCount,
      onClick: onOpenCart,
    },
    {
      key: 'menu',
      label: 'মেনু',
      icon: Menu,
      active: menuOpen,
      badge: 0,
      onClick: onOpenMenu,
    },
  ];

  return (
    <nav
      aria-label="প্রধান বটম নেভিগেশন"
      className="fixed bottom-0 inset-x-0 z-40 no-print pointer-events-none flex justify-center sm:bottom-3 px-0 sm:px-4"
    >
      <div className="pointer-events-auto w-full sm:w-auto sm:min-w-[420px] bg-[#0a0a0a]/95 backdrop-blur-md text-white border-t border-white/15 sm:border sm:border-white/20 sm:rounded-2xl shadow-2xl px-2 py-1.5 grid grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 rounded-xl transition-all active:scale-90 ${
                item.active
                  ? 'bg-white text-[#0a0a0a] shadow-sm animate-dock-pop'
                  : 'text-white/75 hover:text-white hover:bg-white/10'
              }`}
            >
              <Icon className="w-[18px] h-[18px] stroke-[2.3]" />
              <span className="text-[10px] font-extrabold leading-none">{item.label}</span>
              {item.badge > 0 && (
                <span
                  className={`absolute top-1 right-2 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-mono font-extrabold flex items-center justify-center leading-none ${
                    item.active ? 'bg-[#0a0a0a] text-white' : 'bg-[#f5b700] text-[#0a0a0a]'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
