import { useState } from 'react';
import { ArrowLeft, Calendar, Minus, Plus, ShoppingCart, Truck } from 'lucide-react';
import type { AppRoute, CartItem, Category, Product, StoreSettings } from '../types';
import {
  formatTaka,
  getDiscountPercent,
  getEffectivePrice,
  getExpiryInfo,
} from '../utils/storeMath';
import { SmartImage } from '../components/SmartImage';
import { ProductCard } from '../components/ProductCard';

interface ProductDetailPageProps {
  product?: Product;
  allProducts: Product[];
  categories: Category[];
  settings: StoreSettings;
  cart: CartItem[];
  onNavigate: (route: AppRoute) => void;
  onAddToCart: (product: Product, qty: number) => void;
  onUpdateQty: (productId: string, qty: number) => void;
}

export function ProductDetailPage({
  product,
  allProducts,
  categories,
  settings,
  cart,
  onNavigate,
  onAddToCart,
  onUpdateQty,
}: ProductDetailPageProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) {
    return (
      <div className="animate-page-enter bg-white border border-[#e5e5e5] rounded-xl p-12 text-center space-y-3 my-8">
        <h1 className="text-xl font-bold text-[#0a0a0a]">পণ্যটি পাওয়া যায়নি</h1>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'products' })}
          className="px-5 py-2.5 text-sm font-semibold text-white rounded-lg"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          সব পণ্য দেখুন
        </button>
      </div>
    );
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const cat = categoryMap.get(product.categoryId);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const expiry = getExpiryInfo(product.expiryDate);
  const outOfStock = product.stock <= 0;

  const related = allProducts
    .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
    .slice(0, 6);

  return (
    <div className="animate-page-enter space-y-8 pb-8">
      {/* Breadcrumb */}
      <nav aria-label="ব্রেডক্রাম্ব" className="flex flex-wrap items-center gap-1.5 text-xs text-[#525252]">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'home' })}
          className="hover:text-[var(--brand-primary)] inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> হোম
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'products', category: product.categoryId })}
          className="hover:text-[var(--brand-primary)]"
        >
          {cat?.name ?? 'পণ্যসমূহ'}
        </button>
        <span>/</span>
        <span className="text-[#0a0a0a] font-medium truncate">{product.name}</span>
      </nav>

      {/* Main PDP Card */}
      <section className="bg-white border border-[#e5e5e5] rounded-xl p-5 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-[#f4f4f5] border border-[#e5e5e5]">
          <SmartImage
            src={product.imageUrl}
            alt={product.name}
            fallbackLabel={product.name}
            iconKey={cat?.iconKey}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex flex-col space-y-4">
          <div>
            <span className="text-xs font-medium text-[#525252]">
              {cat?.name ?? 'মুদি পণ্য'} · {product.unit}
            </span>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[#0a0a0a] leading-snug">
              {product.name}
            </h1>
          </div>

          <div className="flex items-baseline gap-3 tabular-nums">
            <span className="text-3xl font-bold" style={{ color: 'var(--brand-primary)' }}>
              {formatTaka(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <>
                <span className="text-base text-[#737373] line-through">
                  {formatTaka(product.price)}
                </span>
                <span className="text-xs font-semibold text-[#b91c1c]">-{discountPct}% ছাড়</span>
              </>
            )}
          </div>

          <div className="text-sm">
            {outOfStock ? (
              <span className="text-[#b91c1c] font-semibold">বর্তমানে স্টক শেষ</span>
            ) : (
              <span className="font-medium" style={{ color: 'var(--brand-primary)' }}>
                স্টকে আছে ({product.stock} পিস)
              </span>
            )}
          </div>

          <p className="text-sm sm:text-[15px] text-[#404040] leading-relaxed">
            {product.description || 'তাজা ও মানসম্মত মুদি পণ্য, দ্রুত হোম ডেলিভারি সুবিধা সহ।'}
          </p>

          {product.expiryDate && (
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#fafafa] border border-[#e5e5e5] text-sm">
              <Calendar className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-primary)' }} />
              <div>
                <span className="text-[#525252]">মেয়াদোত্তীর্ণের তারিখ: </span>
                <span className="font-mono font-medium text-[#0a0a0a]">{product.expiryDate}</span>
                <span className="mx-1.5 text-[#8a9992]">·</span>
                <span
                  className={`font-semibold ${
                    expiry.status === 'expired'
                      ? 'text-[#b91c1c]'
                      : expiry.status === 'expiring_soon'
                        ? 'text-[#b45309]'
                        : 'text-[#0a0a0a]'
                  }`}
                >
                  {expiry.label}
                </span>
              </div>
            </div>
          )}

          {/* Quantity Picker */}
          <div className="pt-2">
            <label className="block text-sm font-semibold text-[#0a0a0a] mb-2">
              কত পিস নেবেন?
            </label>
            <div className="flex items-center justify-between gap-4">
              <div className="inline-flex items-center border border-[#d4d4d8] rounded-lg overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="পরিমাণ কমান"
                  className="p-2.5 hover:bg-[#f4f4f5]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, product.stock)}
                  value={quantity}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    setQuantity(Number.isFinite(v) && v > 0 ? Math.min(v, Math.max(1, product.stock)) : 1);
                  }}
                  aria-label="পণ্যের সংখ্যা"
                  className="w-16 text-center font-mono font-semibold text-base focus:outline-none tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                  aria-label="পরিমাণ বাড়ান"
                  className="p-2.5 hover:bg-[#f4f4f5]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-xs text-[#525252]">মোট মূল্য</div>
                <div className="text-xl font-bold" style={{ color: 'var(--brand-primary)' }}>
                  {formatTaka(effectivePrice * quantity)}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => onAddToCart(product, quantity)}
              className="inline-flex items-center justify-center gap-2 py-3 border text-sm font-semibold rounded-lg transition-all active:scale-95 disabled:opacity-50"
              style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
            >
              <ShoppingCart className="w-4 h-4" />
              কার্টে যোগ করুন
            </button>
            <button
              type="button"
              disabled={outOfStock}
              onClick={() => {
                onAddToCart(product, quantity);
                onNavigate({ page: 'checkout' });
              }}
              className="py-3 text-white text-sm font-semibold rounded-lg transition-all active:scale-95 disabled:opacity-50"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              এখনই অর্ডার করুন
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#525252] pt-2 border-t border-[#f4f4f5]">
            <Truck className="w-4 h-4 shrink-0" style={{ color: 'var(--brand-primary)' }} />
            <span>
              {settings.deliveryRadiusKm} কিমি এলাকায় হোম ডেলিভারি মাত্র{' '}
              {formatTaka(settings.deliveryFee)}
            </span>
          </div>
        </div>
      </section>

      {/* Related Compact Products */}
      {related.length > 0 && (
        <section className="space-y-3.5">
          <h2 className="text-lg sm:text-xl font-bold text-[#0a0a0a]">একই ধরনের আরও পণ্য</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 sm:gap-3">
            {related.map((p, idx) => (
              <ProductCard
                key={p.id}
                product={p}
                index={idx}
                categoryName={cat?.name ?? 'মুদি পণ্য'}
                categoryIcon={cat?.iconKey}
                cartQuantity={cart.find((c) => c.productId === p.id)?.quantity ?? 0}
                onViewDetails={(item) => onNavigate({ page: 'product', productId: item.id })}
                onAdd={(item) => onAddToCart(item, 1)}
                onUpdateQty={onUpdateQty}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
