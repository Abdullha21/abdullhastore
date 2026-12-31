import { useMemo, useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { AppRoute, Category, Product } from '../types';
import { SmartImage } from '../components/SmartImage';

interface CategoriesPageProps {
  categories: Category[];
  products: Product[];
  onNavigate: (route: AppRoute) => void;
}

export function CategoriesPage({ categories, products, onNavigate }: CategoriesPageProps) {
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of products) {
      map.set(p.categoryId, (map.get(p.categoryId) ?? 0) + 1);
    }
    return map;
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .slice()
      .sort((a, b) => a.order - b.order)
      .filter((c) => (!q ? true : c.name.toLowerCase().includes(q)));
  }, [categories, query]);

  return (
    <div className="animate-page-enter space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#525252] hover:text-[var(--brand-primary)] mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> হোমপেজে ফিরুন
          </button>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0a0a0a]">
            সকল ক্যাটাগরি ({filtered.length})
          </h1>
          <p className="text-sm text-[#525252]">
            যেকোনো ক্যাটাগরিতে ক্লিক করে সেই বিভাগের সব পণ্য দেখুন।
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ক্যাটাগরি খুঁজুন..."
            aria-label="ক্যাটাগরি খুঁজুন"
            className="w-full pl-9 pr-3 py-2 bg-white border border-[#e5e5e5] rounded-lg text-sm focus:outline-none focus:border-[var(--brand-primary)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e5e5e5] rounded-xl p-10 text-center text-sm text-[#525252]">
          কোনো ক্যাটাগরি পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2 sm:gap-2.5">
          {filtered.map((cat, idx) => (
            <button
              key={cat.id}
              type="button"
              style={{ animationDelay: `${Math.min(idx, 16) * 24}ms` }}
              onClick={() => onNavigate({ page: 'products', category: cat.id })}
              className="animate-card-rise group bg-white border border-[#e5e5e5] hover:border-[#0a0a0a] rounded-lg p-2 flex flex-col items-center text-center transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="w-full max-w-[68px] aspect-square rounded-md overflow-hidden bg-[#f4f4f5]">
                <SmartImage
                  src={cat.imageUrl}
                  alt={cat.name}
                  iconKey={cat.iconKey}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                />
              </div>
              <div className="mt-1.5 text-[11px] font-extrabold text-[#0a0a0a] leading-tight line-clamp-2">
                {cat.name}
              </div>
              <div className="text-[10px] font-bold text-[#525252] mt-0.5 tabular-nums">
                {counts.get(cat.id) ?? 0}টি পণ্য
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
