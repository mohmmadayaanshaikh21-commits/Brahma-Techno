import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import { buildWhatsAppUrl } from '../utils/whatsapp';

/**
 * Easy restore switch: change 'logo' to 'text' to immediately restore the exact
 * original text-only "BRAHMA TECHNO" footer heading.
 */
export const FOOTER_BRAND_MODE: 'logo' | 'text' = 'logo';
const FOOTER_LOGO_SRC = '/assets/aistudio/WhatsApp_Image_2026-12-17_at_2.53.10_PM_5436bb43.jpeg';

export function Footer() {
  const [logoFailed, setLogoFailed] = useState(false);
  const showTextFallback = FOOTER_BRAND_MODE === 'text' || logoFailed;

  return (
    <footer className="bg-[var(--bt-footer-bg)] text-slate-200 border-t border-[var(--bt-footer-border)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Summary */}
          <div className="lg:col-span-4 space-y-4">
            <Link
              to="/"
              aria-label={BUSINESS_CONFIG.businessName}
              className={
                showTextFallback
                  ? 'inline-block text-lg font-display font-bold text-white tracking-[0.04em]'
                  : 'inline-flex items-center bg-white w-[230px] ml-[50px] pl-[10px] pr-[14px] py-2 rounded-xl shadow-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--bt-focus-ring)]'
              }
            >
              {showTextFallback ? (
                BUSINESS_CONFIG.businessName
              ) : (
                <img
                  src={FOOTER_LOGO_SRC}
                  alt={BUSINESS_CONFIG.businessName}
                  onError={() => setLogoFailed(true)}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    if (!img.complete || img.naturalWidth === 0) {
                      setLogoFailed(true);
                    }
                  }}
                  className="w-[195px] ml-[16px] h-[72px] border-[#ffffff] object-contain select-none"
                />
              )}
            </Link>
            <p className="text-sm text-slate-200/90 leading-relaxed">
              Mumbai-based computer and IT hardware {BUSINESS_CONFIG.businessType.toLowerCase()},
              offering laptops, refurbished systems, desktop computers, and essential IT
              accessories.
            </p>
            <div className="flex items-start gap-2.5 text-sm text-slate-200/90">
              <MapPin className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0 mt-1" aria-hidden="true" />
              <a
                href={BUSINESS_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200 leading-relaxed"
              >
                {BUSINESS_CONFIG.address}
              </a>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-sm font-display font-semibold text-white pb-1.5 border-b border-[var(--bt-footer-border)] inline-block">
              Navigation
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/products" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Products
                </Link>
              </li>
              <li>
                <Link to="/about" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/enquiry-cart" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Enquiry Cart
                </Link>
              </li>
            </ul>
          </div>

          {/* Product Categories */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-display font-semibold text-white pb-1.5 border-b border-[var(--bt-footer-border)] inline-block">
              Categories
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/products?category=Laptops" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Laptops
                </Link>
              </li>
              <li>
                <Link to="/products?category=Laptops" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Refurbished Laptops
                </Link>
              </li>
              <li>
                <Link to="/products?category=Desktops" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Desktop Computers
                </Link>
              </li>
              <li>
                <Link to="/products?category=Accessories" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  Computer Accessories
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200">
                  IT Solutions
                </Link>
              </li>
            </ul>
          </div>

          {/* Owners & Official Email */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-sm font-display font-semibold text-white pb-1.5 border-b border-[var(--bt-footer-border)] inline-block">
              Direct Contact
            </h3>
            <ul className="space-y-3 text-sm text-slate-200">
              {BUSINESS_OWNERS.map((owner) => (
                <li key={owner.id} className="space-y-1">
                  <div className="font-medium text-white">{owner.name}</div>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <a
                      href={`tel:+${owner.whatsappNumber}`}
                      className="inline-flex items-center gap-1.5 text-slate-200 hover:text-[var(--bt-dark-link-hover)] tabular-nums font-mono transition-colors duration-200"
                    >
                      <Phone className="w-3.5 h-3.5 text-[var(--bt-dark-accent-text)]" aria-hidden="true" />
                      <span>{owner.phoneDisplay}</span>
                    </a>
                    <a
                      href={buildWhatsAppUrl(
                        `Hello ${owner.name}, I would like to enquire with ${BUSINESS_CONFIG.businessName}.`,
                        owner.whatsappNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 transition-colors duration-200"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </li>
              ))}
              <li className="pt-1">
                <a
                  href={`mailto:${BUSINESS_CONFIG.email}`}
                  className="inline-flex items-center gap-2 text-sm text-slate-200 hover:text-[var(--bt-dark-link-hover)] transition-colors duration-200 break-all"
                >
                  <Mail className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0" aria-hidden="true" />
                  <span>{BUSINESS_CONFIG.email}</span>
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[var(--bt-footer-border)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-300/80">
          <p>
            © {new Date().getFullYear()} {BUSINESS_CONFIG.businessName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span>{BUSINESS_CONFIG.shortLocation}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
