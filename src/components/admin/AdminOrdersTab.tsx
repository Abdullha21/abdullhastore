import { useState } from 'react';
import { Copy, ExternalLink, MapPin, Phone, Printer, Trash2 } from 'lucide-react';
import type { Order, OrderStatus } from '../../types';
import { formatTaka, isSafePhoneUrl } from '../../utils/storeMath';

const STATUS_META: Record<OrderStatus, { label: string; cls: string }> = {
  pending: { label: 'অপেক্ষমাণ', cls: 'bg-[#fffbeb] text-[#b45309] border-[#fde68a]' },
  confirmed: { label: 'নিশ্চিত', cls: 'bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]' },
  delivering: { label: 'ডেলিভারিতে', cls: 'bg-[#f4f4f5] text-[#0a0a0a] border-[#d4d4d8]' },
  delivered: { label: 'সম্পন্ন', cls: 'bg-[#f4f4f5] text-[#047857] border-[#a1a1aa]' },
  cancelled: { label: 'বাতিল', cls: 'bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]' },
};

interface AdminOrdersTabProps {
  orders: Order[];
  onUpdateStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (orderId: string) => void;
}

export function AdminOrdersTab({
  orders,
  onUpdateStatus,
  onDeleteOrder,
}: AdminOrdersTabProps) {
  const [filterStatus, setFilterStatus] = useState<'all' | OrderStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visible = orders
    .filter((o) => (filterStatus === 'all' ? true : o.status === filterStatus))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const copyLink = (order: Order) => {
    navigator.clipboard?.writeText(order.paymentLink).catch(() => {});
    setCopiedId(order.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#0a0a0a]">
          গ্রাহকের অর্ডার তালিকা ({visible.length})
        </h2>

        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'pending', 'confirmed', 'delivering', 'delivered', 'cancelled'] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  filterStatus === st
                    ? 'bg-[#0a0a0a] text-white border-[#0a0a0a]'
                    : 'bg-white text-[#404040] border-[#d4d4d8] hover:border-[#0a0a0a]'
                }`}
              >
                {st === 'all' ? 'সব' : STATUS_META[st].label}
              </button>
            ),
          )}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white border border-[#e5e5e5] rounded-xl p-10 text-center text-sm text-[#525252]">
          এই বিভাগে কোনো অর্ডার নেই।
        </div>
      ) : (
        <div className="space-y-4">
          {visible.map((order) => (
            <article
              key={order.id}
              className="bg-white border border-[#e5e5e5] rounded-xl p-4 sm:p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#f4f4f5] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#0a0a0a]">{order.id}</span>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded border ${STATUS_META[order.status].cls}`}
                    >
                      {STATUS_META[order.status].label}
                    </span>
                    <span className="text-xs text-[#525252]">
                      {new Date(order.createdAt).toLocaleString('bn-BD')}
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-[#0a0a0a]">
                    {order.customerName}
                    <span aria-hidden="true" className="mx-1.5 text-[#8a9992]">·</span>
                    <a
                      href={isSafePhoneUrl(order.customerPhone)}
                      className="font-mono text-[#0a0a0a] hover:underline inline-flex items-center gap-1"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {order.customerPhone}
                    </a>
                  </div>
                  <div className="mt-1 text-sm text-[#404040]">{order.customerAddress}</div>
                  {order.deliveryNote && (
                    <div className="text-xs text-[#525252] mt-0.5">নোট: {order.deliveryNote}</div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`${order.id} অর্ডারের স্ট্যাটাস`}
                    value={order.status}
                    onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderStatus)}
                    className="px-2.5 py-1.5 text-xs font-semibold border border-[#d4d4d8] rounded-lg bg-white"
                  >
                    <option value="pending">অপেক্ষমাণ</option>
                    <option value="confirmed">নিশ্চিত</option>
                    <option value="delivering">ডেলিভারিতে</option>
                    <option value="delivered">সম্পন্ন</option>
                    <option value="cancelled">বাতিল</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    aria-label="প্রিন্ট করুন"
                    className="p-1.5 border border-[#d4d4d8] rounded-lg hover:bg-[#f4f4f5]"
                  >
                    <Printer className="w-4 h-4 text-[#525252]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteOrder(order.id)}
                    aria-label={`${order.id} মুছুন`}
                    className="p-1.5 border border-[#fecaca] rounded-lg text-[#b91c1c] hover:bg-[#fef2f2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-[#525252] border-b border-[#f4f4f5]">
                      <th className="py-1.5 font-medium">পণ্য</th>
                      <th className="py-1.5 font-medium text-right">দর</th>
                      <th className="py-1.5 font-medium text-right">পরিমাণ</th>
                      <th className="py-1.5 font-medium text-right">মোট</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {order.items.map((it) => {
                      const eff = it.discountPrice && it.discountPrice < it.price ? it.discountPrice : it.price;
                      return (
                        <tr key={it.productId} className="border-b border-[#f4f4f5] last:border-b-0">
                          <td className="py-1.5 text-[#0a0a0a]">
                            {it.name} <span className="text-xs text-[#525252]">({it.unit})</span>
                          </td>
                          <td className="py-1.5 text-right text-[#525252]">{formatTaka(eff)}</td>
                          <td className="py-1.5 text-right font-mono">{it.quantity}</td>
                          <td className="py-1.5 text-right font-semibold text-[#0a0a0a]">
                            {formatTaka(eff * it.quantity)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Bottom Meta: GPS Map Link + Payment + Total */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f4f4f5] text-xs sm:text-sm">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-[#525252]">
                    পেমেন্ট: <strong className="text-[#0a0a0a]">{order.paymentMethodName}</strong>
                    {order.transactionId && (
                      <span className="font-mono text-[#0a0a0a]"> · TrxID: {order.transactionId}</span>
                    )}
                  </span>

                  <button
                    type="button"
                    onClick={() => copyLink(order)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0a0a0a] hover:underline"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedId === order.id ? 'লিংক কপি হয়েছে' : 'পেমেন্ট লিংক'}
                  </button>

                  {order.location && (
                    <a
                      href={order.location.mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#f4f4f5] border border-[#d4d4d8] text-[#0a0a0a] font-semibold rounded-lg hover:bg-[#e5e5e5]"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      সরাসরি ম্যাপে দেখুন
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="font-bold text-base text-[#0a0a0a] tabular-nums">
                  মোট: {formatTaka(order.total)}
                  <span className="text-xs font-normal text-[#525252] ml-1">
                    (ডেলিভারি {formatTaka(order.deliveryFee)})
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
