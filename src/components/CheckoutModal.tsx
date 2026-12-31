import { useEffect, useMemo, useState } from 'react';
import {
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
  X,
} from 'lucide-react';
import type {
  CartItem,
  CustomerLocation,
  DiscountCoupon,
  Order,
  PaymentMethod,
  StoreSettings,
} from '../types';
import {
  buildGoogleMapsLink,
  buildPaymentLink,
  calculateCartTotals,
  formatTaka,
  generateOrderId,
  getEffectivePrice,
  normalizeBdPhone,
  validateBdPhone,
} from '../utils/storeMath';
import { drawBanglaQrDataUrl, triggerDownload } from '../utils/qrCanvas';
import { SmartImage } from './SmartImage';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  settings: StoreSettings;
  paymentMethods: PaymentMethod[];
  discounts: DiscountCoupon[];
  appliedCoupon: DiscountCoupon | null;
  onApplyCoupon: (coupon: DiscountCoupon | null) => void;
  onUpdateQty: (productId: string, qty: number) => void;
  onClose: () => void;
  onOrderCreated: (order: Order) => Promise<void>;
}

export function CheckoutModal({
  open,
  items,
  settings,
  paymentMethods,
  discounts,
  appliedCoupon,
  onApplyCoupon,
  onUpdateQty,
  onClose,
  onOrderCreated,
}: CheckoutModalProps) {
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

  const [draftOrderId, setDraftOrderId] = useState(() => generateOrderId());
  const [selectedMethodId, setSelectedMethodId] = useState<string>(activeMethods[0]?.id ?? '');
  const [transactionId, setTransactionId] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const paymentLink = buildPaymentLink(origin, draftOrderId);
  const totals = calculateCartTotals(items, settings.deliveryFee, appliedCoupon);

  const selectedMethod =
    activeMethods.find((m) => m.id === selectedMethodId) ?? activeMethods[0] ?? null;

  const [generatedQrDataUrl, setGeneratedQrDataUrl] = useState('');

  useEffect(() => {
    if (!open || selectedMethod?.type !== 'bangla_qr') {
      setGeneratedQrDataUrl('');
      return;
    }
    let cancelled = false;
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
        if (!cancelled) setGeneratedQrDataUrl(res.dataUrl);
      })
      .catch(() => {
        if (!cancelled) setGeneratedQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [
    open,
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

  if (!open) return null;

  const copyText = (text: string, key: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1800);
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
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLocation({
          latitude: lat,
          longitude: lng,
          mapLink: buildGoogleMapsLink(lat, lng),
          capturedAt: new Date().toISOString(),
        });
        setLocLoading(false);
      },
      () => {
        setLocError('লোকেশন পাওয়া যায়নি। অনুগ্রহ করে ব্রাউজারের লোকেশন পারমিশন দিন অথবা ঠিকানাটি পরিষ্কারভাবে লিখুন।');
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
      setFormError('অনুগ্রহ করে অন্তত একটি পণ্য নির্বাচন করুন।');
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
      setFormError('অনুগ্রহ করে বাসা/রোড নম্বরসহ সম্পূর্ণ ঠিকানা লিখুন।');
      return;
    }
    setStep('payment');
  };

  const handleDownloadQr = () => {
    if (!selectedMethod) return;
    const url = selectedMethod.qrImageUrl?.trim() || generatedQrDataUrl;
    if (!url) return;
    triggerDownload(url, `bangla-qr-${draftOrderId}.png`);
  };

  const handleConfirmOrder = async () => {
    if (!selectedMethod) {
      setFormError('একটি পেমেন্ট পদ্ধতি নির্বাচন করুন।');
      return;
    }
    if (selectedMethod.type !== 'cod' && transactionId.trim().length < 4) {
      setFormError('অনুগ্রহ করে পেমেন্ট সম্পন্ন করে ট্রানজেকশন আইডি (TrxID) লিখুন অথবা ক্যাশ অন ডেলিভারি বেছে নিন।');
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
  };

  const handleCloseReset = () => {
    if (step === 'success') {
      setStep('info');
      setDraftOrderId(generateOrderId());
      setTransactionId('');
      setCompletedOrder(null);
    }
    setFormError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="চেকআউট ও পেমেন্ট"
      onClick={handleCloseReset}
    >
      <div
        className="bg-white rounded-xl max-w-4xl w-full max-h-[92vh] flex flex-col border border-[#e2e6e4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="px-5 py-4 border-b border-[#e2e6e4] flex items-center justify-between gap-4 bg-white">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[#14231d]">
              {step === 'info' && 'ডেলিভারি তথ্য ও অর্ডার রিভিউ'}
              {step === 'payment' && 'পেমেন্ট লিংক ও পরিশোধ'}
              {step === 'success' && 'অর্ডার সফলভাবে গৃহীত হয়েছে'}
            </h2>
            <p className="text-xs text-[#5b6f66]">
              {settings.storeName} · {settings.deliveryRadiusKm} কিমি এলাকায় হোম ডেলিভারি (৳
              {settings.deliveryFee})
            </p>
          </div>
          <button
            type="button"
            onClick={handleCloseReset}
            aria-label="চেকআউট বন্ধ করুন"
            className="p-1.5 rounded-lg text-[#4a5d55] hover:bg-[#f1f4f2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6">
          {step === 'info' && (
            <form onSubmit={handleGoToPayment} className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3 space-y-4">
                <div>
                  <label htmlFor="chk-name" className="block text-sm font-semibold text-[#14231d] mb-1">
                    আপনার নাম *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="যেমন: মো. আব্দুল্লাহ"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#cbd4cf] rounded-lg focus:outline-none focus:border-[#0f7a4a]"
                  />
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-sm font-semibold text-[#14231d] mb-1">
                    মোবাইল নম্বর *
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#cbd4cf] rounded-lg font-mono focus:outline-none focus:border-[#0f7a4a]"
                  />
                </div>

                <div>
                  <label htmlFor="chk-address" className="block text-sm font-semibold text-[#14231d] mb-1">
                    বাসার সম্পূর্ণ ঠিকানা *
                  </label>
                  <textarea
                    id="chk-address"
                    required
                    rows={3}
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="বাসা নম্বর, রোড/গলি, তলা ও কাছের পরিচিত স্থান লিখুন"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#cbd4cf] rounded-lg focus:outline-none focus:border-[#0f7a4a]"
                  />
                </div>

                <div>
                  <label htmlFor="chk-note" className="block text-sm font-semibold text-[#14231d] mb-1">
                    ডেলিভারি নোট (ঐচ্ছিক)
                  </label>
                  <input
                    id="chk-note"
                    type="text"
                    value={deliveryNote}
                    onChange={(e) => setDeliveryNote(e.target.value)}
                    placeholder="যেমন: গেটে এসে কল দেবেন"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#cbd4cf] rounded-lg focus:outline-none focus:border-[#0f7a4a]"
                  />
                </div>

                {/* Live GPS Location Capture */}
                <div className="p-4 rounded-xl bg-[#f7f8f7] border border-[#e2e6e4]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#14231d]">
                        সরাসরি লোকেশন পিন (ম্যাপ লিংক)
                      </div>
                      <p className="text-xs text-[#5b6f66]">
                        সহজে বাসা খুঁজে পেতে আপনার বর্তমান GPS লোকেশন পাঠাতে পারেন।
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCaptureLocation}
                      disabled={locLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0f7a4a] bg-white border border-[#0f7a4a] rounded-lg hover:bg-[#ecfdf5] whitespace-nowrap"
                    >
                      {locLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <MapPin className="w-3.5 h-3.5" />
                      )}
                      {location ? 'লোকেশন আপডেট করুন' : 'বর্তমান লোকেশন নিন'}
                    </button>
                  </div>

                  {location && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#0f7a4a] font-mono">
                      <span>
                        Lat: {location.latitude.toFixed(5)}, Lng: {location.longitude.toFixed(5)}
                      </span>
                      <a
                        href={location.mapLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 underline font-sans font-medium"
                      >
                        ম্যাপে দেখুন <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                  {locError && <p className="mt-2 text-xs text-[#c8322b]">{locError}</p>}
                </div>

                {formError && (
                  <p role="alert" className="text-sm font-medium text-[#c8322b] bg-[#fef2f2] px-3.5 py-2.5 rounded-lg border border-[#fecaca]">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-[#0f7a4a] hover:bg-[#0b613b] text-white font-semibold text-sm rounded-lg transition-colors"
                >
                  পেমেন্ট লিংক তৈরি ও পরবর্তী ধাপ
                </button>
              </div>

              {/* Right Summary Column */}
              <div className="lg:col-span-2 bg-[#f7f8f7] border border-[#e2e6e4] rounded-xl p-4 h-fit">
                <h3 className="text-sm font-bold text-[#14231d] mb-3">
                  নির্বাচিত পণ্য ({totals.itemCount})
                </h3>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {items.map((item) => {
                    const eff = getEffectivePrice(item);
                    return (
                      <div key={item.productId} className="flex items-center justify-between gap-2 text-sm">
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-[#14231d] truncate">{item.name}</div>
                          <div className="text-xs text-[#5b6f66] tabular-nums">
                            {formatTaka(eff)} × {item.quantity}
                          </div>
                        </div>
                        <div className="inline-flex items-center border border-[#cbd4cf] bg-white rounded overflow-hidden shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                            aria-label={`${item.name} কমান`}
                            className="p-1 hover:bg-[#f1f4f2]"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-mono tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                            aria-label={`${item.name} বাড়ান`}
                            className="p-1 hover:bg-[#f1f4f2]"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Coupon */}
                <div className="mt-4 pt-3 border-t border-[#e2e6e4]">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="কুপন কোড"
                      className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#cbd4cf] rounded font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-3 py-1.5 text-xs font-semibold text-[#0f7a4a] border border-[#0f7a4a] bg-white rounded hover:bg-[#ecfdf5]"
                    >
                      প্রয়োগ
                    </button>
                  </div>
                  {(couponError || totals.couponMessage) && (
                    <p
                      className={`mt-1 text-xs ${
                        totals.couponValid ? 'text-[#0f7a4a]' : 'text-[#c8322b]'
                      }`}
                    >
                      {couponError || totals.couponMessage}
                    </p>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#e2e6e4] space-y-1.5 text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-[#4a5d55]">সাবটোটাল</span>
                    <span>{formatTaka(totals.subtotal)}</span>
                  </div>
                  {totals.couponDiscount > 0 && (
                    <div className="flex justify-between text-[#0f7a4a]">
                      <span>কুপন ছাড়</span>
                      <span>-{formatTaka(totals.couponDiscount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#4a5d55]">ডেলিভারি ফি ({settings.deliveryRadiusKm} কিমি)</span>
                    <span>{formatTaka(totals.deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-[#e2e6e4] font-bold text-base">
                    <span>মোট প্রদেয়</span>
                    <span className="text-[#0f7a4a]">{formatTaka(totals.grandTotal)}</span>
                  </div>
                </div>
              </div>
            </form>
          )}

          {step === 'payment' && (
            <div className="space-y-5">
              {/* Generated Payment Link Card */}
              <div className="p-4 rounded-xl bg-[#ecfdf5] border border-[#a7f3d0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0f7a4a]">
                    <Link2 className="w-3.5 h-3.5" />
                    আপনার অর্ডারের পেমেন্ট লিংক তৈরি হয়েছে · {draftOrderId}
                  </div>
                  <div className="mt-1 font-mono text-xs sm:text-sm text-[#14231d] truncate">
                    {paymentLink}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copyText(paymentLink, 'link')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#0f7a4a] text-[#0f7a4a] text-xs font-semibold rounded-lg hover:bg-[#d1fae5]"
                  >
                    {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'link' ? 'কপি হয়েছে' : 'লিংক কপি'}
                  </button>
                  <div className="text-right tabular-nums pl-2">
                    <div className="text-[11px] text-[#4a5d55]">মোট</div>
                    <div className="text-base font-bold text-[#0f7a4a]">{formatTaka(totals.grandTotal)}</div>
                  </div>
                </div>
              </div>

              {/* Payment Method Tabs */}
              <div>
                <h3 className="text-sm font-bold text-[#14231d] mb-2.5">পেমেন্ট পদ্ধতি বেছে নিন</h3>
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
                        className={`px-3 py-2.5 rounded-lg border text-sm font-semibold text-center transition-colors ${
                          active
                            ? 'bg-[#0f7a4a] text-white border-[#0f7a4a]'
                            : 'bg-white text-[#14231d] border-[#cbd4cf] hover:border-[#0f7a4a]'
                        }`}
                      >
                        {method.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Method Instructions */}
              {selectedMethod && (
                <div className="p-5 rounded-xl bg-[#f7f8f7] border border-[#e2e6e4] grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                  <div className="space-y-3">
                    <h4 className="text-base font-bold text-[#14231d]">{selectedMethod.name}</h4>
                    <p className="text-sm text-[#3b4f47] leading-relaxed">
                      {selectedMethod.instructions}
                    </p>

                    {selectedMethod.bankName && (
                      <div className="text-sm">
                        <span className="text-[#5b6f66]">ব্যাংক: </span>
                        <span className="font-semibold text-[#14231d]">{selectedMethod.bankName}</span>
                        {selectedMethod.branchName && (
                          <span className="text-[#4a5d55]"> ({selectedMethod.branchName})</span>
                        )}
                      </div>
                    )}
                    {selectedMethod.accountName && (
                      <div className="text-sm">
                        <span className="text-[#5b6f66]">অ্যাকাউন্ট নাম: </span>
                        <span className="font-semibold text-[#14231d]">{selectedMethod.accountName}</span>
                      </div>
                    )}
                    {selectedMethod.accountNumber && (
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-base font-bold text-[#0f7a4a] bg-white px-3 py-1.5 border border-[#cbd4cf] rounded-lg">
                          {selectedMethod.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(selectedMethod.accountNumber, 'acc')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold border border-[#cbd4cf] bg-white rounded-lg hover:border-[#0f7a4a]"
                        >
                          {copiedKey === 'acc' ? (
                            <Check className="w-3.5 h-3.5 text-[#0f7a4a]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          কপি
                        </button>
                      </div>
                    )}

                    {selectedMethod.type !== 'cod' ? (
                      <div className="pt-2">
                        <label
                          htmlFor="trx-id"
                          className="block text-sm font-semibold text-[#14231d] mb-1"
                        >
                          ট্রানজেকশন আইডি / রেফারেন্স (TrxID) *
                        </label>
                        <input
                          id="trx-id"
                          type="text"
                          value={transactionId}
                          onChange={(e) => setTransactionId(e.target.value)}
                          placeholder="যেমন: BKS9X2K41M"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#cbd4cf] rounded-lg font-mono focus:outline-none focus:border-[#0f7a4a]"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-[#0f7a4a] font-medium pt-2">
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        পণ্য হাতে পেয়ে {formatTaka(totals.grandTotal)} নগদ পরিশোধ করবেন।
                      </div>
                    )}
                  </div>

                  {/* Bangla QR Display & Download */}
                  {selectedMethod.type === 'bangla_qr' && (
                    <div className="flex flex-col items-center bg-white border border-[#e2e6e4] rounded-xl p-4">
                      {selectedMethod.qrImageUrl?.trim() ? (
                        <SmartImage
                          src={selectedMethod.qrImageUrl}
                          alt="বাংলা QR স্ক্যানার"
                          className="w-52 h-52 object-contain rounded-lg border border-[#e2e6e4]"
                        />
                      ) : generatedQrDataUrl ? (
                        <img
                          src={generatedQrDataUrl}
                          alt="বাংলা QR স্ক্যানার"
                          className="w-52 h-auto rounded-lg border border-[#e2e6e4]"
                        />
                      ) : (
                        <QrCode className="w-32 h-32 text-[#14231d]" />
                      )}
                      <button
                        type="button"
                        onClick={handleDownloadQr}
                        className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-[#0f7a4a] hover:bg-[#0b613b] text-white text-xs font-semibold rounded-lg transition-colors"
                      >
                        <Download className="w-4 h-4" />
                        বাংলা QR ডাউনলোড করুন
                      </button>
                      <p className="mt-2 text-[11px] text-[#5b6f66] text-center">
                        ডাউনলোড করে আপনার ব্যাংক/বিকাশ/নগদ অ্যাপে গ্যালারি থেকে স্ক্যান করুন।
                      </p>
                    </div>
                  )}
                </div>
              )}

              {formError && (
                <p role="alert" className="text-sm font-medium text-[#c8322b] bg-[#fef2f2] px-3.5 py-2.5 rounded-lg border border-[#fecaca]">
                  {formError}
                </p>
              )}

              <div className="flex flex-col-reverse sm:flex-row justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('info')}
                  className="px-5 py-2.5 border border-[#cbd4cf] text-[#14231d] text-sm font-semibold rounded-lg hover:bg-[#f1f4f2]"
                >
                  পিছনে যান
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmOrder}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0f7a4a] hover:bg-[#0b613b] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {selectedMethod?.type === 'cod'
                    ? 'অর্ডার নিশ্চিত করুন'
                    : 'পেমেন্ট সম্পন্ন ও অর্ডার নিশ্চিত করুন'}
                </button>
              </div>
            </div>
          )}

          {step === 'success' && completedOrder && (
            <div className="max-w-lg mx-auto text-center py-4 space-y-5">
              <div className="w-16 h-16 mx-auto rounded-full bg-[#ecfdf5] flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9 text-[#0f7a4a]" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-[#14231d]">
                  অর্ডার সফল হয়েছে!
                </h3>
                <p className="mt-2 text-sm sm:text-base text-[#3b4f47] leading-relaxed">
                  আমরা আপনার অর্ডারটি পেয়েছি। কিছুক্ষণের মধ্যেই আপনার ঠিকানায় পণ্য ডেলিভারি দেওয়া হবে।
                </p>
              </div>

              <div className="text-left bg-[#f7f8f7] border border-[#e2e6e4] rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#5b6f66]">অর্ডার নম্বর</span>
                  <span className="font-mono font-bold text-[#14231d]">{completedOrder.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5b6f66]">মোবাইল</span>
                  <span className="font-mono text-[#14231d]">{completedOrder.customerPhone}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#5b6f66] shrink-0">ঠিকানা</span>
                  <span className="text-right text-[#14231d]">{completedOrder.customerAddress}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5b6f66]">পেমেন্ট পদ্ধতি</span>
                  <span className="font-medium text-[#14231d]">
                    {completedOrder.paymentMethodName}
                    {completedOrder.transactionId ? ` (${completedOrder.transactionId})` : ''}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#e2e6e4] font-bold tabular-nums">
                  <span>সর্বমোট</span>
                  <span className="text-[#0f7a4a]">{formatTaka(completedOrder.total)}</span>
                </div>
                {completedOrder.location && (
                  <div className="pt-1 flex justify-between items-center text-xs">
                    <span className="text-[#5b6f66]">লোকেশন</span>
                    <a
                      href={completedOrder.location.mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0f7a4a] underline inline-flex items-center gap-1"
                    >
                      Google Maps <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => copyText(completedOrder.paymentLink, 'done-link')}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#0f7a4a] text-[#0f7a4a] text-sm font-semibold rounded-lg hover:bg-[#ecfdf5]"
                >
                  <Copy className="w-4 h-4" />
                  {copiedKey === 'done-link' ? 'পেমেন্ট লিংক কপি হয়েছে' : 'পেমেন্ট লিংক কপি করুন'}
                </button>
                <button
                  type="button"
                  onClick={handleCloseReset}
                  className="px-6 py-2.5 bg-[#0f7a4a] hover:bg-[#0b613b] text-white text-sm font-semibold rounded-lg"
                >
                  আরও কেনাকাটা করুন
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
