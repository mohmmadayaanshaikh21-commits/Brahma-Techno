import {
  ArrowRight,
  Building2,
  ClipboardList,
  FolderTree,
  Package,
  Pencil,
  Plus,
} from 'lucide-react';
import type { Enquiry, EnquiryStatus, Product } from '../../types';
import { computeDashboardStats, normalizeCategoryForDisplay } from '../../utils/catalog';
import { formatINR, formatShortDate, formatTimeOnly } from '../../utils/formatters';
import { ProductImage } from '../ProductImage';

export type AdminSectionId =
  | 'overview'
  | 'products'
  | 'categories'
  | 'banners'
  | 'enquiries'
  | 'customers'
  | 'business'
  | 'settings';

interface DashboardOverviewSectionProps {
  products: Product[];
  enquiries: Enquiry[];
  onNavigateSection: (section: AdminSectionId) => void;
  onOpenAddProduct: () => void;
  onEditProduct: (product: Product) => void;
  onViewEnquiry: (enquiry: Enquiry) => void;
  onFilterEnquiriesStatus: (status: 'All' | EnquiryStatus) => void;
}

const STATUS_DISPLAY_ORDER: EnquiryStatus[] = [
  'New',
  'Pending',
  'Contacted',
  'Follow-up Required',
  'Quotation Sent',
  'Converted',
  'Completed',
  'Closed',
];

export function statusColorClasses(status: EnquiryStatus): string {
  switch (status) {
    case 'New':
      return 'text-[#2563EB] bg-blue-50 border-blue-200';
    case 'Contacted':
      return 'text-indigo-700 bg-indigo-50 border-indigo-200';
    case 'Follow-up Required':
    case 'Pending':
      return 'text-amber-800 bg-amber-50 border-amber-200';
    case 'Quotation Sent':
      return 'text-sky-800 bg-sky-50 border-sky-200';
    case 'Converted':
    case 'Completed':
      return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'Closed':
      return 'text-slate-700 bg-slate-100 border-slate-200';
    default:
      return 'text-slate-700 bg-slate-100 border-slate-200';
  }
}

export function DashboardOverviewSection({
  products,
  enquiries,
  onNavigateSection,
  onOpenAddProduct,
  onEditProduct,
  onViewEnquiry,
  onFilterEnquiriesStatus,
}: DashboardOverviewSectionProps) {
  const stats = computeDashboardStats(products, enquiries);

  const recentEnquiries = [...enquiries]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const recentProducts = [...products]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  const statusBreakdown = STATUS_DISPLAY_ORDER.map((status) => ({
    status,
    count: enquiries.filter((e) => e.status === status).length,
  })).filter((row) => row.count > 0 || ['New', 'Contacted', 'Follow-up Required', 'Quotation Sent', 'Converted', 'Closed'].includes(row.status));

  const kpiCards = [
    { label: 'Total Products', value: stats.totalProducts, testId: 'kpi-total-products' },
    { label: 'Active Products', value: stats.activeProducts, testId: 'kpi-active-products' },
    { label: 'Total Enquiries', value: stats.totalEnquiries, testId: 'kpi-total-enquiries' },
    { label: 'New Enquiries', value: stats.newEnquiries, testId: 'kpi-new-enquiries' },
    { label: 'Pending Enquiries', value: stats.pendingEnquiries, testId: 'kpi-pending-enquiries' },
    {
      label: 'Completed Enquiries',
      value: stats.completedEnquiries,
      testId: 'kpi-completed-enquiries',
    },
  ];

  return (
    <div className="space-y-8">
      {/* 6 Accurate KPI Cards */}
      <section
        aria-label="Store inventory and enquiry overview"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {kpiCards.map((kpi) => (
          <div key={kpi.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">{kpi.label}</div>
            <div
              data-testid={kpi.testId}
              className="mt-2 text-3xl font-mono font-bold tabular-nums text-[#0B1528]"
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </section>

      {/* Quick Actions & Enquiry Status Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-display font-bold text-[#0B1528]">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={onOpenAddProduct}
              className="flex items-center justify-between px-4 py-3 rounded-lg bg-[#0B1528] hover:bg-[#162744] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add New Product</span>
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('enquiries')}
              className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#0F172A] text-sm font-medium transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <ClipboardList className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Review Customer Enquiries</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('categories')}
              className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#0F172A] text-sm font-medium transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <FolderTree className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Manage Categories</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('business')}
              className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#0F172A] text-sm font-medium transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                <span>Update Business Details</span>
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-display font-bold text-[#0B1528]">
              Enquiry Status Overview
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {stats.totalEnquiries} total
            </span>
          </div>

          <div className="divide-y divide-slate-100">
            {statusBreakdown.map((item) => {
              const pct =
                stats.totalEnquiries > 0
                  ? Math.round((item.count / stats.totalEnquiries) * 100)
                  : 0;
              return (
                <div
                  key={item.status}
                  className="py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onFilterEnquiriesStatus(item.status);
                      onNavigateSection('enquiries');
                    }}
                    className="text-left font-medium text-[#0F172A] hover:text-[#2563EB] transition-colors cursor-pointer min-w-[155px]"
                  >
                    {item.status}
                  </button>
                  <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="font-mono tabular-nums text-xs text-slate-600 w-16 text-right">
                    {item.count} ({pct}%)
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Recent Enquiries */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-base font-display font-bold text-[#0B1528]">Recent Enquiries</h2>
          <button
            type="button"
            onClick={() => onNavigateSection('enquiries')}
            className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
          >
            View all enquiries →
          </button>
        </div>

        {recentEnquiries.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No customer enquiries recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Enquiry ID</th>
                  <th className="px-5 py-3 font-semibold">Date &amp; Time</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Items</th>
                  <th className="px-5 py-3 font-semibold text-right">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentEnquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-[#0B1528]">
                      {enq.id}
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                      <div>{formatShortDate(enq.createdAt)}</div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        {formatTimeOnly(enq.createdAt)}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-[#0F172A]">{enq.customerName}</div>
                      <div className="text-xs font-mono tabular-nums text-slate-500">
                        {enq.mobileNumber}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {enq.items.reduce((s, i) => s + i.quantity, 0)} unit(s)
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-[#0B1528] whitespace-nowrap">
                      {enq.estimatedTotal > 0 ? formatINR(enq.estimatedTotal) : 'Enquire'}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap">
                      <span
                        className={`inline-block text-xs font-semibold px-2 py-0.5 rounded border ${statusColorClasses(
                          enq.status
                        )}`}
                      >
                        {enq.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewEnquiry(enq)}
                        className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recently Added / Updated Products */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 className="text-base font-display font-bold text-[#0B1528]">
            Recently Added &amp; Updated Products
          </h2>
          <button
            type="button"
            onClick={() => onNavigateSection('products')}
            className="text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8] cursor-pointer whitespace-nowrap"
          >
            Manage all products →
          </button>
        </div>

        {recentProducts.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Package className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-500">No products in catalog yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold">Product</th>
                  <th className="px-5 py-3 font-semibold">Category</th>
                  <th className="px-5 py-3 font-semibold text-right">Price</th>
                  <th className="px-5 py-3 font-semibold">Availability</th>
                  <th className="px-5 py-3 font-semibold text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3 min-w-[220px]">
                        <div className="w-11 h-8 rounded overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                          <ProductImage
                            src={product.image}
                            alt={product.name}
                            category={product.category}
                          />
                        </div>
                        <div>
                          <div className="font-medium text-[#0F172A]">{product.name}</div>
                          <div className="text-xs font-mono text-slate-500">
                            {product.brand} · {product.sku}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {normalizeCategoryForDisplay(product.category)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono font-semibold tabular-nums text-[#0B1528] whitespace-nowrap">
                      {product.price > 0 ? formatINR(product.price) : 'Enquire'}
                    </td>
                    <td className="px-5 py-3 text-xs whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          product.availability === 'In Stock'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {product.availability}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onEditProduct(product)}
                        aria-label={`Edit ${product.name}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#2563EB] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
