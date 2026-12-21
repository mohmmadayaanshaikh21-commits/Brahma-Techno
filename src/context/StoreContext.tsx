
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { BUSINESS_CONFIG, BUSINESS_OWNERS } from '../config/businessConfig';
import {
  SEED_ENQUIRIES,
  SEED_HERO_BANNERS,
  SEED_PRODUCTS,
} from '../data/seedData';
import type {
  AdminSessionMeta,
  AdminUser,
  CartItem,
  CategoryItem,
  ContactSubmission,
  EditableBusinessInfo,
  Enquiry,
  EnquiryStatus,
  HeroBanner,
  Product,
} from '../types';
import {
  countProductsInCategory,
  DEFAULT_ADMIN_CATEGORIES,
  normalizeCategoryForDisplay,
} from '../utils/catalog';
import {
  evaluateAddToCart,
  evaluateUpdateCartQuantity,
  revalidateCartAgainstProducts,
} from '../utils/cart';
import {
  getProductImages,
  moveItemInArray,
  syncProductImageFields,
} from '../utils/images';
import { generateId } from '../utils/formatters';

const STORAGE_KEYS = {
  PRODUCTS: 'brahma_techno_products_v1',
  CART: 'brahma_techno_cart_v1',
  ENQUIRIES: 'brahma_techno_enquiries_v1',
  CONTACTS: 'brahma_techno_contacts_v1',
  CATEGORIES: 'brahma_techno_categories_v1',
  BUSINESS_INFO: 'brahma_techno_business_info_v1',
  HERO_BANNERS: 'brahma_techno_hero_banners_v1',
} as const;

export const DEFAULT_EDITABLE_BUSINESS_INFO: EditableBusinessInfo = {
  businessName: BUSINESS_CONFIG.businessName,
  businessType: BUSINESS_CONFIG.businessType,
  tagline: BUSINESS_CONFIG.tagline,
  email: BUSINESS_CONFIG.email,
  address: BUSINESS_CONFIG.address,
  shortLocation: BUSINESS_CONFIG.shortLocation,
  owners: BUSINESS_OWNERS.map((o) => ({ ...o })),
};

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteStorage<T>(
  key: string,
  value: T
): { ok: boolean; error?: string } {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Unable to save to browser storage. Storage quota may be exceeded.';
    return { ok: false, error: message };
  }
}

async function adminApiFetch<T>(
  url: string,
  options?: { method?: string; body?: unknown }
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  try {
    const res = await fetch(url, {
      method: options?.method ?? 'GET',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
      },
      body:
        options?.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
    });

    const json = (await res.json().catch(() => ({}))) as T & {
      error?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: json?.error || `Request failed (${res.status})`,
      };
    }

    return { ok: true, status: res.status, data: json };
  } catch {
    return {
      ok: false,
      status: 0,
      error: 'Unable to reach the server. Please check that your server is running.',
    };
  }
}

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'error';
}

export type AdminAuthStatus =
  | 'loading'
  | 'authenticated'
  | 'unauthenticated';

export interface CartActionResult {
  ok: boolean;
  addedQty?: number;
  nextQty?: number;
  clamped?: boolean;
  removed?: boolean;
  reason?:
    | 'ok'
    | 'clamped'
    | 'max_reached'
    | 'out_of_stock'
    | 'not_found';
  message?: string;
}

interface StoreContextValue {
  products: Product[];
  categories: CategoryItem[];
  heroBanners: HeroBanner[];
  cart: CartItem[];
  enquiries: Enquiry[];
  contactSubmissions: ContactSubmission[];
  businessInfo: EditableBusinessInfo;
  adminAuthStatus: AdminAuthStatus;
  adminSetupRequired: boolean;
  adminAuthMode: 'env' | 'account';
  adminDefaultEmailHint?: string;
  adminUser: AdminUser | null;
  adminSession: AdminSessionMeta | null;
  storageError: string | null;
  toast: ToastMessage | null;
  cartCount: number;
  clearToast: () => void;
  showToast: (
    text: string,
    tone?: 'success' | 'info' | 'error'
  ) => void;
  addToCart: (
    productId: string,
    quantity?: number
  ) => CartActionResult;
  updateCartQuantity: (
    productId: string,
    quantity: number
  ) => CartActionResult;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
    createEnquiry: (input: {
    customerName: string;
    mobileNumber: string;
    customerEmail?: string;
    notes?: string;
    assignedOwner?: string;
    items: Enquiry['items'];
    estimatedTotal: number;
  }) => Promise<Enquiry>;

  updateEnquiryStatus: (
    enquiryId: string,
    status: EnquiryStatus
  ) => Promise<void>;

  updateEnquiryDetails: (
    enquiryId: string,
    updates: {
      status?: EnquiryStatus;
      internalNotes?: string;
      assignedOwner?: string;
      customerEmail?: string;
    }
  ) => Promise<void>;

  deleteEnquiry: (enquiryId: string) => Promise<void>;
  deleteContactSubmission: (contactId: string) => void;

  addProduct: (
    product: Omit<Product, 'id' | 'updatedAt'>
  ) => Promise<{
    ok: boolean;
    product?: Product;
    error?: string;
  }>;
  updateProduct: (
    id: string,
    updates: Omit<Product, 'id' | 'updatedAt'>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteProduct: (
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;
  resetDemoCatalog: () => void;

  addCategory: (input: {
    name: string;
    description: string;
  }) => Promise<{
    ok: boolean;
    category?: CategoryItem;
    error?: string;
  }>;
  updateCategory: (
    id: string,
    input: { name: string; description: string }
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteCategory: (
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;

  updateBusinessInfo: (
    next: EditableBusinessInfo
  ) => { ok: boolean; error?: string };
  resetBusinessInfoToDefaults: () => void;

  addHeroBanner: (
    banner: Omit<HeroBanner, 'id' | 'order' | 'updatedAt'>
  ) => Promise<{
    ok: boolean;
    banner?: HeroBanner;
    error?: string;
  }>;
  updateHeroBanner: (
    id: string,
    updates: Partial<Omit<HeroBanner, 'id' | 'updatedAt'>>
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteHeroBanner: (
    id: string
  ) => Promise<{ ok: boolean; error?: string }>;
  reorderHeroBanners: (
    fromIndex: number,
    toIndex: number
  ) => Promise<{ ok: boolean; error?: string }>;
  resetHeroBanners: () => Promise<{
    ok: boolean;
    error?: string;
  }>;

  submitContactForm: (
    data: Omit<ContactSubmission, 'id' | 'createdAt'>
  ) => ContactSubmission;
  refreshAdminSession: () => Promise<void>;
  setupInitialAdmin: (input: {
    name: string;
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (input: {
    email: string;
    password: string;
    rememberMe: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => Promise<void>;
  changeAdminPassword: (input: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  updateAdminProfile: (input: {
    name: string;
    email: string;
    sessionHours: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  revokeAllAdminSessions: () => Promise<{
    ok: boolean;
    error?: string;
  }>;
}

const StoreContext = createContext<StoreContextValue | undefined>(
  undefined
);

interface SessionResponse {
  authenticated: boolean;
  setupRequired: boolean;
  authMode?: 'env' | 'account';
  defaultEmailHint?: string;
  user: AdminUser | null;
  session: AdminSessionMeta | null;
}

interface ProductsResponse {
  ok: boolean;
  products: Product[];
}

interface ProductResponse {
  ok: boolean;
  product: Product;
  error?: string;
}

interface CategoriesResponse {
  ok: boolean;
  categories: CategoryItem[];
}

interface CategoryResponse {
  ok: boolean;
  category: CategoryItem;
  error?: string;
}

interface HeroBannersResponse {
  ok: boolean;
  banners: HeroBanner[];
  error?: string;
}

interface HeroBannerResponse {
  ok: boolean;
  banner?: HeroBanner;
  error?: string;
}
interface EnquiriesResponse {
  ok: boolean;
  enquiries: Enquiry[];
  error?: string;
}

interface EnquiryResponse {
  ok: boolean;
  enquiry: Enquiry;
  error?: string;
}

function normalizeStoredProduct(product: Product): Product {
  const synced = syncProductImageFields(getProductImages(product));

  return {
    ...product,
    image: synced.image || product.image,
    additionalImages: synced.additionalImages,
    images:
      synced.images.length > 0
        ? synced.images
        : product.image
          ? [product.image]
          : [],
  };
}

function normalizeStoredBanners(raw: unknown): HeroBanner[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return SEED_HERO_BANNERS;
  }

  const cleaned = raw
    .filter(
      (b): b is HeroBanner =>
        Boolean(
          b &&
            typeof b === 'object' &&
            typeof (b as HeroBanner).id === 'string' &&
            typeof (b as HeroBanner).imageUrl === 'string'
        )
    )
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((b, idx) => ({ ...b, order: idx }));

  return cleaned.length > 0 ? cleaned : SEED_HERO_BANNERS;
}

// Unlike the local-storage normalizer, this function preserves an
// empty server collection. An empty MongoDB collection is valid.
function normalizeServerBanners(raw: unknown): HeroBanner[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter(
      (b): b is HeroBanner =>
        Boolean(
          b &&
            typeof b === 'object' &&
            typeof (b as HeroBanner).id === 'string' &&
            typeof (b as HeroBanner).imageUrl === 'string'
        )
    )
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((b, idx) => ({ ...b, order: idx }));
}

export function StoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [products, setProducts] = useState<Product[]>(() => {
    const loaded = safeReadStorage<Product[]>(
      STORAGE_KEYS.PRODUCTS,
      SEED_PRODUCTS
    );

    return Array.isArray(loaded) && loaded.length > 0
      ? loaded.map(normalizeStoredProduct)
      : SEED_PRODUCTS.map(normalizeStoredProduct);
  });

  const [productsLoadedFromServer, setProductsLoadedFromServer] =
    useState(false);

  const [categories, setCategories] = useState<CategoryItem[]>(() =>
    safeReadStorage<CategoryItem[]>(
      STORAGE_KEYS.CATEGORIES,
      DEFAULT_ADMIN_CATEGORIES
    )
  );

  const [categoriesLoadedFromServer, setCategoriesLoadedFromServer] =
    useState(false);

  const [heroBanners, setHeroBanners] = useState<HeroBanner[]>(() => {
    const loaded = safeReadStorage<unknown>(
      STORAGE_KEYS.HERO_BANNERS,
      SEED_HERO_BANNERS
    );
    return normalizeStoredBanners(loaded);
  });

  const [heroBannersLoadedFromServer, setHeroBannersLoadedFromServer] =
    useState(false);

  const [cart, setCart] = useState<CartItem[]>(() =>
    safeReadStorage<CartItem[]>(STORAGE_KEYS.CART, [])
  );

  const [enquiries, setEnquiries] = useState<Enquiry[]>(() =>
    safeReadStorage<Enquiry[]>(
      STORAGE_KEYS.ENQUIRIES,
      SEED_ENQUIRIES
    )
  );
    const [enquiriesLoadedFromServer, setEnquiriesLoadedFromServer] =
    useState(false);

  const [contactSubmissions, setContactSubmissions] =
    useState<ContactSubmission[]>(() =>
      safeReadStorage<ContactSubmission[]>(STORAGE_KEYS.CONTACTS, [])
    );

  const [businessInfo, setBusinessInfo] =
    useState<EditableBusinessInfo>(() =>
      safeReadStorage<EditableBusinessInfo>(
        STORAGE_KEYS.BUSINESS_INFO,
        DEFAULT_EDITABLE_BUSINESS_INFO
      )
    );

  const [adminAuthStatus, setAdminAuthStatus] =
    useState<AdminAuthStatus>('loading');

  const [adminSetupRequired, setAdminSetupRequired] = useState(false);
  const [adminAuthMode, setAdminAuthMode] = useState<
    'env' | 'account'
  >('account');

  const [adminDefaultEmailHint, setAdminDefaultEmailHint] =
    useState<string | undefined>(undefined);

  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [adminSession, setAdminSession] =
    useState<AdminSessionMeta | null>(null);

  const [storageError, setStorageError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback(
    (
      text: string,
      tone: 'success' | 'info' | 'error' = 'success'
    ) => {
      setToast({ id: generateId('TST'), text, tone });
    },
    []
  );

  const clearToast = useCallback(() => {
    setToast(null);
  }, []);

  // Check admin login session.
  const refreshAdminSession = useCallback(async () => {
    const res = await adminApiFetch<SessionResponse>(
      '/api/admin/auth/session'
    );

    if (res.ok && res.data) {
      setAdminSetupRequired(Boolean(res.data.setupRequired));
      setAdminAuthMode(res.data.authMode ?? 'account');
      setAdminDefaultEmailHint(res.data.defaultEmailHint);

      if (res.data.authenticated && res.data.user) {
        setAdminUser(res.data.user);
        setAdminSession(res.data.session);
        setAdminAuthStatus('authenticated');
      } else {
        setAdminUser(null);
        setAdminSession(null);
        setAdminAuthStatus('unauthenticated');
      }

      return;
    }

    setAdminUser(null);
    setAdminSession(null);
    setAdminAuthStatus('unauthenticated');
  }, []);

  useEffect(() => {
    void refreshAdminSession();
  }, [refreshAdminSession]);

  // Load enquiries from MongoDB after admin authentication.
  useEffect(() => {
    let cancelled = false;

    const loadEnquiries = async () => {
      const res = await adminApiFetch<EnquiriesResponse>(
        '/api/admin/enquiries'
      );

      if (cancelled) return;

      if (
        !res.ok ||
        !res.data ||
        !Array.isArray(res.data.enquiries)
      ) {
        showToast(
          res.error || 'Could not load enquiries from MongoDB.',
          'error'
        );
        return;
      }

      let serverEnquiries = res.data.enquiries;

      // Migrate existing real browser enquiries only if MongoDB is empty.
      if (serverEnquiries.length === 0) {
        let localEnquiries: Enquiry[] = [];

        try {
          const raw = window.localStorage.getItem(
            STORAGE_KEYS.ENQUIRIES
          );

          if (raw) {
            const parsed: unknown = JSON.parse(raw);

            if (Array.isArray(parsed)) {
              localEnquiries = parsed as Enquiry[];
            }
          }
        } catch {
          localEnquiries = [];
        }

        const seedIds = new Set(
          SEED_ENQUIRIES.map((enquiry) => enquiry.id)
        );

        const realEnquiries = localEnquiries.filter(
          (enquiry) =>
            enquiry &&
            typeof enquiry.id === 'string' &&
            !seedIds.has(enquiry.id)
        );

        if (realEnquiries.length > 0) {
          const migration = await adminApiFetch<{
            ok: boolean;
            inserted: number;
            error?: string;
          }>('/api/admin/enquiries/import-local', {
            method: 'POST',
            body: { enquiries: realEnquiries },
          });

          if (cancelled) return;

          if (!migration.ok) {
            showToast(
              migration.error || 'Could not migrate existing enquiries.',
              'error'
            );
            return;
          }

          const refreshed =
            await adminApiFetch<EnquiriesResponse>(
              '/api/admin/enquiries'
            );

          if (cancelled) return;

          if (
            !refreshed.ok ||
            !refreshed.data ||
            !Array.isArray(refreshed.data.enquiries)
          ) {
            showToast(
              refreshed.error || 'Could not reload migrated enquiries.',
              'error'
            );
            return;
          }

          serverEnquiries = refreshed.data.enquiries;

          showToast(
            `Migrated ${migration.data?.inserted ?? 0} enquiries to MongoDB.`,
            'success'
          );
        }
      }

      if (cancelled) return;

      setEnquiries(serverEnquiries);
      setEnquiriesLoadedFromServer(true);
    };

    if (adminAuthStatus === 'authenticated') {
      void loadEnquiries();
    }

    return () => {
      cancelled = true;
    };
  }, [adminAuthStatus, showToast]);


  // Load the actual product catalog from MongoDB.
  useEffect(() => {
    let cancelled = false;

    const loadProductsFromServer = async () => {
      try {
        const res = await adminApiFetch<ProductsResponse>(
          '/api/products'
        );

        if (cancelled) return;

        if (
          res.ok &&
          res.data &&
          Array.isArray(res.data.products)
        ) {
          setProducts(res.data.products.map(normalizeStoredProduct));
        } else {
          showToast(
            res.error ||
              'Could not load products from the server. Showing saved local products.',
            'error'
          );
        }
      } catch {
        if (!cancelled) {
          showToast(
            'Could not connect to the product server.',
            'error'
          );
        }
      } finally {
        if (!cancelled) {
          setProductsLoadedFromServer(true);
        }
      }
    };

    void loadProductsFromServer();

    return () => {
      cancelled = true;
    };
  }, [showToast]);

  // Load categories from MongoDB Atlas.
  useEffect(() => {
    let cancelled = false;

    const loadCategoriesFromServer = async () => {
      try {
        const res = await adminApiFetch<CategoriesResponse>(
          '/api/categories'
        );

        if (cancelled) return;

        if (
          !res.ok ||
          !res.data ||
          !Array.isArray(res.data.categories)
        ) {
          showToast(
            res.error || 'Could not load categories from MongoDB.',
            'error'
          );
          return;
        }

        let serverCategories = res.data.categories;

        if (
          serverCategories.length === 0 &&
          adminAuthStatus === 'authenticated' &&
          categories.length > 0
        ) {
          for (const category of categories) {
            const migration =
              await adminApiFetch<CategoryResponse>(
                '/api/admin/categories',
                {
                  method: 'POST',
                  body: category,
                }
              );

            if (
              !migration.ok &&
              migration.status !== 409
            ) {
              showToast(
                migration.error ||
                  `Could not migrate category "${category.name}".`,
                'error'
              );
              return;
            }

            if (cancelled) return;
          }

          const refreshed =
            await adminApiFetch<CategoriesResponse>(
              '/api/categories'
            );

          if (
            !refreshed.ok ||
            !refreshed.data ||
            !Array.isArray(refreshed.data.categories)
          ) {
            showToast(
              refreshed.error ||
                'Could not reload migrated categories.',
              'error'
            );
            return;
          }

          serverCategories = refreshed.data.categories;
        }

        if (
          serverCategories.length === 0 &&
          adminAuthStatus !== 'authenticated' &&
          categories.length > 0
        ) {
          return;
        }

        if (cancelled) return;

        setCategories(serverCategories);
        setCategoriesLoadedFromServer(true);
      } catch {
        if (!cancelled) {
          showToast(
            'Could not connect to the category server.',
            'error'
          );
        }
      }
    };

    if (adminAuthStatus !== 'loading') {
      void loadCategoriesFromServer();
    }

    return () => {
      cancelled = true;
    };
  }, [adminAuthStatus, showToast]);

  // Fetch hero banners from MongoDB.
  const refreshHeroBannersFromServer = useCallback(async () => {
    const res = await adminApiFetch<HeroBannersResponse>(
      '/api/hero-banners'
    );

    if (
      !res.ok ||
      !res.data ||
      !Array.isArray(res.data.banners)
    ) {
      return {
        ok: false,
        error: res.error || 'Could not load hero banners from MongoDB.',
      };
    }

    const serverBanners = normalizeServerBanners(
      res.data.banners
    );

    setHeroBanners(serverBanners);
    setHeroBannersLoadedFromServer(true);

    return {
      ok: true,
      banners: serverBanners,
    };
  }, []);

  // Load hero banners. If MongoDB is empty, migrate the previous
  // local banners after the admin has signed in.
  useEffect(() => {
    let cancelled = false;

    const loadHeroBanners = async () => {
      const res = await adminApiFetch<HeroBannersResponse>(
        '/api/hero-banners'
      );

      if (cancelled) return;

      if (
        !res.ok ||
        !res.data ||
        !Array.isArray(res.data.banners)
      ) {
        showToast(
          res.error || 'Could not load hero banners from MongoDB.',
          'error'
        );
        return;
      }

      let serverBanners = normalizeServerBanners(
        res.data.banners
      );

      // Migrate saved local banners only when MongoDB is empty
      // and the admin is authenticated.
      if (
        serverBanners.length === 0 &&
        adminAuthStatus === 'authenticated' &&
        heroBanners.length > 0
      ) {
        for (const banner of heroBanners) {
          const migration =
            await adminApiFetch<HeroBannerResponse>(
              '/api/admin/hero-banners',
              {
                method: 'POST',
                body: {
                  imageUrl: banner.imageUrl,
                  eyebrow: banner.eyebrow,
                  heading: banner.heading,
                  description: banner.description,
                  primaryButtonText: banner.primaryButtonText,
                  primaryButtonLink: banner.primaryButtonLink,
                  secondaryButtonText: banner.secondaryButtonText,
                  secondaryButtonLink: banner.secondaryButtonLink,
                },
              }
            );

          if (!migration.ok) {
            if (cancelled) return;

            showToast(
              migration.error ||
                `Could not migrate banner "${banner.heading}".`,
              'error'
            );
            return;
          }

          if (cancelled) return;
        }

        const refreshed =
          await adminApiFetch<HeroBannersResponse>(
            '/api/hero-banners'
          );

        if (
          !refreshed.ok ||
          !refreshed.data ||
          !Array.isArray(refreshed.data.banners)
        ) {
          if (cancelled) return;

          showToast(
            refreshed.error ||
              'Could not reload migrated hero banners.',
            'error'
          );
          return;
        }

        serverBanners = normalizeServerBanners(
          refreshed.data.banners
        );
      }

      // Preserve local banners if the admin is not signed in yet.
      if (
        serverBanners.length === 0 &&
        adminAuthStatus !== 'authenticated' &&
        heroBanners.length > 0
      ) {
        return;
      }

      if (cancelled) return;

      setHeroBanners(serverBanners);
      setHeroBannersLoadedFromServer(true);
    };

    if (adminAuthStatus !== 'loading') {
      void loadHeroBanners();
    }

    return () => {
      cancelled = true;
    };
  }, [adminAuthStatus, showToast]);

  useEffect(() => {
    if (!toast) return;

    const timer = window.setTimeout(() => setToast(null), 3500);

    return () => window.clearTimeout(timer);
  }, [toast]);

  // Save the product cache only after the MongoDB load has completed.
  useEffect(() => {
    if (!productsLoadedFromServer) return;

    const res = safeWriteStorage(STORAGE_KEYS.PRODUCTS, products);

    if (!res.ok && res.error) {
      setStorageError(res.error);
    }
  }, [products, productsLoadedFromServer]);

  // Save category cache only after MongoDB categories have loaded.
  useEffect(() => {
    if (!categoriesLoadedFromServer) return;

    const res = safeWriteStorage(
      STORAGE_KEYS.CATEGORIES,
      categories
    );

    if (!res.ok && res.error) {
      setStorageError(res.error);
    }
  }, [categories, categoriesLoadedFromServer]);

  // Save hero banner cache only after MongoDB has loaded.
  useEffect(() => {
    if (!heroBannersLoadedFromServer) return;

    const res = safeWriteStorage(
      STORAGE_KEYS.HERO_BANNERS,
      heroBanners
    );

    if (!res.ok && res.error) {
      setStorageError(res.error);
    }
  }, [heroBanners, heroBannersLoadedFromServer]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.CART, cart);
  }, [cart]);

  useEffect(() => {
  if (!enquiriesLoadedFromServer) return;

  const result = safeWriteStorage(
    STORAGE_KEYS.ENQUIRIES,
    enquiries
  );

  if (!result.ok && result.error) {
    setStorageError(result.error);
  }
}, [enquiries, enquiriesLoadedFromServer]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.CONTACTS, contactSubmissions);
  }, [contactSubmissions]);

  useEffect(() => {
    safeWriteStorage(STORAGE_KEYS.BUSINESS_INFO, businessInfo);
  }, [businessInfo]);

  useEffect(() => {
    setCart((prev) => {
      const check = revalidateCartAgainstProducts(prev, products);
      return check.changed ? check.nextCart : prev;
    });
  }, [products]);

  // CART FUNCTIONS

  const addToCart = useCallback(
    (productId: string, quantity = 1): CartActionResult => {
      const targetProduct = products.find(
        (p) => p.id === productId
      );

      if (!targetProduct) {
        return {
          ok: false,
          reason: 'not_found',
          message: 'Product not found.',
        };
      }

      const existingQty =
        cart.find((item) => item.productId === productId)?.quantity ??
        0;

      const evaluation = evaluateAddToCart(
        targetProduct,
        existingQty,
        quantity
      );

      if (!evaluation.allowed) {
        showToast(
          evaluation.message,
          evaluation.reason === 'out_of_stock' ? 'error' : 'info'
        );

        return {
          ok: false,
          addedQty: 0,
          nextQty: evaluation.nextQty,
          clamped: false,
          reason: evaluation.reason,
          message: evaluation.message,
        };
      }

      setCart((prev) => {
        const currentQty =
          prev.find((item) => item.productId === productId)
            ?.quantity ?? 0;

        const freshEval = evaluateAddToCart(
          targetProduct,
          currentQty,
          quantity
        );

        if (!freshEval.allowed) return prev;

        const exists = prev.some(
          (item) => item.productId === productId
        );

        if (exists) {
          return prev.map((item) =>
            item.productId === productId
              ? { ...item, quantity: freshEval.nextQty }
              : item
          );
        }

        return [
          ...prev,
          { productId, quantity: freshEval.nextQty },
        ];
      });

      showToast(
        evaluation.message,
        evaluation.clamped ? 'info' : 'success'
      );

      return {
        ok: true,
        addedQty: evaluation.addedQty,
        nextQty: evaluation.nextQty,
        clamped: evaluation.clamped,
        reason: evaluation.reason,
        message: evaluation.message,
      };
    },
    [cart, products, showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, quantity: number): CartActionResult => {
      const targetProduct = products.find(
        (p) => p.id === productId
      );

      if (!targetProduct) {
        setCart((prev) =>
          prev.filter((item) => item.productId !== productId)
        );

        return {
          ok: false,
          removed: true,
          reason: 'not_found',
          message: 'Product not found.',
        };
      }

      const evaluation = evaluateUpdateCartQuantity(
        targetProduct,
        quantity
      );

      if (evaluation.removed) {
        setCart((prev) =>
          prev.filter((item) => item.productId !== productId)
        );

        if (evaluation.message) {
          showToast(evaluation.message, 'info');
        }

        return {
          ok: !evaluation.clamped,
          nextQty: 0,
          removed: true,
          clamped: evaluation.clamped,
          message: evaluation.message,
        };
      }

      setCart((prev) =>
        prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: evaluation.nextQty }
            : item
        )
      );

      if (evaluation.clamped && evaluation.message) {
        showToast(evaluation.message, 'info');
      }

      return {
        ok: true,
        nextQty: evaluation.nextQty,
        removed: false,
        clamped: evaluation.clamped,
        message: evaluation.message,
      };
    },
    [products, showToast]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setCart((prev) =>
        prev.filter((item) => item.productId !== productId)
      );
      showToast('Removed item from enquiry cart.', 'info');
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  // ENQUIRY FUNCTIONS - still using local storage for now.

  
  // ENQUIRY FUNCTIONS - connected to MongoDB.

  const createEnquiry = useCallback(
    async (input: {
      customerName: string;
      mobileNumber: string;
      customerEmail?: string;
      notes?: string;
      assignedOwner?: string;
      items: Enquiry['items'];
      estimatedTotal: number;
    }): Promise<Enquiry> => {
      const res = await adminApiFetch<EnquiryResponse>(
        '/api/enquiries',
        {
          method: 'POST',
          body: {
            customerName: input.customerName.trim(),
            mobileNumber: input.mobileNumber.trim(),
            customerEmail: input.customerEmail?.trim() || '',
            notes: input.notes?.trim() || '',
            assignedOwner: input.assignedOwner?.trim() || '',
            items: input.items,
            estimatedTotal: input.estimatedTotal,
          },
        }
      );

      if (!res.ok || !res.data?.enquiry) {
        const error = res.error || 'Failed to save enquiry to MongoDB.';
        showToast(error, 'error');
        throw new Error(error);
      }

      const savedEnquiry = res.data.enquiry;

      setEnquiries((prev) => [
        savedEnquiry,
        ...prev.filter((enquiry) => enquiry.id !== savedEnquiry.id),
      ]);

      showToast('Your enquiry has been saved successfully.', 'success');

      return savedEnquiry;
    },
    [showToast]
  );

  const updateEnquiryStatus = useCallback(
    async (
      enquiryId: string,
      status: EnquiryStatus
    ): Promise<void> => {
      const res = await adminApiFetch<EnquiryResponse>(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        {
          method: 'PUT',
          body: { status },
        }
      );

      if (!res.ok || !res.data?.enquiry) {
        const error = res.error || 'Failed to update enquiry status.';
        showToast(error, 'error');
        throw new Error(error);
      }

      const savedEnquiry = res.data.enquiry;

      setEnquiries((prev) =>
        prev.map((enquiry) =>
          enquiry.id === enquiryId ? savedEnquiry : enquiry
        )
      );

      showToast(`Enquiry ${enquiryId} marked as ${status}.`, 'success');
    },
    [showToast]
  );

  const updateEnquiryDetails = useCallback(
    async (
      enquiryId: string,
      updates: {
        status?: EnquiryStatus;
        internalNotes?: string;
        assignedOwner?: string;
        customerEmail?: string;
      }
    ): Promise<void> => {
      const res = await adminApiFetch<EnquiryResponse>(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        {
          method: 'PUT',
          body: updates,
        }
      );

      if (!res.ok || !res.data?.enquiry) {
        const error = res.error || 'Failed to update enquiry.';
        showToast(error, 'error');
        throw new Error(error);
      }

      const savedEnquiry = res.data.enquiry;

      setEnquiries((prev) =>
        prev.map((enquiry) =>
          enquiry.id === enquiryId ? savedEnquiry : enquiry
        )
      );

      showToast(`Updated enquiry ${enquiryId}.`, 'success');
    },
    [showToast]
  );

  const deleteEnquiry = useCallback(
    async (enquiryId: string): Promise<void> => {
      const res = await adminApiFetch<{
        ok: boolean;
        message?: string;
        error?: string;
      }>(
        `/api/admin/enquiries/${encodeURIComponent(enquiryId)}`,
        {
          method: 'DELETE',
        }
      );

      if (!res.ok) {
        const error = res.error || 'Failed to delete enquiry.';
        showToast(error, 'error');
        throw new Error(error);
      }

      setEnquiries((prev) =>
        prev.filter((enquiry) => enquiry.id !== enquiryId)
      );

      showToast(`Deleted enquiry ${enquiryId}.`, 'info');
    },
    [showToast]
  );


  const deleteContactSubmission = useCallback(
    (contactId: string) => {
      setContactSubmissions((prev) =>
        prev.filter((msg) => msg.id !== contactId)
      );

      showToast('Removed contact submission.', 'info');
    },
    [showToast]
  );

  // PRODUCT CRUD FUNCTIONS

  const addProduct = useCallback(
    async (
      productData: Omit<Product, 'id' | 'updatedAt'>
    ): Promise<{
      ok: boolean;
      product?: Product;
      error?: string;
    }> => {
      if (!productsLoadedFromServer) {
        return {
          ok: false,
          error:
            'Products are still loading. Please wait a moment and try again.',
        };
      }

      const syncedImages = syncProductImageFields(
        getProductImages(productData)
      );

      const newProduct: Product = {
        ...productData,
        image: syncedImages.image,
        additionalImages: syncedImages.additionalImages,
        images: syncedImages.images,
        isDemo: productData.isDemo ?? false,
        id: generateId('PROD').toLowerCase(),
        updatedAt: new Date().toISOString(),
      };

      const res = await adminApiFetch<ProductResponse>(
        '/api/admin/products',
        {
          method: 'POST',
          body: newProduct,
        }
      );

      if (!res.ok || !res.data?.product) {
        const error =
          res.error || 'Failed to add product to MongoDB.';

        showToast(error, 'error');

        return { ok: false, error };
      }

      const savedProduct = normalizeStoredProduct(
        res.data.product
      );

      setProducts((prev) => [
        savedProduct,
        ...prev.filter((p) => p.id !== savedProduct.id),
      ]);

      showToast(
        `Added "${savedProduct.name}" to the catalog and MongoDB.`,
        'success'
      );

      return {
        ok: true,
        product: savedProduct,
      };
    },
    [productsLoadedFromServer, showToast]
  );

  const updateProduct = useCallback(
    async (
      id: string,
      updates: Omit<Product, 'id' | 'updatedAt'>
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!productsLoadedFromServer) {
        return {
          ok: false,
          error:
            'Products are still loading. Please wait and try again.',
        };
      }

      const syncedImages = syncProductImageFields(
        getProductImages(updates)
      );

      const normalizedUpdate: Product = {
        ...updates,
        image: syncedImages.image,
        additionalImages: syncedImages.additionalImages,
        images: syncedImages.images,
        isDemo: updates.isDemo ?? false,
        id,
        updatedAt: new Date().toISOString(),
      };

      const res = await adminApiFetch<ProductResponse>(
        `/api/admin/products/${encodeURIComponent(id)}`,
        {
          method: 'PUT',
          body: normalizedUpdate,
        }
      );

      if (!res.ok || !res.data?.product) {
        const error =
          res.error || 'Failed to update product in MongoDB.';

        showToast(error, 'error');

        return { ok: false, error };
      }

      const savedProduct = normalizeStoredProduct(
        res.data.product
      );

      setProducts((prev) =>
        prev.map((p) =>
          p.id === id ? savedProduct : p
        )
      );

      setCart((prev) => {
        const nextProducts = products.map((p) =>
          p.id === id ? savedProduct : p
        );

        const reval = revalidateCartAgainstProducts(
          prev,
          nextProducts
        );

        return reval.changed ? reval.nextCart : prev;
      });

      showToast(
        `Updated "${savedProduct.name}" in MongoDB.`,
        'success'
      );

      return { ok: true };
    },
    [products, productsLoadedFromServer, showToast]
  );

  const deleteProduct = useCallback(
    async (
      id: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!productsLoadedFromServer) {
        return {
          ok: false,
          error:
            'Products are still loading. Please wait and try again.',
        };
      }

      const target = products.find((p) => p.id === id);

      const res = await adminApiFetch<{
        ok: boolean;
        message?: string;
      }>(
        `/api/admin/products/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
        }
      );

      if (!res.ok) {
        const error =
          res.error || 'Failed to delete product from MongoDB.';

        showToast(error, 'error');

        return { ok: false, error };
      }

      setProducts((prev) =>
        prev.filter((p) => p.id !== id)
      );

      setCart((prev) =>
        prev.filter((item) => item.productId !== id)
      );

      if (target) {
        showToast(
          `Deleted "${target.name}" from MongoDB.`,
          'success'
        );
      } else {
        showToast('Product deleted from MongoDB.', 'success');
      }

      return { ok: true };
    },
    [products, productsLoadedFromServer, showToast]
  );

  const resetDemoCatalog = useCallback(() => {
    setProducts(SEED_PRODUCTS.map(normalizeStoredProduct));
    showToast(
      'Restored the local sample catalog. This does not change MongoDB.',
      'info'
    );
  }, [showToast]);

  // CATEGORY FUNCTIONS

  const addCategory = useCallback(
    async (
      input: { name: string; description: string }
    ): Promise<{
      ok: boolean;
      category?: CategoryItem;
      error?: string;
    }> => {
      if (!categoriesLoadedFromServer) {
        return {
          ok: false,
          error: 'Categories are still loading. Please try again.',
        };
      }

      const trimmedName = input.name.trim();

      if (trimmedName.length < 2) {
        return {
          ok: false,
          error: 'Category name must be at least 2 characters.',
        };
      }

      const duplicate = categories.some(
        (c) =>
          c.name.trim().toLowerCase() ===
          trimmedName.toLowerCase()
      );

      if (duplicate) {
        return {
          ok: false,
          error: `Category "${trimmedName}" already exists.`,
        };
      }

      const created: CategoryItem = {
        id: generateId('CAT').toLowerCase(),
        name: trimmedName,
        description: input.description.trim(),
        updatedAt: new Date().toISOString(),
      };

      const res = await adminApiFetch<CategoryResponse>(
        '/api/admin/categories',
        {
          method: 'POST',
          body: created,
        }
      );

      if (!res.ok || !res.data?.category) {
        const error =
          res.error || 'Failed to add category to MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const savedCategory = res.data.category;

      setCategories((prev) => [
        ...prev.filter((c) => c.id !== savedCategory.id),
        savedCategory,
      ]);

      showToast(
        `Added category "${savedCategory.name}" to MongoDB.`,
        'success'
      );

      return {
        ok: true,
        category: savedCategory,
      };
    },
    [categories, categoriesLoadedFromServer, showToast]
  );

  const updateCategory = useCallback(
    async (
      id: string,
      input: { name: string; description: string }
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!categoriesLoadedFromServer) {
        return {
          ok: false,
          error: 'Categories are still loading. Please try again.',
        };
      }

      const existing = categories.find((c) => c.id === id);

      if (!existing) {
        return {
          ok: false,
          error: 'Category not found.',
        };
      }

      const trimmedName = input.name.trim();

      if (trimmedName.length < 2) {
        return {
          ok: false,
          error: 'Category name must be at least 2 characters.',
        };
      }

      const duplicate = categories.some(
        (c) =>
          c.id !== id &&
          c.name.trim().toLowerCase() ===
            trimmedName.toLowerCase()
      );

      if (duplicate) {
        return {
          ok: false,
          error: `Another category named "${trimmedName}" already exists.`,
        };
      }

      const res = await adminApiFetch<CategoryResponse>(
        `/api/admin/categories/${encodeURIComponent(id)}`,
        {
          method: 'PUT',
          body: {
            name: trimmedName,
            description: input.description.trim(),
          },
        }
      );

      if (!res.ok || !res.data?.category) {
        const error =
          res.error || 'Failed to update category in MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const savedCategory = res.data.category;

      setCategories((prev) =>
        prev.map((c) =>
          c.id === id ? savedCategory : c
        )
      );

      if (existing.name !== savedCategory.name) {
        const oldNormalized = normalizeCategoryForDisplay(
          existing.name
        ).toLowerCase();

        setProducts((prev) =>
          prev.map((p) =>
            normalizeCategoryForDisplay(p.category).toLowerCase() ===
            oldNormalized
              ? {
                  ...p,
                  category: savedCategory.name,
                  updatedAt: new Date().toISOString(),
                }
              : p
          )
        );
      }

      showToast(
        `Updated category "${savedCategory.name}" in MongoDB.`,
        'success'
      );

      return { ok: true };
    },
    [categories, categoriesLoadedFromServer, showToast]
  );

  const deleteCategory = useCallback(
    async (
      id: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!categoriesLoadedFromServer) {
        return {
          ok: false,
          error: 'Categories are still loading. Please try again.',
        };
      }

      const target = categories.find((c) => c.id === id);

      if (!target) {
        return {
          ok: false,
          error: 'Category not found.',
        };
      }

      const usageCount = countProductsInCategory(
        products,
        target.name
      );

      if (usageCount > 0) {
        return {
          ok: false,
          error: `Cannot delete "${target.name}" because ${usageCount} product(s) are currently assigned to it. Reassign or remove those products first.`,
        };
      }

      const res = await adminApiFetch<{
        ok: boolean;
        message?: string;
      }>(
        `/api/admin/categories/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
        }
      );

      if (!res.ok) {
        const error =
          res.error || 'Failed to delete category from MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      setCategories((prev) =>
        prev.filter((c) => c.id !== id)
      );

      showToast(
        `Deleted category "${target.name}" from MongoDB.`,
        'info'
      );

      return { ok: true };
    },
    [
      categories,
      categoriesLoadedFromServer,
      products,
      showToast,
    ]
  );

  // BUSINESS INFORMATION FUNCTIONS - still using local storage.

  const updateBusinessInfo = useCallback(
    (next: EditableBusinessInfo) => {
      const updated: EditableBusinessInfo = {
        ...next,
        updatedAt: new Date().toISOString(),
      };

      const check = safeWriteStorage(
        STORAGE_KEYS.BUSINESS_INFO,
        updated
      );

      if (!check.ok) {
        return {
          ok: false,
          error:
            check.error || 'Failed to save business information.',
        };
      }

      setBusinessInfo(updated);

      showToast('Business information updated.', 'success');

      return { ok: true };
    },
    [showToast]
  );

  const resetBusinessInfoToDefaults = useCallback(() => {
    setBusinessInfo(DEFAULT_EDITABLE_BUSINESS_INFO);
    showToast(
      'Restored official BRAHMA TECHNO business details.',
      'info'
    );
  }, [showToast]);

  // HERO BANNER FUNCTIONS - these now communicate with MongoDB.

  const addHeroBanner = useCallback(
    async (
      bannerData: Omit<HeroBanner, 'id' | 'order' | 'updatedAt'>
    ): Promise<{
      ok: boolean;
      banner?: HeroBanner;
      error?: string;
    }> => {
      if (!heroBannersLoadedFromServer) {
        return {
          ok: false,
          error: 'Hero banners are still loading. Please try again.',
        };
      }

      const res = await adminApiFetch<HeroBannerResponse>(
        '/api/admin/hero-banners',
        {
          method: 'POST',
          body: bannerData,
        }
      );

      if (!res.ok || !res.data?.banner) {
        const error =
          res.error || 'Failed to add hero banner to MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const refreshed = await refreshHeroBannersFromServer();

      if (!refreshed.ok) {
        const error =
          refreshed.error ||
          'Banner was created, but the banner list could not be refreshed.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      showToast(
        `Added hero banner "${res.data.banner.heading}" to MongoDB.`,
        'success'
      );

      return {
        ok: true,
        banner: res.data.banner,
      };
    },
    [
      heroBannersLoadedFromServer,
      refreshHeroBannersFromServer,
      showToast,
    ]
  );

  const updateHeroBanner = useCallback(
    async (
      id: string,
      updates: Partial<Omit<HeroBanner, 'id' | 'updatedAt'>>
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!heroBannersLoadedFromServer) {
        return {
          ok: false,
          error: 'Hero banners are still loading. Please try again.',
        };
      }

      const res = await adminApiFetch<HeroBannerResponse>(
        `/api/admin/hero-banners/${encodeURIComponent(id)}`,
        {
          method: 'PUT',
          body: updates,
        }
      );

      if (!res.ok) {
        const error =
          res.error || 'Failed to update hero banner in MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const refreshed = await refreshHeroBannersFromServer();

      if (!refreshed.ok) {
        const error =
          refreshed.error ||
          'Banner was updated, but the banner list could not be refreshed.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      showToast('Hero banner updated in MongoDB.', 'success');

      return { ok: true };
    },
    [
      heroBannersLoadedFromServer,
      refreshHeroBannersFromServer,
      showToast,
    ]
  );

  const deleteHeroBanner = useCallback(
    async (
      id: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!heroBannersLoadedFromServer) {
        return {
          ok: false,
          error: 'Hero banners are still loading. Please try again.',
        };
      }

      const res = await adminApiFetch<{
        ok: boolean;
        error?: string;
      }>(
        `/api/admin/hero-banners/${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
        }
      );

      if (!res.ok) {
        const error =
          res.error || 'Failed to delete hero banner from MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const refreshed = await refreshHeroBannersFromServer();

      if (!refreshed.ok) {
        const error =
          refreshed.error ||
          'Banner was deleted, but the banner list could not be refreshed.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      showToast('Hero banner deleted from MongoDB.', 'info');

      return { ok: true };
    },
    [
      heroBannersLoadedFromServer,
      refreshHeroBannersFromServer,
      showToast,
    ]
  );

  const reorderHeroBanners = useCallback(
    async (
      fromIndex: number,
      toIndex: number
    ): Promise<{ ok: boolean; error?: string }> => {
      if (!heroBannersLoadedFromServer) {
        return {
          ok: false,
          error: 'Hero banners are still loading. Please try again.',
        };
      }

      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= heroBanners.length ||
        toIndex >= heroBanners.length
      ) {
        return {
          ok: false,
          error: 'Invalid banner position.',
        };
      }

      const reordered = moveItemInArray(
        heroBanners,
        fromIndex,
        toIndex
      );

      const res = await adminApiFetch<HeroBannersResponse>(
        '/api/admin/hero-banners/reorder',
        {
          method: 'PUT',
          body: {
            ids: reordered.map((banner) => banner.id),
          },
        }
      );

      if (!res.ok) {
        const error =
          res.error || 'Failed to reorder hero banners in MongoDB.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const refreshed = await refreshHeroBannersFromServer();

      if (!refreshed.ok) {
        const error =
          refreshed.error ||
          'Banners were reordered, but the list could not be refreshed.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      showToast('Hero banner order updated.', 'success');

      return { ok: true };
    },
    [
      heroBanners,
      heroBannersLoadedFromServer,
      refreshHeroBannersFromServer,
      showToast,
    ]
  );

  const resetHeroBanners = useCallback(
    async (): Promise<{ ok: boolean; error?: string }> => {
      if (!heroBannersLoadedFromServer) {
        return {
          ok: false,
          error: 'Hero banners are still loading. Please try again.',
        };
      }

      const res = await adminApiFetch<HeroBannersResponse>(
        '/api/admin/hero-banners/replace',
        {
          method: 'POST',
          body: {
            banners: SEED_HERO_BANNERS,
          },
        }
      );

      if (!res.ok) {
        const error =
          res.error || 'Failed to restore default hero banners.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      const refreshed = await refreshHeroBannersFromServer();

      if (!refreshed.ok) {
        const error =
          refreshed.error ||
          'Default banners were restored, but the list could not be refreshed.';

        showToast(error, 'error');
        return { ok: false, error };
      }

      showToast(
        'Default hero banners restored in MongoDB.',
        'info'
      );

      return { ok: true };
    },
    [
      heroBannersLoadedFromServer,
      refreshHeroBannersFromServer,
      showToast,
    ]
  );

  // CONTACT FORM - still using local storage for now.

  const submitContactForm = useCallback(
    (
      data: Omit<ContactSubmission, 'id' | 'createdAt'>
    ): ContactSubmission => {
      const entry: ContactSubmission = {
        ...data,
        id: generateId('MSG'),
        createdAt: new Date().toISOString(),
      };

      setContactSubmissions((prev) => [entry, ...prev]);

      return entry;
    },
    []
  );

  // ADMIN AUTHENTICATION FUNCTIONS

  const setupInitialAdmin = useCallback(
    async (input: {
      name: string;
      email: string;
      password: string;
      rememberMe: boolean;
    }) => {
      const res = await adminApiFetch<{
        ok: boolean;
        user: AdminUser;
        authMode: 'env' | 'account';
        session: AdminSessionMeta;
      }>('/api/admin/auth/setup', {
        method: 'POST',
        body: input,
      });

      if (!res.ok || !res.data?.user) {
        return {
          ok: false,
          error:
            res.error ?? 'Failed to initialize admin account.',
        };
      }

      setAdminSetupRequired(false);
      setAdminAuthMode(res.data.authMode ?? 'account');
      setAdminUser(res.data.user);
      setAdminSession(res.data.session);
      setAdminAuthStatus('authenticated');

      showToast(
        'Admin account created and signed in.',
        'success'
      );

      return { ok: true };
    },
    [showToast]
  );

  const loginAdmin = useCallback(
    async (input: {
      email: string;
      password: string;
      rememberMe: boolean;
    }) => {
      const res = await adminApiFetch<{
        ok: boolean;
        user: AdminUser;
        authMode: 'env' | 'account';
        session: AdminSessionMeta;
      }>('/api/admin/auth/login', {
        method: 'POST',
        body: input,
      });

      if (!res.ok || !res.data?.user) {
        return {
          ok: false,
          error: res.error ?? 'Invalid email or password.',
        };
      }

      setAdminSetupRequired(false);
      setAdminAuthMode(res.data.authMode ?? 'account');
      setAdminUser(res.data.user);
      setAdminSession(res.data.session);
      setAdminAuthStatus('authenticated');

      return { ok: true };
    },
    []
  );

  const logoutAdmin = useCallback(async () => {
    await adminApiFetch('/api/admin/auth/logout', {
      method: 'POST',
    });

    setAdminUser(null);
    setAdminSession(null);
    setAdminAuthStatus('unauthenticated');

    showToast('Signed out of Admin Panel.', 'info');
  }, [showToast]);

  const changeAdminPassword = useCallback(
    async (input: {
      currentPassword: string;
      newPassword: string;
    }) => {
      const res = await adminApiFetch<{
        ok: boolean;
        session: AdminSessionMeta;
      }>('/api/admin/auth/change-password', {
        method: 'POST',
        body: input,
      });

      if (!res.ok) {
        if (res.status === 401) {
          setAdminUser(null);
          setAdminSession(null);
          setAdminAuthStatus('unauthenticated');
        }

        return {
          ok: false,
          error: res.error ?? 'Unable to update password.',
        };
      }

      if (res.data?.session) {
        setAdminSession(res.data.session);
      }

      showToast(
        'Admin password updated securely.',
        'success'
      );

      return { ok: true };
    },
    [showToast]
  );

  const updateAdminProfile = useCallback(
    async (input: {
      name: string;
      email: string;
      sessionHours: number;
    }) => {
      const res = await adminApiFetch<{
        ok: boolean;
        user: AdminUser;
        session: AdminSessionMeta;
      }>('/api/admin/auth/profile', {
        method: 'PATCH',
        body: input,
      });

      if (!res.ok || !res.data) {
        if (res.status === 401) {
          setAdminUser(null);
          setAdminSession(null);
          setAdminAuthStatus('unauthenticated');
        }

        return {
          ok: false,
          error: res.error ?? 'Unable to update profile.',
        };
      }

      setAdminUser(res.data.user);
      setAdminSession(res.data.session);

      showToast(
        'Admin profile and session settings saved.',
        'success'
      );

      return { ok: true };
    },
    [showToast]
  );

  const revokeAllAdminSessions = useCallback(async () => {
    const res = await adminApiFetch(
      '/api/admin/auth/revoke-sessions',
      { method: 'POST' }
    );

    if (!res.ok) {
      if (res.status === 401) {
        setAdminUser(null);
        setAdminSession(null);
        setAdminAuthStatus('unauthenticated');
      }

      return {
        ok: false,
        error: res.error ?? 'Unable to revoke sessions.',
      };
    }

    setAdminUser(null);
    setAdminSession(null);
    setAdminAuthStatus('unauthenticated');

    showToast(
      'All active sessions revoked. Please sign in again.',
      'info'
    );

    return { ok: true };
  }, [showToast]);

  // DERIVED VALUES

  const cartCount = useMemo(() => {
    const validIds = new Set(products.map((p) => p.id));

    return cart.reduce(
      (sum, item) =>
        validIds.has(item.productId)
          ? sum + item.quantity
          : sum,
      0
    );
  }, [cart, products]);

  const value: StoreContextValue = {
    products,
    categories,
    heroBanners,
    cart,
    enquiries,
    contactSubmissions,
    businessInfo,
    adminAuthStatus,
    adminSetupRequired,
    adminAuthMode,
    adminDefaultEmailHint,
    adminUser,
    adminSession,
    storageError,
    toast,
    cartCount,
    clearToast,
    showToast,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    createEnquiry,
    updateEnquiryStatus,
    updateEnquiryDetails,
    deleteEnquiry,
    deleteContactSubmission,
    addProduct,
    updateProduct,
    deleteProduct,
    resetDemoCatalog,
    addCategory,
    updateCategory,
    deleteCategory,
    updateBusinessInfo,
    resetBusinessInfoToDefaults,
    addHeroBanner,
    updateHeroBanner,
    deleteHeroBanner,
    reorderHeroBanners,
    resetHeroBanners,
    submitContactForm,
    refreshAdminSession,
    setupInitialAdmin,
    loginAdmin,
    logoutAdmin,
    changeAdminPassword,
    updateAdminProfile,
    revokeAllAdminSessions,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);

  if (!ctx) {
    throw new Error(
      'useStore must be used inside a StoreProvider'
    );
  }

  return ctx;
}
