import { useEffect, useState } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Calculator,
  CreditCard,
  FolderKanban,
  History,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  LayoutTemplate,
  Lock,
  Menu,
  MessageSquare,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Users,
} from 'lucide-react';
import type {
  AdminTab,
  Banner,
  Category,
  DiscountCoupon,
  DueCustomer,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreSettings,
  StoreSnapshot,
  Supplier,
  SupportChat,
} from '../../types';
import { auth } from '../../services/firebase';
import { loadLocalChats, subscribeSupportChats } from '../../services/storeService';
import { formatTaka, getExpiryInfo } from '../../utils/storeMath';
import { getAllDuesSummary } from '../../utils/duesMath';
import { AdminCalculator } from './AdminCalculator';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminDuesTab } from './AdminDuesTab';
import { AdminHomepageTab } from './AdminHomepageTab';
import {
  AdminBannersTab,
  AdminCategoriesTab,
  AdminDiscountsTab,
  AdminProductsTab,
} from './AdminCatalogTabs';
import {
  AdminChatsTab,
  AdminPaymentsTab,
  AdminSettingsTab,
  AdminSuppliersTab,
} from './AdminBusinessTabs';
import { AdminSideDrawer } from './AdminSideDrawer';
import { AdminQuickSearchModal } from './AdminQuickSearchModal';
import { ADMIN_ICON_192 } from '../../constants/brand';
import type { AppInstallMode } from '../PWAInstallModal';

interface AdminPanelProps {
  store: StoreSnapshot;
  activeTab: AdminTab;
  firebaseStatus: 'connected' | 'offline' | 'permission_denied' | 'checking';
  onTabChange: (tab: AdminTab) => void;
  onExit: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (id: string) => void;
  onSaveBanner: (banner: Banner) => void;
  onDeleteBanner: (id: string) => void;
  onSaveCategory: (category: Category) => void;
  onDeleteCategory: (id: string) => void;
  onSaveDiscount: (coupon: DiscountCoupon) => void;
  onDeleteDiscount: (id: string) => void;
  onSavePayment: (method: PaymentMethod) => void;
  onDeletePayment: (id: string) => void;
  onSaveSupplier: (supplier: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  onSaveDue: (due: DueCustomer) => void;
  onDeleteDue: (id: string) => void;
  onSaveSettings: (settings: StoreSettings) => void;
  onSeedFirebase: () => Promise<string>;
  onOpenInstallPopup?: (mode: AppInstallMode) => void;
}

const ADMIN_SESSION_KEY = 'abdullah_admin_unlocked_v1';

interface NavGroup {
  heading: string;
  items: { id: AdminTab; label: string; description: string; icon: typeof LayoutDashboard }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    heading: 'ম্যানেজমেন্ট',
    items: [
      { id: 'overview', label: 'ড্যাশবোর্ড', description: 'সারসংক্ষেপ ও সতর্কতা', icon: LayoutDashboard },
      { id: 'orders', label: 'অর্ডার সমূহ', description: 'কাস্টমার অর্ডার ও ম্যাপ', icon: ShoppingBag },
      { id: 'products', label: 'পণ্য ও মেয়াদ', description: 'দাম, ছাড়, স্টক ও মেয়াদ', icon: Package },
      { id: 'dues', label: 'বাকি হিসাব', description: 'কাস্টমার বাকি, জমা ও QR রসিদ', icon: BookOpen },
      { id: 'chats', label: 'লাইভ চ্যাট', description: 'গ্রাহকের বার্তা ও উত্তর', icon: MessageSquare },
    ],
  },
  {
    heading: 'ওয়েবসাইট ডিজাইন ও পেজ',
    items: [
      { id: 'homepage', label: 'হোমপেজ ও কনটেন্ট', description: 'রঙ, শিরোনাম ও লেখা এডিট', icon: LayoutTemplate },
      { id: 'banners', label: 'ব্যানার স্লাইডার', description: 'উপরের স্লাইডার ছবি ও লেখা', icon: ImageIcon },
      { id: 'categories', label: 'ক্যাটাগরি', description: 'ছবিসহ বিভাগ পরিচালনা', icon: FolderKanban },
      { id: 'discounts', label: 'ডিসকাউন্ট ও কুপন', description: 'অফার ও প্রোমো কোড', icon: Tag },
      { id: 'payments', label: 'পেমেন্ট / QR', description: 'Bangla QR, বিকাশ, নগদ, ব্যাংক', icon: CreditCard },
    ],
  },
  {
    heading: 'অফিস টুলস',
    items: [
      { id: 'suppliers', label: 'সাপ্লায়ার', description: 'নাম, ফোন ও বাকি হিসাব', icon: Users },
      { id: 'calculator', label: 'ক্যালকুলেটর', description: 'অ্যাডমিন হিসাব-নিকাশ', icon: Calculator },
      { id: 'settings', label: 'সেটিংস ও ক্লাউড', description: 'ফোন, ডেলিভারি ফি, পিন ও ডাটাবেস', icon: Settings },
    ],
  },
];

const FLAT_NAV = NAV_GROUPS.flatMap((g) => g.items);

export function AdminPanel({
  store,
  activeTab,
  firebaseStatus,
  onTabChange,
  onExit,
  onUpdateOrderStatus,
  onDeleteOrder,
  onSaveProduct,
  onDeleteProduct,
  onSaveBanner,
  onDeleteBanner,
  onSaveCategory,
  onDeleteCategory,
  onSaveDiscount,
  onDeleteDiscount,
  onSavePayment,
  onDeletePayment,
  onSaveSupplier,
  onDeleteSupplier,
  onSaveDue,
  onDeleteDue,
  onSaveSettings,
  onSeedFirebase,
  onOpenInstallPopup,
}: AdminPanelProps) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [chats, setChats] = useState<SupportChat[]>(() => loadLocalChats());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleLogout = () => {
    setUnlocked(false);
    setPinInput('');
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!unlocked) return;
    setChats(loadLocalChats());
    const unsub = subscribeSupportChats((remote) => {
      setChats(remote);
    });
    return () => unsub();
  }, [unlocked]);

  const handlePinUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = store.settings.adminPin || '1234';
    if (pinInput.trim() === expected) {
      setUnlocked(true);
      setAuthError('');
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      } catch {
        // ignore
      }
    } else {
      setAuthError('সঠিক পিন কোড দিন। (ডিফল্ট পিন: 1234)');
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setAuthError('');
      const provider = new GoogleAuthProvider();
      const res = await signInWithPopup(auth, provider);
      if (
        !store.settings.adminEmail ||
        res.user.email?.toLowerCase() === store.settings.adminEmail.toLowerCase()
      ) {
        setUnlocked(true);
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
        } catch {
          // ignore
        }
      } else {
        setAuthError('এই গুগল অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়।');
      }
    } catch {
      setAuthError('গুগল লগইন সম্ভব হয়নি। পিন কোড ব্যবহার করে প্রবেশ করুন।');
    }
  };

  if (!unlocked) {
    return (
      <main className="min-h-[calc(100vh-4rem)] flex items-center justify-center p-4 animate-page-enter">
        <div className="w-full max-w-md bg-white border border-[#e5e5e5] rounded-xl p-6 sm:p-8 shadow-sm space-y-5 animate-modal-pop">
          <div className="flex items-center gap-3.5">
            <img
              src={ADMIN_ICON_192}
              alt="আব্দুল্লাহ অ্যাডমিন"
              className="w-12 h-12 rounded-xl bg-black object-contain shrink-0 border border-[#0a0a0a]/15 shadow-sm"
            />
            <div>
              <h1 className="text-xl font-extrabold text-[#0a0a0a] flex items-center gap-1.5">
                <Lock className="w-4 h-4 shrink-0" />
                <span>অ্যাডমিন প্যানেল লগইন</span>
              </h1>
              <p className="text-xs font-semibold text-[#525252]">
                {store.settings.storeName} — শুধুমাত্র মালিকের জন্য
              </p>
            </div>
          </div>

          <form onSubmit={handlePinUnlock} className="space-y-3">
            <div>
              <label htmlFor="admin-pin" className="block text-sm font-semibold text-[#0a0a0a] mb-1">
                অ্যাডমিন পিন কোড
              </label>
              <input
                id="admin-pin"
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="পিন লিখুন (ডিফল্ট: 1234)"
                className="w-full px-3.5 py-2.5 text-sm border border-[#d4d4d8] rounded-lg font-mono focus:outline-none focus:border-[var(--brand-primary)]"
              />
            </div>
            {authError && (
              <p role="alert" className="text-xs font-medium text-[#b91c1c]">
                {authError}
              </p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 text-white text-sm font-semibold rounded-lg transition-transform active:scale-[0.99]"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              প্রবেশ করুন
            </button>
          </form>

          <div className="relative py-1">
            <div className="border-t border-[#e5e5e5]" />
            <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-white px-2 text-xs text-[#737373]">
              অথবা
            </span>
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 border border-[#d4d4d8] hover:border-[var(--brand-primary)] text-[#0a0a0a] text-sm font-semibold rounded-lg transition-colors"
          >
            Google দিয়ে অ্যাডমিন লগইন
          </button>

          <button
            type="button"
            onClick={onExit}
            className="w-full py-2 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#525252] hover:text-[#0a0a0a]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> দোকানে ফিরে যান
          </button>
        </div>
      </main>
    );
  }

  // Overview stats
  const pendingOrders = store.orders.filter((o) => o.status === 'pending').length;
  const totalSales = store.orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const expiringProducts = store.products.filter((p) => {
    const info = getExpiryInfo(p.expiryDate);
    return info.status === 'expired' || info.status === 'expiring_soon';
  });
  const unreadChats = chats.reduce((sum, c) => sum + (c.unreadAdmin || 0), 0);
  const duesSummary = getAllDuesSummary(store.dues ?? []);

  const currentNav = FLAT_NAV.find((n) => n.id === activeTab) ?? FLAT_NAV[0];

  const getBadge = (id: AdminTab) =>
    id === 'orders'
      ? pendingOrders
      : id === 'chats'
        ? unreadChats
        : id === 'dues'
          ? duesSummary.dueCustomerCount
          : 0;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 pb-28 flex-1 w-full">
      {/* Top Admin Header with 3-Line Menu Drawer Trigger & Logo */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="অ্যাডমিন ৩-লাইন মেনু খুলুন"
            aria-expanded={drawerOpen}
            className="p-2.5 rounded-xl border-2 border-[#0a0a0a] bg-white text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white active:scale-95 transition-all shrink-0 shadow-xs"
          >
            <Menu className="w-5 h-5 stroke-[2.5]" />
          </button>
          <img
            src={ADMIN_ICON_192}
            alt="Admin"
            className="w-10 h-10 rounded-xl bg-black object-contain shrink-0 hidden sm:block border border-[#0a0a0a]/15"
          />
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold text-[#525252] truncate">
              {store.settings.storeName} · অ্যাডমিন কন্ট্রোল প্যানেল
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#0a0a0a] leading-tight truncate">
              {currentNav.label}
            </h1>
            <p className="text-xs font-semibold text-[#525252] truncate">{currentNav.description}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#0a0a0a] bg-white border border-[#d4d4d8] rounded-xl hover:border-[#0a0a0a] transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">স্টোরফ্রন্ট দেখুন</span>
          <span className="sm:hidden">স্টোর</span>
        </button>
      </div>

      {/* Mobile Scrollable Tab Bar */}
      <div className="lg:hidden flex gap-1.5 overflow-x-auto no-scrollbar pb-2.5 mb-5 border-b border-[#e5e5e5]">
        {FLAT_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const count = getBadge(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors ${
                active ? 'text-white' : 'bg-white border border-[#e5e5e5] text-[#404040]'
              }`}
              style={active ? { backgroundColor: 'var(--brand-primary)' } : undefined}
            >
              <Icon className="w-3.5 h-3.5" />
              {item.label}
              {count > 0 && (
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-white/25 text-white' : 'bg-[#0a0a0a] text-white'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop Multi-Page Sidebar Layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        <aside className="hidden lg:block w-60 shrink-0 sticky top-20 bg-white border border-[#e5e5e5] rounded-xl p-3 space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className="space-y-1">
              <div className="px-2.5 pt-1 text-[11px] font-bold tracking-wide text-[#737373]">
                {group.heading}
              </div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                const count = getBadge(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTabChange(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-sm font-semibold transition-all ${
                      active
                        ? 'text-white shadow-xs'
                        : 'text-[#404040] hover:bg-[#f4f4f5] hover:text-[#0a0a0a]'
                    }`}
                    style={active ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                  >
                    <span className="inline-flex items-center gap-2 truncate">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {count > 0 && (
                      <span
                        className={`text-[11px] font-mono px-1.5 py-0.5 rounded-full shrink-0 ${
                          active ? 'bg-white/25 text-white' : 'bg-[#0a0a0a] text-white'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </aside>

        {/* Active Admin Page Content (animated on every page switch) */}
        <section key={activeTab} className="flex-1 min-w-0 w-full animate-page-enter">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white border border-[#e5e5e5] rounded-xl p-4 animate-card-rise">
                  <div className="text-xs text-[#525252]">মোট অর্ডার</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0a0a0a]">
                    {store.orders.length}
                  </div>
                  <div className="text-xs text-[#b45309] mt-0.5">অপেক্ষমাণ: {pendingOrders}</div>
                </div>
                <div
                  className="bg-white border border-[#e5e5e5] rounded-xl p-4 animate-card-rise"
                  style={{ animationDelay: '50ms' }}
                >
                  <div className="text-xs text-[#525252]">মোট বিক্রয়</div>
                  <div
                    className="mt-1 text-2xl font-bold font-mono tabular-nums"
                    style={{ color: 'var(--brand-primary)' }}
                  >
                    {formatTaka(totalSales)}
                  </div>
                  <div className="text-xs text-[#525252] mt-0.5">বাতিল অর্ডার বাদে</div>
                </div>
                <div
                  className="bg-white border border-[#e5e5e5] rounded-xl p-4 animate-card-rise"
                  style={{ animationDelay: '100ms' }}
                >
                  <div className="text-xs text-[#525252]">মোট পণ্য</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0a0a0a]">
                    {store.products.length}
                  </div>
                  <div className="text-xs text-[#525252] mt-0.5">
                    ক্যাটাগরি: {store.categories.length}
                  </div>
                </div>
                <div
                  className="bg-white border border-[#e5e5e5] rounded-xl p-4 animate-card-rise"
                  style={{ animationDelay: '150ms' }}
                >
                  <div className="text-xs text-[#525252]">সাপ্লায়ার</div>
                  <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#0a0a0a]">
                    {store.suppliers.length}
                  </div>
                  <div className="text-xs text-[#525252] mt-0.5">সংরক্ষিত নম্বর</div>
                </div>
              </div>

              {expiringProducts.length > 0 && (
                <section className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 font-bold text-[#92400e]">
                    <AlertTriangle className="w-5 h-5" />
                    মেয়াদ সতর্কতা ({expiringProducts.length}টি পণ্য)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {expiringProducts.map((p) => {
                      const exp = getExpiryInfo(p.expiryDate);
                      return (
                        <div
                          key={p.id}
                          className="bg-white border border-[#fde68a] rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="font-medium text-[#0a0a0a] truncate">{p.name}</span>
                          <span
                            className={`text-xs font-semibold whitespace-nowrap ${
                              exp.status === 'expired' ? 'text-[#b91c1c]' : 'text-[#b45309]'
                            }`}
                          >
                            {exp.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Quick Page Navigation Cards */}
              <div className="space-y-3">
                <h2 className="text-sm font-bold text-[#404040]">দ্রুত পেজ নেভিগেশন</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { tab: 'dues' as AdminTab, title: 'বাকি হিসাব ও QR রসিদ', sub: `বাকি: ${formatTaka(duesSummary.totalBalance)} (${duesSummary.dueCustomerCount} জন)`, icon: BookOpen },
                    { tab: 'orders' as AdminTab, title: 'অর্ডার ও ম্যাপ দেখুন', sub: `${pendingOrders}টি অপেক্ষমাণ`, icon: ShoppingBag },
                    { tab: 'products' as AdminTab, title: 'পণ্য ও মেয়াদ তালিকা', sub: `${store.products.length}টি পণ্য`, icon: Package },
                    { tab: 'homepage' as AdminTab, title: 'হোমপেজ ও কনটেন্ট এডিট', sub: 'রঙ, শিরোনাম ও সব লেখা', icon: LayoutTemplate },
                    { tab: 'banners' as AdminTab, title: 'ব্যানার স্লাইডার', sub: `${store.banners.length}টি ব্যানার`, icon: ImageIcon },
                    { tab: 'calculator' as AdminTab, title: 'ক্যালকুলেটর খুলুন', sub: 'দ্রুত হিসাব-নিকাশ', icon: Calculator },
                    { tab: 'suppliers' as AdminTab, title: 'সাপ্লায়ার নম্বর তালিকা', sub: `${store.suppliers.length}জন সংরক্ষিত`, icon: Users },
                  ].map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <button
                        key={card.tab}
                        type="button"
                        onClick={() => onTabChange(card.tab)}
                        style={{ animationDelay: `${idx * 40}ms` }}
                        className="animate-card-rise p-4 bg-white border border-[#e5e5e5] hover:border-[var(--brand-primary)] hover:-translate-y-0.5 rounded-xl text-left transition-all flex items-start gap-3"
                      >
                        <div
                          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: 'var(--brand-primary-soft)',
                            color: 'var(--brand-primary)',
                          }}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0a0a0a] leading-snug">
                            {card.title}
                          </div>
                          <div className="text-xs text-[#525252] mt-0.5">{card.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <AdminOrdersTab
              orders={store.orders}
              onUpdateStatus={onUpdateOrderStatus}
              onDeleteOrder={onDeleteOrder}
            />
          )}

          {activeTab === 'products' && (
            <AdminProductsTab
              products={store.products}
              categories={store.categories}
              suppliers={store.suppliers}
              onSave={onSaveProduct}
              onDelete={onDeleteProduct}
            />
          )}

          {activeTab === 'dues' && (
            <AdminDuesTab
              dues={store.dues ?? []}
              settings={store.settings}
              paymentMethods={store.paymentMethods}
              onSave={onSaveDue}
              onDelete={onDeleteDue}
            />
          )}

          {activeTab === 'homepage' && (
            <AdminHomepageTab settings={store.settings} onSave={onSaveSettings} />
          )}

          {activeTab === 'banners' && (
            <AdminBannersTab
              banners={store.banners}
              categories={store.categories}
              onSave={onSaveBanner}
              onDelete={onDeleteBanner}
            />
          )}

          {activeTab === 'categories' && (
            <AdminCategoriesTab
              categories={store.categories}
              onSave={onSaveCategory}
              onDelete={onDeleteCategory}
            />
          )}

          {activeTab === 'discounts' && (
            <AdminDiscountsTab
              discounts={store.discounts}
              onSave={onSaveDiscount}
              onDelete={onDeleteDiscount}
            />
          )}

          {activeTab === 'payments' && (
            <AdminPaymentsTab
              methods={store.paymentMethods}
              onSave={onSavePayment}
              onDelete={onDeletePayment}
            />
          )}

          {activeTab === 'suppliers' && (
            <AdminSuppliersTab
              suppliers={store.suppliers}
              onSave={onSaveSupplier}
              onDelete={onDeleteSupplier}
            />
          )}

          {activeTab === 'calculator' && <AdminCalculator />}

          {activeTab === 'chats' && (
            <AdminChatsTab
              chats={chats}
              storeName={store.settings.storeName}
              onChatsChange={setChats}
            />
          )}

          {activeTab === 'settings' && (
            <AdminSettingsTab
              settings={store.settings}
              firebaseStatus={firebaseStatus}
              onSave={onSaveSettings}
              onSeedFirebase={onSeedFirebase}
              onOpenInstallPopup={onOpenInstallPopup}
            />
          )}
        </section>
      </div>

      {/* Admin Bottom Navigation Dock (Home / Search / History / Products / Menu) */}
      <nav
        aria-label="অ্যাডমিন বটম নেভিগেশন"
        className="fixed bottom-0 inset-x-0 z-40 no-print pointer-events-none flex justify-center sm:bottom-3 px-0 sm:px-4"
      >
        <div className="pointer-events-auto w-full sm:w-auto sm:min-w-[420px] bg-[#0a0a0a]/95 backdrop-blur-md text-white border-t border-white/15 sm:border sm:border-white/20 sm:rounded-2xl shadow-2xl px-2 py-1.5 grid grid-cols-5 gap-1">
          {[
            {
              key: 'home',
              label: 'হোম',
              icon: Home,
              active: activeTab === 'overview',
              badge: 0,
              onClick: () => onTabChange('overview'),
            },
            {
              key: 'search',
              label: 'খুঁজুন',
              icon: Search,
              active: searchOpen,
              badge: 0,
              onClick: () => setSearchOpen(true),
            },
            {
              key: 'history',
              label: 'হিস্টরি',
              icon: History,
              active: activeTab === 'orders',
              badge: pendingOrders,
              onClick: () => onTabChange('orders'),
            },
            {
              key: 'products',
              label: 'পণ্য',
              icon: Package,
              active: activeTab === 'products',
              badge: 0,
              onClick: () => onTabChange('products'),
            },
            {
              key: 'menu',
              label: 'মেনু',
              icon: Menu,
              active: drawerOpen,
              badge: unreadChats,
              onClick: () => setDrawerOpen(true),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                onClick={item.onClick}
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

      {/* Admin 3-Line Slide-Out Drawer */}
      <AdminSideDrawer
        open={drawerOpen}
        storeName={store.settings.storeName}
        activeTab={activeTab}
        groups={NAV_GROUPS}
        getBadge={getBadge}
        onClose={() => setDrawerOpen(false)}
        onSelectTab={onTabChange}
        onExit={onExit}
        onLogout={handleLogout}
        onOpenInstallPopup={onOpenInstallPopup ? () => onOpenInstallPopup('admin') : undefined}
      />

      {/* Admin Quick Search Modal */}
      <AdminQuickSearchModal
        open={searchOpen}
        store={store}
        onClose={() => setSearchOpen(false)}
        onSelectTab={onTabChange}
      />
    </main>
  );
}
