import { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import type { CartItem, DiscountCoupon } from '../types';
import { calculateCartTotals, formatTaka, getEffectivePrice } from '../utils/storeMath';
import { SmartImage } from './SmartImage';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  deliveryFee: number;
  deliveryRadiusKm: number;
  discounts: DiscountCoupon[];
  appliedCoupon: DiscountCoupon | null;
  onApplyCoupon: (coupon: DiscountCoupon | null) => void;
  onClose: () => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  deliveryFee,
  deliveryRadiusKm,
  discounts,
  appliedCoupon,
  onApplyCoupon,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  const [couponInput, setCouponInput] = useState(appliedCoupon?.code ?? '');
  const [couponFeedback, setCouponFeedback] = useState('');

  if (!open) return null;

  const totals = calculateCartTotals(items, deliveryFee, appliedCoupon);

  const handleApplyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      onApplyCoupon(null);
      setCouponFeedback('অনুগ্রহ করে একটি কুপন কোড লিখুন।');
      return;
    }
    const found = discounts.find((d) => d.code.toUpperCase() === code);
    if (!found) {
      onApplyCoupon(null);
      setCouponFeedback('কুপন কোডটি সঠিক নয়।');
      return;
    }
    onApplyCoupon(found);
    setCouponFeedback('');
  };

  return (
    <div
      className="animate-fade-in fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="শপিং কার্ট"
      onClick={onClose}
    >
      <div
        className="animate-slide-in-right w-full max-w-md bg-white h-full flex flex-col border-l border-[#e5e5e5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#e5e5e5] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#0a0a0a]" />
            <h2 className="font-display text-lg font-bold text-[#0a0a0a]">
              আপনার কার্ট ({totals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="কার্ট বন্ধ করুন"
            className="p-1.5 rounded-lg text-[#525252] hover:bg-[#f4f4f5] hover:text-[#0a0a0a] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 animate-page-enter">
              <ShoppingBag className="w-12 h-12 text-[#d4d4d8] mb-3" strokeWidth={1.4} />
              <p className="text-base font-bold text-[#0a0a0a]">আপনার কার্ট এখন খালি</p>
              <p className="text-sm text-[#525252] mt-1">
                পছন্দের পণ্য যোগ করে সহজেই অর্ডার করুন।
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-5 px-5 py-2.5 bg-[#0a0a0a] text-white text-sm font-semibold rounded-lg hover:bg-[#262626] transition-all active:scale-95"
              >
                কেনাকাটা শুরু করুন
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const eff = getEffectivePrice(item);
                return (
                  <div
                    key={item.productId}
                    className="flex gap-3 pb-4 border-b border-[#f4f4f5] last:border-b-0 animate-page-enter"
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#f4f4f5] border border-[#e5e5e5] shrink-0">
                      <SmartImage
                        src={item.imageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#0a0a0a] line-clamp-2">
                          {item.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.productId)}
                          aria-label={`${item.name} মুছুন`}
                          className="p-1 text-[#737373] hover:text-[#b91c1c] shrink-0 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-xs text-[#737373] mt-0.5 tabular-nums font-mono">
                        {item.unit} · {formatTaka(eff)}/পিস
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#d4d4d8] rounded-lg overflow-hidden">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                            aria-label={`${item.name} কমান`}
                            className="p-1.5 hover:bg-[#f4f4f5] transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-sm font-mono font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                            aria-label={`${item.name} বাড়ান`}
                            className="p-1.5 hover:bg-[#f4f4f5] transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-bold text-[#0a0a0a] font-mono tabular-nums">
                          {formatTaka(eff * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Coupon Box */}
              <form onSubmit={handleApplyCode} className="pt-2">
                <label
                  htmlFor="cart-coupon"
                  className="flex items-center gap-1.5 text-xs font-semibold text-[#525252] mb-1.5"
                >
                  <Tag className="w-3.5 h-3.5 text-[#0a0a0a]" />
                  ডিসকাউন্ট কুপন কোড
                </label>
                <div className="flex gap-2">
                  <input
                    id="cart-coupon"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="যেমন: SAVE20"
                    className="flex-1 px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono uppercase focus:outline-none focus:border-[#0a0a0a]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-semibold text-[#0a0a0a] border border-[#0a0a0a] rounded-lg hover:bg-[#0a0a0a] hover:text-white transition-colors whitespace-nowrap"
                  >
                    প্রয়োগ
                  </button>
                </div>
                {(couponFeedback || totals.couponMessage) && (
                  <p
                    className={`mt-1.5 text-xs ${
                      totals.couponValid ? 'text-[#0a0a0a] font-medium' : 'text-[#b91c1c]'
                    }`}
                  >
                    {couponFeedback || totals.couponMessage}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#e5e5e5] px-5 py-4 bg-[#fafafa] space-y-2.5">
            <div className="text-sm flex justify-between tabular-nums">
              <span className="text-[#525252]">পণ্যের মোট দাম</span>
              <span className="font-mono font-medium text-[#0a0a0a]">{formatTaka(totals.subtotal)}</span>
            </div>
            {totals.productSavings > 0 && (
              <div className="text-xs flex justify-between tabular-nums text-[#0a0a0a] font-medium">
                <span>পণ্য ডিসকাউন্টে সাশ্রয়</span>
                <span className="font-mono">-{formatTaka(totals.productSavings)}</span>
              </div>
            )}
            {totals.couponDiscount > 0 && (
              <div className="text-sm flex justify-between tabular-nums text-[#0a0a0a] font-medium">
                <span>কুপন ছাড় ({appliedCoupon?.code})</span>
                <span className="font-mono">-{formatTaka(totals.couponDiscount)}</span>
              </div>
            )}
            <div className="text-sm flex justify-between tabular-nums">
              <span className="text-[#525252]">
                হোম ডেলিভারি ({deliveryRadiusKm} কিমি)
              </span>
              <span className="font-mono font-medium text-[#0a0a0a]">{formatTaka(totals.deliveryFee)}</span>
            </div>
            <div className="pt-2.5 border-t border-[#e5e5e5] flex justify-between items-baseline tabular-nums">
              <span className="text-base font-bold text-[#0a0a0a]">সর্বমোট</span>
              <span className="text-xl font-bold font-mono text-[#0a0a0a]">
                {formatTaka(totals.grandTotal)}
              </span>
            </div>
            <button
              type="button"
              onClick={onCheckout}
              className="group-arrow w-full mt-2 py-3 text-white font-semibold text-sm rounded-lg transition-all hover:opacity-90 active:scale-[0.98] inline-flex items-center justify-center gap-2"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              <span>পেমেন্ট ও অর্ডার করুন</span>
              <ArrowRight className="w-4 h-4 arrow-slide" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
