import assert from 'node:assert/strict';
import test from 'node:test';
import { buildHashRoute, parseHashRoute } from './router.ts';

test('router parses and builds storefront routes accurately', () => {
  assert.deepEqual(parseHashRoute(''), { page: 'home' });
  assert.deepEqual(parseHashRoute('#/'), { page: 'home' });
  assert.deepEqual(parseHashRoute('#/categories'), { page: 'categories' });
  assert.deepEqual(parseHashRoute('#/offers'), { page: 'offers' });
  assert.deepEqual(parseHashRoute('#/checkout'), { page: 'checkout' });
  assert.deepEqual(parseHashRoute('#/cart'), { page: 'checkout' });
  assert.deepEqual(parseHashRoute('#/support'), { page: 'support' });

  const prodHash = buildHashRoute({
    page: 'products',
    category: 'rice-dal',
    offersOnly: true,
    search: 'চাল',
  });
  assert.deepEqual(parseHashRoute(prodHash), {
    page: 'products',
    category: 'rice-dal',
    offersOnly: true,
    search: 'চাল',
  });

  const detailHash = buildHashRoute({ page: 'product', productId: 'prd-miniket' });
  assert.equal(detailHash, '#/product/prd-miniket');
  assert.deepEqual(parseHashRoute(detailHash), { page: 'product', productId: 'prd-miniket' });

  const payHash = buildHashRoute({ page: 'pay', orderId: 'ABD-1234' });
  assert.deepEqual(parseHashRoute(payHash), { page: 'pay', orderId: 'ABD-1234' });
});

test('router parses admin sub-page routes and falls back to overview for unknown tabs', () => {
  assert.deepEqual(parseHashRoute('#/admin'), { page: 'admin', tab: 'overview' });
  assert.deepEqual(parseHashRoute('#/admin/homepage'), { page: 'admin', tab: 'homepage' });
  assert.deepEqual(parseHashRoute('#/admin/calculator'), { page: 'admin', tab: 'calculator' });
  assert.deepEqual(parseHashRoute('#/admin/orders'), { page: 'admin', tab: 'orders' });
  assert.deepEqual(parseHashRoute('#/admin/dues'), { page: 'admin', tab: 'dues' });
  assert.deepEqual(parseHashRoute('#/admin/unknown-tab'), { page: 'admin', tab: 'overview' });
  assert.equal(buildHashRoute({ page: 'admin', tab: 'homepage' }), '#/admin/homepage');
  assert.equal(buildHashRoute({ page: 'admin', tab: 'dues' }), '#/admin/dues');
});
