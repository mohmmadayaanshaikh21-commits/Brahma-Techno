import { useEffect } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { StoreProvider } from './context/StoreContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ToastBanner } from './components/ToastBanner';
import { STOREFRONT_THEME } from './config/themeConfig';
import { HomePage } from './pages/HomePage';
import { CataloguePage } from './pages/CataloguePage';
import { ProductDetailsPage } from './pages/ProductDetailsPage';
import { EnquiryCartPage } from './pages/EnquiryCartPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

function StorefrontLayout() {
  const { pathname } = useLocation();
  const isProductDetailRoute = pathname.startsWith('/products/') && pathname !== '/products/';
  const outletKey = isProductDetailRoute ? '/products/__detail__' : pathname;

  return (
    <div
      data-theme={STOREFRONT_THEME}
      className="min-h-screen flex flex-col bg-[var(--bt-canvas)] text-[var(--bt-ink)] selection:bg-[var(--bt-selection-bg)] selection:text-[var(--bt-selection-text)]"
    >
      <Navbar />
      <main className="flex-1 overflow-x-clip">
        <div key={outletKey} className={isProductDetailRoute ? '' : 'bt-page-enter'}>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route element={<StorefrontLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<CataloguePage />} />
            <Route path="/products/:id" element={<ProductDetailsPage />} />
            <Route path="/enquiry-cart" element={<EnquiryCartPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/*" element={<AdminDashboardPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastBanner />
      </BrowserRouter>
    </StoreProvider>
  );
}
