import type { AdminTab, AppRoute } from '../types';

const VALID_ADMIN_TABS: AdminTab[] = [
  'overview',
  'orders',
  'products',
  'dues',
  'banners',
  'categories',
  'discounts',
  'payments',
  'homepage',
  'suppliers',
  'calculator',
  'chats',
  'settings',
];

export function parseHashRoute(hash: string): AppRoute {
  const cleaned = hash.replace(/^#/, '') || '/';
  const [rawPath, rawQuery = ''] = cleaned.split('?');
  const path = rawPath.replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(rawQuery);

  if (path === '/' || path === '/home') return { page: 'home' };
  if (path === '/categories') return { page: 'categories' };
  if (path === '/products') {
    return {
      page: 'products',
      category: params.get('cat') || undefined,
      offersOnly: params.get('offers') === '1',
      search: params.get('q') || undefined,
    };
  }
  if (path.startsWith('/product/')) {
    const id = decodeURIComponent(path.slice('/product/'.length));
    if (id) return { page: 'product', productId: id };
  }
  if (path === '/offers') return { page: 'offers' };
  if (path === '/checkout' || path === '/cart') return { page: 'checkout' };
  if (path === '/track') return { page: 'track' };
  if (path.startsWith('/pay/')) {
    const orderId = decodeURIComponent(path.slice('/pay/'.length));
    if (orderId) return { page: 'pay', orderId };
  }
  if (path === '/support') return { page: 'support' };
  if (path === '/admin' || path.startsWith('/admin/')) {
    const seg = path.slice('/admin/'.length) as AdminTab;
    const tab = VALID_ADMIN_TABS.includes(seg) ? seg : 'overview';
    return { page: 'admin', tab };
  }
  return { page: 'home' };
}

export function buildHashRoute(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '#/';
    case 'categories':
      return '#/categories';
    case 'products': {
      const p = new URLSearchParams();
      if (route.category && route.category !== 'all') p.set('cat', route.category);
      if (route.offersOnly) p.set('offers', '1');
      if (route.search?.trim()) p.set('q', route.search.trim());
      const qs = p.toString();
      return qs ? `#/products?${qs}` : '#/products';
    }
    case 'product':
      return `#/product/${encodeURIComponent(route.productId)}`;
    case 'offers':
      return '#/offers';
    case 'checkout':
      return '#/checkout';
    case 'track':
      return '#/track';
    case 'pay':
      return `#/pay/${encodeURIComponent(route.orderId)}`;
    case 'support':
      return '#/support';
    case 'admin':
      return `#/admin/${route.tab}`;
  }
}
