import { Check, ShoppingBag } from 'lucide-react';

interface CartToastProps {
  message: string | null;
  onOpenCart: () => void;
}

export function CartToast({ message, onOpenCart }: CartToastProps) {
  if (!message) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="animate-toast-up fixed bottom-20 sm:bottom-24 left-1/2 z-50 flex items-center gap-3 px-4 py-2.5 bg-[#0a0a0a] text-white text-xs sm:text-sm font-medium rounded-full shadow-2xl border border-white/10 max-w-[92vw]"
    >
      <span className="w-5 h-5 rounded-full bg-white text-[#0a0a0a] flex items-center justify-center shrink-0">
        <Check className="w-3 h-3" strokeWidth={3} />
      </span>
      <span className="truncate">{message}</span>
      <button
        type="button"
        onClick={onOpenCart}
        className="inline-flex items-center gap-1 pl-2 border-l border-white/25 text-white font-semibold hover:opacity-80 whitespace-nowrap shrink-0"
      >
        <ShoppingBag className="w-3.5 h-3.5" />
        কার্ট
      </button>
    </div>
  );
}
