import { useState } from 'react';
import {
  Coffee,
  Droplet,
  Egg,
  Flame,
  Leaf,
  Package,
  ShoppingBasket,
  Sparkles,
  Wheat,
} from 'lucide-react';
import { isSafeHttpOrAssetUrl } from '../utils/storeMath';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  iconKey?: string;
}

function getFallbackIcon(iconKey?: string) {
  switch (iconKey) {
    case 'grain':
      return Wheat;
    case 'oil':
      return Droplet;
    case 'produce':
      return Leaf;
    case 'dairy':
      return Egg;
    case 'spice':
      return Flame;
    case 'tea':
      return Coffee;
    case 'drink':
      return Droplet;
    case 'clean':
      return Sparkles;
    case 'basket':
      return ShoppingBasket;
    default:
      return Package;
  }
}

export function SmartImage({ src, alt, className = '', fallbackLabel, iconKey }: SmartImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const usable = src && isSafeHttpOrAssetUrl(src) && failedSrc !== src;

  if (!usable) {
    const Icon = getFallbackIcon(iconKey);
    return (
      <div
        className={`flex flex-col items-center justify-center select-none bg-[#f4f4f5] text-[#525252] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="w-7 h-7 opacity-60 mb-1.5" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="text-[11px] font-medium text-[#525252] text-center px-2 line-clamp-2">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  const isLoaded = loadedSrc === src;
  const imgFit = className.includes('object-contain') ? 'object-contain' : 'object-cover';

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {!isLoaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 skeleton-shimmer"
        />
      )}
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth === 0) {
            setFailedSrc(src);
          } else {
            setLoadedSrc(src);
          }
        }}
        onError={() => setFailedSrc(src)}
        className={`w-full h-full ${imgFit} transition-opacity duration-300 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        loading="lazy"
      />
    </div>
  );
}
