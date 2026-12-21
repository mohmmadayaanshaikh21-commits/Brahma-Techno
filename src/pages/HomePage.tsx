import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Cpu,
  Laptop,
  Mail,
  MapPin,
  MessageCircle,
  Monitor,
  Package,
  Phone,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import { useStore } from '../context/StoreContext';
import { HeroSlider } from '../components/HeroSlider';
import { ProductCard } from '../components/ProductCard';
import { RevealSection } from '../components/RevealSection';
import { buildWhatsAppUrl } from '../utils/whatsapp';

const WHY_CHOOSE_ITEMS = [
  {
    title: 'New & Refurbished Selection',
    description:
      'Choose from laptops, tested refurbished systems, desktops, and essential computer accessories.',
    icon: RefreshCw,
  },
  {
    title: 'Retail & Wholesale Supply',
    description:
      'Serving individual buyers, students, offices, and bulk trade requirements from Mumbai.',
    icon: Building2,
  },
  {
    title: 'Clear Product Details',
    description:
      'Review key technical specifications and availability upfront before reaching out.',
    icon: ShieldCheck,
  },
  {
    title: 'Direct Owner Contact',
    description:
      'Speak directly with business owners Yash Bajaj or Ojus Arora for straightforward guidance.',
    icon: Users,
  },
];

export function HomePage() {
  const { products, heroBanners } = useStore();

  const availableFeatured = products.filter(
    (p) => p.featured && p.availability === 'In Stock'
  );
  const featuredProducts = (
    availableFeatured.length >= 3
      ? availableFeatured
      : products.filter((p) => p.featured)
  ).slice(0, 3);

  const categoryCounts = {
    Laptops: products.filter((p) => p.category === 'Laptops').length,
    Desktops: products.filter((p) => p.category === 'Desktops').length,
    Accessories: products.filter((p) => p.category === 'Accessories').length,
  };

  return (
    <div>
      {/* 1. Interactive Hero Image Slider */}
      <HeroSlider banners={heroBanners} />

      {/* 2. Product Categories: White background with Lavender Mist cards */}
      <section className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
                Product Categories
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Hardware and IT product categories offered by {BUSINESS_CONFIG.businessTitleCase}.
              </p>
            </div>
            <Link
              to="/products"
              className="bt-btn text-sm font-semibold text-[var(--bt-interactive)] hover:text-[var(--bt-interactive-hover)] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>View all products</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                to: '/products?category=Laptops',
                title: 'Laptops',
                desc: 'Notebooks for business, study, and everyday productivity from leading manufacturers.',
                meta: `${categoryCounts.Laptops} Listed`,
                icon: Laptop,
              },
              {
                to: '/products?category=Laptops',
                title: 'Refurbished Laptops',
                desc: 'Checked commercial and office laptops suited for cost-conscious buyers and teams.',
                meta: 'Enquiry Available',
                icon: RefreshCw,
              },
              {
                to: '/products?category=Desktops',
                title: 'Desktop Computers',
                desc: 'Tower desktops and monitor setups built for office desks and continuous use.',
                meta: `${categoryCounts.Desktops} Listed`,
                icon: Monitor,
              },
              {
                to: '/products?category=Accessories',
                title: 'Computer Accessories',
                desc: 'USB-C hubs, docking stations, keyboards, mice, and everyday peripherals.',
                meta: `${categoryCounts.Accessories} Listed`,
                icon: Package,
              },
              {
                to: '/contact',
                title: 'IT Solutions',
                desc: 'Multi-unit hardware sourcing and configuration support for businesses in Mumbai.',
                meta: 'Contact Us',
                icon: Cpu,
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  to={item.to}
                  style={{ '--bt-stagger-idx': idx } as CSSProperties}
                  className="bt-stagger-item bt-card-hover group bg-[var(--bt-category-card-bg)] hover:bg-[var(--bt-category-card-hover-bg)] border border-[var(--bt-border)] hover:border-[var(--bt-primary)]/40 rounded-xl p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="w-10 h-10 rounded-lg bg-[var(--bt-icon-chip-bg)] border border-[var(--bt-border)] text-[var(--bt-icon-chip-text)] flex items-center justify-center group-hover:bg-[var(--bt-icon-chip-hover-bg)] group-hover:text-[var(--bt-icon-chip-hover-text)] group-hover:border-transparent transition-colors duration-200">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        {item.meta}
                      </span>
                    </div>
                    <h3 className="mt-5 text-lg font-display font-semibold text-[var(--bt-heading)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-[var(--bt-border)] flex items-center gap-1.5 text-sm font-semibold text-[var(--bt-interactive)]">
                    <span>Browse {item.title}</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>
                </Link>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 3. Featured Products: White background, subtle lavender borders, purple buttons */}
      <section className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
                Featured Products
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Select a model to review specifications or add it to your enquiry cart.
              </p>
            </div>
            <Link
              to="/products"
              className="bt-btn inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[var(--bt-heading)] bg-[var(--bt-surface-subtle)] border border-[var(--bt-border)] hover:bg-[var(--bt-surface-subtle-hover)] rounded-lg whitespace-nowrap self-start sm:self-auto"
            >
              <span>Explore All Products</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} staggerIndex={idx} />
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 4. Popular Brands: Alternating Lavender Mist section with White tiles */}
      <section className="bg-[var(--bt-section-lavender)] border-b border-[var(--bt-border)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
                Brands We Deal In
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Filter our catalogue directly by manufacturer.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {BUSINESS_CONFIG.popularBrands.map((brandName, idx) => (
              <Link
                key={brandName}
                to={`/products?brand=${encodeURIComponent(brandName)}`}
                style={{ '--bt-stagger-idx': idx } as CSSProperties}
                className="bt-stagger-item bt-card-hover group bg-[var(--bt-tile-bg)] border border-[var(--bt-border)] hover:border-[var(--bt-primary)] rounded-xl p-5 flex items-center justify-between"
              >
                <span className="text-base sm:text-lg font-display font-bold text-[var(--bt-heading)] group-hover:text-[var(--bt-interactive)] transition-colors">
                  {brandName}
                </span>
                <ArrowRight
                  className="w-4 h-4 text-[var(--bt-gold)] group-hover:text-[var(--bt-interactive)] transition-transform duration-200 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </RevealSection>
      </section>

      {/* 5. Why Choose Brahma Techno: Balanced Royal Purple section with White content & small Gold icons */}
      <section className="bg-[var(--bt-why-bg)] bt-why-gradient border-b border-[var(--bt-why-border)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="max-w-2xl">
            <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-why-heading)] tracking-tight">
              Why Choose {BUSINESS_CONFIG.businessTitleCase}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[var(--bt-why-text)]">
              Practical product guidance and responsive communication for individual and business
              buyers.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  style={{ '--bt-stagger-idx': idx } as CSSProperties}
                  className="bt-stagger-item rounded-xl p-5 space-y-3 border border-[var(--bt-why-tile-border)] bg-[var(--bt-why-tile-bg)]"
                >
                  <div className="w-10 h-10 rounded-lg bg-[var(--bt-why-icon-bg)] text-[var(--bt-why-icon-text)] flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-display font-semibold text-[var(--bt-why-title)]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[var(--bt-why-text)] leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </RevealSection>
      </section>

      {/* 6. Business Introduction: Alternating White & Lavender Mist surface */}
      <section className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-8 space-y-4 flex flex-col justify-center">
              <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full" aria-hidden="true" />
              <h2 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
                About {BUSINESS_CONFIG.businessTitleCase}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Based in Mulund West, Mumbai, {BUSINESS_CONFIG.businessTitleCase} is run by{' '}
                {BUSINESS_OWNERS[0].name} and {BUSINESS_OWNERS[1].name}. Operating as a{' '}
                {BUSINESS_CONFIG.businessType.toLowerCase()}, we supply laptops, refurbished laptops,
                desktop computers, computer accessories, and practical IT hardware solutions for
                personal, office, and wholesale buyers.
              </p>
              <div className="flex items-start gap-2.5 text-sm text-[var(--bt-ink)] pt-1">
                <MapPin className="w-4 h-4 text-[var(--bt-gold)] shrink-0 mt-1" aria-hidden="true" />
                <span>{BUSINESS_CONFIG.address}</span>
              </div>
            </div>

            <div className="lg:col-span-4 bg-[var(--bt-section-lavender)] border border-[var(--bt-border)] rounded-xl p-6 flex flex-col justify-center gap-3">
              <Link
                to="/about"
                className="bt-btn inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[var(--bt-primary)] hover:bg-[var(--bt-primary-hover)] rounded-lg whitespace-nowrap"
              >
                <span>About Us</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <a
                href={BUSINESS_CONFIG.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bt-btn inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[var(--bt-heading)] bg-white border border-[var(--bt-border)] hover:bg-[var(--bt-surface-subtle-hover)] rounded-lg whitespace-nowrap"
              >
                <MapPin className="w-4 h-4 text-[var(--bt-interactive)]" aria-hidden="true" />
                <span>Open in Google Maps</span>
              </a>
            </div>
          </div>
        </RevealSection>
      </section>

      {/* 7. Contact Section: Lavender Mist band with Royal Purple cards & Green WhatsApp buttons */}
      <section className="bg-[var(--bt-contact-band-bg)]">
        <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-[var(--bt-contact-panel-bg)] text-white rounded-xl p-8 sm:p-10 space-y-8 shadow-sm">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--bt-dark-border)] pb-6">
              <div>
                <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
                <h2 className="text-2xl sm:text-3xl font-display font-bold tracking-tight">
                  Get in Touch with {BUSINESS_CONFIG.businessTitleCase}
                </h2>
                <p className="mt-1.5 text-sm text-[var(--bt-hero-subtext)]">
                  Contact either business owner directly by phone or WhatsApp, or write to our
                  official email.
                </p>
              </div>
              <Link
                to="/contact"
                className="bt-btn inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[var(--bt-accent-ink)] bg-[var(--bt-accent)] hover:bg-[var(--bt-accent-hover)] rounded-lg whitespace-nowrap self-start md:self-auto"
              >
                <span>Contact Page</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {BUSINESS_OWNERS.map((owner, idx) => (
                <div
                  key={owner.id}
                  style={{ '--bt-stagger-idx': idx } as CSSProperties}
                  className="bt-stagger-item bg-[var(--bt-contact-card-bg)] border border-[var(--bt-dark-border)] rounded-xl p-5 space-y-3"
                >
                  <div>
                    <div className="font-display font-semibold text-white text-base">
                      {owner.displayName}
                    </div>
                    <div className="text-xs text-slate-300 mt-0.5">{owner.role}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={`tel:+${owner.whatsappNumber}`}
                      className="inline-flex items-center gap-1.5 text-sm font-mono text-slate-100 hover:text-[var(--bt-dark-accent-text)] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[var(--bt-dark-accent-text)]" aria-hidden="true" />
                      <span>{owner.phoneDisplay}</span>
                    </a>
                  </div>
                  <a
                    href={buildWhatsAppUrl(
                      `Hello ${owner.name}, I would like to enquire about computing products at ${BUSINESS_CONFIG.businessTitleCase}.`,
                      owner.whatsappNumber
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bt-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Message {owner.name.split(' ')[0]} on WhatsApp</span>
                  </a>
                </div>
              ))}

              <div
                style={{ '--bt-stagger-idx': 2 } as CSSProperties}
                className="bt-stagger-item bg-[var(--bt-contact-card-bg)] border border-[var(--bt-dark-border)] rounded-xl p-5 space-y-3"
              >
                <div>
                  <div className="font-display font-semibold text-white text-base">
                    Official Business Email
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">Direct email &amp; office desk</div>
                </div>
                <a
                  href={`mailto:${BUSINESS_CONFIG.email}`}
                  className="inline-flex items-center gap-2 text-sm text-[var(--bt-dark-link-text)] hover:text-[var(--bt-dark-link-hover)] transition-colors break-all"
                >
                  <Mail className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0" aria-hidden="true" />
                  <span>{BUSINESS_CONFIG.email}</span>
                </a>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Mulund West, Mumbai, Maharashtra 400080
                </p>
              </div>
            </div>
          </div>
        </RevealSection>
      </section>
    </div>
  );
}
