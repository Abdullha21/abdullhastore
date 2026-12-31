import { useMemo, useState } from 'react';
import { Check, Pencil, Pin, Plus, Search, Trash2 } from 'lucide-react';
import type { Banner, Category, DiscountCoupon, Product, Supplier } from '../../types';
import { formatTaka, getDiscountPercent, getExpiryInfo } from '../../utils/storeMath';
import { SmartImage } from '../SmartImage';

/* ================= PRODUCTS TAB ================= */
interface AdminProductsTabProps {
  products: Product[];
  categories: Category[];
  suppliers: Supplier[];
  onSave: (product: Product) => void;
  onDelete: (id: string) => void;
}

const EMPTY_PRODUCT: Product = {
  id: '',
  name: '',
  categoryId: 'rice-dal',
  price: 0,
  discountPrice: undefined,
  unit: '১ কেজি',
  stock: 20,
  imageUrl: '',
  description: '',
  expiryDate: '',
  pinned: false,
  supplierId: '',
  supplierName: '',
};

export function AdminProductsTab({
  products,
  categories,
  suppliers,
  onSave,
  onDelete,
}: AdminProductsTabProps) {
  const [form, setForm] = useState<Product>({
    ...EMPTY_PRODUCT,
    categoryId: categories[0]?.id ?? 'rice-dal',
  });
  const [editing, setEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [inlineDiscounts, setInlineDiscounts] = useState<Record<string, string>>({});
  const [savedRowId, setSavedRowId] = useState<string | null>(null);

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (supplierFilter === 'unassigned') {
          if (p.supplierId) return false;
        } else if (supplierFilter !== 'all') {
          if (p.supplierId !== supplierFilter) return false;
        }
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.unit.toLowerCase().includes(q) ||
          (p.supplierName ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return 0;
      });
  }, [products, searchQuery, supplierFilter]);

  const handleTogglePin = (p: Product) => {
    onSave({ ...p, pinned: !p.pinned });
  };

  const handleAssignSupplier = (p: Product, nextSupplierId: string) => {
    const sup = suppliers.find((s) => s.id === nextSupplierId);
    onSave({
      ...p,
      supplierId: sup ? sup.id : undefined,
      supplierName: sup ? sup.name : undefined,
    });
    setSavedRowId(p.id);
    window.setTimeout(() => setSavedRowId((curr) => (curr === p.id ? null : curr)), 1200);
  };

  const handleApplyInlineDiscount = (p: Product) => {
    const rawVal = inlineDiscounts[p.id];
    const parsed = rawVal !== undefined && rawVal.trim() !== '' ? Number(rawVal) : 0;
    const validDiscount = parsed > 0 && parsed < p.price ? Math.round(parsed) : undefined;
    onSave({ ...p, discountPrice: validDiscount });
    setSavedRowId(p.id);
    window.setTimeout(() => setSavedRowId((curr) => (curr === p.id ? null : curr)), 1400);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || form.price <= 0) return;
    const selectedSup = suppliers.find((s) => s.id === form.supplierId);
    const saved: Product = {
      ...form,
      id: form.id || `prd-${Date.now().toString(36)}`,
      name: form.name.trim(),
      price: Number(form.price),
      discountPrice:
        form.discountPrice && Number(form.discountPrice) > 0 && Number(form.discountPrice) < Number(form.price)
          ? Number(form.discountPrice)
          : undefined,
      stock: Math.max(0, Number(form.stock)),
      imageUrl: form.imageUrl.trim(),
      expiryDate: form.expiryDate?.trim() || undefined,
      pinned: Boolean(form.pinned),
      supplierId: selectedSup ? selectedSup.id : undefined,
      supplierName: selectedSup ? selectedSup.name : undefined,
    };
    onSave(saved);
    setForm({ ...EMPTY_PRODUCT, categoryId: categories[0]?.id ?? 'rice-dal' });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#0a0a0a]">
            {editing ? 'পণ্য সম্পাদনা করুন' : 'নতুন পণ্য যোগ করুন'}
          </h2>
          {editing && (
            <button
              type="button"
              onClick={() => {
                setForm({ ...EMPTY_PRODUCT, categoryId: categories[0]?.id ?? 'rice-dal' });
                setEditing(false);
              }}
              className="text-xs font-bold text-[#525252] hover:text-[#0a0a0a]"
            >
              বাতিল করুন
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="prd-name" className="block text-xs font-bold text-[#262626] mb-1">
              পণ্যের নাম *
            </label>
            <input
              id="prd-name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="যেমন: নাজিরশাইল চাল"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="prd-cat" className="block text-xs font-bold text-[#262626] mb-1">
              ক্যাটাগরি
            </label>
            <select
              id="prd-cat"
              value={form.categoryId}
              onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prd-supplier" className="block text-xs font-bold text-[#262626] mb-1">
              সাপ্লায়ার নির্বাচন
            </label>
            <select
              id="prd-supplier"
              value={form.supplierId ?? ''}
              onChange={(e) => {
                const sup = suppliers.find((s) => s.id === e.target.value);
                setForm((f) => ({
                  ...f,
                  supplierId: sup ? sup.id : '',
                  supplierName: sup ? sup.name : '',
                }));
              }}
              className="w-full px-3 py-2 text-sm font-bold border border-[#d4d4d8] rounded-lg bg-white"
            >
              <option value="">নির্ধারিত নয় (সাপ্লায়ার বাছাই করুন)</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.company ? `— ${s.company}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="prd-unit" className="block text-xs font-bold text-[#262626] mb-1">
              পরিমাণ / ইউনিট *
            </label>
            <input
              id="prd-unit"
              required
              value={form.unit}
              onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              placeholder="১ কেজি / ৫০০ গ্রাম / ১২ পিস"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="prd-price" className="block text-xs font-bold text-[#262626] mb-1">
              মূল দাম (৳) *
            </label>
            <input
              id="prd-price"
              type="number"
              required
              min={1}
              value={form.price || ''}
              onChange={(e) => setForm((f) => ({ ...f, price: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>

          <div>
            <label htmlFor="prd-disc" className="block text-xs font-bold text-[#262626] mb-1">
              ডিসকাউন্ট দাম (৳) — ঐচ্ছিক
            </label>
            <input
              id="prd-disc"
              type="number"
              min={0}
              value={form.discountPrice ?? ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  discountPrice: e.target.value ? Number(e.target.value) : undefined,
                }))
              }
              placeholder="ছাড়ের পর দাম"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>

          <div>
            <label htmlFor="prd-stock" className="block text-xs font-bold text-[#262626] mb-1">
              স্টক সংখ্যা *
            </label>
            <input
              id="prd-stock"
              type="number"
              required
              min={0}
              value={form.stock}
              onChange={(e) => setForm((f) => ({ ...f, stock: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>

          <div>
            <label htmlFor="prd-exp" className="block text-xs font-bold text-[#262626] mb-1">
              মেয়াদোত্তীর্ণের তারিখ (কতদিন আছে)
            </label>
            <input
              id="prd-exp"
              type="date"
              value={form.expiryDate ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>

          <div>
            <label htmlFor="prd-img" className="block text-xs font-bold text-[#262626] mb-1">
              পণ্যের ইমেজ লিংক (Image URL)
            </label>
            <input
              id="prd-img"
              value={form.imageUrl}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              placeholder="https://example.com/product.jpg"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prd-desc" className="block text-xs font-bold text-[#262626] mb-1">
            বিবরণ
          </label>
          <textarea
            id="prd-desc"
            rows={2}
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            placeholder="পণ্য সম্পর্কে সংক্ষিপ্ত তথ্য..."
            className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-sm font-bold text-[#0a0a0a] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.pinned)}
              onChange={(e) => setForm((f) => ({ ...f, pinned: e.target.checked }))}
              className="w-4 h-4 accent-[#0a0a0a]"
            />
            <Pin className="w-4 h-4" />
            পিন করে সবার সামনে রাখুন
          </label>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-lg active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4" />
            {editing ? 'পরিবর্তন সংরক্ষণ করুন' : 'পণ্য যোগ করুন'}
          </button>
        </div>
      </form>

      {/* Product List with Quick Pin + Supplier Filter/Assign + Quick Inline Discount */}
      <div className="bg-white border border-[#e5e5e5] rounded-xl overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#e5e5e5] flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="font-extrabold text-sm text-[#0a0a0a]">
            মোট পণ্য ({displayedProducts.length} / {products.length}) · পিন করা:{' '}
            {products.filter((p) => p.pinned).length}
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              aria-label="সাপ্লায়ার অনুযায়ী ফিল্টার"
              className="px-3 py-1.5 text-xs font-bold border border-[#d4d4d8] rounded-lg bg-white"
            >
              <option value="all">সব সাপ্লায়ার</option>
              <option value="unassigned">নির্ধারিত নয়</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="পণ্য বা সাপ্লায়ার খুঁজুন..."
                className="w-full pl-9 pr-3 py-1.5 text-xs font-bold border border-[#d4d4d8] rounded-lg"
              />
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs font-bold text-[#404040] bg-[#fafafa] border-b border-[#e5e5e5]">
                <th className="px-3 py-2.5">পিন</th>
                <th className="px-3 py-2.5">পণ্য</th>
                <th className="px-3 py-2.5">সাপ্লায়ার</th>
                <th className="px-3 py-2.5">মূল দাম</th>
                <th className="px-3 py-2.5">দ্রুত ডিসকাউন্ট (৳)</th>
                <th className="px-3 py-2.5">স্টক</th>
                <th className="px-3 py-2.5">মেয়াদ</th>
                <th className="px-3 py-2.5 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f4f4f5]">
              {displayedProducts.map((p) => {
                const disc = getDiscountPercent(p);
                const exp = getExpiryInfo(p.expiryDate);
                const draftDisc =
                  inlineDiscounts[p.id] !== undefined
                    ? inlineDiscounts[p.id]
                    : p.discountPrice !== undefined
                      ? String(p.discountPrice)
                      : '';
                return (
                  <tr key={p.id} className={p.pinned ? 'bg-[#fafafa]' : 'hover:bg-[#fafbfa]'}>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => handleTogglePin(p)}
                        aria-label={p.pinned ? `${p.name} আনপিন করুন` : `${p.name} পিন করুন`}
                        title={p.pinned ? 'পিন সরান' : 'সামনে পিন করুন'}
                        className={`p-1.5 rounded-lg border transition-all active:scale-90 ${
                          p.pinned
                            ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                            : 'bg-white text-[#737373] border-[#e5e5e5] hover:border-[#0a0a0a] hover:text-[#0a0a0a]'
                        }`}
                      >
                        <Pin className={`w-3.5 h-3.5 ${p.pinned ? 'fill-white' : ''}`} />
                      </button>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <SmartImage
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-9 h-9 rounded-lg object-cover border border-[#e5e5e5] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[#0a0a0a] truncate max-w-[180px] flex items-center gap-1.5">
                            <span>{p.name}</span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#525252]">{p.unit}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <select
                        value={p.supplierId ?? ''}
                        onChange={(e) => handleAssignSupplier(p, e.target.value)}
                        aria-label={`${p.name} সাপ্লায়ার নির্বাচন`}
                        className="max-w-[155px] px-2 py-1 text-[11px] font-bold border border-[#d4d4d8] rounded-md bg-white text-[#0a0a0a] hover:border-[#0a0a0a] transition-colors"
                      >
                        <option value="">নির্ধারিত নয়</option>
                        {suppliers.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                      <div className="font-extrabold text-[#0a0a0a]">{formatTaka(p.price)}</div>
                      {disc > 0 && (
                        <div className="text-[11px] font-bold text-[#b91c1c]">
                          ছাড়: {formatTaka(p.discountPrice ?? p.price)} (-{disc}%)
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={Math.max(0, p.price - 1)}
                          value={draftDisc}
                          onChange={(e) =>
                            setInlineDiscounts((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          placeholder="দাম (৳)"
                          aria-label={`${p.name} ডিসকাউন্ট দাম`}
                          className="w-20 px-2 py-1 text-xs font-mono font-bold border border-[#d4d4d8] rounded-md"
                        />
                        <button
                          type="button"
                          onClick={() => handleApplyInlineDiscount(p)}
                          title="ডিসকাউন্ট সেভ করুন"
                          className="px-2 py-1 rounded-md bg-[#0a0a0a] text-white text-[11px] font-bold hover:opacity-85 active:scale-95"
                        >
                          {savedRowId === p.id ? <Check className="w-3.5 h-3.5" /> : 'সেভ'}
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono font-bold tabular-nums">{p.stock}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      {p.expiryDate ? (
                        <div>
                          <div className="font-mono text-xs text-[#0a0a0a]">{p.expiryDate}</div>
                          <div
                            className={`text-[11px] font-bold ${
                              exp.status === 'expired'
                                ? 'text-[#b91c1c]'
                                : exp.status === 'expiring_soon'
                                  ? 'text-[#b45309]'
                                  : 'text-[#0a0a0a]'
                            }`}
                          >
                            {exp.label}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#8a9992]">নির্ধারিত নয়</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setForm({ ...p, supplierId: p.supplierId ?? '', supplierName: p.supplierName ?? '' });
                          setEditing(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        aria-label={`${p.name} সম্পাদনা`}
                        className="p-1.5 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg mr-1"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(p.id)}
                        aria-label={`${p.name} মুছুন`}
                        className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ================= BANNERS TAB ================= */
interface AdminBannersTabProps {
  banners: Banner[];
  categories: Category[];
  onSave: (banner: Banner) => void;
  onDelete: (id: string) => void;
}

export function AdminBannersTab({ banners, categories, onSave, onDelete }: AdminBannersTabProps) {
  const [form, setForm] = useState<Banner>({
    id: '',
    title: '',
    subtitle: '',
    ctaText: 'পণ্য দেখুন',
    targetCategory: 'all',
    imageUrl: '',
    active: true,
    order: banners.length + 1,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    onSave({
      ...form,
      id: form.id || `bnr-${Date.now().toString(36)}`,
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      imageUrl: form.imageUrl.trim(),
      order: Number(form.order) || 1,
    });
    setForm({
      id: '',
      title: '',
      subtitle: '',
      ctaText: 'পণ্য দেখুন',
      targetCategory: 'all',
      imageUrl: '',
      active: true,
      order: banners.length + 2,
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#0a0a0a]">
          {form.id ? 'ব্যানার আপডেট করুন' : 'নতুন ব্যানার স্লাইড যোগ করুন'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="bnr-title" className="block text-xs font-semibold text-[#404040] mb-1">
              ব্যানার শিরোনাম *
            </label>
            <input
              id="bnr-title"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="bnr-img" className="block text-xs font-semibold text-[#404040] mb-1">
              ব্যানার ইমেজ লিংক (URL)
            </label>
            <input
              id="bnr-img"
              value={form.imageUrl}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              placeholder="https://example.com/banner.jpg"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="bnr-sub" className="block text-xs font-semibold text-[#404040] mb-1">
              উপ-শিরোনাম
            </label>
            <input
              id="bnr-sub"
              value={form.subtitle}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="bnr-cta" className="block text-xs font-semibold text-[#404040] mb-1">
              বাটন লেখা
            </label>
            <input
              id="bnr-cta"
              value={form.ctaText}
              onChange={(e) => setForm((f) => ({ ...f, ctaText: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="bnr-cat" className="block text-xs font-semibold text-[#404040] mb-1">
              ক্লিক করলে যাবে (ক্যাটাগরি)
            </label>
            <select
              id="bnr-cat"
              value={form.targetCategory}
              onChange={(e) => setForm((f) => ({ ...f, targetCategory: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg bg-white"
            >
              <option value="all">সব পণ্য</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-[#0a0a0a]">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            চালু রাখুন
          </label>
          <button
            type="submit"
            className="px-5 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-semibold rounded-lg"
          >
            {form.id ? 'আপডেট করুন' : 'ব্যানার যোগ করুন'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {banners.map((b) => (
          <div key={b.id} className="bg-white border border-[#e5e5e5] rounded-xl overflow-hidden">
            <SmartImage src={b.imageUrl} alt={b.title} className="w-full h-36 object-cover" />
            <div className="p-4 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-sm text-[#0a0a0a] line-clamp-1">{b.title}</div>
                <div className="text-xs text-[#525252] line-clamp-1 mt-0.5">{b.subtitle}</div>
                <div className="text-xs mt-1 font-medium text-[#0a0a0a]">
                  {b.active ? 'সক্রিয়' : 'বন্ধ'}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setForm(b)}
                  aria-label="ব্যানার সম্পাদনা"
                  className="p-1.5 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(b.id)}
                  aria-label="ব্যানার মুছুন"
                  className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= CATEGORIES TAB ================= */
interface AdminCategoriesTabProps {
  categories: Category[];
  onSave: (category: Category) => void;
  onDelete: (id: string) => void;
}

export function AdminCategoriesTab({ categories, onSave, onDelete }: AdminCategoriesTabProps) {
  const [form, setForm] = useState<Category>({
    id: '',
    name: '',
    imageUrl: '',
    iconKey: 'grain',
    order: categories.length + 1,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      ...form,
      id: form.id || `cat-${Date.now().toString(36)}`,
      name: form.name.trim(),
      imageUrl: form.imageUrl.trim(),
      order: Number(form.order) || 1,
    });
    setForm({ id: '', name: '', imageUrl: '', iconKey: 'grain', order: categories.length + 2 });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#0a0a0a]">
          {form.id ? 'ক্যাটাগরি সম্পাদনা' : 'নতুন ক্যাটাগরি যোগ করুন'}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="cat-name" className="block text-xs font-semibold text-[#404040] mb-1">
              নাম *
            </label>
            <input
              id="cat-name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="যেমন: বেকারি ও ব্রেড"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="cat-img" className="block text-xs font-semibold text-[#404040] mb-1">
              ছবির লিংক (URL)
            </label>
            <input
              id="cat-img"
              value={form.imageUrl}
              onChange={(e) => setForm((f) => ({ ...f, imageUrl: e.target.value }))}
              placeholder="https://example.com/category.jpg"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="cat-icon" className="block text-xs font-semibold text-[#404040] mb-1">
              ফলব্যাক আইকন
            </label>
            <select
              id="cat-icon"
              value={form.iconKey}
              onChange={(e) => setForm((f) => ({ ...f, iconKey: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg bg-white"
            >
              <option value="grain">চাল ও ডাল</option>
              <option value="oil">তেল ও ঘি</option>
              <option value="produce">সবজি ও ফল</option>
              <option value="dairy">দুধ ও ডিম</option>
              <option value="spice">মসলা</option>
              <option value="tea">চা ও বিস্কুট</option>
              <option value="drink">পানীয়</option>
              <option value="clean">পরিচ্ছন্নতা</option>
            </select>
          </div>
        </div>
        <button
          type="submit"
          className="px-5 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-semibold rounded-lg"
        >
          {form.id ? 'আপডেট করুন' : 'ক্যাটাগরি যোগ করুন'}
        </button>
      </form>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {categories.map((c) => (
          <div key={c.id} className="bg-white border border-[#e5e5e5] rounded-xl p-3 flex flex-col gap-2">
            <SmartImage
              src={c.imageUrl}
              alt={c.name}
              iconKey={c.iconKey}
              className="w-full aspect-square rounded-lg object-cover border border-[#e5e5e5]"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#0a0a0a] truncate">{c.name}</span>
              <div className="flex shrink-0">
                <button
                  type="button"
                  onClick={() => setForm(c)}
                  aria-label={`${c.name} সম্পাদনা`}
                  className="p-1 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c.id)}
                  aria-label={`${c.name} মুছুন`}
                  className="p-1 text-[#b91c1c] hover:bg-[#fef2f2] rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= DISCOUNTS TAB ================= */
interface AdminDiscountsTabProps {
  discounts: DiscountCoupon[];
  onSave: (coupon: DiscountCoupon) => void;
  onDelete: (id: string) => void;
}

export function AdminDiscountsTab({ discounts, onSave, onDelete }: AdminDiscountsTabProps) {
  const [form, setForm] = useState<DiscountCoupon>({
    id: '',
    code: '',
    type: 'flat',
    value: 20,
    minOrder: 200,
    expiryDate: '',
    active: true,
    description: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || form.value <= 0) return;
    onSave({
      ...form,
      id: form.id || `cpn-${Date.now().toString(36)}`,
      code: form.code.trim().toUpperCase(),
      value: Number(form.value),
      minOrder: Math.max(0, Number(form.minOrder)),
      expiryDate: form.expiryDate?.trim() || undefined,
    });
    setForm({
      id: '',
      code: '',
      type: 'flat',
      value: 20,
      minOrder: 200,
      expiryDate: '',
      active: true,
      description: '',
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#0a0a0a]">নতুন ডিসকাউন্ট / কুপন তৈরি করুন</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="cpn-code" className="block text-xs font-semibold text-[#404040] mb-1">
              কুপন কোড *
            </label>
            <input
              id="cpn-code"
              required
              value={form.code}
              onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))}
              placeholder="EID50"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono uppercase"
            />
          </div>
          <div>
            <label htmlFor="cpn-type" className="block text-xs font-semibold text-[#404040] mb-1">
              ছাড়ের ধরন
            </label>
            <select
              id="cpn-type"
              value={form.type}
              onChange={(e) =>
                setForm((f) => ({ ...f, type: e.target.value as DiscountCoupon['type'] }))
              }
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg bg-white"
            >
              <option value="flat">নির্দিষ্ট টাকা (৳)</option>
              <option value="percent">শতাংশ (%)</option>
            </select>
          </div>
          <div>
            <label htmlFor="cpn-val" className="block text-xs font-semibold text-[#404040] mb-1">
              ছাড়ের পরিমাণ *
            </label>
            <input
              id="cpn-val"
              type="number"
              required
              min={1}
              value={form.value}
              onChange={(e) => setForm((f) => ({ ...f, value: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="cpn-min" className="block text-xs font-semibold text-[#404040] mb-1">
              ন্যূনতম অর্ডার (৳)
            </label>
            <input
              id="cpn-min"
              type="number"
              min={0}
              value={form.minOrder}
              onChange={(e) => setForm((f) => ({ ...f, minOrder: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="cpn-exp" className="block text-xs font-semibold text-[#404040] mb-1">
              মেয়াদ শেষের তারিখ
            </label>
            <input
              id="cpn-exp"
              type="date"
              value={form.expiryDate ?? ''}
              onChange={(e) => setForm((f) => ({ ...f, expiryDate: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <label htmlFor="cpn-desc" className="block text-xs font-semibold text-[#404040] mb-1">
              অফারের বিবরণ
            </label>
            <input
              id="cpn-desc"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="৳৫০০+ অর্ডারে ১০% ছাড়"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
        </div>
        <div className="flex items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm text-[#0a0a0a]">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
            />
            কুপন চালু রাখুন
          </label>
          <button
            type="submit"
            className="px-5 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-semibold rounded-lg"
          >
            {form.id ? 'আপডেট করুন' : 'কুপন সংরক্ষণ করুন'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {discounts.map((d) => (
          <div
            key={d.id}
            className="bg-white border border-[#e5e5e5] rounded-xl p-4 flex items-start justify-between gap-3"
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-base text-[#0a0a0a]">{d.code}</span>
                <span className="text-xs font-semibold text-[#404040]">
                  ({d.type === 'percent' ? `${d.value}%` : formatTaka(d.value)} ছাড়)
                </span>
              </div>
              <div className="text-xs text-[#525252] mt-1">
                ন্যূনতম অর্ডার {formatTaka(d.minOrder)} · {d.active ? 'সক্রিয়' : 'বন্ধ'}
                {d.expiryDate ? ` · মেয়াদ ${d.expiryDate}` : ''}
              </div>
              {d.description && <p className="text-sm text-[#404040] mt-1">{d.description}</p>}
            </div>
            <div className="flex gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setForm(d)}
                aria-label={`${d.code} সম্পাদনা`}
                className="p-1.5 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(d.id)}
                aria-label={`${d.code} মুছুন`}
                className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-lg"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
