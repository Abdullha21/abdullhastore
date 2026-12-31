import { useState } from 'react';
import { Calendar, Minus, Plus, ShoppingCart, X } from 'lucide-react';
import type { Product } from '../types';
import {
  formatTaka,
  getDiscountPercent,
  getEffectivePrice,
  getExpiryInfo,
} from '../utils/storeMath';
import { SmartImage } from './SmartImage';

interface ProductDetailModalProps {
  product: Product;
  categoryName: string;
  categoryIcon?: string;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  onOrderNow: (product: Product, quantity: number) => void;
}

export function ProductDetailModal({
  product,
  categoryName,
  categoryIcon,
  onClose,
  onAddToCart,
  onOrderNow,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const expiry = getExpiryInfo(product.expiryDate);
  const outOfStock = product.stock <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-[#e2e6e4] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur flex items-center justify-between px-5 py-3.5 border-b border-[#e2e6e4]">
          <span className="text-sm font-medium text-[#5b6f66]">{categoryName}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="p-1.5 rounded-lg text-[#4a5d55] hover:bg-[#f1f4f2] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 sm:p-6 items-stretch">
          <div className="aspect-[4/3] md:aspect-auto md:min-h-[300px] rounded-xl overflow-hidden bg-[#f5f7f6] border border-[#e2e6e4]">
            <SmartImage
              src={product.imageUrl}
              alt={product.name}
              fallbackLabel={product.name}
              iconKey={categoryIcon}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col">
            <h2 id="pdp-title" className="text-2xl font-bold text-[#14231d] leading-snug">
              {product.name}
            </h2>

            <div className="mt-1 text-sm text-[#4a5d55]">
              পরিমাণ/ওজন: {product.unit}
              <span aria-hidden="true"> · </span>
              {outOfStock ? (
                <span className="text-[#c8322b] font-semibold">স্টক শেষ</span>
              ) : (
                <span className="text-[#0f7a4a] font-medium">স্টকে আছে ({product.stock} পিস)</span>
              )}
            </div>

            <div className="mt-4 flex items-baseline gap-3 tabular-nums">
              <span className="text-3xl font-bold text-[#14231d]">
                {formatTaka(effectivePrice)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-base text-[#6d7f77] line-through">
                    {formatTaka(product.price)}
                  </span>
                  <span className="text-xs font-semibold text-[#c8322b]">
                    -{discountPct}% ছাড়
                  </span>
                </>
              )}
            </div>

            <p className="mt-4 text-sm sm:text-[15px] text-[#3b4f47] leading-relaxed">
              {product.description || 'তাজা ও মানসম্মত পণ্য, আপনার বাড়ির দরজায় নিরাপদে পৌঁছে দেওয়া হবে।'}
            </p>

            {/* Expiry Date Block */}
            {product.expiryDate && (
              <div className="mt-4 flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#f7f8f7] border border-[#e2e6e4] text-sm">
                <Calendar className="w-4 h-4 text-[#0f7a4a] shrink-0" />
                <div>
                  <span className="text-[#4a5d55]">মেয়াদোত্তীর্ণের তারিখ: </span>
                  <span className="font-mono font-medium text-[#14231d]">{product.expiryDate}</span>
                  <span aria-hidden="true" className="mx-1.5 text-[#8a9992]">·</span>
                  <span
                    className={`font-semibold ${
                      expiry.status === 'expired'
                        ? 'text-[#c8322b]'
                        : expiry.status === 'expiring_soon'
                          ? 'text-[#b45309]'
                          : 'text-[#0f7a4a]'
                    }`}
                  >
                    {expiry.label}
                  </span>
                </div>
              </div>
            )}

            {/* Quantity selector */}
            <div className="mt-5">
              <label className="block text-sm font-medium text-[#14231d] mb-2">
                কত পিস নেবেন?
              </label>
              <div className="flex items-center justify-between gap-4">
                <div className="inline-flex items-center border border-[#cbd4cf] rounded-lg overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="পরিমাণ কমান"
                    className="p-2.5 text-[#14231d] hover:bg-[#f1f4f2]"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, product.stock)}
                    value={quantity}
                    aria-label="পণ্যের সংখ্যা"
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQuantity(Number.isFinite(val) && val > 0 ? Math.min(val, Math.max(1, product.stock)) : 1);
                    }}
                    className="w-16 text-center font-mono font-semibold text-base text-[#14231d] focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(Math.max(1, product.stock), q + 1))}
                    aria-label="পরিমাণ বাড়ান"
                    className="p-2.5 text-[#14231d] hover:bg-[#f1f4f2]"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="text-right tabular-nums">
                  <div className="text-xs text-[#5b6f66]">মোট দাম</div>
                  <div className="text-lg font-bold text-[#0f7a4a]">
                    {formatTaka(effectivePrice * quantity)}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onAddToCart(product, quantity);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 border border-[#0f7a4a] text-[#0f7a4a] hover:bg-[#ecfdf5] font-semibold text-sm rounded-lg transition-colors disabled:opacity-50"
              >
                <ShoppingCart className="w-4 h-4" />
                কার্টে যোগ করুন
              </button>
              <button
                type="button"
                disabled={outOfStock}
                onClick={() => {
                  onOrderNow(product, quantity);
                  onClose();
                }}
                className="px-4 py-3 bg-[#0f7a4a] hover:bg-[#0b613b] text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50"
              >
                এখনই অর্ডার করুন
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
