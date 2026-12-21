import { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import { useStore } from '../context/StoreContext';
import { RevealSection } from '../components/RevealSection';
import { validateCustomerName, validateEmail, validateIndianMobile } from '../utils/validation';
import { buildWhatsAppUrl } from '../utils/whatsapp';

export function ContactPage() {
  const { submitContactForm, showToast } = useStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Hardware Quotation');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    const nameCheck = validateCustomerName(name);
    if (!nameCheck.valid && nameCheck.error) nextErrors.name = nameCheck.error;

    const emailCheck = validateEmail(email);
    if (!emailCheck.valid && emailCheck.error) nextErrors.email = emailCheck.error;

    const phoneCheck = validateIndianMobile(phone);
    if (!phoneCheck.valid && phoneCheck.error) nextErrors.phone = phoneCheck.error;

    if (!message.trim() || message.trim().length < 10) {
      nextErrors.message = 'Please enter at least 10 characters describing your requirement.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    window.setTimeout(() => {
      const created = submitContactForm({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        subject,
        message: message.trim(),
      });
      setIsSubmitting(false);
      setSubmittedId(created.id);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      showToast('Your message has been saved.', 'success');
    }, 200);
  };

  return (
    <div className="bg-[var(--bt-section-lavender)] min-h-full">
      <div className="bg-[var(--bt-section-white)] border-b border-[var(--bt-border)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
          <div className="h-[2px] w-10 bg-[var(--bt-gold)] rounded-full mb-3" aria-hidden="true" />
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--bt-heading)] tracking-tight">
            Contact {BUSINESS_CONFIG.businessName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Reach either business owner directly via phone or WhatsApp, write to our official email,
            or visit our Mulund West, Mumbai office.
          </p>
        </div>
      </div>

      <RevealSection className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Direct Contact Details: Royal Purple panel with Deep Plum cards & green WhatsApp buttons */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[var(--bt-contact-panel-bg)] text-white rounded-xl p-6 sm:p-8 space-y-6 shadow-sm">
              <div>
                <h2 className="text-lg font-display font-bold">{BUSINESS_CONFIG.businessName}</h2>
                <p className="mt-1 text-xs text-[var(--bt-hero-subtext)] flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[var(--bt-dark-accent-text)]" aria-hidden="true" />
                  <span>{BUSINESS_CONFIG.businessType}</span>
                </p>
              </div>

              {/* Both Business Owners */}
              <div className="space-y-3.5 border-t border-[var(--bt-dark-border)] pt-5">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--bt-dark-accent-text)]">
                  Business Owners
                </div>
                {BUSINESS_OWNERS.map((owner) => (
                  <div
                    key={owner.id}
                    className="bg-[var(--bt-contact-card-bg)] border border-[var(--bt-dark-border)] rounded-lg p-3.5 space-y-2"
                  >
                    <div className="font-medium text-white text-sm">{owner.displayName}</div>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={`tel:+${owner.whatsappNumber}`}
                        className="inline-flex items-center gap-1.5 text-sm font-mono text-slate-100 hover:text-[var(--bt-dark-accent-text)] transition-colors"
                      >
                        <Phone className="w-3.5 h-3.5 text-[var(--bt-dark-accent-text)]" aria-hidden="true" />
                        <span>{owner.phoneDisplay}</span>
                      </a>
                      <a
                        href={buildWhatsAppUrl(
                          `Hello ${owner.name}, I would like to connect regarding ${BUSINESS_CONFIG.businessTitleCase} products.`,
                          owner.whatsappNumber
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bt-btn inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-md"
                      >
                        <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Official Email & Address */}
              <ul className="space-y-4 text-sm border-t border-[var(--bt-dark-border)] pt-5">
                <li className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-white">Official Email</div>
                    <a
                      href={`mailto:${BUSINESS_CONFIG.email}`}
                      className="text-[var(--bt-dark-link-text)] hover:text-[var(--bt-dark-link-hover)] transition-colors mt-0.5 inline-block break-all"
                    >
                      {BUSINESS_CONFIG.email}
                    </a>
                  </div>
                </li>

                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-[var(--bt-dark-accent-text)] shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <div className="font-medium text-white">Address</div>
                    <div className="text-[var(--bt-hero-subtext)] mt-0.5 leading-relaxed">
                      {BUSINESS_CONFIG.address}
                    </div>
                    <a
                      href={BUSINESS_CONFIG.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--bt-dark-accent-text)] hover:text-white transition-colors"
                    >
                      <span>Open Location in Google Maps</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Form: Crisp White card on Lavender Mist */}
          <div className="lg:col-span-7 bg-white border border-[var(--bt-border)] rounded-xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-xl font-display font-bold text-[var(--bt-heading)]">Send an Enquiry</h2>
            <p className="mt-1 text-sm text-slate-600">
              Share the laptop, desktop, or accessory models you are looking for.
            </p>

          {submittedId && (
            <div
              role="status"
              className="mt-5 p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start gap-3"
            >
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold">Enquiry Saved (Ref: {submittedId})</p>
                <p className="mt-0.5 text-emerald-800">
                  For a direct reply, please also reach us by email at{' '}
                  <a href={`mailto:${BUSINESS_CONFIG.email}`} className="underline font-medium">
                    {BUSINESS_CONFIG.email}
                  </a>{' '}
                  or message either owner on WhatsApp.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: '' }));
                  }}
                  placeholder="Your full name"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                    errors.name ? 'border-red-500' : 'border-slate-300 focus:border-[var(--bt-focus-ring)]'
                  } focus:outline-none`}
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                  }}
                  placeholder="name@company.example"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                    errors.email ? 'border-red-500' : 'border-slate-300 focus:border-[var(--bt-focus-ring)]'
                  } focus:outline-none`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mobile Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone) setErrors((p) => ({ ...p, phone: '' }));
                  }}
                  placeholder="10-digit mobile number"
                  className={`w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border ${
                    errors.phone ? 'border-red-500' : 'border-slate-300 focus:border-[var(--bt-focus-ring)]'
                  } focus:outline-none`}
                />
                {errors.phone && <p className="mt-1 text-xs text-red-600">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="contact-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Enquiry Topic
                </label>
                <select
                  id="contact-subject"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:border-[var(--bt-focus-ring)]"
                >
                  <option value="Hardware Quotation">Laptops &amp; Hardware Quotation</option>
                  <option value="Refurbished Laptops">Refurbished Laptops Enquiry</option>
                  <option value="Bulk / Wholesale Procurement">Bulk / Wholesale Procurement</option>
                  <option value="Desktops & IT Solutions">Desktops &amp; IT Solutions</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Message <span className="text-red-600">*</span>
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message) setErrors((p) => ({ ...p, message: '' }));
                }}
                placeholder="Tell us the laptop models, specs, or quantities you are looking for..."
                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border ${
                  errors.message ? 'border-red-500' : 'border-slate-300 focus:border-[var(--bt-focus-ring)]'
                } focus:outline-none`}
              />
              {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="bt-btn inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[var(--bt-primary)] hover:bg-[var(--bt-primary-hover)] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Submitting...' : 'Submit Enquiry'}</span>
            </button>
          </form>
        </div>
        </div>
      </RevealSection>
    </div>
  );
}
