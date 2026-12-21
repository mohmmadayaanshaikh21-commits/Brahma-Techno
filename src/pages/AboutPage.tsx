import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import { RevealSection } from '../components/RevealSection';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function AboutPage() {
  return (
    <div>
      {/* Header Band: Royal Purple with Champagne Gold accent */}
      <section className="bg-[var(--bt-hero-bg)] bt-hero-gradient text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-16">
          <div className="max-w-3xl space-y-4">
            <p className="bt-hero-enter inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--bt-dark-accent-text)]">
              <span className="h-[2px] w-6 bg-[var(--bt-gold)] rounded-full" aria-hidden="true" />
              <span>About {BUSINESS_CONFIG.businessName}</span>
            </p>
            <h1 className="bt-hero-enter text-3xl sm:text-4xl font-display font-bold tracking-tight text-balance">
              Practical Laptops, Desktops &amp; IT Hardware in Mumbai.
            </h1>
            <p className="bt-hero-enter-delay-1 text-base text-[var(--bt-hero-subtext)] leading-relaxed">
              {BUSINESS_CONFIG.businessTitleCase} is a Mumbai-based{' '}
              {BUSINESS_CONFIG.businessType.toLowerCase()} supplying laptops, refurbished laptops,
              desktop computers, computer accessories, and IT hardware solutions for individual and
              business customers.
            </p>
          </div>
        </div>
      </section>

      {/* Meet the People Behind Brahma Techno: White background with Lavender Mist owner cards */}
      <section className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16 space-y-6">
          <div>
            <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
              Meet the People Behind {BUSINESS_CONFIG.businessTitleCase}
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              You can contact either business owner directly for product availability, pricing, and
              bulk enquiries.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {BUSINESS_OWNERS.map((owner, idx) => (
              <div
                key={owner.id}
                style={{ '--bt-stagger-idx': idx } as CSSProperties}
                className="bt-stagger-item bt-card-hover bg-[var(--bt-section-lavender)] border border-[var(--bt-border)] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6"
              >
                <div
                  aria-hidden="true"
                  className="w-20 h-20 rounded-xl bg-[var(--bt-primary)] text-[var(--bt-dark-accent-text)] border border-[var(--bt-gold)]/40 font-display font-bold text-2xl tracking-tight flex items-center justify-center shrink-0"
                >
                  {owner.initials}
                </div>

                <div className="space-y-3 flex-1">
                  <div>
                    <h3 className="text-xl font-display font-bold text-[var(--bt-heading)]">
                      {owner.displayName}
                    </h3>
                    <p className="text-sm text-slate-600 mt-0.5">{owner.role}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={`tel:+${owner.whatsappNumber}`}
                      className="bt-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-mono font-medium text-[var(--bt-heading)] bg-white border border-[var(--bt-border)] hover:bg-[var(--bt-surface-subtle-hover)] rounded-lg"
                    >
                      <Phone className="w-4 h-4 text-[var(--bt-interactive)]" aria-hidden="true" />
                      <span>{owner.phoneDisplay}</span>
                    </a>

                    <a
                      href={buildWhatsAppUrl(
                        `Hello ${owner.name}, I would like to enquire with ${BUSINESS_CONFIG.businessTitleCase}.`,
                        owner.whatsappNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bt-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* What We Supply & Location: Alternating Lavender Mist band */}
      <section className="bg-[var(--bt-section-lavender)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-7 bg-white border border-[var(--bt-border)] rounded-xl p-8 space-y-5">
              <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full" aria-hidden="true" />
              <h2 className="text-2xl font-display font-bold text-[var(--bt-heading)]">What We Offer</h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Whether you need a single laptop for work or study, budget-friendly refurbished
                systems, or multiple desktops and accessories for an office setup, we help match your
                requirements with dependable options.
              </p>
              <ul className="space-y-3 text-sm sm:text-base text-[var(--bt-ink)]">
                {[
                  'Laptops and Refurbished Laptops across Dell, HP, Lenovo, ASUS, and Acer.',
                  'Desktop Computers and Computer Accessories for office and personal setups.',
                  'Single-unit purchases as well as wholesale and bulk business enquiries.',
                  'Direct WhatsApp, phone, and email communication with the owners.',
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-5 h-5 text-[var(--bt-interactive)] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 bg-[var(--bt-contact-panel-bg)] text-white rounded-xl p-8 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--bt-dark-accent-text)]">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  <span>{BUSINESS_CONFIG.businessType}</span>
                </div>
                <h2 className="text-2xl font-display font-bold">Visit or Reach Us</h2>
                <div className="space-y-3 text-sm text-[var(--bt-hero-subtext)]">
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0 mt-1" aria-hidden="true" />
                    <span className="leading-relaxed">{BUSINESS_CONFIG.address}</span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0" aria-hidden="true" />
                    <a
                      href={`mailto:${BUSINESS_CONFIG.email}`}
                      className="hover:text-[var(--bt-dark-link-hover)] transition-colors break-all"
                    >
                      {BUSINESS_CONFIG.email}
                    </a>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col gap-3">
                <Link
                  to="/products"
                  className="bt-btn inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-[var(--bt-accent-ink)] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] rounded-lg"
                >
                  <span>Explore Products</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href={BUSINESS_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bt-btn inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/25 rounded-lg"
                >
                  <MapPin className="w-4 h-4 text-[var(--bt-dark-accent-text)]" aria-hidden="true" />
                  <span>Open in Google Maps</span>
                </a>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
