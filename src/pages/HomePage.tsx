import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Headphones,
  PackageSearch,
  Search,
  ShieldCheck,
  Tag,
  Truck,
} from 'lucide-react';
import type {
  AppRoute,
  Banner,
  CartItem,
  Category,
  DiscountCoupon,
  Product,
  StoreSettings,
} from '../types';
import { formatTaka } from '../utils/storeMath';
import { useScrollReveal } from '../hooks/useScrollReveal';
import { BannerSlider } from '../components/BannerSlider';
import { SmartImage } from '../components/SmartImage';
import { ProductCard } from '../components/ProductCard';

interface HomePageProps {
  banners: Banner[];
  categories: Category[];
  products: Product[];
  discounts: DiscountCoupon[];
  settings: StoreSettings;
  cart: CartItem[];
  onNavigate: (route: AppRoute) => void;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onApplyCoupon: (coupon: DiscountCoupon) => void;
}

const TRUST_ICONS = [Truck, ShieldCheck, Headphones];

export function HomePage({
  banners,
  categories,
  products,
  discounts,
  settings,
  cart,
  onNavigate,
  onAdd,
  onUpdateQty,
  onApplyCoupon,
}: HomePageProps) {
  const [searchInput, setSearchInput] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const catReveal = useScrollReveal<HTMLElement>();
  const prodReveal = useScrollReveal<HTMLElement>();
  const offersReveal = useScrollReveal<HTMLElement>();
  const trustReveal = useScrollReveal<HTMLElement>();
  const ctaReveal = useScrollReveal<HTMLElement>();

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const sortedCategories = categories.slice().sort((a, b) => a.order - b.order);

  // Pinned products always stay right at the front
  const sortedProducts = products.slice().sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
    return 0;
  });
  const featuredProducts = sortedProducts.slice(0, 14);
  const activeDiscounts = discounts.filter((d) => d.active);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (/^abd-/i.test(q)) {
      onNavigate({ page: 'pay', orderId: q.toUpperCase() });
      return;
    }
    onNavigate({ page: 'products', search: q || undefined });
  };

  const handleCopyCoupon = (c: DiscountCoupon) => {
    navigator.clipboard?.writeText(c.code).catch(() => {});
    onApplyCoupon(c);
    setCopiedCode(c.code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  return (
    <div className="animate-page-enter space-y-8 sm:space-y-10 pb-10">
      {/* Bold Search + Order Track Shortcut Bar */}
      <form onSubmit={handleSearch} className="flex flex-col md:flex-row md:items-center gap-2.5">
        <div className="relative flex-1 group">
          <Search className="w-4 h-4 text-[#404040] group-focus-within:text-[#0a0a0a] transition-colors absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none stroke-[2.4]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="পণ্য বা অর্ডার আইডি খুঁজুন..."
            aria-label="পণ্য খুঁজুন"
            className="w-full pl-10 pr-20 py-2.5 bg-white border-[1.5px] border-[#d4d4d8] rounded-xl text-sm font-bold text-[#0a0a0a] placeholder:text-[#737373] placeholder:font-semibold focus:outline-none focus:border-[#0a0a0a] transition-colors"
          />
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 text-xs font-extrabold text-white rounded-lg transition-all hover:opacity-85 active:scale-95"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            খুঁজুন
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'track' })}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border-[1.5px] border-[#0a0a0a] text-[#0a0a0a] hover:bg-[#0a0a0a] hover:text-white rounded-xl text-xs font-extrabold transition-all active:scale-95 whitespace-nowrap"
          >
            <PackageSearch className="w-4 h-4 stroke-[2.4]" />
            <span>অর্ডার ট্র্যাক</span>
          </button>
          <div className="flex items-center gap-1.5 px-3 py-2 bg-[#f4f4f5] rounded-xl text-xs font-bold text-[#171717] shrink-0">
            <Truck className="w-4 h-4 text-[#0a0a0a] shrink-0" />
            <span>
              {settings.deliveryRadiusKm} কিমি ·{' '}
              <strong className="font-mono font-extrabold text-[#0a0a0a]">
                {formatTaka(settings.deliveryFee)}
              </strong>
            </span>
          </div>
        </div>
      </form>

      {/* Ken Burns Hero Banner Slider */}
      <BannerSlider
        banners={banners}
        onBannerAction={(cat) =>
          onNavigate({ page: 'products', category: cat && cat !== 'all' ? cat : undefined })
        }
      />

      {/* Ultra-Compact Micro Category Tiles */}
      <section
        ref={catReveal.ref}
        className={`reveal-section space-y-3 ${catReveal.visible ? 'is-visible' : ''}`}
      >
        <div className="flex items-end justify-between gap-3 border-b-2 border-[#0a0a0a]/10 pb-2">
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0a0a0a]">
            {settings.categoriesTitle}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'categories' })}
            className="group-arrow inline-flex items-center gap-1 text-xs font-extrabold text-[#0a0a0a] hover:opacity-70 whitespace-nowrap transition-opacity"
          >
            <span>সব ({categories.length})</span>
            <ArrowRight className="w-3.5 h-3.5 arrow-slide stroke-[2.5]" />
          </button>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10 gap-1.5 sm:gap-2">
          {sortedCategories.slice(0, 20).map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              style={{ animationDelay: `${Math.min(idx, 16) * 24}ms` }}
              onClick={() => onNavigate({ page: 'products', category: cat.id })}
              className="animate-card-rise group p-1.5 rounded-lg bg-white border border-[#e5e5e5] hover:border-[#0a0a0a] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col items-center gap-1 text-center"
            >
              <div className="w-full max-w-[54px] aspect-square rounded-md overflow-hidden bg-[#f4f4f5]">
                <SmartImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  iconKey={cat.iconKey}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <span className="text-[10px] font-extrabold text-[#0a0a0a] leading-tight line-clamp-2">
                {cat.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Ultra-Compact Pinned-First Products Grid */}
      <section
        ref={prodReveal.ref}
        className={`reveal-section space-y-3 ${prodReveal.visible ? 'is-visible' : ''}`}
      >
        <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-[#0a0a0a]/10 pb-2">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#0a0a0a]">
              {settings.featuredTitle}
            </h2>
            {settings.featuredSubtitle && (
              <p className="text-xs font-bold text-[#404040] mt-0.5">{settings.featuredSubtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'products' })}
            className="group-arrow inline-flex items-center gap-1 text-xs font-extrabold text-[#0a0a0a] hover:opacity-70 whitespace-nowrap transition-opacity"
          >
            <span>সব পণ্য ({products.length})</span>
            <ArrowRight className="w-3.5 h-3.5 arrow-slide stroke-[2.5]" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2">
          {featuredProducts.map((product, idx) => {
            const cat = categoryMap.get(product.categoryId);
            const inCart = cart.find((c) => c.productId === product.id)?.quantity ?? 0;
            return (
              <ProductCard
                key={product.id}
                product={product}
                index={idx}
                categoryName={cat?.name ?? 'মুদি পণ্য'}
                categoryIcon={cat?.iconKey}
                cartQuantity={inCart}
                onViewDetails={(p) => onNavigate({ page: 'product', productId: p.id })}
                onAdd={onAdd}
                onUpdateQty={onUpdateQty}
              />
            );
          })}
        </div>
      </section>

      {/* Monochrome Offers Strip */}
      {activeDiscounts.length > 0 && (
        <section
          ref={offersReveal.ref}
          className={`reveal-section bg-white border-[1.5px] border-[#0a0a0a]/15 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${offersReveal.visible ? 'is-visible' : ''}`}
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0a0a0a] text-white flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4 stroke-[2.4]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-[#0a0a0a]">{settings.offersTitle}</h2>
              <p className="text-xs font-bold text-[#404040]">{settings.offersSubtitle}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeDiscounts.slice(0, 3).map((coupon) => (
              <button
                key={coupon.id}
                type="button"
                onClick={() => handleCopyCoupon(coupon)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border-[1.5px] border-[#0a0a0a] bg-[#fafafa] hover:bg-[#0a0a0a] hover:text-white text-[#0a0a0a] text-xs font-extrabold transition-all duration-200 active:scale-95"
              >
                <span className="font-mono font-extrabold">{coupon.code}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {coupon.type === 'percent' ? `${coupon.value}% ছাড়` : `${formatTaka(coupon.value)} ছাড়`}
                </span>
                {copiedCode === coupon.code ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigate({ page: 'offers' })}
              className="group-arrow inline-flex items-center gap-1 text-xs font-extrabold text-[#0a0a0a] hover:underline px-2"
            >
              <span>সব অফার</span>
              <ArrowRight className="w-3.5 h-3.5 arrow-slide stroke-[2.5]" />
            </button>
          </div>
        </section>
      )}

      {/* Trust Features Strip */}
      {settings.showTrustStrip && settings.trustFeatures.length > 0 && (
        <section
          ref={trustReveal.ref}
          className={`reveal-section grid grid-cols-1 md:grid-cols-3 gap-3 ${trustReveal.visible ? 'is-visible' : ''}`}
        >
          {settings.trustFeatures.map((feat, i) => {
            const Icon = TRUST_ICONS[i % TRUST_ICONS.length];
            return (
              <div
                key={`${feat.title}-${i}`}
                className="bg-white border border-[#e5e5e5] rounded-xl p-4 flex items-start gap-3 hover:border-[#0a0a0a] transition-colors duration-200"
              >
                <div className="w-9 h-9 rounded-lg bg-[#0a0a0a] text-white flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 stroke-[2.2]" />
                </div>
                <div>
                  <h3 className="font-display text-sm sm:text-base font-extrabold text-[#0a0a0a]">{feat.title}</h3>
                  <p className="text-xs font-semibold text-[#404040] mt-0.5 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Editorial Black CTA Banner */}
      {settings.ctaBannerTitle && (
        <section
          ref={ctaReveal.ref}
          className={`reveal-section bg-[#0a0a0a] text-white rounded-2xl p-6 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5 ${ctaReveal.visible ? 'is-visible' : ''}`}
        >
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight">
              {settings.ctaBannerTitle}
            </h2>
            <p className="text-sm font-semibold text-white/80 mt-1.5 max-w-xl leading-relaxed">
              {settings.ctaBannerSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'products' })}
            className="group-arrow inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-extrabold bg-white text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg transition-all active:scale-95 whitespace-nowrap shrink-0 shadow-md"
          >
            <span>{settings.ctaBannerButton || 'সব পণ্য দেখুন'}</span>
            <ArrowRight className="w-4 h-4 arrow-slide stroke-[2.5]" />
          </button>
        </section>
      )}
    </div>
  );
}
