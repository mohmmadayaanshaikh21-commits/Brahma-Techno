import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import {
  Building2,
  ClipboardList,
  ExternalLink,
  FolderTree,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Package,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../../config/businessConfig';
import { useStore } from '../../context/StoreContext';
import type { Enquiry, EnquiryStatus, Product } from '../../types';
import {
  DashboardOverviewSection,
  type AdminSectionId,
} from '../../components/admin/DashboardOverviewSection';
import { ProductsSection } from '../../components/admin/ProductsSection';
import { CategoriesSection } from '../../components/admin/CategoriesSection';
import { HeroBannersSection } from '../../components/admin/HeroBannersSection';
import { EnquiriesSection } from '../../components/admin/EnquiriesSection';
import { CustomersSection } from '../../components/admin/CustomersSection';
import { BusinessInfoSection } from '../../components/admin/BusinessInfoSection';
import { SettingsSection } from '../../components/admin/SettingsSection';
import { ProductFormModal } from '../../components/admin/ProductFormModal';

const NAV_ITEMS: Array<{
  id: AdminSectionId;
  label: string;
  icon: typeof LayoutDashboard;
  heading: string;
}> = [
  {
    id: 'overview',
    label: 'Dashboard',
    icon: LayoutDashboard,
    heading: 'Dashboard Overview',
  },
  {
    id: 'products',
    label: 'Products',
    icon: Package,
    heading: 'Product Management',
  },
  {
    id: 'categories',
    label: 'Categories',
    icon: FolderTree,
    heading: 'Category Management',
  },
  {
    id: 'banners',
    label: 'Hero Banners',
    icon: Images,
    heading: 'Homepage Hero Banners',
  },
  {
    id: 'enquiries',
    label: 'Enquiries',
    icon: ClipboardList,
    heading: 'Customer Enquiry Management',
  },
  {
    id: 'customers',
    label: 'Customers',
    icon: Users,
    heading: 'Customer Records',
  },
  {
    id: 'business',
    label: 'Business Information',
    icon: Building2,
    heading: 'Business Information',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    heading: 'Admin Settings & Security',
  },
];

export function AdminDashboardPage() {
  const {
    products,
    categories,
    heroBanners,
    enquiries,
    contactSubmissions,
    businessInfo,
    adminAuthStatus,
    adminAuthMode,
    adminUser,
    adminSession,
    refreshAdminSession,
    logoutAdmin,
    addProduct,
    updateProduct,
    deleteProduct,
    resetDemoCatalog,
    addCategory,
    updateCategory,
    deleteCategory,
    addHeroBanner,
    updateHeroBanner,
    deleteHeroBanner,
    reorderHeroBanners,
    resetHeroBanners,
    updateEnquiryStatus,
    updateEnquiryDetails,
    deleteEnquiry,
    deleteContactSubmission,
    updateBusinessInfo,
    resetBusinessInfoToDefaults,
    updateAdminProfile,
    changeAdminPassword,
    revokeAllAdminSessions,
  } = useStore();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState<AdminSectionId>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState<'All' | EnquiryStatus>('All');
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);

  useEffect(() => {
    void refreshAdminSession();
    const handleFocus = () => {
      void refreshAdminSession();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [refreshAdminSession]);

  if (adminAuthStatus === 'loading') {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-slate-600 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-[#2563EB]" aria-hidden="true" />
          <span>Verifying admin session...</span>
        </div>
      </div>
    );
  }

  if (adminAuthStatus !== 'authenticated') {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductModalOpen(true);
  };

  const handleToggleAvailability = (product: Product) => {
    const nextAvailability = product.availability === 'In Stock' ? 'Out of Stock' : 'In Stock';
    updateProduct(product.id, {
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price,
      discountedPrice: product.discountedPrice,
      stockQuantity: product.stockQuantity,
      shortDescription: product.shortDescription,
      fullDescription: product.fullDescription,
      image: product.image,
      additionalImages: product.additionalImages,
      images: product.images,
      availability: nextAvailability,
      featured: product.featured,
      isDemo: product.isDemo,
      specs: product.specs,
    });
  };

  const handleToggleFeatured = (product: Product) => {
    updateProduct(product.id, {
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      category: product.category,
      price: product.price,
      discountedPrice: product.discountedPrice,
      stockQuantity: product.stockQuantity,
      shortDescription: product.shortDescription,
      fullDescription: product.fullDescription,
      image: product.image,
      additionalImages: product.additionalImages,
      images: product.images,
      availability: product.availability,
      featured: !product.featured,
      isDemo: product.isDemo,
      specs: product.specs,
    });
  };

  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const activeEnquiryAttentionCount = enquiries.filter(
    (e) => e.status === 'New' || e.status === 'Pending' || e.status === 'Follow-up Required'
  ).length;

  const selectSection = (section: AdminSectionId) => {
    setActiveSection(section);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Mobile Header Bar */}
      <div className="lg:hidden bg-[#0B1528] text-white px-4 py-3.5 flex items-center justify-between border-b border-slate-800">
        <div>
          <div className="text-sm font-display font-bold tracking-[0.04em]">
            {BUSINESS_CONFIG.businessName}
          </div>
          <div className="text-[11px] text-slate-400">Admin Panel</div>
        </div>
        <button
          type="button"
          onClick={() => setMobileNavOpen((p) => !p)}
          aria-label={mobileNavOpen ? 'Close admin menu' : 'Open admin menu'}
          aria-expanded={mobileNavOpen}
          className="p-2 rounded-lg border border-slate-700 text-slate-200 hover:bg-white/10 cursor-pointer"
        >
          {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'flex' : 'hidden'
        } lg:flex w-full lg:w-64 bg-[#0B1528] text-slate-200 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-slate-800 lg:sticky lg:top-0 lg:h-screen`}
      >
        <div className="hidden lg:block px-6 py-5 border-b border-slate-800">
          <div className="text-base font-display font-bold text-white tracking-[0.04em]">
            {BUSINESS_CONFIG.businessName}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Admin Panel</div>
        </div>

        <nav aria-label="Admin sections" className="p-3 flex flex-col gap-1 flex-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectSection(item.id)}
                className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#2563EB] text-white'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'enquiries' && activeEnquiryAttentionCount > 0 && (
                  <span
                    className={`font-mono tabular-nums text-xs px-1.5 py-0.5 rounded ${
                      active ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {activeEnquiryAttentionCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 flex flex-col gap-1.5">
          {adminUser && (
            <div className="px-3.5 py-2 text-xs text-slate-400 border-b border-slate-800/80 mb-1">
              <div className="font-medium text-slate-200 truncate">{adminUser.name}</div>
              <div className="truncate font-mono text-[11px]">{adminUser.email}</div>
            </div>
          )}
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors whitespace-nowrap"
          >
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-red-500/20 hover:text-red-200 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs text-slate-500">
              {BUSINESS_CONFIG.businessName} Admin /{' '}
              <span className="text-[#0F172A] font-medium">{currentNavItem.label}</span>
            </div>
            <h1 className="text-xl font-display font-bold text-[#0B1528] mt-0.5">
              {currentNavItem.heading}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={openAddProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Product</span>
            </button>
          </div>
        </header>

        <main className="p-6 max-w-7xl w-full space-y-6">
          {activeSection === 'overview' && (
            <DashboardOverviewSection
              products={products}
              enquiries={enquiries}
              onNavigateSection={selectSection}
              onOpenAddProduct={openAddProduct}
              onEditProduct={openEditProduct}
              onViewEnquiry={(enq) => {
                setSelectedEnquiry(enq);
                selectSection('enquiries');
              }}
              onFilterEnquiriesStatus={(status) => setEnquiryStatusFilter(status)}
            />
          )}

          {activeSection === 'products' && (
            <ProductsSection
              products={products}
              categories={categories}
              onOpenAdd={openAddProduct}
              onOpenEdit={openEditProduct}
              onToggleAvailability={handleToggleAvailability}
              onToggleFeatured={handleToggleFeatured}
              onDeleteProduct={deleteProduct}
              onResetDemoCatalog={resetDemoCatalog}
            />
          )}

          {activeSection === 'categories' && (
            <CategoriesSection
              categories={categories}
              products={products}
              onAddCategory={addCategory}
              onUpdateCategory={updateCategory}
              onDeleteCategory={deleteCategory}
            />
          )}

          {activeSection === 'banners' && (
            <HeroBannersSection
              banners={heroBanners}
              onAddBanner={addHeroBanner}
              onUpdateBanner={updateHeroBanner}
              onDeleteBanner={deleteHeroBanner}
              onReorderBanners={reorderHeroBanners}
              onResetBanners={resetHeroBanners}
            />
          )}

          {activeSection === 'enquiries' && (
            <EnquiriesSection
              enquiries={enquiries}
              contactSubmissions={contactSubmissions}
              statusFilter={enquiryStatusFilter}
              onStatusFilterChange={setEnquiryStatusFilter}
              selectedEnquiry={selectedEnquiry}
              onSelectEnquiry={setSelectedEnquiry}
              onUpdateEnquiryStatus={updateEnquiryStatus}
              onUpdateEnquiryDetails={updateEnquiryDetails}
              onDeleteEnquiry={deleteEnquiry}
              onDeleteContactSubmission={deleteContactSubmission}
            />
          )}

          {activeSection === 'customers' && (
            <CustomersSection
              enquiries={enquiries}
              onOpenEnquiryDetails={(enq) => {
                setSelectedEnquiry(enq);
                selectSection('enquiries');
              }}
            />
          )}

          {activeSection === 'business' && (
            <BusinessInfoSection
              businessInfo={businessInfo}
              onSaveBusinessInfo={updateBusinessInfo}
              onResetDefaults={resetBusinessInfoToDefaults}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsSection
              adminUser={adminUser}
              adminSession={adminSession}
              adminAuthMode={adminAuthMode}
              products={products}
              categories={categories}
              enquiries={enquiries}
              businessInfo={businessInfo}
              onUpdateProfile={updateAdminProfile}
              onChangePassword={changeAdminPassword}
              onRevokeSessions={revokeAllAdminSessions}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <ProductFormModal
          initialProduct={editingProduct}
          categories={categories}
          onClose={() => {
            setProductModalOpen(false);
            setEditingProduct(null);
          }}
          onSave={(formData) => {
            if (editingProduct) {
              return updateProduct(editingProduct.id, formData);
            }
            return addProduct(formData);
          }}
        />
      )}
    </div>
  );
}
