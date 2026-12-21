import dns from 'node:dns';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import mongoose from 'mongoose';
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieHeader,
  buildClearAdminCookieHeader,
  hashPasswordWithSalt,
  isValidEmailFormat,
  normalizeEmailInput,
  parseCookieHeader,
  readStoredAdminAccount,
  signSessionToken,
  timingSafeStringEqual,
  verifyPasswordWithSalt,
  verifySessionToken,
  writeStoredAdminAccount,
  type SessionTokenPayload,
  type StoredAdminAccount,
} from './server/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SESSION_SECRET =
  process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const DEFAULT_ADMIN_EMAIL = 'Brahmatechno.co@gmail.com';
const DEFAULT_SESSION_HOURS = 8;

interface RateLimitEntry {
  failures: number;
  resetAt: number;
}

const loginAttempts = new Map<string, RateLimitEntry>();
const RATE_LIMIT_MAX = 8;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
// --- MongoDB Product Model ---
const productSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    strict: false,
    versionKey: false,
    collection: 'products',
  }
);

const ProductModel =
  mongoose.models.Product ||
  mongoose.model('Product', productSchema);
// --- MongoDB Category Model ---
const categorySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    strict: false,
    versionKey: false,
    collection: 'categories',
  }
);

const CategoryModel =
  mongoose.models.Category ||
  mongoose.model('Category', categorySchema);
  // --- MongoDB Hero Banner Model ---
const heroBannerSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    strict: false,
    versionKey: false,
    collection: 'hero_banners',
  }
);

const HeroBannerModel =
  mongoose.models.HeroBanner ||
  mongoose.model('HeroBanner', heroBannerSchema);
  // --- MongoDB Enquiry Model ---
const enquirySchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
    },
  },
  {
    strict: false,
    versionKey: false,
    collection: 'enquiries',
  }
);

const EnquiryModel =
  mongoose.models.Enquiry ||
  mongoose.model('Enquiry', enquirySchema);
let envTokenVersion = 1;

let envProfileOverrides: {
  name?: string;
  email?: string;
  sessionHours?: number;
} = {};

function getEnvCredentials() {
  const password = process.env.ADMIN_PASSWORD?.trim() ?? '';
  const email = process.env.ADMIN_EMAIL?.trim() || DEFAULT_ADMIN_EMAIL;

  return {
    configured: password.length > 0,
    email,
    password,
  };
}

function getEffectiveAuthContext(): {
  setupRequired: boolean;
  authMode: 'env' | 'account';
  name: string;
  email: string;
  tokenVersion: number;
  sessionHours: number;
  storedAccount: StoredAdminAccount | null;
} {
  const envCreds = getEnvCredentials();
  const stored = readStoredAdminAccount();

  if (envCreds.configured) {
    return {
      setupRequired: false,
      authMode: 'env',
      name: envProfileOverrides.name || stored?.name || 'BRAHMA TECHNO Admin',
      email: envProfileOverrides.email || envCreds.email,
      tokenVersion: envTokenVersion,
      sessionHours:
        envProfileOverrides.sessionHours ||
        stored?.sessionHours ||
        DEFAULT_SESSION_HOURS,
      storedAccount: stored,
    };
  }

  if (stored && stored.passwordHash && stored.passwordSalt) {
    return {
      setupRequired: false,
      authMode: 'account',
      name: stored.name || 'BRAHMA TECHNO Admin',
      email: stored.email,
      tokenVersion: stored.tokenVersion || 1,
      sessionHours: stored.sessionHours || DEFAULT_SESSION_HOURS,
      storedAccount: stored,
    };
  }

  return {
    setupRequired: true,
    authMode: 'account',
    name: 'BRAHMA TECHNO Admin',
    email: DEFAULT_ADMIN_EMAIL,
    tokenVersion: 1,
    sessionHours: DEFAULT_SESSION_HOURS,
    storedAccount: null,
  };
}

function isOriginSafe(req: Request): boolean {
  const requestedWith = req.headers['x-requested-with'];

  if (requestedWith === 'XMLHttpRequest') {
    return true;
  }

  const hostHeader = (
    req.headers['x-forwarded-host'] ||
    req.headers.host ||
    ''
  )
    .toString()
    .split(',')[0]
    .trim();

  const origin = req.headers.origin;

  if (origin && hostHeader) {
    try {
      const originUrl = new URL(origin);
      return originUrl.host === hostHeader;
    } catch {
      return false;
    }
  }

  return false;
}

function getClientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];

  const ip =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.ip || 'unknown';

  return ip;
}

function checkRateLimit(
  key: string
): { allowed: boolean; retryMinutes: number } {
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (!entry || entry.resetAt <= now) {
    return { allowed: true, retryMinutes: 0 };
  }

  if (entry.failures >= RATE_LIMIT_MAX) {
    const mins = Math.max(
      1,
      Math.ceil((entry.resetAt - now) / 60000)
    );

    return { allowed: false, retryMinutes: mins };
  }

  return { allowed: true, retryMinutes: 0 };
}

function recordFailure(key: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(key);

  if (!entry || entry.resetAt <= now) {
    loginAttempts.set(key, {
      failures: 1,
      resetAt: now + RATE_LIMIT_WINDOW_MS,
    });
  } else {
    entry.failures += 1;
  }
}

function clearFailures(key: string): void {
  loginAttempts.delete(key);
}

function issueSessionCookie(
  res: Response,
  ctx: ReturnType<typeof getEffectiveAuthContext>,
  rememberMe: boolean
): SessionTokenPayload {
  const now = Date.now();
  const ttlHours = rememberMe ? 24 * 7 : ctx.sessionHours;

  const payload: SessionTokenPayload = {
    email: ctx.email,
    name: ctx.name,
    role: 'admin',
    tokenVersion: ctx.tokenVersion,
    rememberMe,
    authMode: ctx.authMode,
    iat: now,
    exp: now + ttlHours * 60 * 60 * 1000,
  };

  const token = signSessionToken(payload, SESSION_SECRET);

  res.setHeader(
    'Set-Cookie',
    buildAdminCookieHeader(token, rememberMe)
  );

  return payload;
}

function getAuthenticatedSession(
  req: Request
): SessionTokenPayload | null {
  const ctx = getEffectiveAuthContext();

  if (ctx.setupRequired) return null;

  const cookies = parseCookieHeader(req.headers.cookie);
  const rawToken = cookies[ADMIN_SESSION_COOKIE];

  return verifySessionToken(
    rawToken,
    SESSION_SECRET,
    ctx.tokenVersion
  );
}

function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const session = getAuthenticatedSession(req);

  if (!session) {
    res.status(401).json({
      ok: false,
      error: 'Authentication required. Please sign in again.',
    });
    return;
  }

  const method = req.method.toUpperCase();

  if (
    method !== 'GET' &&
    method !== 'HEAD' &&
    method !== 'OPTIONS' &&
    !isOriginSafe(req)
  ) {
    res.status(403).json({
      ok: false,
      error: 'Cross-origin request blocked.',
    });
    return;
  }

  (req as Request & { adminSession?: SessionTokenPayload }).adminSession =
    session;

  next();
}

async function startServer() {
// --- MongoDB Atlas Connection ---
const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  throw new Error(
    'MONGO_URI is missing from your .env file.'
  );
}

// Configure DNS BEFORE connecting to MongoDB
dns.setServers(['8.8.8.8', '8.8.4.4']);

await mongoose.connect(mongoUri);

console.log('MongoDB Atlas connected successfully!');

  // --- Express Server ---
  const app = express();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '10mb' }));

  // --- Admin Auth & Security API ---
  app.use('/api/admin', (_req, res, next) => {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, private'
    );

    res.setHeader('Pragma', 'no-cache');

    next();
  });

  app.get('/api/admin/auth/session', (req, res) => {
    const ctx = getEffectiveAuthContext();
    const session = getAuthenticatedSession(req);

    if (!session) {
      res.json({
        authenticated: false,
        setupRequired: ctx.setupRequired,
        authMode: ctx.authMode,
        defaultEmailHint: ctx.setupRequired
          ? DEFAULT_ADMIN_EMAIL
          : undefined,
        user: null,
        session: null,
      });

      return;
    }

    res.json({
      authenticated: true,
      setupRequired: false,
      authMode: ctx.authMode,

      user: {
        name: ctx.name,
        email: ctx.email,
        role: 'admin',
      },

      session: {
        expiresAt: new Date(session.exp).toISOString(),
        issuedAt: new Date(session.iat).toISOString(),
        rememberMe: session.rememberMe,
        sessionHours: ctx.sessionHours,
        tokenVersion: ctx.tokenVersion,
      },
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    if (!isOriginSafe(req)) {
      res.status(403).json({
        ok: false,
        error: 'Cross-origin request blocked.',
      });

      return;
    }

    const ctx = getEffectiveAuthContext();

    if (!ctx.setupRequired) {
      res.status(409).json({
        ok: false,
        error:
          'Admin credentials are already configured. Please sign in instead.',
      });

      return;
    }

    const name = String(req.body?.name ?? '').trim();
    const email = String(req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');
    const rememberMe = Boolean(req.body?.rememberMe);

    if (name.length < 2) {
      res.status(400).json({
        ok: false,
        error: 'Admin name must be at least 2 characters.',
      });

      return;
    }

    if (!isValidEmailFormat(email)) {
      res.status(400).json({
        ok: false,
        error: 'Enter a valid admin email address.',
      });

      return;
    }

    if (password.length < 8) {
      res.status(400).json({
        ok: false,
        error: 'Password must be at least 8 characters long.',
      });

      return;
    }

    const { salt, hash } = hashPasswordWithSalt(password);
    const nowIso = new Date().toISOString();

    const account: StoredAdminAccount = {
      name,
      email,
      passwordSalt: salt,
      passwordHash: hash,
      tokenVersion: 1,
      sessionHours: DEFAULT_SESSION_HOURS,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    writeStoredAdminAccount(account);

    const updatedCtx = getEffectiveAuthContext();
    const session = issueSessionCookie(
      res,
      updatedCtx,
      rememberMe
    );

    res.status(201).json({
      ok: true,

      user: {
        name: updatedCtx.name,
        email: updatedCtx.email,
        role: 'admin',
      },

      authMode: updatedCtx.authMode,

      session: {
        expiresAt: new Date(session.exp).toISOString(),
        issuedAt: new Date(session.iat).toISOString(),
        rememberMe: session.rememberMe,
        sessionHours: updatedCtx.sessionHours,
        tokenVersion: updatedCtx.tokenVersion,
      },
    });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    if (!isOriginSafe(req)) {
      res.status(403).json({
        ok: false,
        error: 'Cross-origin request blocked.',
      });

      return;
    }

    const clientKey = getClientKey(req);
    const limit = checkRateLimit(clientKey);

    if (!limit.allowed) {
      res.status(429).json({
        ok: false,
        error: `Too many failed login attempts. Try again in ${limit.retryMinutes} minute(s).`,
      });

      return;
    }

    const ctx = getEffectiveAuthContext();

    if (ctx.setupRequired) {
      res.status(400).json({
        ok: false,
        error:
          'Initial admin setup is required before logging in.',
      });

      return;
    }

    const email = String(req.body?.email ?? '').trim();
    const password = String(req.body?.password ?? '');
    const rememberMe = Boolean(req.body?.rememberMe);

    if (!email || !password) {
      res.status(400).json({
        ok: false,
        error: 'Enter both your admin email and password.',
      });

      return;
    }

    let valid = false;

    if (ctx.authMode === 'env') {
      const envCreds = getEnvCredentials();

      const emailMatches =
        normalizeEmailInput(email) ===
        normalizeEmailInput(ctx.email);

      const passMatches = timingSafeStringEqual(
        password,
        envCreds.password
      );

      valid = emailMatches && passMatches;
    } else if (ctx.storedAccount) {
      const emailMatches =
        normalizeEmailInput(email) ===
        normalizeEmailInput(ctx.storedAccount.email);

      const passMatches = verifyPasswordWithSalt(
        password,
        ctx.storedAccount.passwordSalt,
        ctx.storedAccount.passwordHash
      );

      valid = emailMatches && passMatches;
    }

    if (!valid) {
      recordFailure(clientKey);

      res.status(401).json({
        ok: false,
        error: 'Invalid admin email or password.',
      });

      return;
    }

    clearFailures(clientKey);

    const session = issueSessionCookie(
      res,
      ctx,
      rememberMe
    );

    res.json({
      ok: true,

      user: {
        name: ctx.name,
        email: ctx.email,
        role: 'admin',
      },

      authMode: ctx.authMode,

      session: {
        expiresAt: new Date(session.exp).toISOString(),
        issuedAt: new Date(session.iat).toISOString(),
        rememberMe: session.rememberMe,
        sessionHours: ctx.sessionHours,
        tokenVersion: ctx.tokenVersion,
      },
    });
  });

  app.post('/api/admin/auth/logout', (req, res) => {
    if (!isOriginSafe(req)) {
      res.status(403).json({
        ok: false,
        error: 'Cross-origin request blocked.',
      });

      return;
    }

    res.setHeader(
      'Set-Cookie',
      buildClearAdminCookieHeader()
    );

    res.json({ ok: true });
  });

  // Every /api/admin route below requires an authenticated admin session.
  app.use('/api/admin', requireAdminAuth);

// --- Hero Banner APIs ---

// Get all hero banners (public website)
app.get('/api/hero-banners', async (_req, res) => {
  try {
    const banners = await HeroBannerModel.find({})
      .sort({ order: 1 })
      .lean();

    res.json({
      ok: true,
      banners,
    });
  } catch (error) {
    console.error('Fetch hero banners error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to fetch hero banners.',
    });
  }
});

// Create a hero banner (admin only)
app.post('/api/admin/hero-banners', async (req, res) => {
  try {
    const input = req.body ?? {};

    if (
      typeof input.imageUrl !== 'string' ||
      !input.imageUrl.trim() ||
      typeof input.heading !== 'string' ||
      input.heading.trim().length < 3 ||
      typeof input.description !== 'string' ||
      input.description.trim().length < 6
    ) {
      res.status(400).json({
        ok: false,
        error: 'Valid banner image, heading and description are required.',
      });
      return;
    }

    const highestOrder = await HeroBannerModel.findOne({})
      .sort({ order: -1 })
      .lean();

    const banner = {
      id: `bnr-${crypto.randomUUID()}`,
      imageUrl: input.imageUrl.trim(),
      eyebrow: input.eyebrow || undefined,
      heading: input.heading.trim(),
      description: input.description.trim(),
      primaryButtonText: input.primaryButtonText || 'Shop Now',
      primaryButtonLink: input.primaryButtonLink || '/products',
      secondaryButtonText: input.secondaryButtonText || undefined,
      secondaryButtonLink: input.secondaryButtonLink || undefined,
      order: highestOrder ? Number(highestOrder.order ?? 0) + 1 : 0,
      updatedAt: new Date().toISOString(),
    };

    const created = await HeroBannerModel.create(banner);

    res.status(201).json({
      ok: true,
      banner: created,
    });
  } catch (error) {
    console.error('Create hero banner error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to create hero banner.',
    });
  }
});

// Reorder hero banners (admin only)
// Keep this route before /:id.
app.put('/api/admin/hero-banners/reorder', async (req, res) => {
  try {
    const ids = req.body?.ids;

    if (
      !Array.isArray(ids) ||
      !ids.every((id: unknown) => typeof id === 'string') ||
      new Set(ids).size !== ids.length
    ) {
      res.status(400).json({
        ok: false,
        error: 'A valid list of unique banner IDs is required.',
      });
      return;
    }

    const existing = await HeroBannerModel.find({})
      .select({ id: 1 })
      .lean();

    if (
      existing.length !== ids.length ||
      existing.some((banner) => !ids.includes(banner.id))
    ) {
      res.status(400).json({
        ok: false,
        error: 'Banner list does not match the existing banners.',
      });
      return;
    }

    await HeroBannerModel.bulkWrite(
      ids.map((id: string, index: number) => ({
        updateOne: {
          filter: { id },
          update: {
            $set: {
              order: index,
              updatedAt: new Date().toISOString(),
            },
          },
        },
      }))
    );

    const banners = await HeroBannerModel.find({})
      .sort({ order: 1 })
      .lean();

    res.json({
      ok: true,
      banners,
    });
  } catch (error) {
    console.error('Reorder hero banners error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to reorder hero banners.',
    });
  }
});

// Update a hero banner (admin only)
app.put('/api/admin/hero-banners/:id', async (req, res) => {
  try {
    const id = String(req.params.id ?? '').trim();
    const input = req.body ?? {};

    if (!id) {
      res.status(400).json({
        ok: false,
        error: 'A valid banner ID is required.',
      });
      return;
    }

    const allowedFields = [
      'imageUrl',
      'eyebrow',
      'heading',
      'description',
      'primaryButtonText',
      'primaryButtonLink',
      'secondaryButtonText',
      'secondaryButtonLink',
    ] as const;

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (field in input) {
        updates[field] = input[field];
      }
    }

    if (
      'imageUrl' in updates &&
      (typeof updates.imageUrl !== 'string' || !updates.imageUrl.trim())
    ) {
      res.status(400).json({
        ok: false,
        error: 'A valid banner image is required.',
      });
      return;
    }

    if (
      'heading' in updates &&
      (typeof updates.heading !== 'string' || updates.heading.trim().length < 3)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Banner heading must contain at least 3 characters.',
      });
      return;
    }

    if (
      'description' in updates &&
      (typeof updates.description !== 'string' ||
        updates.description.trim().length < 6)
    ) {
      res.status(400).json({
        ok: false,
        error: 'Banner description must contain at least 6 characters.',
      });
      return;
    }

    updates.updatedAt = new Date().toISOString();

    const banner = await HeroBannerModel.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!banner) {
      res.status(404).json({
        ok: false,
        error: 'Hero banner not found.',
      });
      return;
    }

    res.json({
      ok: true,
      banner,
    });
  } catch (error) {
    console.error('Update hero banner error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to update hero banner.',
    });
  }
});

// Delete a hero banner (admin only)
app.delete('/api/admin/hero-banners/:id', async (req, res) => {
  try {
    const id = String(req.params.id ?? '').trim();

    const count = await HeroBannerModel.countDocuments({});

    if (count <= 1) {
      res.status(400).json({
        ok: false,
        error: 'At least one hero banner must remain.',
      });
      return;
    }

    const deleted = await HeroBannerModel.findOneAndDelete({ id });

    if (!deleted) {
      res.status(404).json({
        ok: false,
        error: 'Hero banner not found.',
      });
      return;
    }

    const remaining = await HeroBannerModel.find({})
      .sort({ order: 1 })
      .lean();

    await HeroBannerModel.bulkWrite(
      remaining.map((banner, index) => ({
        updateOne: {
          filter: { id: banner.id },
          update: {
            $set: { order: index },
          },
        },
      }))
    );

    const banners = await HeroBannerModel.find({})
      .sort({ order: 1 })
      .lean();

    res.json({
      ok: true,
      banners,
    });
  } catch (error) {
    console.error('Delete hero banner error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to delete hero banner.',
    });
  }
});

// Replace all hero banners (admin only; used for restoring defaults)
app.post('/api/admin/hero-banners/replace', async (req, res) => {
  try {
    const banners = req.body?.banners;

    if (
      !Array.isArray(banners) ||
      banners.length === 0 ||
      banners.some(
        (banner: any) =>
          !banner ||
          typeof banner.imageUrl !== 'string' ||
          typeof banner.heading !== 'string' ||
          typeof banner.description !== 'string'
      )
    ) {
      res.status(400).json({
        ok: false,
        error: 'A valid non-empty banner list is required.',
      });
      return;
    }

    const normalized = banners.map((banner: any, index: number) => ({
      ...banner,
      id: `bnr-${crypto.randomUUID()}`,
      order: index,
      updatedAt: new Date().toISOString(),
    }));

    await HeroBannerModel.deleteMany({});
    await HeroBannerModel.insertMany(normalized);

    res.json({
      ok: true,
      banners: normalized,
    });
  } catch (error) {
    console.error('Replace hero banners error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to restore hero banners.',
    });
  }
});

  // --- Product APIs ---

// --- Enquiry APIs ---

// Create enquiry (public website)
app.post('/api/enquiries', async (req, res) => {
  try {
    const input = req.body ?? {};

    const customerName = String(input.customerName ?? '').trim();
    const mobileNumber = String(input.mobileNumber ?? '').trim();
    const customerEmail = String(input.customerEmail ?? '').trim();
    const items = input.items;
    const estimatedTotal = Number(input.estimatedTotal);

    if (
      customerName.length < 2 ||
      mobileNumber.length < 5 ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !Number.isFinite(estimatedTotal) ||
      estimatedTotal < 0
    ) {
      res.status(400).json({
        ok: false,
        error: 'Valid customer details and enquiry items are required.',
      });
      return;
    }

    const now = new Date().toISOString();

    const enquiry = await EnquiryModel.create({
      id: `ENQ-${crypto.randomUUID()}`,
      customerName,
      mobileNumber,
      customerEmail: customerEmail || undefined,
      notes: String(input.notes ?? '').trim() || undefined,
      assignedOwner: String(input.assignedOwner ?? '').trim() || undefined,
      items,
      estimatedTotal,
      status: 'New',
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({
      ok: true,
      enquiry,
    });
  } catch (error) {
    console.error('Create enquiry error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to create enquiry.',
    });
  }
});

// Get all enquiries (admin only)
app.get('/api/admin/enquiries', async (_req, res) => {
  try {
    const enquiries = await EnquiryModel.find({})
      .sort({ createdAt: -1 })
      .lean();

    res.json({
      ok: true,
      enquiries,
    });
  } catch (error) {
    console.error('Fetch enquiries error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to fetch enquiries.',
    });
  }
});

// Update enquiry (admin only)
app.put('/api/admin/enquiries/:id', async (req, res) => {
  try {
    const id = String(req.params.id ?? '').trim();
    const input = req.body ?? {};

    if (!id) {
      res.status(400).json({
        ok: false,
        error: 'A valid enquiry ID is required.',
      });
      return;
    }

    const allowedStatuses = [
      'New',
      'Pending',
      'Contacted',
      'Follow-up Required',
      'Quotation Sent',
      'Converted',
      'Completed',
      'Closed',
    ];

    const updates: Record<string, unknown> = {};

    if ('status' in input) {
      if (!allowedStatuses.includes(input.status)) {
        res.status(400).json({
          ok: false,
          error: 'Invalid enquiry status.',
        });
        return;
      }

      updates.status = input.status;
    }

    for (const field of [
      'internalNotes',
      'assignedOwner',
      'customerEmail',
    ]) {
      if (field in input) {
        updates[field] =
          typeof input[field] === 'string'
            ? input[field].trim()
            : '';
      }
    }

    if (Object.keys(updates).length === 0) {
      res.status(400).json({
        ok: false,
        error: 'No valid enquiry updates provided.',
      });
      return;
    }

    updates.updatedAt = new Date().toISOString();

    const enquiry = await EnquiryModel.findOneAndUpdate(
      { id },
      { $set: updates },
      { new: true, runValidators: true }
    ).lean();

    if (!enquiry) {
      res.status(404).json({
        ok: false,
        error: 'Enquiry not found.',
      });
      return;
    }

    res.json({
      ok: true,
      enquiry,
    });
  } catch (error) {
    console.error('Update enquiry error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to update enquiry.',
    });
  }
});

// Delete enquiry (admin only)
app.delete('/api/admin/enquiries/:id', async (req, res) => {
  try {
    const id = String(req.params.id ?? '').trim();

    if (!id) {
      res.status(400).json({
        ok: false,
        error: 'A valid enquiry ID is required.',
      });
      return;
    }

    const deleted = await EnquiryModel.findOneAndDelete({ id });

    if (!deleted) {
      res.status(404).json({
        ok: false,
        error: 'Enquiry not found.',
      });
      return;
    }

    res.json({
      ok: true,
      message: 'Enquiry deleted successfully.',
    });
  } catch (error) {
    console.error('Delete enquiry error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to delete enquiry.',
    });
  }
});

// Import existing local enquiries into MongoDB (admin only)
app.post('/api/admin/enquiries/import-local', async (req, res) => {
  try {
    const enquiries = req.body?.enquiries;

    if (!Array.isArray(enquiries) || enquiries.length === 0) {
      res.status(400).json({
        ok: false,
        error: 'No enquiries provided.',
      });
      return;
    }

    if (enquiries.length > 1000) {
      res.status(400).json({
        ok: false,
        error: 'Maximum 1000 enquiries allowed per import.',
      });
      return;
    }

    if (
      enquiries.some(
        (enquiry: any) =>
          !enquiry ||
          typeof enquiry.id !== 'string' ||
          !enquiry.id.trim() ||
          typeof enquiry.customerName !== 'string' ||
          !Array.isArray(enquiry.items)
      )
    ) {
      res.status(400).json({
        ok: false,
        error: 'Every enquiry must have a valid ID, customer name and items.',
      });
      return;
    }

    const operations = enquiries.map((enquiry: any) => {
      const { _id, __v, ...safeEnquiry } = enquiry;

      return {
        updateOne: {
          filter: { id: safeEnquiry.id },
          update: {
            $setOnInsert: safeEnquiry,
          },
          upsert: true,
        },
      };
    });

    const result = await EnquiryModel.bulkWrite(operations);

    res.json({
      ok: true,
      message: 'Enquiries imported successfully.',
      received: enquiries.length,
      inserted: result.upsertedCount,
      existing: enquiries.length - result.upsertedCount,
    });
  } catch (error) {
    console.error('Enquiry import error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to import enquiries.',
    });
  }
});


// Get all products (public website)
app.get('/api/products', async (_req, res) => {
  try {
    const products = await ProductModel.find({})
      .sort({ updatedAt: -1 })
      .lean();

    res.json({
      ok: true,
      products,
    });
  } catch (error) {
    console.error('Fetch products error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to fetch products.',
    });
  }
});

// Create a product (admin only)
app.post('/api/admin/products', async (req, res) => {
  try {
    const input = req.body;

    if (
      !input ||
      typeof input.id !== 'string' ||
      !input.id.trim() ||
      typeof input.name !== 'string' ||
      !input.name.trim()
    ) {
      res.status(400).json({
        ok: false,
        error: 'A valid product ID and name are required.',
      });
      return;
    }

    const { _id, __v, ...safeProduct } = input;

    const existing = await ProductModel.findOne({ id: safeProduct.id });

    if (existing) {
      res.status(409).json({
        ok: false,
        error: 'A product with this ID already exists.',
      });
      return;
    }

    const product = await ProductModel.create({
      ...safeProduct,
      updatedAt: new Date().toISOString(),
    });

    const savedProduct = product.toObject();

    res.status(201).json({
      ok: true,
      product: savedProduct,
    });
  } catch (error) {
    console.error('Create product error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to create product.',
    });
  }
});

// Update a product (admin only)
app.put('/api/admin/products/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();
    const input = req.body;

    if (!id || !input || typeof input.name !== 'string' || !input.name.trim()) {
      res.status(400).json({
        ok: false,
        error: 'A valid product ID and name are required.',
      });
      return;
    }

    const { _id, __v, id: ignoredId, ...safeUpdates } = input;

    const updatedProduct = await ProductModel.findOneAndUpdate(
      { id },
      {
        $set: {
          ...safeUpdates,
          updatedAt: new Date().toISOString(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    ).lean();

    if (!updatedProduct) {
      res.status(404).json({
        ok: false,
        error: 'Product not found.',
      });
      return;
    }

    res.json({
      ok: true,
      product: updatedProduct,
    });
  } catch (error) {
    console.error('Update product error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to update product.',
    });
  }
});

// Delete a product (admin only)
app.delete('/api/admin/products/:id', async (req, res) => {
  try {
    const id = String(req.params.id || '').trim();

    if (!id) {
      res.status(400).json({
        ok: false,
        error: 'Product ID is required.',
      });
      return;
    }

    const deletedProduct = await ProductModel.findOneAndDelete({ id });

    if (!deletedProduct) {
      res.status(404).json({
        ok: false,
        error: 'Product not found.',
      });
      return;
    }

    res.json({
      ok: true,
      message: 'Product deleted successfully.',
    });
  } catch (error) {
    console.error('Delete product error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to delete product.',
    });
  }
});


// Import existing browser products into MongoDB
app.post('/api/admin/catalog/import-local', async (req, res) => {
  try {
    const products = req.body?.products;

    if (!Array.isArray(products) || products.length === 0) {
      res.status(400).json({
        ok: false,
        error: 'No products provided.',
      });
      return;
    }

    if (products.length > 500) {
      res.status(400).json({
        ok: false,
        error: 'Maximum 500 products allowed per import.',
      });
      return;
    }

    if (
      products.some(
        (product: any) =>
          !product ||
          typeof product.id !== 'string' ||
          !product.id.trim()
      )
    ) {
      res.status(400).json({
        ok: false,
        error: 'Every product must have a valid ID.',
      });
      return;
    }

    const operations = products.map((product: any) => {
      const { _id, __v, ...safeProduct } = product;

      return {
        updateOne: {
          filter: { id: safeProduct.id },
          update: { $set: safeProduct },
          upsert: true,
        },
      };
    });

    const result = await ProductModel.bulkWrite(operations);

    res.json({
      ok: true,
      message: 'Products imported successfully!',
      received: products.length,
      inserted: result.upsertedCount,
      modified: result.modifiedCount,
    });
  } catch (error) {
    console.error('Product import error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to import products.',
    });
  }
});

  app.post(
    '/api/admin/auth/change-password',
    requireAdminAuth,
    (req, res) => {
      const ctx = getEffectiveAuthContext();

      if (ctx.authMode === 'env') {
        res.status(400).json({
          ok: false,
          error:
            'Password is currently managed by the server ADMIN_PASSWORD environment secret. Update ADMIN_PASSWORD in your environment configuration to change it.',
        });

        return;
      }

      if (!ctx.storedAccount) {
        res.status(404).json({
          ok: false,
          error: 'Admin account record not found.',
        });

        return;
      }

      const currentPassword = String(
        req.body?.currentPassword ?? ''
      );

      const newPassword = String(
        req.body?.newPassword ?? ''
      );

      if (!currentPassword || !newPassword) {
        res.status(400).json({
          ok: false,
          error:
            'Current password and new password are required.',
        });

        return;
      }

      if (newPassword.length < 8) {
        res.status(400).json({
          ok: false,
          error: 'New password must be at least 8 characters long.',
        });

        return;
      }

      if (
        !verifyPasswordWithSalt(
          currentPassword,
          ctx.storedAccount.passwordSalt,
          ctx.storedAccount.passwordHash
        )
      ) {
        res.status(401).json({
          ok: false,
          error: 'Current password is incorrect.',
        });

        return;
      }

      const { salt, hash } = hashPasswordWithSalt(newPassword);

      const updatedAccount: StoredAdminAccount = {
        ...ctx.storedAccount,
        passwordSalt: salt,
        passwordHash: hash,
        tokenVersion:
          (ctx.storedAccount.tokenVersion || 1) + 1,
        updatedAt: new Date().toISOString(),
      };

      writeStoredAdminAccount(updatedAccount);

      const activeSession = (
        req as Request & {
          adminSession?: SessionTokenPayload;
        }
      ).adminSession;

      const nextCtx = getEffectiveAuthContext();

      const session = issueSessionCookie(
        res,
        nextCtx,
        Boolean(activeSession?.rememberMe)
      );

      res.json({
        ok: true,

        session: {
          expiresAt: new Date(session.exp).toISOString(),
          issuedAt: new Date(session.iat).toISOString(),
          rememberMe: session.rememberMe,
          sessionHours: nextCtx.sessionHours,
          tokenVersion: nextCtx.tokenVersion,
        },
      });
    }
  );

  app.patch(
    '/api/admin/auth/profile',
    requireAdminAuth,
    (req, res) => {
      const ctx = getEffectiveAuthContext();

      const name =
        typeof req.body?.name === 'string'
          ? req.body.name.trim()
          : ctx.name;

      const email =
        typeof req.body?.email === 'string'
          ? req.body.email.trim()
          : ctx.email;

      const requestedHours = req.body?.sessionHours;
      const allowedHours = [1, 8, 24, 168];

      const sessionHours =
        typeof requestedHours === 'number' &&
        allowedHours.includes(requestedHours)
          ? requestedHours
          : ctx.sessionHours;

      if (name.length < 2) {
        res.status(400).json({
          ok: false,
          error: 'Admin name must be at least 2 characters.',
        });

        return;
      }

      if (!isValidEmailFormat(email)) {
        res.status(400).json({
          ok: false,
          error: 'Enter a valid email address.',
        });

        return;
      }

      if (ctx.authMode === 'env') {
        envProfileOverrides = {
          name,
          email,
          sessionHours,
        };
      } else if (ctx.storedAccount) {
        const updatedAccount: StoredAdminAccount = {
          ...ctx.storedAccount,
          name,
          email,
          sessionHours,
          updatedAt: new Date().toISOString(),
        };

        writeStoredAdminAccount(updatedAccount);
      }

      const activeSession = (
        req as Request & {
          adminSession?: SessionTokenPayload;
        }
      ).adminSession;

      const nextCtx = getEffectiveAuthContext();

      const session = issueSessionCookie(
        res,
        nextCtx,
        Boolean(activeSession?.rememberMe)
      );

      res.json({
        ok: true,

        user: {
          name: nextCtx.name,
          email: nextCtx.email,
          role: 'admin',
        },

        session: {
          expiresAt: new Date(session.exp).toISOString(),
          issuedAt: new Date(session.iat).toISOString(),
          rememberMe: session.rememberMe,
          sessionHours: nextCtx.sessionHours,
          tokenVersion: nextCtx.tokenVersion,
        },
      });
    }
  );

  app.post(
    '/api/admin/auth/revoke-sessions',
    requireAdminAuth,
    (_req, res) => {
      const ctx = getEffectiveAuthContext();

      if (ctx.authMode === 'env') {
        envTokenVersion += 1;
      } else if (ctx.storedAccount) {
        writeStoredAdminAccount({
          ...ctx.storedAccount,
          tokenVersion:
            (ctx.storedAccount.tokenVersion || 1) + 1,
          updatedAt: new Date().toISOString(),
        });
      }

      res.setHeader(
        'Set-Cookie',
        buildClearAdminCookieHeader()
      );

      res.json({ ok: true });
    }
  );

  // --- Category APIs ---

  // Get all categories (public website)
  app.get('/api/categories', async (_req, res) => {
    try {
      const categories = await CategoryModel.find({})
        .sort({ updatedAt: -1 })
        .lean();

      res.json({ ok: true, categories });
    } catch (error) {
      console.error('Fetch categories error:', error);
      res.status(500).json({
        ok: false,
        error: 'Failed to fetch categories.',
      });
    }
  });

  // Add category (admin only)
  app.post('/api/admin/categories', async (req, res) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const description = String(req.body?.description ?? '').trim();
      const id = String(req.body?.id ?? '').trim();

      if (name.length < 2 || !id) {
        res.status(400).json({
          ok: false,
          error: 'A valid category name and ID are required.',
        });
        return;
      }

      const existingCategories = await CategoryModel.find({}).lean();
      const duplicate = existingCategories.some(
        (category: any) =>
          String(category.name ?? '').trim().toLowerCase() ===
          name.toLowerCase()
      );

      if (duplicate) {
        res.status(409).json({
          ok: false,
          error: `Category "${name}" already exists.`,
        });
        return;
      }

      const category = await CategoryModel.create({
        id,
        name,
        description,
        updatedAt: new Date().toISOString(),
      });

      res.status(201).json({ ok: true, category });
    } catch (error) {
      console.error('Add category error:', error);
      res.status(500).json({
        ok: false,
        error: 'Failed to add category.',
      });
    }
  });

  
// Update category (admin only)
app.put('/api/admin/categories/:id', async (req, res) => {
  try {
    const id = String(req.params.id ?? '').trim();
    const name = String(req.body?.name ?? '').trim();
    const description = String(req.body?.description ?? '').trim();

    console.log('[CATEGORY UPDATE REQUEST]', {
      id,
      name,
      description,
    });

    if (!id || name.length < 2) {
      res.status(400).json({
        ok: false,
        error: 'A valid category ID and name are required.',
      });
      return;
    }

    const existing = await CategoryModel.findOne({ id }).lean();

    if (!existing) {
      res.status(404).json({
        ok: false,
        error: 'Category not found.',
      });
      return;
    }

    const duplicate = await CategoryModel.findOne({
      id: { $ne: id },
      name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    }).lean();

    if (duplicate) {
      res.status(409).json({
        ok: false,
        error: `Another category named "${name}" already exists.`,
      });
      return;
    }

    const oldName = String(existing.name ?? '');

    const updatedCategory = await CategoryModel.findOneAndUpdate(
      { id },
      {
        $set: {
          name,
          description,
          updatedAt: new Date().toISOString(),
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedCategory) {
      res.status(404).json({
        ok: false,
        error: 'Category not found during update.',
      });
      return;
    }

    // Keep existing products synchronized if category name changes.
    if (oldName !== name) {
      await ProductModel.updateMany(
        { category: oldName },
        { $set: { category: name } }
      );
    }

    console.log('[CATEGORY UPDATE SUCCESS]', updatedCategory.toObject());

    res.json({
      ok: true,
      category: updatedCategory,
    });
  } catch (error) {
    console.error('Update category error:', error);

    res.status(500).json({
      ok: false,
      error: 'Failed to update category.',
    });
  }
});


  // Delete category (admin only)
  app.delete('/api/admin/categories/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const category = await CategoryModel.findOne({ id });

      if (!category) {
        res.status(404).json({
          ok: false,
          error: 'Category not found.',
        });
        return;
      }

      const usageCount = await ProductModel.countDocuments({
        category: String(category.name),
      });

      if (usageCount > 0) {
        res.status(409).json({
          ok: false,
          error: `Cannot delete "${category.name}" because ${usageCount} product(s) are assigned to it. Reassign those products first.`,
        });
        return;
      }

      await CategoryModel.deleteOne({ id });

      res.json({
        ok: true,
        message: 'Category deleted successfully.',
      });
    } catch (error) {
      console.error('Delete category error:', error);
      res.status(500).json({
        ok: false,
        error: 'Failed to delete category.',
      });
    }
  });


  app.use('/api/admin', (_req, res) => {
    res.status(404).json({
      ok: false,
      error: 'Admin API endpoint not found.',
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      ok: false,
      error: 'API endpoint not found.',
    });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  const isProduction =
    process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } =
      await import('vite');

    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');

    app.use(express.static(distDir));

    app.get('*', (_req, res) => {
      const indexFile = path.join(
        distDir,
        'index.html'
      );

      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send(
          'Build output not found. Run npm run build first.'
        );
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;

  app.listen(port, '0.0.0.0', () => {
    console.log(
      `BRAHMA TECHNO server running on http://0.0.0.0:${port}`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});