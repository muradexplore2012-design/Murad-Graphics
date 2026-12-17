import React, { Suspense, useEffect } from 'react';

class RouteErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    const msg = error?.message || '';
    const isChunkError =
      msg.includes('Failed to fetch dynamically imported module') ||
      msg.includes('Importing a module script failed') ||
      msg.includes('Loading chunk');
    if (isChunkError && !sessionStorage.getItem('pixzen_chunk_reloaded')) {
      sessionStorage.setItem('pixzen_chunk_reloaded', '1');
      window.location.reload();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <p className="text-sm font-bold text-slate-800">পেজটি লোড হতে সমস্যা হয়েছে</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-[#7a00ea] text-white text-xs font-bold cursor-pointer"
          >
            আবার লোড করুন
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { CartProvider } from './contexts/CartContext';
import { WishlistProvider } from './contexts/WishlistContext';
import { getSiteSettings } from './services/api';

// Layouts
import { Layout } from './components/layout/Layout';
import { AdminLayout } from './components/layout/AdminLayout';

// Direct critical home page for immediate first paint
import { HomePage } from './pages/customer/HomePage';

// Lazy Customer Pages
const ShopPage = React.lazy(() => import('./pages/customer/ShopPage').then(m => ({ default: m.ShopPage })));
const CategoryPage = React.lazy(() => import('./pages/customer/CategoryPage').then(m => ({ default: m.CategoryPage })));
const ProductDetailPage = React.lazy(() => import('./pages/customer/ProductDetailPage').then(m => ({ default: m.ProductDetailPage })));
const CartPage = React.lazy(() => import('./pages/customer/CartPage').then(m => ({ default: m.CartPage })));
const CheckoutPage = React.lazy(() => import('./pages/customer/CheckoutPage').then(m => ({ default: m.CheckoutPage })));
const OrderDetailPage = React.lazy(() => import('./pages/customer/OrderDetailPage').then(m => ({ default: m.OrderDetailPage })));
const AccountPage = React.lazy(() => import('./pages/customer/AccountPage').then(m => ({ default: m.AccountPage })));
const DownloadsPage = React.lazy(() => import('./pages/customer/DownloadsPage').then(m => ({ default: m.DownloadsPage })));
const WishlistPage = React.lazy(() => import('./pages/customer/WishlistPage').then(m => ({ default: m.WishlistPage })));
const LoginPage = React.lazy(() => import('./pages/customer/LoginPage').then(m => ({ default: m.LoginPage })));
const NotFoundPage = React.lazy(() => import('./pages/customer/NotFoundPage').then(m => ({ default: m.NotFoundPage })));

// Lazy Static Pages
const AboutPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.AboutPage })));
const ContactPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.ContactPage })));
const LicensePolicyPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.LicensePolicyPage })));
const RefundPolicyPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.RefundPolicyPage })));
const TermsPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.TermsPage })));
const PrivacyPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.PrivacyPage })));
const FaqPage = React.lazy(() => import('./pages/customer/StaticPages').then(m => ({ default: m.FaqPage })));

// Lazy Admin Pages
const AdminLoginPage = React.lazy(() => import('./pages/admin/AdminLoginPage').then(m => ({ default: m.AdminLoginPage })));
const AccessDeniedPage = React.lazy(() => import('./pages/admin/AccessDeniedPage').then(m => ({ default: m.AccessDeniedPage })));
const AdminDashboard = React.lazy(() => import('./pages/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const AdminAiAssistantPage = React.lazy(() => import('./pages/admin/AdminAiAssistantPage').then(m => ({ default: m.AdminAiAssistantPage })));
const AdminProductsPage = React.lazy(() => import('./pages/admin/AdminProductsPage').then(m => ({ default: m.AdminProductsPage })));
const AdminProductFormPage = React.lazy(() => import('./pages/admin/AdminProductFormPage').then(m => ({ default: m.AdminProductFormPage })));
const AdminCategoriesPage = React.lazy(() => import('./pages/admin/AdminCategoriesPage').then(m => ({ default: m.AdminCategoriesPage })));
const AdminOrdersPage = React.lazy(() => import('./pages/admin/AdminOrdersPage').then(m => ({ default: m.AdminOrdersPage })));
const AdminCouponsPage = React.lazy(() => import('./pages/admin/AdminCouponsPage').then(m => ({ default: m.AdminCouponsPage })));
const AdminSettingsPage = React.lazy(() => import('./pages/admin/AdminSettingsPage').then(m => ({ default: m.AdminSettingsPage })));
const AdminBannersPage = React.lazy(() => import('./pages/admin/AdminBannersPage').then(m => ({ default: m.AdminBannersPage })));
const AdminFooterSocialPage = React.lazy(() => import('./pages/admin/AdminFooterSocialPage').then(m => ({ default: m.AdminFooterSocialPage })));
const AdminReviewsPage = React.lazy(() => import('./pages/admin/AdminExtrasPages').then(m => ({ default: m.AdminReviewsPage })));
const AdminDownloadAuditPage = React.lazy(() => import('./pages/admin/AdminExtrasPages').then(m => ({ default: m.AdminDownloadAuditPage })));

const PageLoader: React.FC = () => (
  <div className="min-h-[50vh] flex items-center justify-center py-16">
    <div className="w-8 h-8 rounded-full border-2 border-purple-600 border-t-transparent animate-spin" />
  </div>
);

// Global ScrollToTop Component for instant reset on route change
const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  return null;
};

// Dynamic Site Title & PWA App Name Synchronizer (Controlled from Admin Settings Panel)
const SiteTitleSync: React.FC = () => {
  useEffect(() => {
    const syncSettings = (s?: any) => {
      if (!s) return;
      const siteName = (s.siteName || 'Pixzen BD').trim();
      const siteSubtitle = (s.siteSubtitle || 'YOUR DIGITAL WORLD').trim();
      const siteTitle = s.siteTitle ? s.siteTitle.trim() : `${siteName} | ${siteSubtitle}`;

      document.title = siteTitle;

      // Sync PWA desktop/mobile shortcut name with logo subtitle
      const fullName = `${siteName} - ${siteSubtitle}`;
      const appNameMeta = document.querySelector('meta[name="application-name"]');
      if (appNameMeta) appNameMeta.setAttribute('content', fullName);

      const appleTitleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appleTitleMeta) appleTitleMeta.setAttribute('content', siteName);

      // Sync SEO Keywords & Google Search Console verification token
      if (s.seoKeywords) {
        const kwMeta = document.querySelector('meta[name="keywords"]');
        if (kwMeta) kwMeta.setAttribute('content', s.seoKeywords);
      }
      if (s.googleVerification) {
        let gvMeta = document.querySelector('meta[name="google-site-verification"]');
        if (!gvMeta) {
          gvMeta = document.createElement('meta');
          gvMeta.setAttribute('name', 'google-site-verification');
          document.head.appendChild(gvMeta);
        }
        gvMeta.setAttribute('content', s.googleVerification);
      }

      // Notify active Service Worker to dynamically serve updated manifest
      if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
        navigator.serviceWorker.controller.postMessage({
          type: 'UPDATE_PWA_SETTINGS',
          siteName,
          siteSubtitle
        });
      }

      // Update link[rel="manifest"] with dynamic Blob manifest
      const manifestLink = document.querySelector('link[rel="manifest"]') as HTMLLinkElement | null;
      if (manifestLink) {
        fetch('/manifest.json')
          .then((res) => res.json())
          .then((manifest) => {
            manifest.name = fullName;
            manifest.short_name = siteName;
            const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/manifest+json' });
            manifestLink.setAttribute('href', URL.createObjectURL(blob));
          })
          .catch(() => {});
      }
    };

    // 1. Instant sync from local cache to prevent flicker
    try {
      const cached = localStorage.getItem('mg_site_settings_cache');
      if (cached) {
        syncSettings(JSON.parse(cached));
      }
    } catch {}

    // 2. Fetch latest settings from Firestore and apply
    getSiteSettings().then((s) => {
      syncSettings(s);
      try {
        localStorage.setItem('mg_site_settings_cache', JSON.stringify(s));
      } catch {}
    });

    // 3. Listen to live updates from Admin Settings page
    const handleLiveUpdate = (e: any) => {
      if (e.detail) syncSettings(e.detail);
    };
    window.addEventListener('mg_site_settings_updated', handleLiveUpdate);
    return () => window.removeEventListener('mg_site_settings_updated', handleLiveUpdate);
  }, []);

  return null;
};

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <SiteTitleSync />
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <RouteErrorBoundary>
              <Suspense fallback={<PageLoader />}>
              <Routes>
                
                {/* Customer Website Routes */}
                <Route path="/" element={<Layout />}>
                  <Route index element={<HomePage />} />
                  <Route path="shop" element={<ShopPage />} />
                  <Route path="category/:slug" element={<CategoryPage />} />
                  <Route path="product/:slug" element={<ProductDetailPage />} />
                  <Route path="cart" element={<Navigate to="/wishlist" replace />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="account" element={<AccountPage />} />
                  <Route path="account/orders/:id" element={<OrderDetailPage />} />
                  <Route path="account/downloads" element={<DownloadsPage />} />
                  <Route path="downloads" element={<Navigate to="/account/downloads" replace />} />
                  <Route path="wishlist" element={<WishlistPage />} />
                  <Route path="login" element={<LoginPage />} />
                  
                  {/* Information pages */}
                  <Route path="about" element={<AboutPage />} />
                  <Route path="contact" element={<ContactPage />} />
                  <Route path="license-policy" element={<Navigate to="/terms" replace />} />
                  <Route path="refund-policy" element={<RefundPolicyPage />} />
                  <Route path="terms" element={<TermsPage />} />
                  <Route path="privacy-policy" element={<PrivacyPage />} />
                  <Route path="faq" element={<FaqPage />} />

                  {/* 404 handler inside layout */}
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Admin Portal Authentication */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route path="/admin/access-denied" element={<AccessDeniedPage />} />

                {/* Protected Admin Routes */}
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboard />} />
                  <Route path="ai-assistant" element={<AdminAiAssistantPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="products/new" element={<AdminProductFormPage />} />
                  <Route path="products/:id" element={<AdminProductFormPage />} />
                  <Route path="categories" element={<AdminCategoriesPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="coupons" element={<AdminCouponsPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="downloads" element={<AdminDownloadAuditPage />} />
                  <Route path="banners" element={<AdminBannersPage />} />
                  <Route path="footer" element={<AdminFooterSocialPage />} />
                  <Route path="social" element={<Navigate to="/admin/footer?tab=social" replace />} />
                  <Route path="settings" element={<AdminSettingsPage />} />
                </Route>

              </Routes>
              </Suspense>
            </RouteErrorBoundary>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
