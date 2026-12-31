import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Package, Search, ShoppingBag, Users, X } from 'lucide-react';
import type { AdminTab, StoreSnapshot } from '../../types';
import { formatTaka } from '../../utils/storeMath';
import { getCustomerDueTotals } from '../../utils/duesMath';

interface AdminQuickSearchModalProps {
  open: boolean;
  store: StoreSnapshot;
  onClose: () => void;
  onSelectTab: (tab: AdminTab) => void;
}

export function AdminQuickSearchModal({
  open,
  store,
  onClose,
  onSelectTab,
}: AdminQuickSearchModalProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchProducts = store.products
      .filter((p) => {
        if (!q) return false;
        return (
          p.name.toLowerCase().includes(q) ||
          p.unit.toLowerCase().includes(q) ||
          (p.supplierName ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 6);

    const matchOrders = store.orders
      .filter((o) => {
        if (!q) return false;
        return (
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);

    const matchSuppliers = store.suppliers
      .filter((s) => {
        if (!q) return false;
        return (
          s.name.toLowerCase().includes(q) ||
          s.phone.toLowerCase().includes(q) ||
          s.company.toLowerCase().includes(q) ||
          s.products.toLowerCase().includes(q)
        );
      })
      .slice(0, 5);

    const matchDues = (store.dues ?? [])
      .filter((d) => {
        if (!q) return false;
        return (
          d.name.toLowerCase().includes(q) ||
          d.phone.toLowerCase().includes(q) ||
          (d.address ?? '').toLowerCase().includes(q)
        );
      })
      .slice(0, 5);

    return { matchProducts, matchOrders, matchSuppliers, matchDues };
  }, [query, store.dues, store.orders, store.products, store.suppliers]);

  if (!open) return null;

  const hasQuery = query.trim().length > 0;
  const totalMatches =
    results.matchProducts.length +
    results.matchOrders.length +
    results.matchSuppliers.length +
    results.matchDues.length;

  const go = (tab: AdminTab) => {
    onClose();
    onSelectTab(tab);
  };

  return (
    <div
      className="fixed inset-0 z-[72] flex items-start justify-center pt-14 sm:pt-20 px-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="অ্যাডমিন দ্রুত অনুসন্ধান"
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg bg-white border-2 border-[#0a0a0a] rounded-2xl overflow-hidden shadow-2xl animate-modal-pop">
        <div className="p-3 border-b border-[#e5e5e5] flex items-center gap-2.5 bg-[#fafafa]">
          <Search className="w-5 h-5 text-[#0a0a0a] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="পণ্য, অর্ডার ID, কাস্টমার ফোন বা সাপ্লায়ার খুঁজুন..."
            className="flex-1 bg-transparent text-sm font-bold text-[#0a0a0a] placeholder:text-[#737373] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="সার্চ বন্ধ করুন"
            className="p-1.5 rounded-lg hover:bg-[#e5e5e5] text-[#0a0a0a]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {!hasQuery && (
            <div className="py-4 px-2 space-y-3">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#525252]">
                দ্রুত যান
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => go('products')}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-xs font-extrabold text-[#0a0a0a] transition-all"
                >
                  <Package className="w-4 h-4" /> পণ্য ({store.products.length})
                </button>
                <button
                  type="button"
                  onClick={() => go('orders')}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-xs font-extrabold text-[#0a0a0a] transition-all"
                >
                  <ShoppingBag className="w-4 h-4" /> অর্ডার ({store.orders.length})
                </button>
                <button
                  type="button"
                  onClick={() => go('dues')}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-xs font-extrabold text-[#0a0a0a] transition-all"
                >
                  <BookOpen className="w-4 h-4" /> বাকি ({(store.dues ?? []).length})
                </button>
                <button
                  type="button"
                  onClick={() => go('suppliers')}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-xs font-extrabold text-[#0a0a0a] transition-all"
                >
                  <Users className="w-4 h-4" /> সাপ্লায়ার ({store.suppliers.length})
                </button>
              </div>
            </div>
          )}

          {hasQuery && totalMatches === 0 && (
            <div className="py-8 text-center text-sm font-bold text-[#525252]">
              “{query}” নামে কিছু পাওয়া যায়নি।
            </div>
          )}

          {results.matchDues.length > 0 && (
            <div className="space-y-1.5">
              <div className="px-2 text-[11px] font-extrabold text-[#525252]">বাকি হিসাব</div>
              {results.matchDues.map((d) => {
                const t = getCustomerDueTotals(d.entries ?? []);
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => go('dues')}
                    className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-left transition-all"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#0a0a0a] truncate">{d.name}</div>
                      <div className="text-[11px] font-mono font-semibold text-[#525252]">
                        {d.phone}
                      </div>
                    </div>
                    <div
                      className={`font-mono text-xs font-extrabold shrink-0 ${
                        t.balance > 0 ? 'text-[#b91c1c]' : 'text-[#0a0a0a]'
                      }`}
                    >
                      বাকি: {formatTaka(Math.max(0, t.balance))}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {results.matchOrders.length > 0 && (
            <div className="space-y-1.5">
              <div className="px-2 text-[11px] font-extrabold text-[#525252]">অর্ডার সমূহ</div>
              {results.matchOrders.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => go('orders')}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-left transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-extrabold text-[#0a0a0a]">{o.id}</div>
                    <div className="text-xs font-semibold text-[#525252] truncate">
                      {o.customerName} · {o.customerPhone}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-extrabold text-[#0a0a0a] shrink-0">
                    {formatTaka(o.total)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchProducts.length > 0 && (
            <div className="space-y-1.5">
              <div className="px-2 text-[11px] font-extrabold text-[#525252]">পণ্যসমূহ</div>
              {results.matchProducts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => go('products')}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-left transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#0a0a0a] truncate">{p.name}</div>
                    <div className="text-[11px] font-semibold text-[#525252] truncate">
                      {p.unit}
                      {p.supplierName ? ` · সাপ্লায়ার: ${p.supplierName}` : ''}
                    </div>
                  </div>
                  <div className="font-mono text-xs font-extrabold text-[#0a0a0a] shrink-0">
                    {formatTaka(p.discountPrice ?? p.price)}
                  </div>
                </button>
              ))}
            </div>
          )}

          {results.matchSuppliers.length > 0 && (
            <div className="space-y-1.5">
              <div className="px-2 text-[11px] font-extrabold text-[#525252]">সাপ্লায়ার</div>
              {results.matchSuppliers.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => go('suppliers')}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-[#e5e5e5] hover:border-[#0a0a0a] hover:bg-[#fafafa] text-left transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-[#0a0a0a] truncate">{s.name}</div>
                    <div className="text-[11px] font-mono font-semibold text-[#525252]">
                      {s.phone}
                    </div>
                  </div>
                  <div className="font-mono text-[11px] font-extrabold text-[#0a0a0a] shrink-0">
                    বাকি: {formatTaka(s.dueAmount)}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
