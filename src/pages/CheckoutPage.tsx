import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import type {
  AppRoute,
  CartItem,
  CustomerLocation,
  DiscountCoupon,
  Order,
  PaymentMethod,
  StoreSettings,
} from '../types';
import {
  buildGoogleMapsLink,
  calculateCartTotals,
  formatTaka,
  generateOrderId,
  getEffectivePrice,
  normalizeBdPhone,
  validateBdPhone,
} from '../utils/storeMath';
import { drawBanglaQrDataUrl, triggerDownload } from '../utils/qrCanvas';
import { SmartImage } from '../components/SmartImage';

interface CheckoutPageProps {
  items: CartItem[];
  settings: StoreSettings;
  paymentMethods: PaymentMethod[];
  discounts: DiscountCoupon[];
  appliedCoupon: DiscountCoupon | null;
  onApplyCoupon: (coupon: DiscountCoupon | null) => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onRemoveItem: (productId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onOrderCreated: (order: Order) => Promise<void>;
}

export function CheckoutPage({
  items,
  settings,
  paymentMethods,
  discounts,
  appliedCoupon,
  onApplyCoupon,
  onUpdateQty,
  onRemoveItem,
  onNavigate,
  onOrderCreated,
}: CheckoutPageProps) {
  const activeMethods = useMemo(() => paymentMethods.filter((m) => m.active), [paymentMethods]);
  const [step, setStep] = useState<'info' | 'payment' | 'success'>('info');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [deliveryNote, setDeliveryNote] = useState('');
  const [location, setLocation] = useState<CustomerLocation | null>(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState('');

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code ?? '');
  const [couponError, setCouponError] = useState('');

  const [draftOrderId] = useState(() => generateOrderId());
  const [selectedMethodId, setSelectedMethodId] = useState<string>(activeMethods[0]?.id ?? '');
  const [transactionId, setTransactionId] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const origin = typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';
  const paymentLink = `${origin}#/pay/${encodeURIComponent(draftOrderId)}`;
  const totals = calculateCartTotals(items, settings.deliveryFee, appliedCoupon);
  const selectedMethod = activeMethods.find((m) => m.id === selectedMethodId) ?? activeMethods[0] ?? null;

  const [generatedQrDataUrl, setGeneratedQrDataUrl] = useState('');
  const [qrLoading, setQrLoading] = useState(false);

  useEffect(() => {
    if (selectedMethod?.type !== 'bangla_qr') {
      setGeneratedQrDataUrl('');
      return;
    }
    let cancelled = false;
    setQrLoading(true);
    drawBanglaQrDataUrl({
      storeName: selectedMethod.accountName || settings.storeName,
      accountNumber: selectedMethod.qrMerchantId || selectedMethod.accountNumber || settings.phone,
      merchantCity: selectedMethod.qrMerchantCity || 'Dhaka',
      acquirerCode: selectedMethod.qrAcquirerCode || '00020101',
      mcc: selectedMethod.qrMcc || '5411',
      amount: totals.grandTotal,
      orderId: draftOrderId,
    })
      .then((res) => {
        if (!cancelled) {
          setGeneratedQrDataUrl(res.dataUrl);
          setQrLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setQrLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    selectedMethod?.type,
    selectedMethod?.accountName,
    selectedMethod?.qrMerchantId,
    selectedMethod?.accountNumber,
    selectedMethod?.qrMerchantCity,
    selectedMethod?.qrAcquirerCode,
    selectedMethod?.qrMcc,
    settings.storeName,
    settings.phone,
    totals.grandTotal,
    draftOrderId,
  ]);

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const handleCaptureLocation = () => {
    if (!navigator.geolocation) {
      setLocError('আপনার ব্রাউজারে লোকেশন সার্ভিস চালু নেই।');
      return;
    }
    setLocLoading(true);
    setLocError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          mapLink: buildGoogleMapsLink(pos.coords.latitude, pos.coords.longitude),
          capturedAt: new Date().toISOString(),
        });
        setLocLoading(false);
      },
      () => {
        setLocError('লোকেশন পাওয়া যায়নি। পারমিশন দিন অথবা ঠিকানাটি পরিষ্কারভাবে লিখুন।');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const found = discounts.find((d) => d.code.toUpperCase() === code);
    if (!found) {
      setCouponError('কুপন কোডটি সঠিক নয়।');
      onApplyCoupon(null);
      return;
    }
    setCouponError('');
    onApplyCoupon(found);
  };

  const handleGoToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (items.length === 0) {
      setFormError('অনুগ্রহ করে অন্তত একটি পণ্য যোগ করুন।');
      return;
    }
    if (customerName.trim().length < 2) {
      setFormError('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }
    if (!validateBdPhone(customerPhone)) {
      setFormError('সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।');
      return;
    }
    if (customerAddress.trim().length < 6) {
      setFormError('বাসা/রোড নম্বরসহ সম্পূর্ণ ঠিকানা লিখুন।');
      return;
    }
    setStep('payment');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmOrder = async () => {
    if (!selectedMethod) {
      setFormError('একটি পেমেন্ট পদ্ধতি নির্বাচন করুন।');
      return;
    }
    if (selectedMethod.type !== 'cod' && transactionId.trim().length < 4) {
      setFormError('পেমেন্ট করে TrxID লিখুন অথবা ক্যাশ অন ডেলিভারি বেছে নিন।');
      return;
    }
    setFormError('');
    setSubmitting(true);
    const now = new Date().toISOString();
    const order: Order = {
      id: draftOrderId,
      paymentLink,
      customerName: customerName.trim(),
      customerPhone: normalizeBdPhone(customerPhone),
      customerAddress: customerAddress.trim(),
      deliveryNote: deliveryNote.trim() || undefined,
      location: location ?? null,
      items: items.map((it) => ({ ...it })),
      subtotal: totals.subtotal,
      productSavings: totals.productSavings,
      couponCode: totals.couponValid && appliedCoupon ? appliedCoupon.code : undefined,
      couponDiscount: totals.couponDiscount,
      deliveryFee: totals.deliveryFee,
      total: totals.grandTotal,
      paymentMethodId: selectedMethod.id,
      paymentMethodName: selectedMethod.name,
      paymentMethodType: selectedMethod.type,
      transactionId: selectedMethod.type === 'cod' ? undefined : transactionId.trim(),
      paymentStatus: selectedMethod.type === 'cod' ? 'cod' : 'paid_submitted',
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    await onOrderCreated(order);
    setCompletedOrder(order);
    setSubmitting(false);
    setStep('success');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (items.length === 0 && step !== 'success') {
    return (
      <div className="animate-page-enter bg-white border border-[#e5e5e5] rounded-xl p-12 text-center my-6 space-y-4">
        <ShoppingBag className="w-12 h-12 text-[#d4d4d8] mx-auto" />
        <h1 className="text-xl font-bold text-[#0a0a0a]">আপনার কার্ট এখন খালি</h1>
        <p className="text-sm text-[#525252]">অর্ডার করার জন্য পণ্য তালিকা থেকে পছন্দের পণ্য যোগ করুন।</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'products' })}
          className="px-6 py-2.5 text-sm font-semibold text-white rounded-lg"
          style={{ backgroundColor: 'var(--brand-primary)' }}
        >
          পণ্য দেখুন
        </button>
      </div>
    );
  }

  return (
    <div className="animate-page-enter space-y-6 pb-10">
      <div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'products' })}
          className="inline-flex items-center gap-1 text-xs font-medium text-[#525252] hover:text-[var(--brand-primary)] mb-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> কেনাকাটায় ফিরুন
        </button>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0a0a0a]">
          {step === 'info' && 'চেকআউট ও ডেলিভারি তথ্য'}
          {step === 'payment' && 'পেমেন্ট লিংক ও পরিশোধ'}
          {step === 'success' && 'অর্ডার সফল হয়েছে!'}
        </h1>
      </div>

      {/* Step Progress */}
      <div className="grid grid-cols-3 gap-2 max-w-xl">
        {[
          { key: 'info', label: '১. ঠিকানা ও পণ্য' },
          { key: 'payment', label: '২. পেমেন্ট' },
          { key: 'success', label: '৩. সম্পন্ন' },
        ].map((s, idx) => {
          const done =
            step === 'success' ||
            (step === 'payment' && idx <= 1) ||
            (step === 'info' && idx === 0);
          return (
            <div
              key={s.key}
              className={`py-2 px-3 rounded-lg text-center text-xs sm:text-sm font-semibold border transition-colors ${
                done ? 'text-white border-transparent' : 'bg-white text-[#525252] border-[#e5e5e5]'
              }`}
              style={done ? { backgroundColor: 'var(--brand-primary)' } : undefined}
            >
              {s.label}
            </div>
          );
        })}
      </div>

      {step === 'info' && (
        <form onSubmit={handleGoToPayment} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 bg-white border border-[#e5e5e5] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0a0a0a]">ডেলিভারির ঠিকানা</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="pg-name" className="block text-sm font-semibold text-[#0a0a0a] mb-1">
                  আপনার নাম *
                </label>
                <input
                  id="pg-name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="যেমন: মো. আব্দুল্লাহ"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#d4d4d8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="pg-phone" className="block text-sm font-semibold text-[#0a0a0a] mb-1">
                  মোবাইল নম্বর *
                </label>
                <input
                  id="pg-phone"
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                />
              </div>
            </div>

            <div>
              <label htmlFor="pg-addr" className="block text-sm font-semibold text-[#0a0a0a] mb-1">
                বাসার সম্পূর্ণ ঠিকানা *
              </label>
              <textarea
                id="pg-addr"
                rows={3}
                required
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                placeholder="বাসা নম্বর, রোড/গলি, তলা ও কাছের পরিচিত স্থান"
                className="w-full px-3.5 py-2.5 text-sm border border-[#d4d4d8] rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="pg-note" className="block text-sm font-semibold text-[#0a0a0a] mb-1">
                ডেলিভারি নোট (ঐচ্ছিক)
              </label>
              <input
                id="pg-note"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder="যেমন: গেটে এসে কল দেবেন"
                className="w-full px-3.5 py-2.5 text-sm border border-[#d4d4d8] rounded-lg"
              />
            </div>

            <div className="p-4 rounded-xl bg-[#fafafa] border border-[#e5e5e5]">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-[#0a0a0a]">
                    সরাসরি GPS লোকেশন (ম্যাপ লিংক)
                  </div>
                  <p className="text-xs text-[#525252]">
                    ডেলিভারি দ্রুত করতে আপনার বর্তমান লোকেশন পিন করুন।
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCaptureLocation}
                  disabled={locLoading}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border rounded-lg hover:bg-[var(--brand-primary-soft)]"
                  style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
                >
                  {locLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                  {location ? 'লোকেশন আপডেট' : 'বর্তমান লোকেশন নিন'}
                </button>
              </div>
              {location && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-mono" style={{ color: 'var(--brand-primary)' }}>
                  <span>Lat: {location.latitude.toFixed(5)}, Lng: {location.longitude.toFixed(5)}</span>
                  <a href={location.mapLink} target="_blank" rel="noopener noreferrer" className="underline font-sans font-medium inline-flex items-center gap-1">
                    ম্যাপে দেখুন <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
              {locError && <p className="mt-2 text-xs text-[#b91c1c]">{locError}</p>}
            </div>

            {formError && (
              <p role="alert" className="text-sm font-medium text-[#b91c1c] bg-[#fef2f2] px-3.5 py-2.5 rounded-lg border border-[#fecaca]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 text-white font-semibold text-sm rounded-lg transition-all active:scale-[0.99]"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              পেমেন্ট লিংক তৈরি ও পরবর্তী ধাপ
            </button>
          </div>

          {/* Right Cart Summary */}
          <div className="lg:col-span-2 bg-white border border-[#e5e5e5] rounded-xl p-5 h-fit space-y-4">
            <h2 className="text-base font-bold text-[#0a0a0a]">নির্বাচিত পণ্য ({totals.itemCount})</h2>
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {items.map((item) => {
                const eff = getEffectivePrice(item);
                return (
                  <div key={item.productId} className="flex items-center gap-2.5 text-sm">
                    <SmartImage src={item.imageUrl} alt={item.name} className="w-12 h-12 rounded-lg object-cover border border-[#e5e5e5] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[#0a0a0a] truncate">{item.name}</div>
                      <div className="text-xs text-[#525252] tabular-nums">{formatTaka(eff)} × {item.quantity}</div>
                    </div>
                    <div className="inline-flex items-center border border-[#d4d4d8] rounded overflow-hidden shrink-0">
                      <button type="button" onClick={() => onUpdateQty(item.productId, item.quantity - 1)} aria-label="কমান" className="p-1 hover:bg-[#f4f4f5]"><Minus className="w-3 h-3" /></button>
                      <span className="px-2 text-xs font-mono">{item.quantity}</span>
                      <button type="button" onClick={() => onUpdateQty(item.productId, item.quantity + 1)} aria-label="বাড়ান" className="p-1 hover:bg-[#f4f4f5]"><Plus className="w-3 h-3" /></button>
                    </div>
                    <button type="button" onClick={() => onRemoveItem(item.productId)} aria-label="মুছুন" className="p-1 text-[#737373] hover:text-[#b91c1c]"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#e5e5e5] space-y-1.5">
              <div className="flex gap-2">
                <input
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder="কুপন কোড"
                  className="flex-1 px-2.5 py-1.5 text-xs border border-[#d4d4d8] rounded-lg font-mono uppercase"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-3 py-1.5 text-xs font-semibold border rounded-lg"
                  style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
                >
                  প্রয়োগ
                </button>
              </div>
              {(couponError || totals.couponMessage) && (
                <p className={`text-xs ${totals.couponValid ? 'text-[#0a0a0a]' : 'text-[#b91c1c]'}`}>
                  {couponError || totals.couponMessage}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-[#e5e5e5] space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between"><span className="text-[#525252]">সাবটোটাল</span><span>{formatTaka(totals.subtotal)}</span></div>
              {totals.couponDiscount > 0 && <div className="flex justify-between text-[#0a0a0a]"><span>কুপন ছাড়</span><span>-{formatTaka(totals.couponDiscount)}</span></div>}
              <div className="flex justify-between"><span className="text-[#525252]">হোম ডেলিভারি ({settings.deliveryRadiusKm} কিমি)</span><span>{formatTaka(totals.deliveryFee)}</span></div>
              <div className="flex justify-between pt-2 border-t border-[#e5e5e5] font-bold text-base">
                <span>মোট প্রদেয়</span>
                <span style={{ color: 'var(--brand-primary)' }}>{formatTaka(totals.grandTotal)}</span>
              </div>
            </div>
          </div>
        </form>
      )}

      {step === 'payment' && (
        <div className="animate-page-enter space-y-5">
          <div className="p-4 rounded-xl border-[1.5px] border-[#0a0a0a]/20 bg-[#fafafa] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--brand-primary)' }}>
                <Link2 className="w-3.5 h-3.5" />
                পেমেন্ট লিংক তৈরি হয়েছে · {draftOrderId}
              </div>
              <div className="mt-1 font-mono text-xs sm:text-sm text-[#0a0a0a] truncate">{paymentLink}</div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => copyText(paymentLink, 'link')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border text-xs font-semibold rounded-lg"
                style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
              >
                {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === 'link' ? 'কপি হয়েছে' : 'লিংক কপি'}
              </button>
              <span className="font-bold text-lg tabular-nums" style={{ color: 'var(--brand-primary)' }}>
                {formatTaka(totals.grandTotal)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {activeMethods.map((method) => {
              const active = selectedMethod?.id === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => {
                    setSelectedMethodId(method.id);
                    setFormError('');
                  }}
                  className={`px-3 py-2.5 rounded-lg border text-sm font-semibold transition-all ${
                    active ? 'text-white border-transparent' : 'bg-white text-[#0a0a0a] border-[#d4d4d8]'
                  }`}
                  style={active ? { backgroundColor: 'var(--brand-primary)' } : undefined}
                >
                  {method.name}
                </button>
              );
            })}
          </div>

          {selectedMethod && (
            <div className="bg-white border border-[#e5e5e5] rounded-xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-lg font-bold text-[#0a0a0a]">{selectedMethod.name}</h3>
                <p className="text-sm text-[#404040] leading-relaxed">{selectedMethod.instructions}</p>
                {selectedMethod.bankName && (
                  <p className="text-sm">ব্যাংক: <strong>{selectedMethod.bankName}</strong> {selectedMethod.branchName ? `(${selectedMethod.branchName})` : ''}</p>
                )}
                {selectedMethod.accountNumber && (
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-bold px-3 py-1.5 border border-[#d4d4d8] rounded-lg" style={{ color: 'var(--brand-primary)' }}>
                      {selectedMethod.accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyText(selectedMethod.accountNumber, 'acc')}
                      className="px-2.5 py-1.5 text-xs font-semibold border border-[#d4d4d8] rounded-lg"
                    >
                      {copiedKey === 'acc' ? 'কপি হয়েছে' : 'কপি'}
                    </button>
                  </div>
                )}
                {selectedMethod.type !== 'cod' ? (
                  <div className="pt-2">
                    <label htmlFor="pg-trx" className="block text-sm font-semibold text-[#0a0a0a] mb-1">
                      ট্রানজেকশন আইডি (TrxID) *
                    </label>
                    <input
                      id="pg-trx"
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="যেমন: BQR9X2K41M"
                      className="w-full px-3.5 py-2.5 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                    />
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-sm font-medium pt-2" style={{ color: 'var(--brand-primary)' }}>
                    <ShieldCheck className="w-4 h-4" />
                    পণ্য হাতে পেয়ে {formatTaka(totals.grandTotal)} পরিশোধ করুন।
                  </div>
                )}
              </div>

              {selectedMethod.type === 'bangla_qr' && (
                <div className="flex flex-col items-center bg-[#fafafa] border-[1.5px] border-[#0a0a0a]/20 rounded-xl p-4 text-center">
                  <div className="text-xs font-extrabold text-[#0a0a0a] mb-2">
                    অটোমেটিক বাংলা QR — সঠিক অঙ্ক:{' '}
                    <span className="font-mono">{formatTaka(totals.grandTotal)}</span>
                  </div>
                  {generatedQrDataUrl ? (
                    <img
                      src={generatedQrDataUrl}
                      alt="অটোমেটিক বাংলা QR"
                      className="w-56 h-auto rounded-lg border border-[#e5e5e5] bg-white shadow-sm"
                    />
                  ) : qrLoading ? (
                    <div className="w-52 h-52 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 animate-spin text-[#0a0a0a]" />
                    </div>
                  ) : (
                    <QrCode className="w-28 h-28 text-[#0a0a0a]" />
                  )}
                  <p className="mt-2 text-[11px] font-bold text-[#404040]">
                    যেকোনো ব্যাংক অ্যাপ, বিকাশ, নগদ বা Bangla QR স্ক্যানারে স্ক্যান করুন
                  </p>
                  <button
                    type="button"
                    disabled={!generatedQrDataUrl}
                    onClick={() =>
                      generatedQrDataUrl &&
                      triggerDownload(generatedQrDataUrl, `bangla-qr-${draftOrderId}.png`)
                    }
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-extrabold rounded-lg disabled:opacity-50 active:scale-95 transition-transform"
                    style={{ backgroundColor: 'var(--brand-primary)' }}
                  >
                    <Download className="w-4 h-4" />
                    বাংলা QR ডাউনলোড করুন
                  </button>
                </div>
              )}
            </div>
          )}

          {formError && <p role="alert" className="text-sm text-[#b91c1c] bg-[#fef2f2] px-4 py-2.5 rounded-lg border border-[#fecaca]">{formError}</p>}

          <div className="flex flex-col-reverse sm:flex-row justify-between gap-3">
            <button type="button" onClick={() => setStep('info')} className="px-5 py-2.5 border border-[#d4d4d8] bg-white rounded-lg text-sm font-semibold">
              পিছনে যান
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirmOrder}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-white text-sm font-semibold rounded-lg disabled:opacity-60"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {selectedMethod?.type === 'cod' ? 'অর্ডার নিশ্চিত করুন' : 'পেমেন্ট সম্পন্ন ও অর্ডার নিশ্চিত করুন'}
            </button>
          </div>
        </div>
      )}

      {step === 'success' && completedOrder && (
        <div className="animate-modal-pop max-w-lg mx-auto bg-white border border-[#e5e5e5] rounded-xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-16 h-16 mx-auto rounded-full flex items-center justify-center" style={{ backgroundColor: 'var(--brand-primary-soft)' }}>
            <CheckCircle2 className="w-9 h-9" style={{ color: 'var(--brand-primary)' }} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-[#0a0a0a]">অর্ডার সফল হয়েছে!</h2>
            <p className="mt-2 text-sm text-[#404040]">
              আমরা আপনার অর্ডারটি পেয়েছি। কিছুক্ষণের মধ্যেই আপনার ঠিকানায় পণ্য ডেলিভারি দেওয়া হবে।
            </p>
          </div>
          <div className="text-left bg-[#fafafa] border border-[#e5e5e5] rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-[#525252]">অর্ডার নম্বর</span><span className="font-mono font-bold">{completedOrder.id}</span></div>
            <div className="flex justify-between"><span className="text-[#525252]">মোবাইল</span><span className="font-mono">{completedOrder.customerPhone}</span></div>
            <div className="flex justify-between gap-4"><span className="text-[#525252] shrink-0">ঠিকানা</span><span className="text-right">{completedOrder.customerAddress}</span></div>
            <div className="flex justify-between pt-2 border-t border-[#e5e5e5] font-bold"><span>মোট</span><span style={{ color: 'var(--brand-primary)' }}>{formatTaka(completedOrder.total)}</span></div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'pay', orderId: completedOrder.id })}
              className="px-4 py-2.5 border text-sm font-semibold rounded-lg"
              style={{ borderColor: 'var(--brand-primary)', color: 'var(--brand-primary)' }}
            >
              অর্ডার স্ট্যাটাস দেখুন
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'home' })}
              className="px-6 py-2.5 text-white text-sm font-semibold rounded-lg"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              হোমপেজে ফিরুন
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
