import { ExternalLink, X } from 'lucide-react';
import type { Order } from '../types';
import { formatTaka } from '../utils/storeMath';

const STATUS_LABELS: Record<Order['status'], string> = {
  pending: 'অপেক্ষমাণ (যাচাই হচ্ছে)',
  confirmed: 'অর্ডার নিশ্চিত হয়েছে',
  delivering: 'ডেলিভারিতে বের হয়েছে',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'বাতিল হয়েছে',
};

interface OrderLookupModalProps {
  orderId: string;
  order?: Order;
  onClose: () => void;
}

export function OrderLookupModal({ orderId, order, onClose }: OrderLookupModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="পেমেন্ট ও অর্ডার বিবরণ"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-md w-full border border-[#e2e6e4] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#e2e6e4] flex items-center justify-between">
          <h2 className="text-base font-bold text-[#14231d]">
            পেমেন্ট লিংক / অর্ডার #{orderId}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg hover:bg-[#f1f4f2]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-sm">
          {!order ? (
            <p className="text-[#4a5d55] leading-relaxed">
              এই ডিভাইসে <span className="font-mono font-semibold">{orderId}</span> নম্বর অর্ডারটি পাওয়া যায়নি। অনুগ্রহ করে অর্ডার সম্পর্কে জানতে লাইভ সাপোর্টে যোগাযোগ করুন।
            </p>
          ) : (
            <>
              <div className="flex justify-between">
                <span className="text-[#5b6f66]">অবস্থা</span>
                <span className="font-semibold text-[#0f7a4a]">{STATUS_LABELS[order.status]}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5b6f66]">গ্রাহক</span>
                <span className="font-medium text-[#14231d]">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#5b6f66]">মোবাইল</span>
                <span className="font-mono text-[#14231d]">{order.customerPhone}</span>
              </div>
              <div className="pt-2 border-t border-[#e2e6e4] space-y-1">
                {order.items.map((it) => (
                  <div key={it.productId} className="flex justify-between text-xs tabular-nums">
                    <span>
                      {it.name} × {it.quantity}
                    </span>
                    <span>{formatTaka((it.discountPrice ?? it.price) * it.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t border-[#e2e6e4] flex justify-between font-bold tabular-nums">
                <span>মোট</span>
                <span className="text-[#0f7a4a]">{formatTaka(order.total)}</span>
              </div>
              {order.location && (
                <a
                  href={order.location.mapLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#0f7a4a] underline"
                >
                  ম্যাপ লোকেশন দেখুন <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-full mt-2 py-2.5 bg-[#0f7a4a] text-white font-semibold rounded-lg hover:bg-[#0b613b]"
          >
            দোকানে ফিরে যান
          </button>
        </div>
      </div>
    </div>
  );
}
