import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ProductImage } from './ProductImage';

interface ProductImageGalleryProps {
  images: string[];
  productName: string;
  category?: string;
  autoSlideMs?: number;
  disableAutoSlide?: boolean;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(media.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  return reduced;
}

export function ProductImageGallery({
  images,
  productName,
  category,
  autoSlideMs = 5500,
  disableAutoSlide = false,
}: ProductImageGalleryProps) {
  const safeImages = images.length > 0 ? images : [''];
  const [activeIndex, setActiveIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'next' | 'prev'>('next');
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoaded, setIsLoaded] = useState(true);
  const touchStartXRef = useRef<number | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const firstImageKey = safeImages[0] ?? '';

  useEffect(() => {
    setActiveIndex(0);
    setSlideDirection('next');
    setHasInteracted(false);
  }, [safeImages.length, firstImageKey]);

  useEffect(() => {
    if (disableAutoSlide || safeImages.length <= 1 || isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideDirection('next');
      setHasInteracted(true);
      setActiveIndex((prev) => (prev + 1) % safeImages.length);
    }, autoSlideMs);
    return () => window.clearInterval(timer);
  }, [disableAutoSlide, safeImages.length, isPaused, prefersReducedMotion, autoSlideMs]);

  const currentSrc = safeImages[activeIndex] ?? safeImages[0] ?? '';

  const goPrev = () => {
    setSlideDirection('prev');
    setHasInteracted(true);
    setIsLoaded(false);
    setActiveIndex((prev) => (prev - 1 + safeImages.length) % safeImages.length);
  };

  const goNext = () => {
    setSlideDirection('next');
    setHasInteracted(true);
    setIsLoaded(false);
    setActiveIndex((prev) => (prev + 1) % safeImages.length);
  };

  const selectIndex = (idx: number) => {
    if (idx === activeIndex) return;
    setSlideDirection(idx > activeIndex ? 'next' : 'prev');
    setHasInteracted(true);
    setIsLoaded(false);
    setActiveIndex(idx);
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    if (safeImages.length <= 1) return;
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    setIsPaused(false);
    if (startX === null || safeImages.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const deltaX = endX - startX;
    if (Math.abs(deltaX) >= 45) {
      if (deltaX < 0) goNext();
      else goPrev();
    }
  };

  const slideAnimClass =
    hasInteracted && !prefersReducedMotion
      ? slideDirection === 'prev'
        ? 'bt-gallery-slide-prev'
        : 'bt-gallery-slide-next'
      : '';

  return (
    <div
      className="space-y-3"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      {/* Main Large Viewport */}
      <div
        className="relative bg-white border border-[var(--bt-border)] rounded-xl overflow-hidden group shadow-xs"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="aspect-[4/3] bg-[var(--bt-surface-subtle)] overflow-hidden relative">
          <div
            key={`${activeIndex}-${currentSrc.slice(0, 24)}`}
            className={`w-full h-full ${slideAnimClass}`}
            onLoadCapture={() => setIsLoaded(true)}
            onErrorCapture={() => setIsLoaded(true)}
          >
            <ProductImage
              src={currentSrc}
              alt={`${productName} — view ${activeIndex + 1} of ${safeImages.length}`}
              category={category}
              className={`w-full h-full object-cover transition-all duration-300 ease-out group-hover:scale-[1.03] ${
                isLoaded ? 'opacity-100' : 'opacity-85'
              }`}
            />
          </div>
        </div>

        {safeImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous product image"
              data-testid="gallery-prev-btn"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/92 hover:bg-white text-[var(--bt-heading)] border border-[var(--bt-border)] shadow-sm inline-flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--bt-focus-ring)]"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next product image"
              data-testid="gallery-next-btn"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/92 hover:bg-white text-[var(--bt-heading)] border border-[var(--bt-border)] shadow-sm inline-flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--bt-focus-ring)]"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>

            <div
              data-testid="gallery-counter"
              className="absolute bottom-3 right-3 px-2.5 py-1 rounded-md bg-[var(--bt-dark)]/80 backdrop-blur-xs text-white text-xs font-mono tabular-nums"
            >
              {activeIndex + 1} / {safeImages.length}
            </div>
          </>
        )}
      </div>

      {/* Clickable Thumbnail Strip */}
      {safeImages.length > 1 && (
        <div
          role="tablist"
          aria-label="Product image thumbnails"
          className="flex gap-2.5 overflow-x-auto pb-1"
        >
          {safeImages.map((src, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${idx}-${src.slice(0, 24)}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View image ${idx + 1}`}
                data-testid={`gallery-thumb-${idx}`}
                onClick={() => selectIndex(idx)}
                className={`shrink-0 w-20 sm:w-24 aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all duration-200 cursor-pointer bg-[var(--bt-surface-subtle)] ${
                  isActive
                    ? 'border-[var(--bt-primary)] ring-2 ring-[var(--bt-gold)]/55 opacity-100 scale-[1.02]'
                    : 'border-[var(--bt-border)] opacity-70 hover:opacity-100 hover:border-[var(--bt-primary)]/45'
                }`}
              >
                <ProductImage
                  src={src}
                  alt={`${productName} thumbnail ${idx + 1}`}
                  category={category}
                  className="w-full h-full object-cover transition-transform duration-200 hover:scale-105"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
