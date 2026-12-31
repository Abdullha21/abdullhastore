import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Minus,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type { DueCustomer, DueEntry, PaymentMethod, StoreSettings } from '../../types';
import { formatTaka, isSafePhoneUrl } from '../../utils/storeMath';
import {
  buildDueReceiptRows,
  formatShortDueDate,
  getAllDuesSummary,
  getCustomerDueTotals,
} from '../../utils/duesMath';
import {
  downloadDuePdf,
  downloadDuePng,
  renderDueReceiptCanvas,
} from '../../utils/dueExport';

interface AdminDuesTabProps {
  dues: DueCustomer[];
  settings: StoreSettings;
  paymentMethods: PaymentMethod[];
  onSave: (customer: DueCustomer) => void;
  onDelete: (id: string) => void;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function normalizeWaDigits(phone: string): string {
  const d = phone.replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('880')) return d;
  if (d.startsWith('0')) return `88${d}`;
  return `880${d}`;
}

export function AdminDuesTab({
  dues,
  settings,
  paymentMethods,
  onSave,
  onDelete,
}: AdminDuesTabProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [initialAmount, setInitialAmount] = useState('');
  const [initialNote, setInitialNote] = useState('');
  const [editingCustomer, setEditingCustomer] = useState<DueCustomer | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'due' | 'paid'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Quick Entry Modal (+ বাকি নিল / − টাকা দিল)
  const [txTarget, setTxTarget] = useState<{ customer: DueCustomer; type: 'due' | 'paid' } | null>(null);
  const [txAmount, setTxAmount] = useState('');
  const [txNote, setTxNote] = useState('');
  const [txDate, setTxDate] = useState(() => todayIso());

  // Receipt Preview Modal (PNG with Bangla QR + PDF export)
  const [preview, setPreview] = useState<{ customer: DueCustomer; dataUrl: string } | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const banglaQrMethod = useMemo(
    () => paymentMethods.find((m) => m.type === 'bangla_qr' && m.active) ?? paymentMethods.find((m) => m.type === 'bangla_qr'),
    [paymentMethods],
  );

  const summary = useMemo(() => getAllDuesSummary(dues), [dues]);

  const displayedDues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...dues]
      .filter((c) => {
        const totals = getCustomerDueTotals(c.entries ?? []);
        if (filter === 'due' && totals.balance <= 0) return false;
        if (filter === 'paid' && totals.balance > 0) return false;
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.address ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const balA = getCustomerDueTotals(a.entries ?? []).balance;
        const balB = getCustomerDueTotals(b.entries ?? []).balance;
        if (balB !== balA) return balB - balA;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });
  }, [dues, searchQuery, filter]);

  const resetForm = () => {
    setName('');
    setPhone('');
    setAddress('');
    setNotes('');
    setInitialAmount('');
    setInitialNote('');
    setEditingCustomer(null);
  };

  const handleSaveCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    const now = new Date().toISOString();

    if (editingCustomer) {
      onSave({
        ...editingCustomer,
        name: name.trim(),
        phone: phone.trim(),
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
        updatedAt: now,
      });
      resetForm();
      return;
    }

    const parsedInit = Number(initialAmount);
    const entries: DueEntry[] =
      parsedInit > 0
        ? [
            {
              id: `de-${Date.now().toString(36)}`,
              type: 'due',
              amount: Math.round(parsedInit),
              note: initialNote.trim() || 'প্রাথমিক বাকি',
              date: todayIso(),
              createdAt: now,
            },
          ]
        : [];

    const created: DueCustomer = {
      id: `due-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      name: name.trim(),
      phone: phone.trim(),
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
      entries,
      createdAt: now,
      updatedAt: now,
    };
    onSave(created);
    setExpandedId(created.id);
    resetForm();
  };

  const openTx = (customer: DueCustomer, type: 'due' | 'paid') => {
    setTxTarget({ customer, type });
    setTxAmount('');
    setTxNote('');
    setTxDate(todayIso());
  };

  const handleSubmitTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txTarget) return;
    const amt = Math.round(Number(txAmount));
    if (!Number.isFinite(amt) || amt <= 0) return;

    const now = new Date().toISOString();
    const entry: DueEntry = {
      id: `de-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      type: txTarget.type,
      amount: amt,
      note: txNote.trim() || (txTarget.type === 'due' ? 'বাকি পণ্য' : 'টাকা জমা'),
      date: txDate || todayIso(),
      createdAt: now,
    };

    const updated: DueCustomer = {
      ...txTarget.customer,
      entries: [...(txTarget.customer.entries ?? []), entry],
      updatedAt: now,
    };
    onSave(updated);
    setExpandedId(updated.id);
    setTxTarget(null);
  };

  const handleDeleteEntry = (customer: DueCustomer, entryId: string) => {
    onSave({
      ...customer,
      entries: (customer.entries ?? []).filter((e) => e.id !== entryId),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleOpenPreview = async (customer: DueCustomer) => {
    setExportingId(customer.id);
    try {
      const canvas = await renderDueReceiptCanvas({ customer, settings, banglaQrMethod });
      setPreview({ customer, dataUrl: canvas.toDataURL('image/png') });
    } finally {
      setExportingId(null);
    }
  };

  const handleDownloadPng = async (customer: DueCustomer) => {
    setExportingId(customer.id);
    try {
      await downloadDuePng({ customer, settings, banglaQrMethod });
    } finally {
      setExportingId(null);
    }
  };

  const handleDownloadPdf = async (customer: DueCustomer) => {
    setExportingId(customer.id);
    try {
      await downloadDuePdf({ customer, settings, banglaQrMethod });
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="bg-[#0a0a0a] text-white rounded-xl p-4 sm:p-5 shadow-sm">
          <div className="text-xs font-bold text-white/70">মোট বাকি পাওনা</div>
          <div className="mt-1 text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
            {formatTaka(summary.totalBalance)}
          </div>
          <div className="text-[11px] font-semibold text-[#f5b700] mt-1">
            বাকি আছে: {summary.dueCustomerCount} জন গ্রাহক
          </div>
        </div>
        <div className="bg-white border border-[#e5e5e5] rounded-xl p-4 sm:p-5">
          <div className="text-xs font-bold text-[#525252]">মোট বাকি দেওয়া হয়েছে</div>
          <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#0a0a0a]">
            {formatTaka(summary.totalDue)}
          </div>
          <div className="text-[11px] font-semibold text-[#525252] mt-1">
            মোট গ্রাহক: {summary.totalCustomers} জন
          </div>
        </div>
        <div className="bg-white border border-[#e5e5e5] rounded-xl p-4 sm:p-5">
          <div className="text-xs font-bold text-[#525252]">মোট আদায় হয়েছে</div>
          <div className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-[#0a0a0a]">
            {formatTaka(summary.totalPaid)}
          </div>
          <div className="text-[11px] font-semibold text-[#525252] mt-1">
            Bangla QR রসিদ ও PDF রেডি
          </div>
        </div>
      </div>

      {/* Add / Edit Customer Form */}
      <form
        onSubmit={handleSaveCustomer}
        className="bg-white border border-[#e5e5e5] rounded-xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#0a0a0a] flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            {editingCustomer ? 'গ্রাহকের তথ্য আপডেট করুন' : 'নতুন বাকি গ্রাহক যোগ করুন'}
          </h2>
          {editingCustomer && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-bold text-[#525252] hover:text-[#0a0a0a]"
            >
              বাতিল করুন
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div>
            <label htmlFor="due-name" className="block text-xs font-bold text-[#262626] mb-1">
              গ্রাহকের নাম *
            </label>
            <input
              id="due-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="যেমন: মো. করিম মিয়া"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="due-phone" className="block text-xs font-bold text-[#262626] mb-1">
              মোবাইল নম্বর *
            </label>
            <input
              id="due-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="017XXXXXXXX"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
            />
          </div>
          <div>
            <label htmlFor="due-addr" className="block text-xs font-bold text-[#262626] mb-1">
              বাসা / ঠিকানা (ঐচ্ছিক)
            </label>
            <input
              id="due-addr"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="বাসা/রোড নম্বর"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>

          {!editingCustomer && (
            <>
              <div>
                <label htmlFor="due-init-amt" className="block text-xs font-bold text-[#262626] mb-1">
                  প্রথম বাকি টাকা (৳) — ঐচ্ছিক
                </label>
                <input
                  id="due-init-amt"
                  type="number"
                  min={0}
                  value={initialAmount}
                  onChange={(e) => setInitialAmount(e.target.value)}
                  placeholder="যেমন: 500"
                  className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg font-mono"
                />
              </div>
              <div>
                <label htmlFor="due-init-note" className="block text-xs font-bold text-[#262626] mb-1">
                  কী নিল / বিবরণ (ঐচ্ছিক)
                </label>
                <input
                  id="due-init-note"
                  value={initialNote}
                  onChange={(e) => setInitialNote(e.target.value)}
                  placeholder="যেমন: ৫ কেজি চাল, ১ লিটার তেল"
                  className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                />
              </div>
            </>
          )}

          <div>
            <label htmlFor="due-notes" className="block text-xs font-bold text-[#262626] mb-1">
              অতিরিক্ত নোট (ঐচ্ছিক)
            </label>
            <input
              id="due-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="যেমন: মাসের ১ তারিখে দেবেন"
              className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
            />
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-[#0a0a0a] hover:bg-[#262626] text-white text-sm font-extrabold rounded-lg active:scale-[0.98] transition-all"
        >
          <Plus className="w-4 h-4" />
          {editingCustomer ? 'তথ্য সংরক্ষণ করুন' : 'গ্রাহক যোগ করুন'}
        </button>
      </form>

      {/* Search & Filter Toolbar */}
      <div className="bg-white border border-[#e5e5e5] rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all' as const, label: `সবাই (${dues.length})` },
            { id: 'due' as const, label: `বাকি আছে (${summary.dueCustomerCount})` },
            {
              id: 'paid' as const,
              label: `পরিশোধিত (${Math.max(0, dues.length - summary.dueCustomerCount)})`,
            },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all ${
                filter === f.id
                  ? 'bg-[#0a0a0a] text-white'
                  : 'bg-[#f4f4f5] text-[#404040] hover:text-[#0a0a0a]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#525252] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="নাম বা ফোন নম্বর খুঁজুন..."
            className="w-full pl-9 pr-3 py-1.5 text-xs font-bold border border-[#d4d4d8] rounded-lg"
          />
        </div>
      </div>

      {/* Customer Due Cards */}
      {displayedDues.length === 0 ? (
        <div className="bg-white border border-dashed border-[#d4d4d8] rounded-xl p-10 text-center space-y-2">
          <BookOpen className="w-8 h-8 mx-auto text-[#737373]" />
          <div className="font-extrabold text-sm text-[#0a0a0a]">কোনো বাকি হিসাব পাওয়া যায়নি</div>
          <p className="text-xs font-semibold text-[#525252]">
            উপরের ফর্ম থেকে গ্রাহকের নাম, ফোন ও বাকি টাকা যোগ করলেই স্বয়ংক্রিয় হিসাব ও বাংলা QR রসিদ তৈরি হবে।
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {displayedDues.map((customer) => {
            const totals = getCustomerDueTotals(customer.entries ?? []);
            const rows = buildDueReceiptRows(customer.entries ?? []).reverse();
            const isExpanded = expandedId === customer.id;
            const waDigits = normalizeWaDigits(customer.phone);
            const waMsg = encodeURIComponent(
              `আসসালামু আলাইকুম ${customer.name},\n${settings.storeName} থেকে জানাচ্ছি যে আপনার বর্তমান বাকি: ৳${Math.round(Math.max(0, totals.balance))}।\nধন্যবাদ!`,
            );

            return (
              <div
                key={customer.id}
                className="bg-white border border-[#e5e5e5] rounded-xl overflow-hidden shadow-xs"
              >
                <div className="p-4 sm:p-5 flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base sm:text-lg font-extrabold text-[#0a0a0a]">
                          {customer.name}
                        </h3>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            totals.balance > 0
                              ? 'bg-[#fef2f2] text-[#b91c1c] border border-[#fecaca]'
                              : 'bg-[#f4f4f5] text-[#0a0a0a] border border-[#d4d4d8]'
                          }`}
                        >
                          {totals.balance > 0 ? 'বাকি আছে' : 'পরিশোধিত'}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-bold text-[#404040]">
                        <a
                          href={isSafePhoneUrl(customer.phone)}
                          className="inline-flex items-center gap-1 font-mono text-[#0a0a0a] hover:underline"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          {customer.phone}
                        </a>
                        {customer.address && <span>· {customer.address}</span>}
                        {waDigits && totals.balance > 0 && (
                          <a
                            href={`https://wa.me/${waDigits}?text=${waMsg}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[#0a0a0a] hover:underline"
                          >
                            <MessageCircle className="w-3.5 h-3.5" /> WhatsApp তাগাদা
                          </a>
                        )}
                      </div>
                      {customer.notes && (
                        <div className="text-[11px] font-semibold text-[#525252] mt-1">
                          নোট: {customer.notes}
                        </div>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-[11px] font-bold text-[#525252]">বর্তমান বাকি</div>
                      <div
                        className={`text-xl sm:text-2xl font-extrabold font-mono tabular-nums ${
                          totals.balance > 0 ? 'text-[#b91c1c]' : 'text-[#0a0a0a]'
                        }`}
                      >
                        {formatTaka(Math.max(0, totals.balance))}
                      </div>
                      <div className="text-[11px] font-mono font-bold text-[#525252]">
                        মোট নিল: ৳{Math.round(totals.totalDue)} · দিল: ৳{Math.round(totals.totalPaid)}
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions Row */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#f4f4f5]">
                    <button
                      type="button"
                      onClick={() => openTx(customer, 'due')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#b91c1c] hover:bg-[#991b1b] text-white text-xs font-extrabold active:scale-95 transition-all"
                    >
                      <Plus className="w-3.5 h-3.5" /> বাকি নিল (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => openTx(customer, 'paid')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0a0a0a] hover:bg-[#262626] text-white text-xs font-extrabold active:scale-95 transition-all"
                    >
                      <Minus className="w-3.5 h-3.5" /> টাকা দিল (−)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenPreview(customer)}
                      disabled={exportingId === customer.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#d4d4d8] bg-white hover:border-[#0a0a0a] text-[#0a0a0a] text-xs font-extrabold disabled:opacity-50"
                    >
                      <Eye className="w-3.5 h-3.5" /> প্রিভিউ (QR)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPng(customer)}
                      disabled={exportingId === customer.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0a0a0a] bg-white hover:bg-[#f4f4f5] text-[#0a0a0a] text-xs font-extrabold disabled:opacity-50"
                    >
                      <ImageIcon className="w-3.5 h-3.5" /> PNG (Bangla QR)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(customer)}
                      disabled={exportingId === customer.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#0a0a0a] bg-white hover:bg-[#f4f4f5] text-[#0a0a0a] text-xs font-extrabold disabled:opacity-50"
                    >
                      <FileText className="w-3.5 h-3.5" /> PDF
                    </button>

                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomer(customer);
                          setName(customer.name);
                          setPhone(customer.phone);
                          setAddress(customer.address ?? '');
                          setNotes(customer.notes ?? '');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        aria-label={`${customer.name} তথ্য সম্পাদনা`}
                        className="p-1.5 text-[#0a0a0a] hover:bg-[#f4f4f5] rounded-lg"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(customer.id)}
                        aria-label={`${customer.name} মুছে ফেলুন`}
                        className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : customer.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f4f4f5] hover:bg-[#e5e5e5] text-[11px] font-extrabold text-[#0a0a0a]"
                      >
                        হিস্টরি ({rows.length})
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Ledger History Table */}
                {isExpanded && (
                  <div className="border-t border-[#e5e5e5] bg-[#fafafa] overflow-x-auto">
                    {rows.length === 0 ? (
                      <div className="p-4 text-center text-xs font-bold text-[#525252]">
                        এখনো কোনো লেনদেন যুক্ত হয়নি।
                      </div>
                    ) : (
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="text-left font-extrabold text-[#404040] border-b border-[#e5e5e5]">
                            <th className="px-4 py-2">তারিখ</th>
                            <th className="px-4 py-2">বিবরণ</th>
                            <th className="px-4 py-2">ধরন</th>
                            <th className="px-4 py-2 text-right">টাকা</th>
                            <th className="px-4 py-2 text-right">তখনকার বাকি</th>
                            <th className="px-4 py-2 text-right">মুছুন</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#e5e5e5]">
                          {rows.map((r) => (
                            <tr key={r.id} className="bg-white">
                              <td className="px-4 py-2 font-mono font-bold whitespace-nowrap">
                                {formatShortDueDate(r.date)}
                              </td>
                              <td className="px-4 py-2 font-bold text-[#0a0a0a]">{r.note}</td>
                              <td className="px-4 py-2 whitespace-nowrap">
                                <span
                                  className={`font-extrabold ${
                                    r.type === 'due' ? 'text-[#b91c1c]' : 'text-[#0a0a0a]'
                                  }`}
                                >
                                  {r.type === 'due' ? 'বাকি নিল' : 'টাকা দিল'}
                                </span>
                              </td>
                              <td
                                className={`px-4 py-2 text-right font-mono font-extrabold whitespace-nowrap ${
                                  r.type === 'due' ? 'text-[#b91c1c]' : 'text-[#0a0a0a]'
                                }`}
                              >
                                {r.type === 'due' ? '+' : '−'}৳{Math.round(r.amount)}
                              </td>
                              <td className="px-4 py-2 text-right font-mono font-extrabold whitespace-nowrap">
                                ৳{Math.round(r.runningBalance)}
                              </td>
                              <td className="px-4 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteEntry(customer, r.id)}
                                  aria-label="লেনদেন মুছুন"
                                  className="p-1 text-[#737373] hover:text-[#b91c1c]"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Due / Payment Entry Modal */}
      {txTarget && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="বাকি লেনদেন যোগ করুন"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setTxTarget(null)}
          />
          <form
            onSubmit={handleSubmitTx}
            className="relative z-10 w-full max-w-sm bg-white border-2 border-[#0a0a0a] rounded-2xl overflow-hidden shadow-2xl animate-modal-pop"
          >
            <div
              className={`px-5 py-3.5 text-white flex items-center justify-between ${
                txTarget.type === 'due' ? 'bg-[#b91c1c]' : 'bg-[#0a0a0a]'
              }`}
            >
              <div>
                <div className="font-extrabold text-sm">
                  {txTarget.type === 'due' ? 'নতুন বাকি যোগ করুন (+)' : 'টাকা জমা লিখুন (−)'}
                </div>
                <div className="text-xs font-semibold text-white/80">{txTarget.customer.name}</div>
              </div>
              <button
                type="button"
                onClick={() => setTxTarget(null)}
                aria-label="বন্ধ করুন"
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label htmlFor="tx-amount" className="block text-xs font-bold text-[#262626] mb-1">
                  টাকার পরিমাণ (৳) *
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  required
                  min={1}
                  autoFocus
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="যেমন: 250"
                  className="w-full px-3 py-2 text-base font-mono font-extrabold border border-[#d4d4d8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="tx-note" className="block text-xs font-bold text-[#262626] mb-1">
                  বিবরণ (কেন বাকি নিল / কী দিল)
                </label>
                <input
                  id="tx-note"
                  value={txNote}
                  onChange={(e) => setTxNote(e.target.value)}
                  placeholder={txTarget.type === 'due' ? 'যেমন: চাল, ডাল ও তেল' : 'যেমন: বিকাশ / নগদ জমা'}
                  className="w-full px-3 py-2 text-sm border border-[#d4d4d8] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="tx-date" className="block text-xs font-bold text-[#262626] mb-1">
                  তারিখ
                </label>
                <input
                  id="tx-date"
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-[#d4d4d8] rounded-lg"
                />
              </div>
              <button
                type="submit"
                className={`w-full py-2.5 text-white text-sm font-extrabold rounded-xl active:scale-[0.98] transition-all ${
                  txTarget.type === 'due' ? 'bg-[#b91c1c] hover:bg-[#991b1b]' : 'bg-[#0a0a0a] hover:bg-[#262626]'
                }`}
              >
                {txTarget.type === 'due' ? 'বাকি হিসেবে সংরক্ষণ করুন' : 'জমা হিসেবে সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Receipt Preview Modal (with Bangla QR PNG & PDF downloads) */}
      {preview && (
        <div
          className="fixed inset-0 z-[76] flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="বাকি হিসাব রসিদ প্রিভিউ"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setPreview(null)}
          />
          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] bg-white border-2 border-[#0a0a0a] rounded-2xl overflow-hidden shadow-2xl flex flex-col animate-modal-pop">
            <div className="px-4 py-3 bg-[#0a0a0a] text-white flex items-center justify-between gap-2">
              <div className="font-extrabold text-sm truncate">
                {preview.customer.name} — বাকি রসিদ (Bangla QR সহ)
              </div>
              <button
                type="button"
                onClick={() => setPreview(null)}
                aria-label="প্রিভিউ বন্ধ করুন"
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-[#f4f4f5] flex justify-center">
              <img
                src={preview.dataUrl}
                alt={`${preview.customer.name} বাকি হিসাব রসিদ`}
                className="w-full max-w-[540px] h-auto rounded-lg border border-[#d4d4d8] shadow-sm bg-white"
              />
            </div>
            <div className="p-3.5 bg-white border-t border-[#e5e5e5] flex flex-wrap gap-2 justify-end">
              <button
                type="button"
                onClick={() => handleDownloadPng(preview.customer)}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#0a0a0a] hover:bg-[#262626] text-white text-xs font-extrabold rounded-xl"
              >
                <Download className="w-4 h-4" /> PNG ডাউনলোড (QR সহ)
              </button>
              <button
                type="button"
                onClick={() => handleDownloadPdf(preview.customer)}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-[#0a0a0a] bg-white hover:bg-[#f4f4f5] text-[#0a0a0a] text-xs font-extrabold rounded-xl"
              >
                <FileText className="w-4 h-4" /> PDF ডাউনলোড
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
