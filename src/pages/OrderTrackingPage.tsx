import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  PackageSearch,
  Printer,
  Search,
} from 'lucide-react';
import type { AppRoute, Order } from '../types';
import { formatTaka } from '../utils/storeMath';
import { fetchOrderFromCloud } from '../services/storeService';
import { SmartImage } from '../components/SmartImage';

const STEPS: { key: Order['status']; label: string }[] = [
  { key: 'pending', label: 'অপেক্ষমাণ' },
  { key: 'confirmed', label: 'নিশ্চিত' },
  { key: 'delivering', label: 'ডেলিভারিতে' },
  { key: 'delivered', label: 'সম্পন্ন' },
];

const STATUS_LABEL: Record<Order['status'], string> = {
  pending: 'অপেক্ষমাণ',
  confirmed: 'নিশ্চিত',
  delivering: 'ডেলিভারিতে',
  delivered: 'সম্পন্ন',
  cancelled: 'বাতিল',
};

interface OrderTrackingPageProps {
  orderId?: string;
  orders: Order[];
  onNavigate: (route: AppRoute) => void;
}

export function OrderTrackingPage({ orderId = '', orders, onNavigate }: OrderTrackingPageProps) {
  const [queryInput, setQueryInput] = useState(orderId);
  const [searchedQuery, setSearchedQuery] = useState(orderId);
  const [searching, setSearching] = useState(false);
  const [matches, setMatches] = useState<Order[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);

  const runSearch = async (rawQuery: string) => {
    const cleaned = rawQuery.trim();
    setSearchedQuery(cleaned);
    if (!cleaned) {
      setMatches([]);
      setSelectedOrder(null);
      return;
    }

    const lower = cleaned.toLowerCase();
    const digits = cleaned.replace(/\D/g, '');
    const localHits = orders.filter(
      (o) =>
        o.id.toLowerCase().includes(lower) ||
        (digits.length >= 6 && o.customerPhone.replace(/\D/g, '').includes(digits)),
    );

    const byId = new Map<string, Order>();
    for (const o of localHits) byId.set(o.id, o);

    // Show local hits immediately while checking live Firestore
    const initialList = Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    setMatches(initialList);
    setSelectedOrder(
      initialList.find((o) => o.id.toLowerCase() === lower) ?? initialList[0] ?? null,
    );

    setSearching(true);
    const cloudHits = await fetchOrderFromCloud(cleaned);
    for (const o of cloudHits) byId.set(o.id, o);
    const merged = Array.from(byId.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    setMatches(merged);
    setSelectedOrder(merged.find((o) => o.id.toLowerCase() === lower) ?? merged[0] ?? null);
    setSearching(false);
  };

  useEffect(() => {
    setQueryInput(orderId);
    if (orderId) {
      void runSearch(orderId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runSearch(queryInput);
  };

  const activeStepIdx = selectedOrder
    ? STEPS.findIndex((s) => s.key === selectedOrder.status)
    : -1;

  return (
    <div className="animate-page-enter max-w-3xl mx-auto space-y-5 py-2 pb-10">
      <button
        type="button"
        onClick={() => onNavigate({ page: 'home' })}
        className="inline-flex items-center gap-1 text-xs font-extrabold text-[#404040] hover:text-[#0a0a0a] no-print"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> হোমপেজে ফিরুন
      </button>

      {/* Search Card */}
      <section className="bg-white border-[1.5px] border-[#0a0a0a]/15 rounded-2xl p-5 sm:p-6 space-y-4 no-print">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0a0a0a] text-white flex items-center justify-center shrink-0">
            <PackageSearch className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[#0a0a0a]">
              অর্ডার ট্র্যাক করুন
            </h1>
            <p className="text-xs sm:text-sm font-bold text-[#404040]">
              আপনার অর্ডার আইডি (যেমন: ABD-...) অথবা মোবাইল নম্বর লিখে অর্ডারের বর্তমান অবস্থা দেখুন।
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#404040] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="অর্ডার আইডি বা মোবাইল নম্বর লিখুন..."
              aria-label="অর্ডার আইডি বা মোবাইল নম্বর"
              className="w-full pl-10 pr-3 py-2.5 bg-white border-[1.5px] border-[#d4d4d8] focus:border-[#0a0a0a] rounded-xl text-sm font-mono font-bold text-[#0a0a0a] placeholder:font-sans placeholder:font-semibold"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-xl transition-all active:scale-95 disabled:opacity-60 whitespace-nowrap"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            <span>অর্ডার খুঁজুন</span>
          </button>
        </form>
      </section>

      {/* Multiple matches selector (e.g. searching by phone number) */}
      {matches.length > 1 && (
        <section className="space-y-2 no-print">
          <div className="text-xs font-extrabold text-[#404040] px-1">
            পাওয়া গেছে ({matches.length}টি অর্ডার) — একটি নির্বাচন করুন:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {matches.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedOrder(m)}
                className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 ${
                  selectedOrder?.id === m.id
                    ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                    : 'bg-white text-[#0a0a0a] border-[#e5e5e5] hover:border-[#0a0a0a]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-extrabold truncate">{m.id}</div>
                  <div
                    className={`text-[11px] font-bold ${
                      selectedOrder?.id === m.id ? 'text-white/80' : 'text-[#525252]'
                    }`}
                  >
                    {new Date(m.createdAt).toLocaleDateString('bn-BD')} · {STATUS_LABEL[m.status]}
                  </div>
                </div>
                <span className="font-mono text-sm font-extrabold shrink-0">
                  {formatTaka(m.total)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* No Match Found */}
      {searchedQuery && !searching && !selectedOrder && (
        <section className="bg-white border border-[#e5e5e5] rounded-2xl p-8 text-center space-y-2">
          <p className="text-base font-extrabold text-[#0a0a0a]">
            <span className="font-mono">{searchedQuery}</span> এর জন্য কোনো অর্ডার পাওয়া যায়নি
          </p>
          <p className="text-xs font-bold text-[#525252]">
            সঠিক অর্ডার আইডি বা মোবাইল নম্বর দিয়ে আবার চেষ্টা করুন অথবা লাইভ সাপোর্টে যোগাযোগ করুন।
          </p>
        </section>
      )}

      {/* Empty Initial Hint */}
      {!searchedQuery && !selectedOrder && (
        <section className="bg-white border border-[#e5e5e5] rounded-2xl p-8 text-center space-y-2">
          <p className="text-sm font-bold text-[#404040]">
            উপরের ঘরে অর্ডার করার পর প্রাপ্ত অর্ডার আইডি অথবা আপনার মোবাইল নম্বর লিখে সার্চ করুন।
          </p>
        </section>
      )}

      {/* Selected Order Details */}
      {selectedOrder && (
        <section className="animate-card-rise bg-white border-[1.5px] border-[#0a0a0a]/15 rounded-2xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5] pb-3.5">
            <div>
              <div className="text-xs font-bold text-[#525252]">অর্ডার আইডি</div>
              <h2 className="font-mono text-xl sm:text-2xl font-extrabold text-[#0a0a0a]">
                #{selectedOrder.id}
              </h2>
              <div className="text-xs font-bold text-[#404040] mt-0.5">
                {new Date(selectedOrder.createdAt).toLocaleString('bn-BD')}
              </div>
            </div>
            <div className="flex items-center gap-2 no-print">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(selectedOrder.paymentLink).catch(() => {});
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1600);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-2 border border-[#0a0a0a] rounded-lg hover:bg-[#f4f4f5]"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'কপি হয়েছে' : 'লিংক কপি'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-2 bg-[#0a0a0a] text-white rounded-lg hover:opacity-90"
              >
                <Printer className="w-3.5 h-3.5" /> প্রিন্ট
              </button>
            </div>
          </div>

          {selectedOrder.status !== 'cancelled' ? (
            <div className="grid grid-cols-4 gap-2">
              {STEPS.map((s, idx) => {
                const done = idx <= activeStepIdx;
                return (
                  <div
                    key={s.key}
                    className={`py-2.5 px-1 text-center text-xs font-extrabold rounded-xl border transition-colors ${
                      done
                        ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                        : 'bg-[#fafafa] text-[#737373] border-[#e5e5e5]'
                    }`}
                  >
                    {s.label}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-3 bg-[#fef2f2] text-[#b91c1c] text-sm font-extrabold rounded-xl border border-[#fecaca]">
              এই অর্ডারটি বাতিল করা হয়েছে।
            </div>
          )}

          <div className="space-y-2 text-sm border-t border-[#f4f4f5] pt-4 font-bold">
            <div className="flex justify-between gap-4">
              <span className="text-[#525252]">গ্রাহক</span>
              <span className="text-[#0a0a0a]">{selectedOrder.customerName}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#525252]">মোবাইল</span>
              <span className="font-mono text-[#0a0a0a]">{selectedOrder.customerPhone}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#525252] shrink-0">ঠিকানা</span>
              <span className="text-right text-[#0a0a0a]">{selectedOrder.customerAddress}</span>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-[#525252]">পেমেন্ট</span>
              <span className="text-[#0a0a0a] text-right">
                {selectedOrder.paymentMethodName}
                {selectedOrder.transactionId ? ` (TrxID: ${selectedOrder.transactionId})` : ''}
              </span>
            </div>
            {selectedOrder.location && (
              <div className="flex justify-between gap-4">
                <span className="text-[#525252]">ম্যাপ লোকেশন</span>
                <a
                  href={selectedOrder.location.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline inline-flex items-center gap-1 text-[#0a0a0a]"
                >
                  Google Maps <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="border-t border-[#e5e5e5] pt-4 space-y-2.5">
            <div className="text-xs font-extrabold text-[#404040] uppercase tracking-wide">
              অর্ডারকৃত পণ্যসমূহ ({selectedOrder.items.length})
            </div>
            <div className="space-y-2">
              {selectedOrder.items.map((it) => (
                <div
                  key={it.productId}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-[#fafafa] border border-[#e5e5e5]"
                >
                  <SmartImage
                    src={it.imageUrl}
                    alt={it.name}
                    className="w-11 h-11 rounded-lg object-cover border border-[#e5e5e5] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-extrabold text-[#0a0a0a] truncate">{it.name}</div>
                    <div className="text-xs font-bold text-[#525252] tabular-nums">
                      {it.unit} · {formatTaka(it.discountPrice ?? it.price)} × {it.quantity}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-extrabold text-[#0a0a0a] shrink-0">
                    {formatTaka((it.discountPrice ?? it.price) * it.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#e5e5e5] space-y-1.5 text-sm font-bold tabular-nums">
              <div className="flex justify-between">
                <span className="text-[#525252]">সাবটোটাল</span>
                <span>{formatTaka(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.couponDiscount > 0 && (
                <div className="flex justify-between">
                  <span className="text-[#525252]">কুপন ছাড়</span>
                  <span>-{formatTaka(selectedOrder.couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-[#525252]">ডেলিভারি ফি</span>
                <span>{formatTaka(selectedOrder.deliveryFee)}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#0a0a0a]/15 font-extrabold text-lg text-[#0a0a0a]">
                <span>মোট</span>
                <span className="font-mono">{formatTaka(selectedOrder.total)}</span>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
