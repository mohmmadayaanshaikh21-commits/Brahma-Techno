import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { BUSINESS_CONFIG } from '../config/businessConfig';
import { useStore } from '../context/StoreContext';

/**
 * Easy restore switch: change 'logo' to 'text' to immediately restore the exact
 * original text-only "BRAHMA TECHNO" navbar appearance.
 */
export const NAVBAR_BRAND_MODE: 'logo' | 'text' = 'logo';
const NAVBAR_LOGO_SRC = '/assets/aistudio/WhatsApp_Image_2026-12-17_at_2.53.10_PM_5436bb43.jpeg';

const NAV_LINKS = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products', end: false },
  { to: '/about', label: 'About Us', end: true },
  { to: '/contact', label: 'Contact', end: true },
];

export function Navbar() {
  const { cartCount } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showTextFallback = NAVBAR_BRAND_MODE === 'text' || logoFailed;

  return (
    <header
      className={`sticky top-0 z-40 border-b border-[var(--bt-border)] transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-[0_6px_22px_-12px_rgba(48,32,75,0.22)]'
          : 'bg-white'
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 md:gap-8">
        {/* Brand Logo with preserved original text-based identity as instant fallback */}
        <Link
          to="/"
          onClick={() => setMobileMenuOpen(false)}
          aria-label={BUSINESS_CONFIG.businessName}
          className={
            showTextFallback
              ? 'text-sm sm:text-lg font-display font-bold tracking-[0.04em] text-[var(--bt-heading)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bt-focus-ring)]'
              : 'inline-flex items-center shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bt-focus-ring)]'
          }
        >
          {showTextFallback ? (
            BUSINESS_CONFIG.businessName
          ) : (
            <img
              src={NAVBAR_LOGO_SRC}
              alt={BUSINESS_CONFIG.businessName}
              onError={() => setLogoFailed(true)}
              onLoad={(e) => {
                const img = e.currentTarget;
                if (!img.complete || img.naturalWidth === 0) {
                  setLogoFailed(true);
                }
              }}
              className="h-11 sm:h-[52px] w-auto object-contain mix-blend-multiply select-none transition-transform duration-200 hover:scale-[1.01]"
            />
          )}
        </Link>

        {/* Customer Navigation Links with animated gold underline */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
            >
              {({ isActive }) => (
                <span
                  data-active={isActive ? 'true' : 'false'}
                  className={`bt-nav-link inline-block whitespace-nowrap shrink-0 py-1.5 transition-colors duration-200 ${
                    isActive
                      ? 'text-[var(--bt-heading)] font-semibold'
                      : 'text-slate-600 hover:text-[var(--bt-heading)]'
                  }`}
                >
                  {link.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Cart Action + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/enquiry-cart"
            onClick={() => setMobileMenuOpen(false)}
            className="bt-btn inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[var(--bt-primary)] hover:bg-[var(--bt-primary-hover)] rounded-lg whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--bt-focus-ring)]"
          >
            <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--bt-dark-accent-text)]" aria-hidden="true" />
            <span>
              <span className="hidden sm:inline">Enquiry </span>Cart
            </span>
            <span
              data-testid="cart-badge-count"
              className="font-mono tabular-nums text-xs font-semibold bg-[var(--bt-accent)] text-[var(--bt-accent-ink)] px-1.5 py-0.5 rounded"
            >
              {cartCount}
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-[var(--bt-border)] text-slate-700 hover:bg-[var(--bt-surface-subtle)] transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[var(--bt-border)] bg-white px-4 py-3 space-y-1"
        >
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[var(--bt-surface-subtle)] text-[var(--bt-heading)] font-semibold'
                    : 'text-slate-600 hover:bg-[var(--bt-surface-subtle)]/60 hover:text-[var(--bt-heading)]'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
