import { useEffect, useState } from 'react';
import { CloudUpload, Pencil, Phone, Plus, QrCode, Send, Trash2 } from 'lucide-react';
import type {
  ChatMessage,
  PaymentMethod,
  StoreSettings,
  Supplier,
  SupportChat,
} from '../../types';
import { formatTaka, isSafePhoneUrl } from '../../utils/storeMath';
import { drawBanglaQrDataUrl } from '../../utils/qrCanvas';
import {
  loadLocalChatMessages,
  markChatReadLocal,
  sendSupportMessage,
  subscribeChatMessages,
} from '../../services/storeService';
import { SmartImage } from '../SmartImage';
import { PWAInstallButton, type AppInstallMode } from '../PWAInstallModal';

/* ================= PAYMENT METHODS TAB ================= */
interface AdminPaymentsTabProps {
  methods: PaymentMethod[];
  onSave: (method: PaymentMethod) => void;
  onDelete: (id: string) => void;
}

export function AdminPaymentsTab({ methods, onSave, onDelete }: AdminPaymentsTabProps) {
  const [form, setForm] = useState<PaymentMethod>({
    id: '',
    type: 'bangla_qr',
    name: '',
    accountNumber: '',
    accountName: '',
    bankName: '',
    branchName: '',
    instructions: '',
    qrImageUrl: '',
    qrMerchantId: '',
    qrMerchantCity: 'Dhaka',
    qrAcquirerCode: '00020101',
    qrMcc: '5411',
    active: true,
  });
  const [qrPreview, setQrPreview] = useState('');

  useEffect(() => {
    if (form.type !== 'bangla_qr') {
      setQrPreview('');
      return;
    }
    let cancelled = false;
    drawBanglaQrDataUrl({
      storeName: form.accountName || form.name || 'Abdullah Store',
      accountNumber: form.qrMerchantId || form.accountNumber || '01700000000',
      merchantCity: form.qrMerchantCity || 'Dhaka',
      acquirerCode: form.qrAcquirerCode || '00020101',
      mcc: form.qrMcc || '5411',
      amount: 250,
      orderId: 'ABD-DEMO',
    })
      .then((res) => {
        if (!cancelled) setQrPreview(res.dataUrl);
      })
      .catch(() => {
        if (!cancelled) setQrPreview('');
      });
    return () => {
      cancelled = true;
    };
  }, [
    form.type,
    form.name,
    form.accountName,
    form.accountNumber,
    form.qrMerchantId,
    form.qrMerchantCity,
    form.qrAcquirerCode,
    form.qrMcc,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSave({
      ...form,
      id: form.id || `pm-${Date.now().toString(36)}`,
      name: form.name.trim(),
      accountNumber: (form.accountNumber || form.qrMerchantId || '').trim(),
      accountName: form.accountName.trim(),
      qrImageUrl: form.type === 'bangla_qr' ? undefined : form.qrImageUrl?.trim() || undefined,
      qrMerchantId: form.type === 'bangla_qr' ? (form.qrMerchantId || form.accountNumber).trim() : undefined,
      qrMerchantCity: form.type === 'bangla_qr' ? (form.qrMerchantCity || 'Dhaka').trim() : undefined,
      qrAcquirerCode: form.type === 'bangla_qr' ? (form.qrAcquirerCode || '00020101').trim() : undefined,
      qrMcc: form.type === 'bangla_qr' ? (form.qrMcc || '5411').trim() : undefined,
    });
    setForm({
      id: '',
      type: 'bangla_qr',
      name: '',
      accountNumber: '',
      accountName: '',
      bankName: '',
      branchName: '',
      instructions: '',
      qrImageUrl: '',
      qrMerchantId: '',
      qrMerchantCity: 'Dhaka',
      qrAcquirerCode: '00020101',
      qrMcc: '5411',
      active: true,
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0a0a0a]">
            {form.id ? 'পেমেন্ট পদ্ধতি আপডেট করুন' : 'নতুন পেমেন্ট পদ্ধতি / অটোমেটিক Bangla QR যোগ করুন'}
          </h2>
          {form.type === 'bangla_qr' && (
            <p className="text-xs font-bold text-[#404040] mt-0.5">
              কোনো ইমেজ লিংক লাগবে না — নিচের মার্চেন্ট তথ্য দিলে গ্রাহকের অর্ডারের সঠিক টাকা অনুযায়ী অটোমেটিক বাংলা QR তৈরি হবে।
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="pm-type" className="block text-xs font-bold text-[#262626] mb-1">
                ধরন
              </label>
              <select
                id="pm-type"
                value={form.type}
                onChange={(e) => setForm((f) => ({ ...f, type: e.target.value as PaymentMethod['type'] }))}
                className="w-full px-3 py-2 text-sm font-bold border border-[#d4d4d8] rounded-lg bg-white"
              >
                <option value="bangla_qr">অটোমেটিক বাংলা কিউআর (Bangla QR)</option>
                <option value="bkash">বিকাশ (bKash)</option>
                <option value="nagad">নগদ (Nagad)</option>
                <option value="bank">ব্যাংক ট্রান্সফার</option>
                <option value="cod">ক্যাশ অন ডেলিভারি</option>
              </select>
            </div>
            <div>
              <label htmlFor="pm-name" className="block text-xs font-bold text-[#262626] mb-1">
                পদ্ধতির নাম *
              </label>
              <input
                id="pm-name"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder={form.type === 'bangla_qr' ? 'বাংলা QR (অটো)' : 'যেমন: রকেট (Rocket)'}
                className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
              />
            </div>

            {form.type === 'bangla_qr' ? (
              <>
                <div>
                  <label htmlFor="pm-mid" className="block text-xs font-bold text-[#262626] mb-1">
                    Bangla QR মার্চেন্ট আইডি / নম্বর *
                  </label>
                  <input
                    id="pm-mid"
                    value={form.qrMerchantId ?? form.accountNumber}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        qrMerchantId: e.target.value,
                        accountNumber: e.target.value,
                      }))
                    }
                    placeholder="যেমন: 017XXXXXXXX বা 8801..."
                    className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="pm-holder" className="block text-xs font-bold text-[#262626] mb-1">
                    মার্চেন্ট / দোকানের নাম (ইংরেজি বা বাংলা)
                  </label>
                  <input
                    id="pm-holder"
                    value={form.accountName}
                    onChange={(e) => setForm((f) => ({ ...f, accountName: e.target.value }))}
                    placeholder="Abdullah Store"
                    className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                  />
                </div>
                <div>
                  <label htmlFor="pm-city" className="block text-xs font-bold text-[#262626] mb-1">
                    শহর (Merchant City)
                  </label>
                  <input
                    id="pm-city"
                    value={form.qrMerchantCity ?? 'Dhaka'}
                    onChange={(e) => setForm((f) => ({ ...f, qrMerchantCity: e.target.value }))}
                    placeholder="Dhaka"
                    className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="pm-acq" className="block text-xs font-bold text-[#262626] mb-1">
                      ব্যাংক/অ্যাকোয়ারার কোড
                    </label>
                    <input
                      id="pm-acq"
                      value={form.qrAcquirerCode ?? '00020101'}
                      onChange={(e) => setForm((f) => ({ ...f, qrAcquirerCode: e.target.value }))}
                      className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="pm-mcc" className="block text-xs font-bold text-[#262626] mb-1">
                      MCC কোড
                    </label>
                    <input
                      id="pm-mcc"
                      value={form.qrMcc ?? '5411'}
                      onChange={(e) => setForm((f) => ({ ...f, qrMcc: e.target.value }))}
                      placeholder="5411"
                      className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="pm-acc" className="block text-xs font-bold text-[#262626] mb-1">
                    নম্বর / অ্যাকাউন্ট নম্বর
                  </label>
                  <input
                    id="pm-acc"
                    value={form.accountNumber}
                    onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="pm-holder" className="block text-xs font-bold text-[#262626] mb-1">
                    অ্যাকাউন্ট নাম
                  </label>
                  <input
                    id="pm-holder"
                    value={form.accountName}
                    onChange={(e) => setForm((f) => ({ ...f, accountName: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                  />
                </div>
                {form.type === 'bank' && (
                  <>
                    <div>
                      <label htmlFor="pm-bank" className="block text-xs font-bold text-[#262626] mb-1">
                        ব্যাংকের নাম
                      </label>
                      <input
                        id="pm-bank"
                        value={form.bankName ?? ''}
                        onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="pm-branch" className="block text-xs font-bold text-[#262626] mb-1">
                        শাখা
                      </label>
                      <input
                        id="pm-branch"
                        value={form.branchName ?? ''}
                        onChange={(e) => setForm((f) => ({ ...f, branchName: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                      />
                    </div>
                  </>
                )}
              </>
            )}

            <div className="sm:col-span-2">
              <label htmlFor="pm-inst" className="block text-xs font-bold text-[#262626] mb-1">
                নির্দেশনা (গ্রাহকের জন্য)
              </label>
              <textarea
                id="pm-inst"
                rows={2}
                value={form.instructions}
                onChange={(e) => setForm((f) => ({ ...f, instructions: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
              />
            </div>
          </div>

          {/* Live Auto-Generated Bangla QR Preview */}
          {form.type === 'bangla_qr' && (
            <div className="flex flex-col items-center justify-center bg-[#fafafa] border-[1.5px] border-[#0a0a0a]/20 rounded-xl p-4 text-center">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0a0a0a] mb-2">
                <QrCode className="w-4 h-4" /> লাইভ প্রিভিউ (নমুনা ৳250)
              </div>
              {qrPreview ? (
                <img
                  src={qrPreview}
                  alt="Bangla QR লাইভ প্রিভিউ"
                  className="w-44 h-auto rounded-lg border border-[#e5e5e5] bg-white shadow-sm"
                />
              ) : (
                <div className="w-40 h-40 rounded-lg border border-dashed border-[#d4d4d8] flex items-center justify-center text-xs text-[#737373]">
                  তৈরি হচ্ছে...
                </div>
              )}
              <p className="mt-2 text-[11px] font-bold text-[#404040]">
                চেকআউটে প্রতিটি অর্ডারের সঠিক অঙ্ক স্বয়ংক্রিয়ভাবে বসে যাবে।
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <label className="inline-flex items-center gap-2 text-sm font-bold">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="accent-[#0a0a0a]"
            />
            চালু রাখুন
          </label>
          <button
            type="submit"
            className="px-5 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-lg"
          >
            {form.id ? 'আপডেট করুন' : 'সংরক্ষণ করুন'}
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {methods.map((m) => (
          <div key={m.id} className="bg-white border border-[#e5e5e5] rounded-xl p-4 flex gap-3 justify-between">
            <div className="space-y-1 min-w-0">
              <div className="font-extrabold text-sm text-[#0a0a0a] flex items-center gap-2">
                <span>{m.name}</span>
                {m.type === 'bangla_qr' && (
                  <span className="text-[10px] font-bold bg-[#0a0a0a] text-white px-1.5 py-0.5 rounded">
                    AUTO QR
                  </span>
                )}
              </div>
              {(m.qrMerchantId || m.accountNumber) && (
                <div className="font-mono text-xs font-bold text-[#0a0a0a]">
                  {m.qrMerchantId || m.accountNumber}
                </div>
              )}
              {m.type === 'bangla_qr' && (
                <div className="text-[11px] font-semibold text-[#404040]">
                  শহর: {m.qrMerchantCity || 'Dhaka'} · MCC: {m.qrMcc || '5411'} · কোড:{' '}
                  {m.qrAcquirerCode || '00020101'}
                </div>
              )}
              <div className="text-xs font-bold text-[#525252]">{m.active ? 'সক্রিয়' : 'বন্ধ'}</div>
              {m.type !== 'bangla_qr' && m.qrImageUrl && (
                <SmartImage
                  src={m.qrImageUrl}
                  alt={m.name}
                  className="w-20 h-20 object-contain rounded border border-[#e5e5e5] mt-2"
                />
              )}
            </div>
            <div className="flex items-start gap-1 shrink-0">
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...m,
                    qrMerchantId: m.qrMerchantId ?? m.accountNumber,
                    qrMerchantCity: m.qrMerchantCity ?? 'Dhaka',
                    qrAcquirerCode: m.qrAcquirerCode ?? '00020101',
                    qrMcc: m.qrMcc ?? '5411',
                  })
                }
                aria-label={`${m.name} সম্পাদনা`}
                className="p-1.5 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(m.id)}
                aria-label={`${m.name} মুছুন`}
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

/* ================= SUPPLIERS TAB (Admin Only) ================= */
interface AdminSuppliersTabProps {
  suppliers: Supplier[];
  onSave: (supplier: Supplier) => void;
  onDelete: (id: string) => void;
}

export function AdminSuppliersTab({ suppliers, onSave, onDelete }: AdminSuppliersTabProps) {
  const [form, setForm] = useState<Supplier>({
    id: '',
    name: '',
    phone: '',
    company: '',
    products: '',
    dueAmount: 0,
    notes: '',
    updatedAt: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    onSave({
      ...form,
      id: form.id || `sup-${Date.now().toString(36)}`,
      name: form.name.trim(),
      phone: form.phone.trim(),
      dueAmount: Math.max(0, Number(form.dueAmount) || 0),
      updatedAt: new Date().toISOString(),
    });
    setForm({
      id: '',
      name: '',
      phone: '',
      company: '',
      products: '',
      dueAmount: 0,
      notes: '',
      updatedAt: '',
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#0a0a0a]">সাপ্লায়ার তথ্য সংরক্ষণ করুন</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="sup-name" className="block text-xs font-semibold text-[#404040] mb-1">
              সাপ্লায়ারের নাম *
            </label>
            <input
              id="sup-name"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="যেমন: মো. কামাল হোসেন"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="sup-phone" className="block text-xs font-semibold text-[#404040] mb-1">
              ফোন নম্বর *
            </label>
            <input
              id="sup-phone"
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="017XXXXXXXX"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="sup-comp" className="block text-xs font-semibold text-[#404040] mb-1">
              কোম্পানি / আড়তের নাম
            </label>
            <input
              id="sup-comp"
              value={form.company}
              onChange={(e) => setForm((f) => ({ ...f, company: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="sup-prod" className="block text-xs font-semibold text-[#404040] mb-1">
              সরবরাহকৃত পণ্য
            </label>
            <input
              id="sup-prod"
              value={form.products}
              onChange={(e) => setForm((f) => ({ ...f, products: e.target.value }))}
              placeholder="চাল, ডাল, তেল..."
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="sup-due" className="block text-xs font-semibold text-[#404040] mb-1">
              বাকি টাকা (৳)
            </label>
            <input
              id="sup-due"
              type="number"
              min={0}
              value={form.dueAmount}
              onChange={(e) => setForm((f) => ({ ...f, dueAmount: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
        </div>
        <div>
          <label htmlFor="sup-notes" className="block text-xs font-semibold text-[#404040] mb-1">
            নোট
          </label>
          <input
            id="sup-notes"
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-semibold rounded-lg"
        >
          <Plus className="w-4 h-4" />
          {form.id ? 'আপডেট করুন' : 'সাপ্লায়ার সংরক্ষণ করুন'}
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {suppliers.map((s) => (
          <div key={s.id} className="bg-white border border-[#e5e5e5] rounded-xl p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-bold text-base text-[#0a0a0a]">{s.name}</h3>
                {s.company && <div className="text-xs text-[#525252]">{s.company}</div>}
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setForm(s)}
                  aria-label={`${s.name} সম্পাদনা`}
                  className="p-1.5 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg"
                >
                  <Pencil className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(s.id)}
                  aria-label={`${s.name} মুছুন`}
                  className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <a
              href={isSafePhoneUrl(s.phone)}
              className="inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#0a0a0a] hover:underline"
            >
              <Phone className="w-3.5 h-3.5" />
              {s.phone}
            </a>
            {s.products && <p className="text-sm text-[#404040]">পণ্য: {s.products}</p>}
            <div className="flex items-center justify-between text-xs pt-2 border-t border-[#f4f4f5]">
              <span className="text-[#525252] truncate pr-2">{s.notes || 'কোনো নোট নেই'}</span>
              <span
                className={`font-mono font-bold whitespace-nowrap ${
                  s.dueAmount > 0 ? 'text-[#b91c1c]' : 'text-[#0a0a0a]'
                }`}
              >
                বাকি: {formatTaka(s.dueAmount)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ================= LIVE SUPPORT CHATS TAB ================= */
interface AdminChatsTabProps {
  chats: SupportChat[];
  storeName: string;
  onChatsChange: (chats: SupportChat[]) => void;
}

export function AdminChatsTab({ chats, storeName, onChatsChange }: AdminChatsTabProps) {
  const [selectedId, setSelectedId] = useState<string>(chats[0]?.id ?? '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [reply, setReply] = useState('');

  const selectedChat = chats.find((c) => c.id === selectedId) ?? chats[0] ?? null;

  useEffect(() => {
    if (!selectedChat) return;
    setMessages(loadLocalChatMessages(selectedChat.id));
    const unsub = subscribeChatMessages(selectedChat.id, (remote) => {
      setMessages(remote);
    });
    if (selectedChat.unreadAdmin > 0) {
      onChatsChange(markChatReadLocal(selectedChat.id));
    }
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedChat?.id]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChat || !reply.trim()) return;
    const text = reply.trim();
    setReply('');
    const { chat, message } = await sendSupportMessage({
      chatId: selectedChat.id,
      customerName: selectedChat.customerName,
      customerPhone: selectedChat.customerPhone,
      sender: 'admin',
      senderName: storeName,
      text,
      existingChat: selectedChat,
    });
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
    onChatsChange(chats.map((c) => (c.id === chat.id ? chat : c)));
  };

  if (chats.length === 0) {
    return (
      <div className="bg-white border border-[#e5e5e5] rounded-xl p-10 text-center text-sm text-[#525252]">
        এখনো কোনো গ্রাহকের লাইভ চ্যাট বার্তা আসেনি। ওয়েবসাইটের নিচের ডানদিকের “লাইভ সাপোর্ট” বাটন থেকে গ্রাহক চ্যাট করতে পারবেন।
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#e5e5e5] rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-3 min-h-[420px]">
      <div className="border-r border-[#e5e5e5] divide-y divide-[#f4f4f5]">
        {chats.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setSelectedId(c.id)}
            className={`w-full text-left px-4 py-3 hover:bg-[#fafafa] transition-colors ${
              selectedChat?.id === c.id ? 'bg-[#f4f4f5]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#0a0a0a] truncate">{c.customerName}</span>
              {c.unreadAdmin > 0 && (
                <span className="bg-[#0a0a0a] text-white text-[11px] font-mono font-bold px-1.5 py-0.5 rounded-full">
                  {c.unreadAdmin}
                </span>
              )}
            </div>
            {c.customerPhone && (
              <div className="font-mono text-xs text-[#0a0a0a]">{c.customerPhone}</div>
            )}
            <div className="text-xs text-[#525252] truncate mt-0.5">{c.lastMessage}</div>
          </button>
        ))}
      </div>

      <div className="md:col-span-2 flex flex-col">
        {selectedChat && (
          <>
            <div className="px-4 py-3 border-b border-[#e5e5e5] flex items-center justify-between">
              <div>
                <div className="font-bold text-sm text-[#0a0a0a]">{selectedChat.customerName}</div>
                {selectedChat.customerPhone && (
                  <a
                    href={isSafePhoneUrl(selectedChat.customerPhone)}
                    className="font-mono text-xs text-[#0a0a0a] hover:underline"
                  >
                    {selectedChat.customerPhone}
                  </a>
                )}
              </div>
            </div>
            <div className="flex-1 p-4 space-y-2.5 bg-[#fafafa] overflow-y-auto max-h-[320px]">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'admin' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] px-3 py-2 rounded-xl text-sm ${
                      m.sender === 'admin'
                        ? 'bg-[#0a0a0a] text-white'
                        : 'bg-white border border-[#e5e5e5] text-[#0a0a0a]'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
            <form onSubmit={handleReply} className="p-3 border-t border-[#e5e5e5] flex gap-2 bg-white">
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="গ্রাহককে উত্তর লিখুন..."
                className="flex-1 px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white rounded-lg inline-flex items-center gap-1.5 text-sm font-semibold"
              >
                <Send className="w-4 h-4" /> পাঠান
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/* ================= SETTINGS TAB ================= */
interface AdminSettingsTabProps {
  settings: StoreSettings;
  firebaseStatus: 'connected' | 'offline' | 'permission_denied' | 'checking';
  onSave: (settings: StoreSettings) => void;
  onSeedFirebase: () => Promise<string>;
  onOpenInstallPopup?: (mode: AppInstallMode) => void;
}

export function AdminSettingsTab({
  settings,
  firebaseStatus,
  onSave,
  onSeedFirebase,
  onOpenInstallPopup,
}: AdminSettingsTabProps) {
  const [form, setForm] = useState<StoreSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [syncing, setSyncing] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      deliveryFee: Math.max(0, Number(form.deliveryFee) || 0),
      deliveryRadiusKm: Math.max(0.5, Number(form.deliveryRadiusKm) || 1),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleSeed = async () => {
    setSyncing(true);
    const msg = await onSeedFirebase();
    setSyncMsg(msg);
    setSyncing(false);
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4">
        <h2 className="text-lg font-bold text-[#0a0a0a]">দোকান ও ডেলিভারি সেটিংস</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="st-name" className="block text-xs font-semibold text-[#404040] mb-1">
              দোকানের নাম (বাংলা)
            </label>
            <input
              id="st-name"
              value={form.storeName}
              onChange={(e) => setForm((f) => ({ ...f, storeName: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="st-phone" className="block text-xs font-semibold text-[#404040] mb-1">
              হটলাইন ফোন নম্বর (লাইভ কল বাটনে ব্যবহৃত)
            </label>
            <input
              id="st-phone"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="st-fee" className="block text-xs font-semibold text-[#404040] mb-1">
              ডেলিভারি ফি (৳)
            </label>
            <input
              id="st-fee"
              type="number"
              min={0}
              value={form.deliveryFee}
              onChange={(e) => setForm((f) => ({ ...f, deliveryFee: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="st-radius" className="block text-xs font-semibold text-[#404040] mb-1">
              ডেলিভারি এলাকা (কিমি)
            </label>
            <input
              id="st-radius"
              type="number"
              step="0.5"
              min={0.5}
              value={form.deliveryRadiusKm}
              onChange={(e) => setForm((f) => ({ ...f, deliveryRadiusKm: Number(e.target.value) }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="st-addr" className="block text-xs font-semibold text-[#404040] mb-1">
              দোকানের ঠিকানা
            </label>
            <input
              id="st-addr"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="st-hours" className="block text-xs font-semibold text-[#404040] mb-1">
              খোলা থাকার সময়
            </label>
            <input
              id="st-hours"
              value={form.openingHours}
              onChange={(e) => setForm((f) => ({ ...f, openingHours: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="st-pin" className="block text-xs font-semibold text-[#404040] mb-1">
              অ্যাডমিন পিন (PIN)
            </label>
            <input
              id="st-pin"
              value={form.adminPin}
              onChange={(e) => setForm((f) => ({ ...f, adminPin: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-semibold rounded-lg"
          >
            সেটিংস সংরক্ষণ করুন
          </button>
          {savedNotice && <span className="text-sm text-[#0a0a0a] font-medium">সংরক্ষিত হয়েছে!</span>}
        </div>
      </form>

      {/* Firebase Project Connection & Seed */}
      <div className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-3">
        <h3 className="text-base font-bold text-[#0a0a0a]">
          Firebase ক্লাউড সংযোগ (abdullah-store-v1)
        </h3>
        <p className="text-sm text-[#525252]">
          অবস্থা:{' '}
          <strong className={firebaseStatus === 'connected' ? 'text-[#0a0a0a]' : 'text-[#b45309]'}>
            {firebaseStatus === 'connected'
              ? 'যুক্ত ও সক্রিয়'
              : firebaseStatus === 'permission_denied'
                ? 'Rules প্রকাশ বাকি (স্থানীয়ভাবে সংরক্ষিত)'
                : 'চেক করা হচ্ছে / স্থানীয় মোডে চলছে'}
          </strong>
        </p>
        <p className="text-xs text-[#525252] leading-relaxed">
          প্রজেক্টের <span className="font-mono">firestore.rules</span> ফাইলটি আপনার Firebase Console-এ প্রকাশ করলে সব ডিভাইস থেকে রিয়েল-টাইম অর্ডার ও চ্যাট সিঙ্ক হবে।
        </p>
        <button
          type="button"
          onClick={handleSeed}
          disabled={syncing}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#0a0a0a] text-[#0a0a0a] hover:bg-[#f4f4f5] text-sm font-semibold rounded-lg disabled:opacity-50"
        >
          <CloudUpload className="w-4 h-4" />
          {syncing ? 'আপলোড হচ্ছে...' : 'ডিফল্ট ডাটা ফায়ারবেসে আপলোড করুন'}
        </button>
        {syncMsg && <p className="text-xs text-[#404040] mt-1">{syncMsg}</p>}
      </div>

      {/* Dual PWA App Install Section */}
      <div className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-3">
        <h3 className="text-base font-extrabold text-[#0a0a0a]">
          মোবাইল অ্যাপ ডাউনলোড (PWA — আলাদা ২টি অ্যাপ)
        </h3>
        <p className="text-xs font-semibold text-[#525252]">
          গ্রাহকদের জন্য মেইন স্টোর অ্যাপ এবং আপনার নিজের জন্য আলাদা অ্যাডমিন অ্যাপ ফোনের হোম স্ক্রিনে ইনস্টল করে নিন।
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <PWAInstallButton mode="admin" onTrigger={() => onOpenInstallPopup?.('admin')} />
          <PWAInstallButton mode="store" onTrigger={() => onOpenInstallPopup?.('store')} />
        </div>
      </div>
    </div>
  );
}
