import { useState } from 'react';
import { ArrowLeft, Check, Copy, Tag } from 'lucide-react';
import type { AppRoute, CartItem, Category, DiscountCoupon, Product } from '../types';
import { formatTaka, getDiscountPercent } from '../utils/storeMath';
import { ProductCard } from '../components/ProductCard';

interface OffersPageProps {
  discounts: DiscountCoupon[];
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  onNavigate: (route: AppRoute) => void;
  onApplyCoupon: (coupon: DiscountCoupon) => void;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, qty: number) => void;
}

export function OffersPage({
  discounts,
  products,
  categories,
  cart,
  onNavigate,
  onApplyCoupon,
  onAdd,
  onUpdateQty,
}: OffersPageProps) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const activeCoupons = discounts.filter((d) => d.active);
  const discountedProducts = products
    .filter((p) => getDiscountPercent(p) > 0)
    .sort((a, b) => (Boolean(a.pinned) === Boolean(b.pinned) ? 0 : a.pinned ? -1 : 1));

  const handleCopy = (coupon: DiscountCoupon) => {
    navigator.clipboard?.writeText(coupon.code).catch(() => {});
    onApplyCoupon(coupon);
    setCopiedCode(coupon.code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <div className="animate-page-enter space-y-8 pb-8">
      <div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#525252] hover:text-[var(--brand-primary)] mb-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> হোমপেজে ফিরুন
        </button>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0a0a0a]">অফার ও ডিসকাউন্ট কুপন</h1>
        <p className="text-sm text-[#525252]">
          চলমান কুপন কোড কপি করুন এবং ছাড়যুক্ত পণ্য অর্ডার করুন।
        </p>
      </div>

      {/* Coupons */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0a0a0a] inline-flex items-center gap-2">
          <Tag className="w-5 h-5" style={{ color: 'var(--brand-primary)' }} />
          সক্রিয় কুপন কোড ({activeCoupons.length})
        </h2>
        {activeCoupons.length === 0 ? (
          <div className="bg-white border border-[#e5e5e5] rounded-xl p-8 text-center text-sm text-[#525252]">
            বর্তমানে কোনো সক্রিয় কুপন নেই।
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeCoupons.map((c, idx) => (
              <div
                key={c.id}
                style={{ animationDelay: `${idx * 50}ms` }}
                className="animate-card-rise bg-white border border-[#e5e5e5] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[var(--brand-primary)] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-lg font-bold"
                      style={{ color: 'var(--brand-primary)' }}
                    >
                      {c.code}
                    </span>
                    <span className="text-xs font-semibold text-[#b91c1c]">
                      {c.type === 'percent' ? `${c.value}% ছাড়` : `${formatTaka(c.value)} ছাড়`}
                    </span>
                  </div>
                  <p className="text-sm text-[#404040] mt-1.5">{c.description}</p>
                  <p className="text-xs text-[#525252] mt-1">
                    ন্যূনতম অর্ডার {formatTaka(c.minOrder)}
                    {c.expiryDate ? ` · মেয়াদ ${c.expiryDate}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(c)}
                  className="inline-flex items-center justify-center gap-1.5 py-2 text-sm font-semibold text-white rounded-lg transition-all active:scale-95"
                  style={{ backgroundColor: 'var(--brand-primary)' }}
                >
                  {copiedCode === c.code ? (
                    <>
                      <Check className="w-4 h-4" /> কপি ও প্রয়োগ হয়েছে
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" /> কুপন কপি ও প্রয়োগ করুন
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Discounted Products */}
      <section className="space-y-3.5">
        <h2 className="text-lg font-bold text-[#0a0a0a]">
          ছাড়যুক্ত পণ্য ({discountedProducts.length})
        </h2>
        {discountedProducts.length === 0 ? (
          <div className="bg-white border border-[#e5e5e5] rounded-xl p-8 text-center text-sm text-[#525252]">
            এই মুহূর্তে আলাদাভাবে ডিসকাউন্ট দেওয়া কোনো পণ্য নেই। নতুন অফার এলেই এখানে দেখা যাবে।
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2">
            {discountedProducts.map((p, idx) => {
              const cat = categoryMap.get(p.categoryId);
              return (
                <ProductCard
                  key={p.id}
                  product={p}
                  index={idx}
                  categoryName={cat?.name ?? 'মুদি পণ্য'}
                  categoryIcon={cat?.iconKey}
                  cartQuantity={cart.find((it) => it.productId === p.id)?.quantity ?? 0}
                  onViewDetails={(item) => onNavigate({ page: 'product', productId: item.id })}
                  onAdd={onAdd}
                  onUpdateQty={onUpdateQty}
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
