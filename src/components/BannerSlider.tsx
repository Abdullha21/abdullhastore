import { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import type { Banner } from '../types';
import { SmartImage } from './SmartImage';

interface BannerSliderProps {
  banners: Banner[];
  onBannerAction: (targetCategory: string) => void;
}

export function BannerSlider({ banners, onBannerAction }: BannerSliderProps) {
  const activeBanners = banners.filter((b) => b.active).sort((a, b) => a.order - b.order);
  const [index, setIndex] = useState(0);

  const safeIndex = activeBanners.length > 0 ? index % activeBanners.length : 0;

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % activeBanners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [activeBanners.length, safeIndex]);

  if (activeBanners.length === 0) return null;

  const current = activeBanners[safeIndex];

  return (
    <section
      aria-label="প্রধান ব্যানার"
      className="relative w-full overflow-hidden rounded-2xl bg-[#0a0a0a] border border-[#e5e5e5]"
    >
      <div className="relative h-[260px] sm:h-[340px] lg:h-[420px] w-full">
        <SmartImage
          key={current.id}
          src={current.imageUrl}
          alt={current.title}
          className="animate-banner-fade w-full h-full object-cover"
          iconKey="basket"
        />
        {/* High-contrast monochrome obsidian scrim for crisp headline legibility */}
        <div
          className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/68 to-black/30 sm:from-black/88 sm:via-black/52 sm:to-transparent"
          aria-hidden="true"
        />

        <div className="absolute inset-0 flex items-center">
          <div className="px-6 sm:px-16 lg:px-20 max-w-2xl">
            <h1
              key={`h-${current.id}`}
              className="animate-hero-text font-display text-2xl sm:text-4xl lg:text-[46px] font-extrabold text-white leading-[1.16] [text-wrap:balance]"
            >
              {current.title}
            </h1>
            {current.subtitle && (
              <p
                key={`p-${current.id}`}
                style={{ animationDelay: '100ms' }}
                className="animate-hero-text mt-3 text-xs sm:text-base text-white/85 leading-relaxed max-w-xl"
              >
                {current.subtitle}
              </p>
            )}
            <div
              key={`cta-${current.id}`}
              style={{ animationDelay: '180ms' }}
              className="animate-hero-text mt-5 sm:mt-6"
            >
              <button
                type="button"
                onClick={() => onBannerAction(current.targetCategory || 'all')}
                className="group-arrow inline-flex items-center gap-2 px-5 py-2.5 bg-white hover:bg-[#f4f4f5] text-[#0a0a0a] text-sm font-bold rounded-lg transition-all active:scale-95 whitespace-nowrap shadow-lg"
              >
                <span>{current.ctaText || 'পণ্য দেখুন'}</span>
                <ArrowRight className="w-4 h-4 arrow-slide" />
              </button>
            </div>
          </div>
        </div>

        {activeBanners.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIndex((prev) => (prev - 1 + activeBanners.length) % activeBanners.length)
              }
              aria-label="আগের ব্যানার"
              className="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-md border border-white/25 hover:bg-white hover:text-[#0a0a0a] text-white transition-all duration-200 active:scale-90"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setIndex((prev) => (prev + 1) % activeBanners.length)}
              aria-label="পরবর্তী ব্যানার"
              className="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 items-center justify-center rounded-full bg-white/15 backdrop-blur-md border border-white/25 hover:bg-white hover:text-[#0a0a0a] text-white transition-all duration-200 active:scale-90"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Slide Indicators with Live Animated Progress Fill */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
              {activeBanners.map((banner, i) => (
                <button
                  key={banner.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`ব্যানার ${i + 1}`}
                  className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                    i === safeIndex ? 'w-12 bg-white/30' : 'w-2.5 bg-white/40 hover:bg-white/75'
                  }`}
                >
                  {i === safeIndex && (
                    <span
                      key={`prog-${safeIndex}`}
                      className="animate-hero-progress absolute inset-0 bg-white rounded-full"
                    />
                  )}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
