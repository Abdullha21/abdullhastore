/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Phone } from 'lucide-react';
import type {
  AdminTab,
  AppRoute,
  Banner,
  CartItem,
  Category,
  DiscountCoupon,
  DueCustomer,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  StoreSettings,
  StoreSnapshot,
  Supplier,
} from './types';
import { analyticsPromise, testFirestoreConnection } from './services/firebase';
import {
  fetchAdminCollections,
  fetchPublicStoreData,
  loadInitialSnapshot,
  safeDeleteDoc,
  safeUpsertDoc,
  saveSettingsToCloud,
  saveSnapshotLocal,
  seedDatabaseExplicit,
} from './services/storeService';
import { isSafePhoneUrl } from './utils/storeMath';
import { buildHashRoute, parseHashRoute } from './utils/router';
import { DEFAULT_SETTINGS } from './data/seedData';
import { Header } from './components/Header';
import { CartDrawer } from './components/CartDrawer';
import { CartToast } from './components/CartToast';
import { LiveSupportWidget } from './components/LiveSupportWidget';
import { StoreBottomDock } from './components/StoreBottomDock';
import { AdminPanel } from './components/admin/AdminPanel';
import { HomePage } from './pages/HomePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ProductsPage } from './pages/ProductsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { OffersPage } from './pages/OffersPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderTrackingPage } from './pages/OrderTrackingPage';
import { SupportPage } from './pages/SupportPage';
import {
  ADMIN_APPLE_ICON,
  ADMIN_ICON_192,
  ADMIN_MANIFEST_URL,
  BRAND_LOGO_URL,
  STORE_APPLE_ICON,
  STORE_ICON_192,
  STORE_MANIFEST_URL,
} from './constants/brand';
import { SplashLoader } from './components/SplashLoader';
import { RouteProgressBar } from './components/RouteProgressBar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallPopup, type AppInstallMode } from './components/PWAInstallModal';
import { NoticePopupModal } from './components/NoticePopupModal';

const CART_KEY = 'abdullah_cart_v1';
const PWA_DISMISS_STORE_KEY = 'abdullah_pwa_dismiss_store_v1';
const PWA_DISMISS_ADMIN_KEY = 'abdullah_pwa_dismiss_admin_v1';
const NOTICE_DISMISS_KEY = 'abdullah_notice_dismissed_ver_v1';

function loadInitialCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function normalizeThemeColor(color?: string): string {
  // Automatically migrate the legacy green default (#0f7a4a) to monochrome obsidian black
  if (!color || color.toLowerCase() === '#0f7a4a' || !/^#[0-9a-fA-F]{6}$/.test(color)) {
    return '#0a0a0a';
  }
  return color;
}

function darkenHex(hex: string, factor = 0.82): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return '#262626';
  if (hex.toLowerCase() === '#0a0a0a') return '#262626';
  const r = Math.max(0, Math.round(parseInt(hex.slice(1, 3), 16) * factor));
  const g = Math.max(0, Math.round(parseInt(hex.slice(3, 5), 16) * factor));
  const b = Math.max(0, Math.round(parseInt(hex.slice(5, 7), 16) * factor));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function hexToSoftTint(hex: string): string {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex) || hex.toLowerCase() === '#0a0a0a') return '#f4f4f5';
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, 0.08)`;
}

function getInitialRoute(): AppRoute {
  const params = new URLSearchParams(window.location.search);
  const payId = params.get('pay');
  if (payId) {
    return { page: 'pay', orderId: payId };
  }
  return parseHashRoute(window.location.hash);
}

export default function App() {
  const [store, setStore] = useState<StoreSnapshot>(() => {
    const loaded = loadInitialSnapshot();
    return {
      ...loaded,
      settings: {
        ...DEFAULT_SETTINGS,
        ...loaded.settings,
        brandColor: normalizeThemeColor(loaded.settings.brandColor),
        trustFeatures:
          loaded.settings.trustFeatures && loaded.settings.trustFeatures.length > 0
            ? loaded.settings.trustFeatures
            : DEFAULT_SETTINGS.trustFeatures,
        socialLinks:
          loaded.settings.socialLinks && loaded.settings.socialLinks.length > 0
            ? loaded.settings.socialLinks
            : DEFAULT_SETTINGS.socialLinks,
      },
    };
  });
  const [firebaseStatus, setFirebaseStatus] = useState<
    'connected' | 'offline' | 'permission_denied' | 'checking'
  >('checking');

  const [route, setRoute] = useState<AppRoute>(() => getInitialRoute());
  const [cart, setCart] = useState<CartItem[]>(() => loadInitialCart());
  const [appliedCoupon, setAppliedCoupon] = useState<DiscountCoupon | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [splashDone, setSplashDone] = useState(false);
  const [installPopupMode, setInstallPopupMode] = useState<AppInstallMode | null>(null);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [pwaDismissTick, setPwaDismissTick] = useState(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2600);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    const hash = buildHashRoute(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Listen to browser hash changes (Back/Forward + direct links)
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    const params = new URLSearchParams(window.location.search);
    const payId = params.get('pay');
    if (payId) {
      window.history.replaceState({}, '', `${window.location.pathname}#/pay/${encodeURIComponent(payId)}`);
    }
    return () => {
      window.removeEventListener('hashchange', onHashChange);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Dynamically apply admin-controlled brand color CSS variables
  useEffect(() => {
    const primary = normalizeThemeColor(store.settings.brandColor);
    const root = document.documentElement.style;
    root.setProperty('--brand-primary', primary);
    root.setProperty('--brand-primary-hover', darkenHex(primary, 0.8));
    root.setProperty('--brand-primary-soft', hexToSoftTint(primary));
  }, [store.settings.brandColor]);

  // Dynamically switch PWA manifest, icon, and title between Storefront App & Admin App
  const isAdminRoute = route.page === 'admin';
  useEffect(() => {
    const manifestEl = document.getElementById('app-manifest') as HTMLLinkElement | null;
    const faviconEl = document.getElementById('app-favicon') as HTMLLinkElement | null;
    const appleIconEl = document.getElementById('app-apple-icon') as HTMLLinkElement | null;
    const appleTitleEl = document.getElementById('app-apple-title') as HTMLMetaElement | null;

    if (manifestEl) manifestEl.href = isAdminRoute ? ADMIN_MANIFEST_URL : STORE_MANIFEST_URL;
    if (faviconEl) faviconEl.href = isAdminRoute ? ADMIN_ICON_192 : STORE_ICON_192;
    if (appleIconEl) appleIconEl.href = isAdminRoute ? ADMIN_APPLE_ICON : STORE_APPLE_ICON;
    if (appleTitleEl) {
      appleTitleEl.content = isAdminRoute
        ? 'Abdullah Admin'
        : store.settings.storeNameEn || 'Abdullah Store';
    }
    document.title = isAdminRoute
      ? `অ্যাডমিন — ${store.settings.storeName}`
      : `${store.settings.storeName} — ${store.settings.storeNameEn} | অনলাইন মুদি দোকান`;
  }, [isAdminRoute, store.settings.storeName, store.settings.storeNameEn]);

  // Auto-open PWA Download Popup on entering Storefront or Admin (unless installed or dismissed this session)
  useEffect(() => {
    if (!splashDone) return;
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const mode: AppInstallMode = isAdminRoute ? 'admin' : 'store';
    const key = mode === 'admin' ? PWA_DISMISS_ADMIN_KEY : PWA_DISMISS_STORE_KEY;
    let dismissed = false;
    try {
      dismissed = sessionStorage.getItem(key) === '1';
    } catch {
      dismissed = false;
    }
    if (!dismissed) {
      const timer = window.setTimeout(() => setInstallPopupMode(mode), 260);
      return () => window.clearTimeout(timer);
    }
  }, [splashDone, isAdminRoute]);

  const handleCloseInstallPopup = useCallback(() => {
    setInstallPopupMode((curr) => {
      if (curr) {
        const key = curr === 'admin' ? PWA_DISMISS_ADMIN_KEY : PWA_DISMISS_STORE_KEY;
        try {
          sessionStorage.setItem(key, '1');
        } catch {
          // ignore
        }
      }
      return null;
    });
    setPwaDismissTick((n) => n + 1);
  }, []);

  // Show Homepage Notice Popup once splash & PWA popup are cleared (avoid stacked modals)
  useEffect(() => {
    if (!splashDone || route.page !== 'home' || installPopupMode !== null) {
      setNoticeOpen(false);
      return;
    }
    if (!store.settings.noticeEnabled) {
      setNoticeOpen(false);
      return;
    }
    const title = store.settings.noticeTitle?.trim();
    const message = store.settings.noticeMessage?.trim();
    if (!title && !message) return;

    const version = store.settings.noticeUpdatedAt || `${title}|${message}`;
    let dismissedVersion = '';
    try {
      dismissedVersion = localStorage.getItem(NOTICE_DISMISS_KEY) || '';
    } catch {
      dismissedVersion = '';
    }
    if (dismissedVersion === version) return;

    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    const pwaAlreadyDismissed = (() => {
      try {
        return sessionStorage.getItem(PWA_DISMISS_STORE_KEY) === '1';
      } catch {
        return true;
      }
    })();

    if (standalone || pwaAlreadyDismissed) {
      const t = window.setTimeout(() => setNoticeOpen(true), 240);
      return () => window.clearTimeout(t);
    }
  }, [
    splashDone,
    route.page,
    installPopupMode,
    pwaDismissTick,
    store.settings.noticeEnabled,
    store.settings.noticeTitle,
    store.settings.noticeMessage,
    store.settings.noticeUpdatedAt,
  ]);

  const handleCloseNotice = useCallback(() => {
    setNoticeOpen(false);
    const title = store.settings.noticeTitle?.trim() || '';
    const message = store.settings.noticeMessage?.trim() || '';
    const version = store.settings.noticeUpdatedAt || `${title}|${message}`;
    try {
      localStorage.setItem(NOTICE_DISMISS_KEY, version);
    } catch {
      // ignore
    }
  }, [store.settings.noticeTitle, store.settings.noticeMessage, store.settings.noticeUpdatedAt]);

  // Sync Firebase startup connection & remote data
  useEffect(() => {
    void analyticsPromise;
    let cancelled = false;
    (async () => {
      const status = await testFirestoreConnection();
      if (!cancelled) setFirebaseStatus(status);
      const { data, synced } = await fetchPublicStoreData();
      if (!cancelled && synced && Object.keys(data).length > 0) {
        setStore((prev) => ({
          ...prev,
          ...data,
          settings: {
            ...DEFAULT_SETTINGS,
            ...prev.settings,
            ...(data.settings ?? {}),
            brandColor: normalizeThemeColor(data.settings?.brandColor ?? prev.settings.brandColor),
            trustFeatures:
              data.settings?.trustFeatures && data.settings.trustFeatures.length > 0
                ? data.settings.trustFeatures
                : prev.settings.trustFeatures,
            socialLinks:
              data.settings?.socialLinks && data.settings.socialLinks.length > 0
                ? data.settings.socialLinks
                : prev.settings.socialLinks,
          },
        }));
      }
      if (!cancelled && (route.page === 'admin' || route.page === 'pay' || route.page === 'track')) {
        const adminData = await fetchAdminCollections();
        if (adminData.synced) {
          setStore((prev) => ({
            ...prev,
            ...(adminData.orders ? { orders: adminData.orders } : {}),
            ...(adminData.suppliers ? { suppliers: adminData.suppliers } : {}),
            ...(adminData.dues ? { dues: adminData.dues } : {}),
          }));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [route.page]);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  // Cart Actions with animated toast feedback
  const addToCart = (product: Product, qty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((it) => it.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(Math.max(1, product.stock), next[idx].quantity + qty),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: product.price,
          discountPrice: product.discountPrice,
          unit: product.unit,
          imageUrl: product.imageUrl,
          quantity: Math.max(1, qty),
          expiryDate: product.expiryDate,
        },
      ];
    });
    showToast(`${product.name} কার্টে যোগ হয়েছে`);
  };

  const updateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((it) => it.productId !== productId));
      return;
    }
    setCart((prev) => prev.map((it) => (it.productId === productId ? { ...it, quantity: qty } : it)));
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((it) => it.productId !== productId));
  };

  const handleOrderCreated = async (order: Order) => {
    setStore((prev) => {
      const orders = [order, ...prev.orders];
      saveSnapshotLocal({ orders });
      return { ...prev, orders };
    });
    await safeUpsertDoc('orders', order);
    setCart([]);
    setAppliedCoupon(null);
  };

  // Admin Mutations (Local immediate + Firestore background sync)
  const mutateList = <T extends { id: string }>(
    key: keyof Omit<StoreSnapshot, 'settings'>,
    collectionName: string,
    item: T,
  ) => {
    setStore((prev) => {
      const list = prev[key] as unknown as T[];
      const idx = list.findIndex((x) => x.id === item.id);
      const next = idx >= 0 ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
      saveSnapshotLocal({ [key]: next } as Partial<StoreSnapshot>);
      return { ...prev, [key]: next };
    });
    void safeUpsertDoc(collectionName, item);
  };

  const removeFromList = <T extends { id: string }>(
    key: keyof Omit<StoreSnapshot, 'settings'>,
    collectionName: string,
    id: string,
  ) => {
    setStore((prev) => {
      const list = prev[key] as unknown as T[];
      const next = list.filter((x) => x.id !== id);
      saveSnapshotLocal({ [key]: next } as Partial<StoreSnapshot>);
      return { ...prev, [key]: next };
    });
    void safeDeleteDoc(collectionName, id);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    const existing = store.orders.find((o) => o.id === orderId);
    if (!existing) return;
    const updated: Order = { ...existing, status, updatedAt: new Date().toISOString() };
    mutateList<Order>('orders', 'orders', updated);
  };

  const handleSaveSettings = (settings: StoreSettings) => {
    setStore((prev) => ({ ...prev, settings }));
    void saveSettingsToCloud(settings);
  };

  const isStorefront = route.page !== 'admin';
  const routeKey = `${route.page}-${route.page === 'admin' ? route.tab : route.page === 'product' ? route.productId : route.page === 'pay' ? route.orderId : ''}`;

  return (
    <div className="min-h-screen flex flex-col bg-[#fafafa] text-[#0a0a0a]">
      {!splashDone && (
        <SplashLoader
          storeName={store.settings.storeName}
          onDone={() => setSplashDone(true)}
        />
      )}

      <RouteProgressBar routeKey={routeKey} />

      {isStorefront && (
        <Header
          settings={store.settings}
          cartCount={cartCount}
          route={route}
          drawerOpen={menuOpen}
          onDrawerOpenChange={setMenuOpen}
          onNavigate={navigate}
          onOpenCart={() => setCartOpen(true)}
          onOpenInstallPopup={() => setInstallPopupMode('store')}
        />
      )}

      {route.page === 'admin' ? (
        <AdminPanel
          store={store}
          activeTab={route.tab}
          firebaseStatus={firebaseStatus}
          onTabChange={(tab: AdminTab) => navigate({ page: 'admin', tab })}
          onExit={() => navigate({ page: 'home' })}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onDeleteOrder={(id) => removeFromList<Order>('orders', 'orders', id)}
          onSaveProduct={(p: Product) => mutateList<Product>('products', 'products', p)}
          onDeleteProduct={(id) => removeFromList<Product>('products', 'products', id)}
          onSaveBanner={(b: Banner) => mutateList<Banner>('banners', 'banners', b)}
          onDeleteBanner={(id) => removeFromList<Banner>('banners', 'banners', id)}
          onSaveCategory={(c: Category) => mutateList<Category>('categories', 'categories', c)}
          onDeleteCategory={(id) => removeFromList<Category>('categories', 'categories', id)}
          onSaveDiscount={(d: DiscountCoupon) => mutateList<DiscountCoupon>('discounts', 'discounts', d)}
          onDeleteDiscount={(id) => removeFromList<DiscountCoupon>('discounts', 'discounts', id)}
          onSavePayment={(m: PaymentMethod) =>
            mutateList<PaymentMethod>('paymentMethods', 'paymentMethods', m)
          }
          onDeletePayment={(id) => removeFromList<PaymentMethod>('paymentMethods', 'paymentMethods', id)}
          onSaveSupplier={(s: Supplier) => mutateList<Supplier>('suppliers', 'suppliers', s)}
          onDeleteSupplier={(id) => removeFromList<Supplier>('suppliers', 'suppliers', id)}
          onSaveDue={(d: DueCustomer) => mutateList<DueCustomer>('dues', 'dues', d)}
          onDeleteDue={(id) => removeFromList<DueCustomer>('dues', 'dues', id)}
          onSaveSettings={handleSaveSettings}
          onSeedFirebase={async () => {
            const res = await seedDatabaseExplicit(store);
            if (res.synced) setFirebaseStatus('connected');
            return res.message;
          }}
          onOpenInstallPopup={(mode) => setInstallPopupMode(mode)}
        />
      ) : (
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6">
          {route.page === 'home' && (
            <HomePage
              banners={store.banners}
              categories={store.categories}
              products={store.products}
              discounts={store.discounts}
              settings={store.settings}
              cart={cart}
              onNavigate={navigate}
              onAdd={(p) => addToCart(p, 1)}
              onUpdateQty={updateCartQty}
              onApplyCoupon={(c) => {
                setAppliedCoupon(c);
                showToast(`কুপন ${c.code} প্রয়োগ হয়েছে`);
              }}
            />
          )}

          {route.page === 'categories' && (
            <CategoriesPage
              categories={store.categories}
              products={store.products}
              onNavigate={navigate}
            />
          )}

          {route.page === 'products' && (
            <ProductsPage
              key={`${route.category ?? 'all'}-${route.offersOnly ? '1' : '0'}-${route.search ?? ''}`}
              products={store.products}
              categories={store.categories}
              cart={cart}
              initialCategory={route.category}
              initialOffersOnly={route.offersOnly}
              initialSearch={route.search}
              onNavigate={navigate}
              onAdd={(p) => addToCart(p, 1)}
              onUpdateQty={updateCartQty}
            />
          )}

          {route.page === 'product' && (
            <ProductDetailPage
              key={route.productId}
              product={store.products.find((p) => p.id === route.productId)}
              allProducts={store.products}
              categories={store.categories}
              settings={store.settings}
              cart={cart}
              onNavigate={navigate}
              onAddToCart={addToCart}
              onUpdateQty={updateCartQty}
            />
          )}

          {route.page === 'offers' && (
            <OffersPage
              discounts={store.discounts}
              products={store.products}
              categories={store.categories}
              cart={cart}
              onNavigate={navigate}
              onApplyCoupon={(c) => {
                setAppliedCoupon(c);
                showToast(`কুপন ${c.code} প্রয়োগ হয়েছে`);
              }}
              onAdd={(p) => addToCart(p, 1)}
              onUpdateQty={updateCartQty}
            />
          )}

          {route.page === 'checkout' && (
            <CheckoutPage
              items={cart}
              settings={store.settings}
              paymentMethods={store.paymentMethods}
              discounts={store.discounts}
              appliedCoupon={appliedCoupon}
              onApplyCoupon={setAppliedCoupon}
              onUpdateQty={updateCartQty}
              onRemoveItem={removeFromCart}
              onNavigate={navigate}
              onOrderCreated={handleOrderCreated}
            />
          )}

          {route.page === 'pay' && (
            <OrderTrackingPage
              orderId={route.orderId}
              orders={store.orders}
              onNavigate={navigate}
            />
          )}

          {route.page === 'track' && (
            <OrderTrackingPage
              orders={store.orders}
              onNavigate={navigate}
            />
          )}

          {route.page === 'support' && (
            <SupportPage settings={store.settings} onNavigate={navigate} />
          )}
        </main>
      )}

      {/* Editorial Monochrome Footer */}
      {isStorefront && (
        <footer className="bg-[#0a0a0a] text-white mt-auto pb-20 sm:pb-24 no-print">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <img
                  src={BRAND_LOGO_URL}
                  alt={store.settings.storeName}
                  className="w-10 h-10 rounded-xl bg-black object-contain shrink-0 border border-white/15"
                />
                <div className="font-display text-2xl font-extrabold tracking-tight text-white">
                  {store.settings.storeName}
                </div>
              </div>
              <p className="mt-2.5 text-white/70 leading-relaxed max-w-sm">
                {store.settings.tagline}
              </p>
            </div>
            <div className="space-y-2 text-white/80">
              <div className="font-display font-bold text-white mb-2.5">যোগাযোগ ও সময়</div>
              <a
                href={isSafePhoneUrl(store.settings.phone)}
                className="flex items-center gap-2 font-mono text-white hover:underline"
              >
                <Phone className="w-4 h-4" />
                {store.settings.phone}
              </a>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0 text-white/60" />
                <span>{store.settings.address}</span>
              </div>
              <div className="text-xs text-white/60">{store.settings.openingHours}</div>
            </div>
            <div className="space-y-2">
              <div className="font-display font-bold text-white mb-2.5">দ্রুত লিংক</div>
              <div className="flex flex-col items-start gap-1.5">
                <button
                  type="button"
                  onClick={() => navigate({ page: 'categories' })}
                  className="text-white/75 hover:text-white transition-colors"
                >
                  সকল ক্যাটাগরি
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'products' })}
                  className="text-white/75 hover:text-white transition-colors"
                >
                  সকল পণ্য
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'offers' })}
                  className="text-white/75 hover:text-white transition-colors"
                >
                  অফার ও কুপন
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'track' })}
                  className="text-white/75 hover:text-white transition-colors font-bold"
                >
                  অর্ডার ট্র্যাক করুন
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ page: 'support' })}
                  className="text-white/75 hover:text-white transition-colors"
                >
                  লাইভ সাপোর্ট
                </button>
              </div>
            </div>
          </div>
          <div className="border-t border-white/10 py-4 text-center text-xs text-white/55">
            © {new Date().getFullYear()} {store.settings.storeName} ({store.settings.storeNameEn}) ·{' '}
            {store.settings.footerCopyright || 'সর্বস্বত্ব সংরক্ষিত'}
          </div>
        </footer>
      )}

      {/* Storefront Bottom Navigation Dock (Home / Products / History / Cart / Menu) */}
      {isStorefront && (
        <StoreBottomDock
          route={route}
          cartCount={cartCount}
          menuOpen={menuOpen}
          cartOpen={cartOpen}
          onNavigate={navigate}
          onOpenCart={() => setCartOpen(true)}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}

      {/* Cart Drawer (Storefront only) */}
      {isStorefront && (
        <CartDrawer
          open={cartOpen}
          items={cart}
          deliveryFee={store.settings.deliveryFee}
          deliveryRadiusKm={store.settings.deliveryRadiusKm}
          discounts={store.discounts}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={setAppliedCoupon}
          onClose={() => setCartOpen(false)}
          onUpdateQty={updateCartQty}
          onRemoveItem={removeFromCart}
          onCheckout={() => {
            setCartOpen(false);
            navigate({ page: 'checkout' });
          }}
        />
      )}

      {/* Animated Add-to-Cart Toast (Storefront only) */}
      {isStorefront && (
        <CartToast
          message={toastMessage}
          onOpenCart={() => {
            setToastMessage(null);
            setCartOpen(true);
          }}
        />
      )}

      {isStorefront && route.page !== 'support' && (
        <LiveSupportWidget settings={store.settings} />
      )}

      {/* Dual PWA Install Popup (Storefront / Admin) */}
      <PWAInstallPopup
        mode={installPopupMode ?? (isAdminRoute ? 'admin' : 'store')}
        open={installPopupMode !== null}
        onClose={handleCloseInstallPopup}
      />

      {/* Admin-Controlled Homepage Notice Popup */}
      <NoticePopupModal
        settings={store.settings}
        open={noticeOpen}
        onClose={handleCloseNotice}
        onNavigate={navigate}
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}
