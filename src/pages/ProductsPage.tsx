import { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { AppRoute, CartItem, Category, Product } from '../types';
import { getDiscountPercent, getEffectivePrice } from '../utils/storeMath';
import { ProductCard } from '../components/ProductCard';

interface ProductsPageProps {
  products: Product[];
  categories: Category[];
  cart: CartItem[];
  initialCategory?: string;
  initialOffersOnly?: boolean;
  initialSearch?: string;
  onNavigate: (route: AppRoute) => void;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, qty: number) => void;
}

type SortKey = 'default' | 'price_asc' | 'price_desc' | 'discount' | 'name';

export function ProductsPage({
  products,
  categories,
  cart,
  initialCategory,
  initialOffersOnly,
  initialSearch,
  onNavigate,
  onAdd,
  onUpdateQty,
}: ProductsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || 'all');
  const [offersOnly, setOffersOnly] = useState(Boolean(initialOffersOnly));
  const [searchQuery, setSearchQuery] = useState(initialSearch || '');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const [visibleCount, setVisibleCount] = useState(30);

  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const base = products.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (offersOnly && getDiscountPercent(p) <= 0) return false;
      if (q) {
        const catName = categoryMap.get(p.categoryId)?.name.toLowerCase() ?? '';
        return (
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          catName.includes(q)
        );
      }
      return true;
    });

    const byPin = (a: Product, b: Product) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      return 0;
    };

    if (sortBy === 'price_asc') {
      return [...base].sort((a, b) => byPin(a, b) || getEffectivePrice(a) - getEffectivePrice(b));
    }
    if (sortBy === 'price_desc') {
      return [...base].sort((a, b) => byPin(a, b) || getEffectivePrice(b) - getEffectivePrice(a));
    }
    if (sortBy === 'discount') {
      return [...base].sort((a, b) => byPin(a, b) || getDiscountPercent(b) - getDiscountPercent(a));
    }
    if (sortBy === 'name') {
      return [...base].sort((a, b) => byPin(a, b) || a.name.localeCompare(b.name));
    }
    return [...base].sort(byPin);
  }, [products, selectedCategory, offersOnly, searchQuery, sortBy, categoryMap]);

  return (
    <div className="animate-page-enter space-y-5 pb-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#525252] hover:text-[var(--brand-primary)] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> হোমপেজে ফিরুন
          </button>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0a0a0a]">
            {selectedCategory === 'all'
              ? offersOnly
                ? 'ছাড়যুক্ত পণ্যসমূহ'
                : 'সকল পণ্য'
              : categoryMap.get(selectedCategory)?.name ?? 'পণ্যসমূহ'}
          </h1>
          <p className="text-xs sm:text-sm font-bold text-[#404040]">
            মোট {filtered.length}টি পণ্য পাওয়া গেছে
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-none sm:w-64">
            <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(30);
              }}
              placeholder="পণ্য খুঁজুন..."
              aria-label="পণ্য খুঁজুন"
              className="w-full pl-9 pr-3 py-2 bg-white border border-[#e5e5e5] rounded-lg text-sm focus:outline-none focus:border-[var(--brand-primary)]"
            />
          </div>

          <select
            aria-label="পণ্য সাজানোর ক্রম"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-3 py-2 bg-white border border-[#e5e5e5] rounded-lg text-sm text-[#0a0a0a]"
          >
            <option value="default">ডিফল্ট ক্রম</option>
            <option value="price_asc">দাম: কম থেকে বেশি</option>
            <option value="price_desc">দাম: বেশি থেকে কম</option>
            <option value="discount">সর্বোচ্চ ছাড়</option>
            <option value="name">নাম অনুযায়ী</option>
          </select>

          <button
            type="button"
            onClick={() => setOffersOnly((v) => !v)}
            className={`px-3 py-2 rounded-lg border text-xs sm:text-sm font-semibold transition-all active:scale-95 ${
              offersOnly
                ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                : 'bg-white text-[#404040] border-[#e5e5e5] hover:border-[#0a0a0a]'
            }`}
          >
            শুধু ছাড়যুক্ত
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => {
            setSelectedCategory('all');
            setVisibleCount(30);
          }}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
            selectedCategory === 'all'
              ? 'text-white border-transparent'
              : 'bg-white text-[#404040] border-[#e5e5e5] hover:border-[var(--brand-primary)]'
          }`}
          style={selectedCategory === 'all' ? { backgroundColor: 'var(--brand-primary)' } : undefined}
        >
          সব ({products.length})
        </button>
        {categories.map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.id);
                setVisibleCount(30);
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-white text-[#404040] border-[#e5e5e5] hover:border-[var(--brand-primary)]'
              }`}
              style={active ? { backgroundColor: 'var(--brand-primary)' } : undefined}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Dense Compact Product Grid (5-6 small cards per row on desktop) */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e5e5e5] rounded-xl p-12 text-center space-y-2">
          <p className="font-bold text-[#0a0a0a]">কোনো পণ্য পাওয়া যায়নি</p>
          <p className="text-sm text-[#525252]">ফিল্টার বা সার্চ পরিবর্তন করে আবার চেষ্টা করুন।</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setOffersOnly(false);
              setSearchQuery('');
            }}
            className="mt-2 px-4 py-2 text-sm font-semibold text-white rounded-lg"
            style={{ backgroundColor: 'var(--brand-primary)' }}
          >
            সব পণ্য দেখুন
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2">
            {filtered.slice(0, visibleCount).map((product, idx) => {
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

          {filtered.length > visibleCount && (
            <div className="pt-4 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((n) => n + 30)}
                className="px-6 py-2.5 bg-white border text-sm font-semibold rounded-lg transition-colors hover:bg-[var(--brand-primary-soft)]"
                style={{
                  borderColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary)',
                }}
              >
                আরও পণ্য দেখুন ({filtered.length - visibleCount}টি বাকি)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
