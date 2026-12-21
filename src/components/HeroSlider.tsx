import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, MessageCircle } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/businessConfig';
import { SEED_HERO_BANNERS } from '../data/seedData';
import type { HeroBanner } from '../types';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface HeroSliderProps {
  banners: HeroBanner[];
  autoSlideMs?: number;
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

export function HeroSlider({ banners, autoSlideMs = 5500 }: HeroSliderProps) {
  const slides = banners.length > 0 ? banners : SEED_HERO_BANNERS;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, slides.length]);

  useEffect(() => {
    if (slides.length <= 1 || isPaused || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, autoSlideMs);
    return () => window.clearInterval(timer);
  }, [slides.length, isPaused, prefersReducedMotion, autoSlideMs]);

  const currentSlide = slides[activeIndex] ?? slides[0];
  const heroWhatsAppUrl = buildWhatsAppUrl(
    `Hello ${BUSINESS_CONFIG.businessTitleCase}, I would like to enquire about laptops or computing products.`
  );

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
    setIsPaused(true);
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const startX = touchStartX.current;
    const endX = e.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setIsPaused(false);
    if (startX === null || endX === null || slides.length <= 1) return;
    const delta = endX - startX;
    if (Math.abs(delta) > 45) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured computing showcases"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="bg-[var(--bt-hero-bg)] bt-hero-gradient text-white"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div
          key={currentSlide.id}
          className="bt-slide-swap grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center min-h-[380px] sm:min-h-[410px]"
        >
          {/* Left Copy Column */}
          <div className="lg:col-span-6 space-y-5 sm:space-y-6">
            {currentSlide.eyebrow && (
              <div className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--bt-dark-accent-text)]">
                <span className="h-[2px] w-7 bg-[var(--bt-gold)] rounded-full" aria-hidden="true" />
                <span>{currentSlide.eyebrow}</span>
              </div>
            )}

            <h1
              data-testid="hero-slide-heading"
              className="text-3xl sm:text-4xl lg:text-[2.85rem] font-display font-bold tracking-tight text-white leading-[1.12] text-balance"
            >
              {currentSlide.heading}
            </h1>

            <p className="text-base sm:text-lg text-[var(--bt-hero-subtext)] leading-relaxed max-w-xl">
              {currentSlide.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={currentSlide.primaryButtonLink || '/products'}
                className="bt-btn inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[var(--bt-accent-ink)] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] rounded-lg shadow-sm whitespace-nowrap"
              >
                <span>{currentSlide.primaryButtonText || 'Shop Now'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              {currentSlide.secondaryButtonText ? (
                <Link
                  to={currentSlide.secondaryButtonLink || '/products'}
                  className="bt-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg whitespace-nowrap"
                >
                  <span>{currentSlide.secondaryButtonText}</span>
                </Link>
              ) : (
                <a
                  href={heroWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bt-btn inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Enquire on WhatsApp</span>
                </a>
              )}
            </div>
          </div>

          {/* Right Media Column */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[16/11] rounded-xl overflow-hidden border border-[var(--bt-hero-border)] bg-[var(--bt-hero-card-bg)] shadow-[0_24px_48px_-16px_rgba(20,10,40,0.45)]">
              <img
                src={currentSlide.imageUrl}
                alt={currentSlide.heading}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />

              {slides.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous hero slide"
                    data-testid="hero-prev-btn"
                    className="hidden sm:inline-flex absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[var(--bt-dark)]/70 hover:bg-[var(--bt-dark)]/90 text-white border border-white/20 items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next hero slide"
                    data-testid="hero-next-btn"
                    className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[var(--bt-dark)]/70 hover:bg-[var(--bt-dark)]/90 text-white border border-white/20 items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Slider Controls & Indicator Dots */}
        {slides.length > 1 && (
          <div className="mt-7 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2" role="tablist" aria-label="Hero slide indicators">
              {slides.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Go to slide ${idx + 1}: ${slide.heading}`}
                    data-testid={`hero-dot-${idx}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      isActive
                        ? 'w-8 bg-[var(--bt-gold)]'
                        : 'w-2 bg-white/35 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous slide"
                className="sm:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next slide"
                className="sm:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 inline-flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href={heroWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-white/90 hover:text-[var(--bt-gold)] transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>WhatsApp Enquiry</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
