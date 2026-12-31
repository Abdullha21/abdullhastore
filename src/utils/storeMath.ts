import type { CartItem, DiscountCoupon, Product } from '../types';

export function getEffectivePrice(product: Pick<Product, 'price' | 'discountPrice'>): number {
  if (
    typeof product.discountPrice === 'number' &&
    product.discountPrice > 0 &&
    product.discountPrice < product.price
  ) {
    return product.discountPrice;
  }
  return product.price;
}

export function getDiscountPercent(product: Pick<Product, 'price' | 'discountPrice'>): number {
  const effective = getEffectivePrice(product);
  if (product.price <= 0 || effective >= product.price) return 0;
  return Math.round(((product.price - effective) / product.price) * 100);
}

export interface ExpiryInfo {
  status: 'no_expiry' | 'expired' | 'expiring_soon' | 'fresh';
  daysLeft: number | null;
  label: string;
}

export function getExpiryInfo(expiryDate?: string, now: Date = new Date()): ExpiryInfo {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate.trim())) {
    return { status: 'no_expiry', daysLeft: null, label: 'তারিখ নির্ধারিত নয়' };
  }
  const [y, m, d] = expiryDate.trim().split('-').map(Number);
  const expUtc = Date.UTC(y, m - 1, d);
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const daysLeft = Math.floor((expUtc - todayUtc) / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return { status: 'expired', daysLeft, label: `মেয়াদ শেষ (${Math.abs(daysLeft)} দিন আগে)` };
  }
  if (daysLeft === 0) {
    return { status: 'expiring_soon', daysLeft: 0, label: 'আজই মেয়াদ শেষ' };
  }
  if (daysLeft <= 15) {
    return { status: 'expiring_soon', daysLeft, label: `${daysLeft} দিন বাকি` };
  }
  return { status: 'fresh', daysLeft, label: `${daysLeft} দিন বাকি` };
}

export interface CouponValidationResult {
  valid: boolean;
  discountAmount: number;
  message: string;
}

export function validateCoupon(
  coupon: DiscountCoupon | null | undefined,
  subtotal: number,
  now: Date = new Date(),
): CouponValidationResult {
  if (!coupon) {
    return { valid: false, discountAmount: 0, message: 'কুপন কোডটি পাওয়া যায়নি।' };
  }
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, message: 'এই কুপনটি বর্তমানে বন্ধ আছে।' };
  }
  if (coupon.expiryDate) {
    const exp = getExpiryInfo(coupon.expiryDate, now);
    if (exp.status === 'expired') {
      return { valid: false, discountAmount: 0, message: 'এই কুপনের মেয়াদ শেষ হয়ে গেছে।' };
    }
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      message: `এই কুপনের জন্য ন্যূনতম ৳${coupon.minOrder} এর অর্ডার করতে হবে।`,
    };
  }
  const raw =
    coupon.type === 'percent' ? Math.round((subtotal * coupon.value) / 100) : Math.round(coupon.value);
  const discountAmount = Math.max(0, Math.min(subtotal, raw));
  return {
    valid: true,
    discountAmount,
    message: `কুপন "${coupon.code}" প্রয়োগ হয়েছে (-৳${discountAmount})।`,
  };
}

export interface CartTotals {
  itemCount: number;
  originalSubtotal: number;
  subtotal: number;
  productSavings: number;
  couponDiscount: number;
  deliveryFee: number;
  grandTotal: number;
  couponMessage: string;
  couponValid: boolean;
}

export function calculateCartTotals(
  items: CartItem[],
  deliveryFee: number,
  appliedCoupon?: DiscountCoupon | null,
  now: Date = new Date(),
): CartTotals {
  let itemCount = 0;
  let originalSubtotal = 0;
  let subtotal = 0;

  for (const item of items) {
    const qty = Math.max(0, Math.floor(item.quantity));
    if (qty === 0) continue;
    const effective = getEffectivePrice(item);
    itemCount += qty;
    originalSubtotal += item.price * qty;
    subtotal += effective * qty;
  }

  const productSavings = Math.max(0, originalSubtotal - subtotal);
  let couponDiscount = 0;
  let couponMessage = '';
  let couponValid = false;

  if (appliedCoupon) {
    const res = validateCoupon(appliedCoupon, subtotal, now);
    couponValid = res.valid;
    couponDiscount = res.discountAmount;
    couponMessage = res.message;
  }

  const safeDelivery = itemCount > 0 ? Math.max(0, Math.round(deliveryFee)) : 0;
  const grandTotal = Math.max(0, subtotal - couponDiscount + safeDelivery);

  return {
    itemCount,
    originalSubtotal,
    subtotal,
    productSavings,
    couponDiscount,
    deliveryFee: safeDelivery,
    grandTotal,
    couponMessage,
    couponValid,
  };
}

export function validateBdPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  return /^(?:\+?88)?01[3-9]\d{8}$/.test(cleaned);
}

export function normalizeBdPhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+88')) return cleaned.slice(3);
  if (cleaned.startsWith('88')) return cleaned.slice(2);
  return cleaned;
}

export function buildGoogleMapsLink(latitude: number, longitude: number): string {
  const lat = Number(latitude.toFixed(6));
  const lng = Number(longitude.toFixed(6));
  return `https://www.google.com/maps?q=${lat},${lng}`;
}

export function generateOrderId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `ABD-${suffix}`;
}

export function buildPaymentLink(origin: string, orderId: string): string {
  const base = origin.replace(/\/+$/, '');
  return `${base}/?pay=${encodeURIComponent(orderId)}`;
}

export function formatTaka(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  return `৳${rounded.toLocaleString('en-US')}`;
}

/**
 * Safe recursive-descent arithmetic parser for the Admin Calculator.
 * Supports +, -, *, /, %, unary minus, decimals, and parentheses.
 * Never uses eval() or new Function().
 */
export function safeEvaluateExpression(input: string): { ok: true; value: number } | { ok: false; error: string } {
  const normalized = input
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');

  if (!normalized) {
    return { ok: false, error: 'খালি হিসাব' };
  }
  if (!/^[0-9+\-*/().%]+$/.test(normalized)) {
    return { ok: false, error: 'অবৈধ চিহ্ন' };
  }

  let pos = 0;

  function peek(): string {
    return normalized[pos] ?? '';
  }

  function consume(): string {
    return normalized[pos++] ?? '';
  }

  function parseExpression(): number {
    let value = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      value = op === '+' ? value + right : value - right;
    }
    return value;
  }

  function parseTerm(): number {
    let value = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      if (op === '/') {
        if (right === 0) throw new Error('ZERO_DIV');
        value /= right;
      } else {
        value *= right;
      }
    }
    return value;
  }

  function parseFactor(): number {
    let sign = 1;
    while (peek() === '+' || peek() === '-') {
      if (consume() === '-') sign *= -1;
    }

    let value: number;
    if (peek() === '(') {
      consume();
      value = parseExpression();
      if (consume() !== ')') throw new Error('PAREN');
    } else {
      const start = pos;
      let hasDot = false;
      while (/[0-9.]/.test(peek())) {
        if (peek() === '.') {
          if (hasDot) throw new Error('NUM');
          hasDot = true;
        }
        consume();
      }
      if (pos === start || normalized.slice(start, pos) === '.') {
        throw new Error('NUM');
      }
      value = parseFloat(normalized.slice(start, pos));
    }

    while (peek() === '%') {
      consume();
      value = value / 100;
    }

    return sign * value;
  }

  try {
    const result = parseExpression();
    if (pos !== normalized.length || !Number.isFinite(result)) {
      return { ok: false, error: 'সঠিক হিসাব নয়' };
    }
    const clean = Math.round(result * 1e8) / 1e8;
    return { ok: true, value: clean };
  } catch (err) {
    if (err instanceof Error && err.message === 'ZERO_DIV') {
      return { ok: false, error: 'শূন্য দিয়ে ভাগ করা যায় না' };
    }
    return { ok: false, error: 'সঠিক হিসাব নয়' };
  }
}

export function isSafeHttpOrAssetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafePhoneUrl(phone: string): string {
  const digits = phone.replace(/[^0-9+]/g, '');
  return digits ? `tel:${digits}` : 'tel:';
}
