import { Minus, Pin, Plus } from 'lucide-react';
import type { Product } from '../types';
import {
  formatTaka,
  getDiscountPercent,
  getEffectivePrice,
  getExpiryInfo,
} from '../utils/storeMath';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  categoryName: string;
  categoryIcon?: string;
  cartQuantity: number;
  index?: number;
  onViewDetails: (product: Product) => void;
  onAdd: (product: Product) => void;
  onUpdateQty: (productId: string, qty: number) => void;
}

export function ProductCard({
  product,
  categoryName,
  categoryIcon,
  cartQuantity,
  index = 0,
  onViewDetails,
  onAdd,
  onUpdateQty,
}: ProductCardProps) {
  const effectivePrice = getEffectivePrice(product);
  const discountPct = getDiscountPercent(product);
  const expiry = getExpiryInfo(product.expiryDate);
  const outOfStock = product.stock <= 0;
  const delayMs = Math.min(index, 14) * 28;

  return (
    <article
      style={{ animationDelay: `${delayMs}ms` }}
      className={`animate-card-rise group bg-white rounded-lg overflow-hidden flex flex-col transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 hover:shadow-[0_12px_24px_-12px_rgba(0,0,0,0.28)] ${
        product.pinned
          ? 'border-[1.5px] border-[#0a0a0a]'
          : 'border border-[#e5e5e5] hover:border-[#0a0a0a]'
      }`}
    >
      <button
        type="button"
        onClick={() => onViewDetails(product)}
        className="relative aspect-[6/5] w-full overflow-hidden bg-[#f4f4f5] text-left focus-visible:outline-offset-[-2px]"
        aria-label={`${product.name} এর বিস্তারিত দেখুন`}
      >
        <SmartImage
          src={product.imageUrl}
          alt={product.name}
          fallbackLabel={product.name}
          iconKey={categoryIcon}
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-108"
        />
        {discountPct > 0 && (
          <span className="absolute top-1.5 left-1.5 bg-[#0a0a0a] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded font-mono tabular-nums tracking-wide shadow-sm">
            -{discountPct}%
          </span>
        )}
        {product.pinned && (
          <span
            title="পিন করা পণ্য"
            className="absolute top-1.5 right-1.5 bg-white/95 text-[#0a0a0a] border border-[#0a0a0a] p-1 rounded shadow-sm"
          >
            <Pin className="w-2.5 h-2.5 fill-[#0a0a0a]" />
          </span>
        )}
      </button>

      <div className="p-2 flex flex-col flex-1">
        <div className="text-[10px] font-bold text-[#525252] truncate">
          {categoryName} · {product.unit}
        </div>

        <button
          type="button"
          onClick={() => onViewDetails(product)}
          className="mt-0.5 text-left text-[12px] font-extrabold text-[#0a0a0a] leading-tight line-clamp-2 min-h-[1.95rem] hover:underline underline-offset-2 transition-colors"
        >
          {product.name}
        </button>

        {(expiry.status === 'expired' || expiry.status === 'expiring_soon') && (
          <p
            className={`mt-0.5 text-[9px] font-bold truncate ${
              expiry.status === 'expired' ? 'text-[#b91c1c]' : 'text-[#404040]'
            }`}
          >
            মেয়াদ: {expiry.label}
          </p>
        )}

        <div className="mt-auto pt-1.5 flex items-center justify-between gap-1 border-t border-[#f0f0f0]">
          <div className="flex flex-col leading-none font-mono tabular-nums min-w-0">
            <span className="text-[13px] font-extrabold text-[#0a0a0a]">
              {formatTaka(effectivePrice)}
            </span>
            {discountPct > 0 && (
              <span className="text-[9px] font-bold text-[#737373] line-through mt-0.5">
                {formatTaka(product.price)}
              </span>
            )}
          </div>

          {outOfStock ? (
            <span className="text-[9px] font-extrabold text-[#737373] shrink-0">শেষ</span>
          ) : cartQuantity > 0 ? (
            <div className="animate-stepper-pop inline-flex items-center border border-[#0a0a0a] rounded overflow-hidden bg-[#0a0a0a] text-white shrink-0">
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, cartQuantity - 1)}
                aria-label={`${product.name} কমান`}
                className="p-1 hover:bg-white/20 transition-colors active:scale-90"
              >
                <Minus className="w-2.5 h-2.5 stroke-[2.6]" />
              </button>
              <span className="px-1 text-[10px] font-extrabold font-mono tabular-nums">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, cartQuantity + 1)}
                aria-label={`${product.name} বাড়ান`}
                className="p-1 hover:bg-white/20 transition-colors active:scale-90"
              >
                <Plus className="w-2.5 h-2.5 stroke-[2.6]" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(product)}
              aria-label={`${product.name} কার্টে যোগ করুন`}
              className="px-2 py-1 text-white text-[10px] font-extrabold rounded transition-all duration-150 hover:opacity-85 active:scale-92 whitespace-nowrap shrink-0"
              style={{ backgroundColor: 'var(--brand-primary)' }}
            >
              + যোগ
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
