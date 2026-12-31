import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsLink,
  buildPaymentLink,
  calculateCartTotals,
  getDiscountPercent,
  getEffectivePrice,
  getExpiryInfo,
  safeEvaluateExpression,
  validateBdPhone,
  validateCoupon,
} from './storeMath';

test('effective price and discount percentage calculate accurately', () => {
  assert.equal(getEffectivePrice({ price: 200, discountPrice: 150 }), 150);
  assert.equal(getDiscountPercent({ price: 200, discountPrice: 150 }), 25);
  assert.equal(getEffectivePrice({ price: 200, discountPrice: 220 }), 200);
  assert.equal(getDiscountPercent({ price: 200, discountPrice: 0 }), 0);
  assert.equal(getEffectivePrice({ price: 200 }), 200);
});

test('expiry date helper classifies expired, expiring soon, fresh, and empty', () => {
  const ref = new Date('2026-12-30T00:00:00Z');
  assert.equal(getExpiryInfo('', ref).status, 'no_expiry');
  assert.equal(getExpiryInfo('2026-12-25', ref).status, 'expired');
  assert.equal(getExpiryInfo('2026-12-30', ref).daysLeft, 0);
  assert.equal(getExpiryInfo('2027-01-05', ref).status, 'expiring_soon');
  assert.equal(getExpiryInfo('2027-01-05', ref).daysLeft, 6);
  assert.equal(getExpiryInfo('2027-06-01', ref).status, 'fresh');
});

test('coupon validation checks active status, expiry, and minimum order', () => {
  const ref = new Date('2026-12-30T00:00:00Z');
  const flat = {
    id: 'c1',
    code: 'SAVE20',
    type: 'flat' as const,
    value: 20,
    minOrder: 200,
    expiryDate: '2027-03-01',
    active: true,
    description: '',
  };
  assert.equal(validateCoupon(flat, 150, ref).valid, false);
  assert.equal(validateCoupon(flat, 250, ref).discountAmount, 20);
  assert.equal(validateCoupon({ ...flat, active: false }, 250, ref).valid, false);
  assert.equal(validateCoupon({ ...flat, expiryDate: '2026-12-01' }, 250, ref).valid, false);
});

test('cart totals include product savings, coupon discount, and 20 tk delivery fee', () => {
  const ref = new Date('2026-12-30T00:00:00Z');
  const totals = calculateCartTotals(
    [
      { productId: 'p1', name: 'চাল', price: 80, discountPrice: 70, unit: '১ কেজি', imageUrl: '', quantity: 2 },
      { productId: 'p2', name: 'ডাল', price: 140, unit: '১ কেজি', imageUrl: '', quantity: 1 },
    ],
    20,
    {
      id: 'c1',
      code: 'PCT10',
      type: 'percent',
      value: 10,
      minOrder: 100,
      active: true,
      description: '',
    },
    ref,
  );
  assert.equal(totals.itemCount, 3);
  assert.equal(totals.subtotal, 280);
  assert.equal(totals.productSavings, 20);
  assert.equal(totals.couponDiscount, 28);
  assert.equal(totals.deliveryFee, 20);
  assert.equal(totals.grandTotal, 272);
});

test('empty cart has zero delivery fee and zero total', () => {
  const totals = calculateCartTotals([], 20);
  assert.equal(totals.itemCount, 0);
  assert.equal(totals.deliveryFee, 0);
  assert.equal(totals.grandTotal, 0);
});

test('BD phone validator and map/payment link builders work correctly', () => {
  assert.equal(validateBdPhone('01712345678'), true);
  assert.equal(validateBdPhone('+8801812345678'), true);
  assert.equal(validateBdPhone('01112345678'), false);
  assert.equal(validateBdPhone('12345'), false);
  assert.equal(buildGoogleMapsLink(23.810331, 90.412521), 'https://www.google.com/maps?q=23.810331,90.412521');
  assert.equal(buildPaymentLink('https://abdullah.store/', 'ABD-12AB34'), 'https://abdullah.store/?pay=ABD-12AB34');
});

test('safe calculator evaluator handles arithmetic, precedence, percent, and divide by zero', () => {
  assert.deepEqual(safeEvaluateExpression('125 * 4'), { ok: true, value: 500 });
  assert.deepEqual(safeEvaluateExpression('100 + 50 × 2 − 20 ÷ 4'), { ok: true, value: 195 });
  assert.deepEqual(safeEvaluateExpression('200 * 15%'), { ok: true, value: 30 });
  assert.deepEqual(safeEvaluateExpression('(12 + 8) / 4'), { ok: true, value: 5 });
  assert.equal(safeEvaluateExpression('10 / 0').ok, false);
  assert.equal(safeEvaluateExpression('alert(1)').ok, false);
});
