import { useMemo, useState } from 'react';
import { History, MessageCircle, Phone, Search, Users, X } from 'lucide-react';
import { BUSINESS_CONFIG } from '../../config/businessConfig';
import type { CustomerRecord, Enquiry } from '../../types';
import { deriveCustomersFromEnquiries } from '../../utils/catalog';
import { formatINR, formatShortDate, formatTimeOnly } from '../../utils/formatters';
import { normalizeIndianMobile } from '../../utils/validation';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { statusColorClasses } from './DashboardOverviewSection';

interface CustomersSectionProps {
  enquiries: Enquiry[];
  onOpenEnquiryDetails: (enquiry: Enquiry) => void;
}

export function CustomersSection({ enquiries, onOpenEnquiryDetails }: CustomersSectionProps) {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerRecord | null>(null);

  const customers = useMemo(() => deriveCustomersFromEnquiries(enquiries), [enquiries]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.name, c.phone, c.email ?? ''].join(' ').toLowerCase().includes(q)
    );
  }, [customers, search]);

  const buildCustomerWhatsAppUrl = (customer: CustomerRecord) => {
    const digits = normalizeIndianMobile(customer.phone);
    const phone = digits.length === 10 ? `91${digits}` : customer.phone.replace(/\D/g, '');
    return buildWhatsAppUrl(
      `Hello ${customer.name}, reaching out from ${BUSINESS_CONFIG.businessName} regarding your recent enquiry.`,
      phone
    );
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative max-w-sm w-full">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, phone, or email..."
            aria-label="Search customers"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
          />
        </div>
        <div className="text-xs font-mono tabular-nums text-slate-500">
          {filteredCustomers.length} customer{filteredCustomers.length === 1 ? '' : 's'} derived from enquiries
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-600">
              {customers.length === 0
                ? 'Customer records will appear here automatically when enquiries are submitted.'
                : 'No customers match your search.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer Name</th>
                  <th className="px-5 py-3 font-semibold">Phone Number</th>
                  <th className="px-5 py-3 font-semibold">Email</th>
                  <th className="px-5 py-3 font-semibold text-right">Total Enquiries</th>
                  <th className="px-5 py-3 font-semibold">Most Recent Enquiry</th>
                  <th className="px-5 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.key} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-[#0F172A] whitespace-nowrap">
                      {customer.name}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                      +91 {normalizeIndianMobile(customer.phone) || customer.phone}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {customer.email || <span className="text-slate-400">Not provided</span>}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0B1528]">
                      {customer.totalEnquiries}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <div className="text-xs text-slate-700">
                        {formatShortDate(customer.lastEnquiryAt)} ·{' '}
                        <span className="font-mono text-slate-500">
                          {formatTimeOnly(customer.lastEnquiryAt)}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs">
                        <span className="font-mono text-slate-500">{customer.lastEnquiryId}</span>
                        <span
                          className={`font-semibold px-1.5 py-0.5 rounded border text-[11px] ${statusColorClasses(
                            customer.lastStatus
                          )}`}
                        >
                          {customer.lastStatus}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(customer)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0B1528] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          <History className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>History</span>
                        </button>
                        <a
                          href={buildCustomerWhatsAppUrl(customer)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Enquiry History Modal */}
      {selectedCustomer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="customer-history-title"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2
                  id="customer-history-title"
                  className="text-lg font-display font-bold text-[#0B1528]"
                >
                  {selectedCustomer.name}
                </h2>
                <div className="text-xs font-mono text-slate-500 mt-0.5">
                  +91 {normalizeIndianMobile(selectedCustomer.phone) || selectedCustomer.phone}
                  {selectedCustomer.email ? ` · ${selectedCustomer.email}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer history"
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-3">
              {selectedCustomer.enquiries.map((enq) => (
                <div
                  key={enq.id}
                  className="border border-slate-200 rounded-lg p-4 space-y-2.5 bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#0B1528]">{enq.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-600">
                        {formatShortDate(enq.createdAt)} {formatTimeOnly(enq.createdAt)}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded border ${statusColorClasses(
                        enq.status
                      )}`}
                    >
                      {enq.status}
                    </span>
                  </div>

                  <ul className="text-xs text-slate-700 space-y-1">
                    {enq.items.map((item, idx) => (
                      <li key={`${enq.id}-cust-${idx}`}>
                        {item.name} <span className="font-mono text-slate-500">× {item.quantity}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/80 text-xs">
                    <span className="font-mono font-semibold text-[#0B1528]">
                      {enq.estimatedTotal > 0 ? formatINR(enq.estimatedTotal) : 'On Enquiry'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCustomer(null);
                        onOpenEnquiryDetails(enq);
                      }}
                      className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                    >
                      Open Enquiry Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <a
                  href={`tel:+91${normalizeIndianMobile(selectedCustomer.phone)}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0B1528] bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <a
                  href={buildCustomerWhatsAppUrl(selectedCustomer)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
