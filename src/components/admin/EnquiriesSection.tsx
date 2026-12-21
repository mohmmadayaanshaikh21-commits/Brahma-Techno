import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Eye,
  MessageCircle,
  Phone,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../../config/businessConfig';
import type { ContactSubmission, Enquiry, EnquiryStatus } from '../../types';
import {
  formatINR,
  formatShortDate,
  formatTimeOnly,
  toISODateKey,
} from '../../utils/formatters';
import { normalizeIndianMobile } from '../../utils/validation';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { statusColorClasses } from './DashboardOverviewSection';

const ENQUIRY_STATUS_OPTIONS: EnquiryStatus[] = [
  'New',
  'Contacted',
  'Follow-up Required',
  'Quotation Sent',
  'Converted',
  'Closed',
];

type DateRangeFilter = 'all' | 'today' | 'last7' | 'last30' | 'custom';

interface EnquiriesSectionProps {
  enquiries: Enquiry[];
  contactSubmissions: ContactSubmission[];
  statusFilter: 'All' | EnquiryStatus;
  onStatusFilterChange: (status: 'All' | EnquiryStatus) => void;
  selectedEnquiry: Enquiry | null;
  onSelectEnquiry: (enquiry: Enquiry | null) => void;
  onUpdateEnquiryStatus: (id: string, status: EnquiryStatus) => void;
  onUpdateEnquiryDetails: (
    id: string,
    updates: {
      status?: EnquiryStatus;
      internalNotes?: string;
      assignedOwner?: string;
      customerEmail?: string;
    }
  ) => void;
  onDeleteEnquiry: (id: string) => void;
  onDeleteContactSubmission: (id: string) => void;
}

export function EnquiriesSection({
  enquiries,
  contactSubmissions,
  statusFilter,
  onStatusFilterChange,
  selectedEnquiry,
  onSelectEnquiry,
  onUpdateEnquiryStatus,
  onUpdateEnquiryDetails,
  onDeleteEnquiry,
  onDeleteContactSubmission,
}: EnquiriesSectionProps) {
  const [viewMode, setViewMode] = useState<'enquiries' | 'messages'>('enquiries');
  const [search, setSearch] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeFilter>('all');
  const [specificDate, setSpecificDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);

  // Detail modal local editable fields
  const [modalStatus, setModalStatus] = useState<EnquiryStatus>('New');
  const [modalOwner, setModalOwner] = useState('');
  const [modalEmail, setModalEmail] = useState('');
  const [modalInternalNotes, setModalInternalNotes] = useState('');

  useEffect(() => {
    if (selectedEnquiry) {
      setModalStatus(selectedEnquiry.status);
      setModalOwner(selectedEnquiry.assignedOwner ?? '');
      setModalEmail(selectedEnquiry.customerEmail ?? '');
      setModalInternalNotes(selectedEnquiry.internalNotes ?? '');
    }
  }, [selectedEnquiry]);

  const sortedEnquiries = useMemo(
    () =>
      [...enquiries].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      ),
    [enquiries]
  );

  const filteredEnquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    const now = Date.now();
    const todayKey = toISODateKey(new Date().toISOString());

    return sortedEnquiries.filter((enq) => {
      if (statusFilter !== 'All' && enq.status !== statusFilter) {
        return false;
      }

      if (dateRange === 'today') {
        if (toISODateKey(enq.createdAt) !== todayKey) return false;
      } else if (dateRange === 'last7') {
        const diffDays = (now - new Date(enq.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > 7) return false;
      } else if (dateRange === 'last30') {
        const diffDays = (now - new Date(enq.createdAt).getTime()) / (1000 * 60 * 60 * 24);
        if (diffDays > 30) return false;
      } else if (dateRange === 'custom' && specificDate) {
        if (toISODateKey(enq.createdAt) !== specificDate) return false;
      }

      if (!q) return true;
      const itemText = enq.items.map((i) => `${i.name} ${i.sku}`).join(' ');
      return [
        enq.id,
        enq.customerName,
        enq.mobileNumber,
        enq.customerEmail ?? '',
        enq.assignedOwner ?? '',
        itemText,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [sortedEnquiries, search, statusFilter, dateRange, specificDate]);

  const buildCustomerWhatsAppUrl = (enq: Enquiry) => {
    const digits = normalizeIndianMobile(enq.mobileNumber);
    const phone = digits.length === 10 ? `91${digits}` : enq.mobileNumber.replace(/\D/g, '');
    return buildWhatsAppUrl(
      `Hello ${enq.customerName}, this is ${BUSINESS_CONFIG.businessName} following up regarding your enquiry (${enq.id}).`,
      phone
    );
  };

  const handleSaveModalDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEnquiry) return;
    onUpdateEnquiryDetails(selectedEnquiry.id, {
      status: modalStatus,
      assignedOwner: modalOwner || undefined,
      customerEmail: modalEmail.trim() || undefined,
      internalNotes: modalInternalNotes.trim() || undefined,
    });
    onSelectEnquiry({
      ...selectedEnquiry,
      status: modalStatus,
      assignedOwner: modalOwner || undefined,
      customerEmail: modalEmail.trim() || undefined,
      internalNotes: modalInternalNotes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
  };

  const statusFilterChoices: Array<'All' | EnquiryStatus> = [
    'All',
    ...ENQUIRY_STATUS_OPTIONS,
    ...(enquiries.some((e) => e.status === 'Pending') ? (['Pending'] as const) : []),
    ...(enquiries.some((e) => e.status === 'Completed') ? (['Completed'] as const) : []),
  ];

  return (
    <section className="space-y-4">
      {/* Sub-view switcher when contact messages exist */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setViewMode('enquiries')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
              viewMode === 'enquiries'
                ? 'bg-[#0B1528] text-white'
                : 'text-slate-700 hover:text-[#0B1528]'
            }`}
          >
            Product Enquiries ({enquiries.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('messages')}
            className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
              viewMode === 'messages'
                ? 'bg-[#0B1528] text-white'
                : 'text-slate-700 hover:text-[#0B1528]'
            }`}
          >
            Contact Form Messages ({contactSubmissions.length})
          </button>
        </div>
      </div>

      {viewMode === 'enquiries' ? (
        <>
          {/* Search & Filters */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search ID, customer, phone, email, or product..."
                  aria-label="Search customer enquiries"
                  className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              <select
                aria-label="Filter enquiries by status"
                value={statusFilter}
                onChange={(e) =>
                  onStatusFilterChange(e.target.value as 'All' | EnquiryStatus)
                }
                className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              >
                {statusFilterChoices.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? 'All Statuses' : s}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                <select
                  aria-label="Filter enquiries by date range"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
                  className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="last7">Last 7 Days</option>
                  <option value="last30">Last 30 Days</option>
                  <option value="custom">Specific Date</option>
                </select>
                {dateRange === 'custom' && (
                  <input
                    type="date"
                    aria-label="Select specific enquiry date"
                    value={specificDate}
                    onChange={(e) => setSpecificDate(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
                  />
                )}
              </div>
            </div>

            <div className="text-xs font-mono tabular-nums text-slate-500">
              Showing {filteredEnquiries.length} of {enquiries.length} enquiry record(s)
            </div>
          </div>

          {/* Enquiries Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {filteredEnquiries.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-600">
                No enquiries match the selected filters.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-3 font-semibold whitespace-nowrap">Enquiry ID</th>
                      <th className="px-2.5 py-3 font-semibold whitespace-nowrap">Date &amp; Time</th>
                      <th className="px-2.5 py-3 font-semibold">Customer</th>
                      <th className="px-2.5 py-3 font-semibold">Products &amp; Qty</th>
                      <th className="px-2.5 py-3 font-semibold text-right whitespace-nowrap">Amount</th>
                      <th className="px-2.5 py-3 font-semibold whitespace-nowrap">Owner</th>
                      <th className="px-2.5 py-3 font-semibold whitespace-nowrap">Status</th>
                      <th className="px-3 py-3 font-semibold text-right whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredEnquiries.map((enq) => {
                      const totalQty = enq.items.reduce((s, i) => s + i.quantity, 0);
                      const statusSelectOptions = Array.from(
                        new Set([...ENQUIRY_STATUS_OPTIONS, enq.status])
                      );

                      return (
                        <tr key={enq.id} className="align-top hover:bg-slate-50/60">
                          <td className="px-3 py-3.5 whitespace-nowrap font-mono text-xs font-semibold text-[#0B1528]">
                            {enq.id}
                          </td>
                          <td className="px-2.5 py-3.5 whitespace-nowrap text-xs text-slate-600">
                            <div>{formatShortDate(enq.createdAt)}</div>
                            <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                              {formatTimeOnly(enq.createdAt)}
                            </div>
                          </td>
                          <td className="px-2.5 py-3.5 max-w-[180px]">
                            <div className="font-semibold text-[#0F172A] truncate" title={enq.customerName}>
                              {enq.customerName}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-slate-600 mt-0.5 whitespace-nowrap">
                              +91 {normalizeIndianMobile(enq.mobileNumber) || enq.mobileNumber}
                            </div>
                            {enq.customerEmail && (
                              <div
                                className="text-xs text-slate-500 mt-0.5 truncate"
                                title={enq.customerEmail}
                              >
                                {enq.customerEmail}
                              </div>
                            )}
                          </td>
                          <td className="px-2.5 py-3.5 max-w-[215px]">
                            <ul className="space-y-1 text-xs text-slate-700">
                              {enq.items.map((item, idx) => (
                                <li key={`${enq.id}-${item.productId}-${idx}`}>
                                  <span className="font-medium text-[#0F172A]">{item.name}</span>{' '}
                                  <span className="font-mono text-slate-500 whitespace-nowrap">
                                    × {item.quantity}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            <div className="mt-1 text-[11px] font-mono text-slate-400">
                              Total qty: {totalQty}
                            </div>
                          </td>
                          <td className="px-2.5 py-3.5 text-right font-mono font-semibold tabular-nums text-[#0B1528] whitespace-nowrap">
                            {enq.estimatedTotal > 0 ? formatINR(enq.estimatedTotal) : 'On Enquiry'}
                          </td>
                          <td
                            className="px-2.5 py-3.5 text-xs text-slate-700 max-w-[135px] truncate whitespace-nowrap"
                            title={enq.assignedOwner || 'Unassigned'}
                          >
                            {enq.assignedOwner || <span className="text-slate-400">Unassigned</span>}
                          </td>
                          <td className="px-2.5 py-3.5 whitespace-nowrap">
                            <select
                              aria-label={`Update status for enquiry ${enq.id}`}
                              value={enq.status}
                              onChange={(e) =>
                                onUpdateEnquiryStatus(enq.id, e.target.value as EnquiryStatus)
                              }
                              className={`text-xs font-semibold px-2 py-1.5 rounded-lg border max-w-[145px] focus:outline-none focus:border-[#2563EB] ${statusColorClasses(
                                enq.status
                              )}`}
                            >
                              {statusSelectOptions.map((st) => (
                                <option key={st} value={st} className="bg-white text-slate-900">
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-3.5 text-right whitespace-nowrap">
                            {confirmDeleteId === enq.id ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteEnquiry(enq.id);
                                    if (selectedEnquiry?.id === enq.id) onSelectEnquiry(null);
                                    setConfirmDeleteId(null);
                                  }}
                                  aria-label={`Confirm delete enquiry ${enq.id}`}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 text-xs font-medium text-slate-600 bg-slate-100 rounded cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onSelectEnquiry(enq)}
                                  aria-label={`View details for enquiry ${enq.id}`}
                                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#0B1528] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Details</span>
                                </button>
                                <a
                                  href={buildCustomerWhatsAppUrl(enq)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="WhatsApp Customer"
                                  aria-label={`Contact ${enq.customerName} on WhatsApp`}
                                  className="inline-flex items-center justify-center p-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                                >
                                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                                </a>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(enq.id)}
                                  title="Delete Enquiry"
                                  aria-label={`Delete enquiry ${enq.id}`}
                                  className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {contactSubmissions.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No contact form messages received on this browser yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {contactSubmissions.map((msg) => (
                <div key={msg.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#0B1528]">{msg.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(msg.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{formatTimeOnly(msg.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-medium text-[#2563EB]">{msg.subject}</span>
                    </div>
                    <div className="font-semibold text-[#0F172A]">
                      {msg.name}{' '}
                      <span className="font-mono text-xs font-normal text-slate-600">
                        · +91 {normalizeIndianMobile(msg.phone) || msg.phone} · {msg.email}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{msg.message}</p>
                  </div>

                  <div className="shrink-0">
                    {confirmDeleteMsgId === msg.id ? (
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteContactSubmission(msg.id);
                            setConfirmDeleteMsgId(null);
                          }}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 rounded cursor-pointer"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMsgId(null)}
                          className="px-2 py-1 text-xs text-slate-600 bg-slate-100 rounded cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteMsgId(msg.id)}
                        aria-label={`Delete contact message ${msg.id}`}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Enquiry Details & Follow-up Modal */}
      {selectedEnquiry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="enquiry-details-title"
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {selectedEnquiry.id} · {formatShortDate(selectedEnquiry.createdAt)} ·{' '}
                  {formatTimeOnly(selectedEnquiry.createdAt)}
                </div>
                <h2 id="enquiry-details-title" className="text-lg font-display font-bold text-[#0B1528]">
                  Enquiry Details — {selectedEnquiry.customerName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onSelectEnquiry(null)}
                aria-label="Close enquiry details"
                className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModalDetails} className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                <div>
                  <div className="text-xs text-slate-500">Customer Name</div>
                  <div className="font-semibold text-[#0F172A] mt-0.5">
                    {selectedEnquiry.customerName}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Mobile Number</div>
                  <div className="font-mono text-[#0F172A] mt-0.5">
                    +91 {normalizeIndianMobile(selectedEnquiry.mobileNumber) || selectedEnquiry.mobileNumber}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Estimated Total</div>
                  <div className="font-mono font-bold text-[#0B1528] mt-0.5">
                    {selectedEnquiry.estimatedTotal > 0
                      ? formatINR(selectedEnquiry.estimatedTotal)
                      : 'On Enquiry'}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Total Units</div>
                  <div className="font-mono font-semibold text-[#0B1528] mt-0.5">
                    {selectedEnquiry.items.reduce((s, i) => s + i.quantity, 0)} unit(s)
                  </div>
                </div>
                {selectedEnquiry.notes && (
                  <div className="sm:col-span-2">
                    <div className="text-xs text-slate-500">Customer Notes</div>
                    <div className="text-slate-700 mt-0.5">{selectedEnquiry.notes}</div>
                  </div>
                )}
              </div>

              {/* Requested Items */}
              <div>
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
                  Selected Products
                </h3>
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                  {selectedEnquiry.items.map((item, idx) => (
                    <div
                      key={`${selectedEnquiry.id}-detail-${idx}`}
                      className="p-3.5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="font-medium text-[#0F172A]">{item.name}</div>
                        <div className="text-xs text-slate-500 font-mono">
                          {item.brand} · {item.sku} · Qty: {item.quantity}{' '}
                          {item.unitPrice > 0 ? `× ${formatINR(item.unitPrice)}` : '(Price on enquiry)'}
                        </div>
                      </div>
                      <div className="font-mono font-semibold tabular-nums text-[#0B1528]">
                        {item.lineTotal > 0 ? formatINR(item.lineTotal) : 'Enquire'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Admin Workflow Controls */}
              <div className="border-t border-slate-200 pt-4 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="modal-enquiry-status"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Enquiry Status
                    </label>
                    <select
                      id="modal-enquiry-status"
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value as EnquiryStatus)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {Array.from(new Set([...ENQUIRY_STATUS_OPTIONS, selectedEnquiry.status])).map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="modal-assigned-owner"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Assigned Contact Owner
                    </label>
                    <select
                      id="modal-assigned-owner"
                      value={modalOwner}
                      onChange={(e) => setModalOwner(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">Unassigned</option>
                      {BUSINESS_OWNERS.map((owner) => (
                        <option key={owner.id} value={owner.displayName}>
                          {owner.displayName}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="modal-customer-email"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Customer Email (Optional)
                  </label>
                  <input
                    id="modal-customer-email"
                    type="email"
                    value={modalEmail}
                    onChange={(e) => setModalEmail(e.target.value)}
                    placeholder="Add customer email if shared during call/WhatsApp"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-internal-notes"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Internal Staff Notes
                  </label>
                  <textarea
                    id="modal-internal-notes"
                    rows={3}
                    value={modalInternalNotes}
                    onChange={(e) => setModalInternalNotes(e.target.value)}
                    placeholder="Add quotation details, follow-up reminder, or call summary..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={buildCustomerWhatsAppUrl(selectedEnquiry)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>WhatsApp Customer</span>
                  </a>
                  <a
                    href={`tel:+91${normalizeIndianMobile(selectedEnquiry.mobileNumber)}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-[#0B1528] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                  >
                    <Phone className="w-4 h-4" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectEnquiry(null)}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
                  >
                    Save Updates
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
