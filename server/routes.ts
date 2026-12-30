import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type Response } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  getPropertyCoordinates,
  haversineDistanceKm,
  isValidCoordinate,
} from '../src/utils/propertyCoordinates';
import {
  UPLOADS_DIR,
  createNotification,
  db,
  isAdminSetupRequired,
  mapPropertyRow,
  mapUserWithProfileRow,
} from './db';
import {
  ALL_ROLES,
  type AuthenticatedRequest,
  SELF_REGISTER_ROLES,
  type UserRole,
  getInitials,
  hashPassword,
  optionalAuth,
  requireAuth,
  requireRoles,
  revokeAccessToken,
  sanitizeImageUrl,
  signAccessToken,
  verifyPassword,
} from './security';

const api = Router();

/* ---------------- FILE UPLOAD CONFIG (LOCAL DISK) ---------------- */

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = EXT_BY_MIME[file.mimetype] || '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.has(file.mimetype)) {
      cb(new Error('Only JPG, PNG, and WEBP image files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

function zodErrorMessage(err: z.ZodError): string {
  return err.issues.map((i) => `${i.path.join('.') || 'field'}: ${i.message}`).join('; ');
}

function sendZodError(res: Response, err: z.ZodError): void {
  res.status(400).json({ error: zodErrorMessage(err) });
}

function safeUnlinkUpload(imageUrl: string): void {
  if (!imageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(imageUrl);
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
    fs.unlinkSync(resolved);
  }
}

/* ---------------- HEALTH & STATUS ---------------- */

api.get('/health', (_req, res) => {
  res.json({
    ok: true,
    database: 'sqlite',
    adminSetupRequired: isAdminSetupRequired(),
  });
});

/* ---------------- 1. AUTHENTICATION API ---------------- */

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(128),
  phone: z.string().trim().min(5).max(40),
  city: z.string().trim().min(2).max(120),
  role: z.string().trim().optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6).max(128),
});

const forgotSchema = z.object({
  email: z.string().trim().email(),
});

const resetSchema = z.object({
  token: z.string().trim().min(10),
  newPassword: z.string().min(6).max(128),
});

const setupAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).default('Smart Estate Admin'),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional().default(''),
  city: z.string().trim().max(120).optional().default('Naushera, Soon Valley'),
});

api.post('/auth/register', (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const { fullName, email, password, phone, city } = parsed.data;
  const cleanEmail = email.toLowerCase();
  const safeRole: UserRole =
    SELF_REGISTER_ROLES.find((r) => r.toLowerCase() === (parsed.data.role || '').toLowerCase()) ??
    'Buyer';

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const userId = `user-${crypto.randomUUID()}`;
  const now = new Date().toISOString().slice(0, 10);
  const passwordHash = hashPassword(password);
  const initials = getInitials(fullName);

  db.prepare(`
    INSERT INTO users (id, full_name, email, password_hash, role, status, is_claimed_admin, created_at)
    VALUES (?, ?, ?, ?, ?, 'Active', 0, ?)
  `).run(userId, fullName, cleanEmail, passwordHash, safeRole, now);

  db.prepare(`
    INSERT INTO profiles (user_id, phone, city, bio, avatar_initials, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, phone, city, `${safeRole} member on Smart Estate AI.`, initials, now);

  createNotification({
    userId,
    title: 'Welcome to Smart Estate AI',
    message: `Your ${safeRole} account (${cleanEmail}) has been registered successfully.`,
    category: 'System',
    targetPage: 'dashboard',
  });

  const token = signAccessToken({ sub: userId, email: cleanEmail, role: safeRole, name: fullName });
  const userRow = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(userId) as Record<string, unknown>;

  res.status(201).json({
    token,
    user: mapUserWithProfileRow(userRow),
  });
});

api.post('/auth/login', (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const cleanEmail = parsed.data.email.toLowerCase();
  const row = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.email = ?`
    )
    .get(cleanEmail) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(parsed.data.password, String(row.password_hash))) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  if (String(row.status) === 'Suspended') {
    res.status(403).json({ error: 'Your account has been suspended. Please contact the administrator.' });
    return;
  }

  const user = mapUserWithProfileRow(row);
  const token = signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role as UserRole,
    name: user.name,
  });

  res.json({ token, user });
});

api.post('/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.rawToken) revokeAccessToken(req.rawToken);
  res.json({ ok: true, message: 'Signed out successfully.' });
});

api.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(req.user!.sub) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'User account not found.' });
    return;
  }
  res.json({ user: mapUserWithProfileRow(row) });
});

api.post('/auth/setup-admin', (req, res) => {
  if (!isAdminSetupRequired()) {
    res.status(403).json({ error: 'Admin account is already configured.' });
    return;
  }

  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const cleanEmail = parsed.data.email.toLowerCase();
  const now = new Date().toISOString().slice(0, 10);
  const pwHash = hashPassword(parsed.data.password);

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail) as
    | { id: string }
    | undefined;
  let adminId: string;

  if (existing) {
    adminId = existing.id;
    db.prepare(
      `UPDATE users SET full_name = ?, password_hash = ?, role = 'Admin', status = 'Active', is_claimed_admin = 1 WHERE id = ?`
    ).run(parsed.data.fullName, pwHash, adminId);
  } else {
    adminId = `admin-${crypto.randomUUID()}`;
    db.prepare(`
      INSERT INTO users (id, full_name, email, password_hash, role, status, is_claimed_admin, created_at)
      VALUES (?, ?, ?, ?, 'Admin', 'Active', 1, ?)
    `).run(adminId, parsed.data.fullName, cleanEmail, pwHash, now);
  }

  db.prepare(`
    INSERT OR REPLACE INTO profiles (user_id, phone, city, bio, avatar_initials, updated_at)
    VALUES (?, ?, ?, 'System Administrator', ?, ?)
  `).run(adminId, parsed.data.phone, parsed.data.city, getInitials(parsed.data.fullName), now);

  const userRow = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(adminId) as Record<string, unknown>;

  const token = signAccessToken({
    sub: adminId,
    email: cleanEmail,
    role: 'Admin',
    name: parsed.data.fullName,
  });

  res.status(201).json({
    token,
    user: mapUserWithProfileRow(userRow),
    message: 'Admin account claimed successfully. Setup is now locked.',
  });
});

api.post('/auth/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user!.sub) as
    | { password_hash: string }
    | undefined;
  if (!row || !verifyPassword(parsed.data.currentPassword, row.password_hash)) {
    res.status(400).json({ error: 'Current password is incorrect.' });
    return;
  }

  const nextHash = hashPassword(parsed.data.newPassword);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, req.user!.sub);
  res.json({ ok: true, message: 'Password updated successfully.' });
});

api.post('/auth/forgot-password', (req, res) => {
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const cleanEmail = parsed.data.email.toLowerCase();
  const user = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail) as
    | { id: string }
    | undefined;

  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = Date.now() + 30 * 60 * 1000;
    db.prepare('INSERT INTO password_resets (token, user_id, expires_at, used) VALUES (?, ?, ?, 0)').run(
      token,
      user.id,
      expiresAt
    );
    // Keep reset workflow secure: return generic success without leaking existence or token in production
    createNotification({
      userId: user.id,
      title: 'Password Reset Requested',
      message: 'A password reset request was initiated for your account.',
      category: 'System',
      targetPage: 'dashboard',
    });
  }

  res.json({
    ok: true,
    message:
      'If an account exists for that email, a password reset request has been logged in SQLite. Configure SMTP to deliver reset emails automatically.',
  });
});

api.post('/auth/reset-password', (req, res) => {
  const parsed = resetSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const row = db
    .prepare('SELECT token, user_id, expires_at, used FROM password_resets WHERE token = ?')
    .get(parsed.data.token) as
    | { token: string; user_id: string; expires_at: number; used: number }
    | undefined;

  if (!row || row.used || row.expires_at < Date.now()) {
    res.status(400).json({ error: 'Reset token is invalid or expired.' });
    return;
  }

  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(
    hashPassword(parsed.data.newPassword),
    row.user_id
  );
  db.prepare('UPDATE password_resets SET used = 1 WHERE token = ?').run(row.token);
  res.json({ ok: true, message: 'Password has been reset successfully.' });
});

/* ---------------- 2. USER PROFILE API ---------------- */

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  city: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(600).optional(),
});

api.get('/users/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(req.user!.sub) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  res.json({ user: mapUserWithProfileRow(row) });
});

api.put('/users/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = updateProfileSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const userId = req.user!.sub;
  const now = new Date().toISOString().slice(0, 10);

  if (parsed.data.name !== undefined) {
    db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(parsed.data.name, userId);
    db.prepare('UPDATE profiles SET avatar_initials = ?, updated_at = ? WHERE user_id = ?').run(
      getInitials(parsed.data.name),
      now,
      userId
    );
  }
  if (parsed.data.phone !== undefined) {
    db.prepare('UPDATE profiles SET phone = ?, updated_at = ? WHERE user_id = ?').run(
      parsed.data.phone,
      now,
      userId
    );
  }
  if (parsed.data.city !== undefined) {
    db.prepare('UPDATE profiles SET city = ?, updated_at = ? WHERE user_id = ?').run(
      parsed.data.city,
      now,
      userId
    );
  }
  if (parsed.data.bio !== undefined) {
    db.prepare('UPDATE profiles SET bio = ?, updated_at = ? WHERE user_id = ?').run(
      parsed.data.bio,
      now,
      userId
    );
  }

  const row = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(userId) as Record<string, unknown>;
  res.json({ user: mapUserWithProfileRow(row) });
});

/* ---------------- 3. IMAGE UPLOAD API ---------------- */

api.post('/uploads', requireAuth, upload.array('images', 6), (req: AuthenticatedRequest, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) {
    res.status(400).json({ error: 'No valid image files uploaded.' });
    return;
  }
  const urls = files.map((file) => `/uploads/${file.filename}`);
  res.status(201).json({ urls });
});

api.post(
  '/properties/:id/images',
  requireAuth,
  upload.array('images', 6),
  (req: AuthenticatedRequest, res) => {
    const prop = db.prepare('SELECT id, seller_id FROM properties WHERE id = ?').get(String(req.params.id)) as
      | { id: string; seller_id: string | null }
      | undefined;
    if (!prop) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }
    if (prop.seller_id !== req.user!.sub && req.user!.role !== 'Admin') {
      res.status(403).json({ error: 'Only the property owner or Admin can upload images.' });
      return;
    }

    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    if (files.length === 0) {
      res.status(400).json({ error: 'No valid image files uploaded.' });
      return;
    }

    const now = new Date().toISOString().slice(0, 10);
    const maxSort = (
      db
        .prepare('SELECT COALESCE(MAX(sort_order), -1) as m FROM property_images WHERE property_id = ?')
        .get(prop.id) as { m: number }
    ).m;

    const inserted = files.map((file, idx) => {
      const id = `img-${crypto.randomUUID()}`;
      const url = `/uploads/${file.filename}`;
      db.prepare(
        `INSERT INTO property_images (id, property_id, image_url, is_local_upload, sort_order, created_at)
         VALUES (?, ?, ?, 1, ?, ?)`
      ).run(id, prop.id, url, maxSort + 1 + idx, now);
      return { id, url };
    });

    res.status(201).json({ images: inserted });
  }
);

api.delete('/images/:imageId', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare(
      `SELECT pi.id, pi.image_url, pi.is_local_upload, p.seller_id
       FROM property_images pi
       JOIN properties p ON p.id = pi.property_id
       WHERE pi.id = ?`
    )
    .get(String(req.params.imageId)) as
    | { id: string; image_url: string; is_local_upload: number; seller_id: string | null }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  if (row.seller_id !== req.user!.sub && req.user!.role !== 'Admin') {
    res.status(403).json({ error: 'Not authorized to delete this image.' });
    return;
  }

  db.prepare('DELETE FROM property_images WHERE id = ?').run(row.id);
  if (row.is_local_upload) {
    safeUnlinkUpload(row.image_url);
  }
  res.json({ ok: true });
});

/* ---------------- 4. PROPERTY MANAGEMENT & SEARCH API ---------------- */

const propertyCreateSchema = z.object({
  title: z.string().trim().min(3).max(160),
  purpose: z.enum(['sale', 'rent']).default('sale'),
  type: z.string().trim().min(2).max(60).default('House'),
  price: z.number().nonnegative(),
  currency: z.string().trim().max(10).default('Rs.'),
  location: z.string().trim().min(2).max(240),
  city: z.string().trim().min(2).max(120),
  neighborhood: z.string().trim().max(120).optional().default(''),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  bedrooms: z.number().int().min(0).max(50).default(3),
  bathrooms: z.number().int().min(0).max(50).default(3),
  coveredAreaSqft: z.number().nonnegative().default(1800),
  plotSizeLabel: z.string().trim().max(120).optional().default(''),
  plotSizeSqft: z.number().nonnegative().optional().default(0),
  yearBuilt: z.number().int().min(1900).max(2100).optional().default(2025),
  parkingSpaces: z.number().int().min(0).max(20).optional().default(1),
  furnished: z.string().trim().max(40).optional().default('Semi-Furnished'),
  facilities: z.array(z.string().trim()).optional().default([]),
  description: z.string().trim().min(5).max(3000),
  availability: z.string().trim().max(40).optional().default('Available'),
  images: z.array(z.string()).optional().default([]),
});

const propertyUpdateSchema = propertyCreateSchema.partial().extend({
  listingStatus: z.enum(['Active', 'Pending', 'Sold', 'Rented', 'Rejected']).optional(),
  featured: z.boolean().optional(),
});

const SORT_SQL_MAP: Record<string, string> = {
  newest: 'created_at DESC',
  'price-asc': 'price ASC',
  'price-desc': 'price DESC',
  'area-desc': 'covered_area_sqft DESC',
  'beds-desc': 'bedrooms DESC',
};

function queryPropertiesWithFilters(query: Record<string, unknown>, includeNonActive = false) {
  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (!includeNonActive) {
    conditions.push(`listing_status IN ('Active', 'Sold', 'Rented')`);
  }

  const q = typeof query.q === 'string' ? query.q.trim() : '';
  if (q) {
    const like = `%${q}%`;
    conditions.push('(title LIKE ? OR location LIKE ? OR city LIKE ? OR description LIKE ?)');
    params.push(like, like, like, like);
  }
  const purpose = typeof query.purpose === 'string' ? query.purpose.trim() : '';
  if (purpose === 'sale' || purpose === 'rent') {
    conditions.push('purpose = ?');
    params.push(purpose);
  }
  const city = typeof query.city === 'string' ? query.city.trim() : '';
  if (city && city !== 'All') {
    conditions.push('(city = ? OR location LIKE ?)');
    params.push(city, `%${city}%`);
  }
  const type = typeof query.type === 'string' ? query.type.trim() : '';
  if (type && type !== 'All') {
    conditions.push('property_type = ?');
    params.push(type);
  }
  const availability = typeof query.availability === 'string' ? query.availability.trim() : '';
  if (availability && availability !== 'All') {
    conditions.push('availability = ?');
    params.push(availability);
  }
  const status = typeof query.status === 'string' ? query.status.trim() : '';
  if (status && status !== 'All' && includeNonActive) {
    conditions.push('listing_status = ?');
    params.push(status);
  }

  const minPrice = Number(query.minPrice);
  if (Number.isFinite(minPrice) && minPrice > 0) {
    conditions.push('price >= ?');
    params.push(minPrice);
  }
  const maxPrice = Number(query.maxPrice);
  if (Number.isFinite(maxPrice) && maxPrice > 0) {
    conditions.push('price <= ?');
    params.push(maxPrice);
  }
  const bedrooms = Number(query.bedrooms);
  if (Number.isFinite(bedrooms) && bedrooms > 0) {
    conditions.push('bedrooms >= ?');
    params.push(bedrooms);
  }
  const bathrooms = Number(query.bathrooms);
  if (Number.isFinite(bathrooms) && bathrooms > 0) {
    conditions.push('bathrooms >= ?');
    params.push(bathrooms);
  }
  const minArea = Number(query.minArea);
  if (Number.isFinite(minArea) && minArea > 0) {
    conditions.push('covered_area_sqft >= ?');
    params.push(minArea);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortKey = typeof query.sort === 'string' ? query.sort : 'newest';
  const orderSql = SORT_SQL_MAP[sortKey] || SORT_SQL_MAP.newest;

  const limit = Math.min(200, Math.max(1, Number(query.limit) || 100));
  const page = Math.max(1, Number(query.page) || 1);
  const offset = (page - 1) * limit;

  const rows = db
    .prepare(`SELECT * FROM properties ${whereSql} ORDER BY ${orderSql}`)
    .all(...params) as Array<Record<string, unknown>>;

  let mapped = rows.map(mapPropertyRow);

  const centerLat = Number(query.lat);
  const centerLng = Number(query.lng);
  const radiusKm = Number(query.radiusKm);
  if (
    isValidCoordinate(centerLat, centerLng) &&
    Number.isFinite(radiusKm) &&
    radiusKm > 0
  ) {
    const center = { lat: centerLat, lng: centerLng };
    mapped = mapped.filter((p) => haversineDistanceKm(center, getPropertyCoordinates(p)) <= radiusKm);
  }

  const total = mapped.length;
  const sliced = mapped.slice(offset, offset + limit);

  return {
    properties: sliced,
    total,
    page,
    limit,
  };
}

api.get('/properties', optionalAuth, (_req: AuthenticatedRequest, res) => {
  // Return full catalog so public Buy/Rent/Finder views work seamlessly
  const rows = db.prepare('SELECT * FROM properties ORDER BY created_at DESC').all() as Array<
    Record<string, unknown>
  >;
  res.json({ properties: rows.map(mapPropertyRow) });
});

api.get('/search', (req, res) => {
  const result = queryPropertiesWithFilters(req.query as Record<string, unknown>, true);
  res.json(result);
});

api.get('/compare', (req, res) => {
  const rawIds = typeof req.query.ids === 'string' ? req.query.ids : '';
  const ids = rawIds
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  if (ids.length === 0) {
    res.json({ properties: [], differences: null });
    return;
  }

  const placeholders = ids.map(() => '?').join(',');
  const rows = db
    .prepare(`SELECT * FROM properties WHERE id IN (${placeholders})`)
    .all(...ids) as Array<Record<string, unknown>>;

  const mapped = rows.map(mapPropertyRow);
  const differences =
    mapped.length >= 2
      ? {
          priceDiff: mapped[0].price - mapped[1].price,
          areaDiff: mapped[0].coveredAreaSqft - mapped[1].coveredAreaSqft,
          bedroomsDiff: mapped[0].bedrooms - mapped[1].bedrooms,
          bathroomsDiff: mapped[0].bathrooms - mapped[1].bathrooms,
        }
      : null;

  res.json({ properties: mapped, differences });
});

api.get('/properties/:id', (req, res) => {
  const row = db.prepare('SELECT * FROM properties WHERE id = ?').get(String(req.params.id)) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  const ratingStats = db
    .prepare('SELECT COALESCE(AVG(rating), 0) as avgRating, COUNT(*) as reviewCount FROM reviews WHERE property_id = ?')
    .get(String(req.params.id)) as { avgRating: number; reviewCount: number };

  res.json({
    property: mapPropertyRow(row),
    averageRating: Number(Number(ratingStats.avgRating || 0).toFixed(1)),
    reviewCount: ratingStats.reviewCount,
  });
});

api.post('/properties', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = propertyCreateSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const d = parsed.data;
  const id = `prop-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString().slice(0, 10);

  const profileRow = db
    .prepare('SELECT phone FROM profiles WHERE user_id = ?')
    .get(req.user!.sub) as { phone: string } | undefined;

  const status = req.user!.role === 'Admin' ? 'Active' : 'Pending';

  const resolvedCoords = getPropertyCoordinates({
    id,
    city: d.city,
    neighborhood: d.neighborhood,
    location: d.location,
    latitude: d.latitude,
    longitude: d.longitude,
  });

  db.prepare(`
    INSERT INTO properties (
      id, title, purpose, property_type, price, currency, location, city, neighborhood,
      latitude, longitude,
      bedrooms, bathrooms, covered_area_sqft, plot_size_label, plot_size_sqft,
      year_built, parking_spaces, furnished, facilities_json, description,
      availability, listing_status, featured, seller_id, seller_name, seller_role,
      seller_phone, seller_email, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    d.title,
    d.purpose,
    d.type,
    d.price,
    d.currency,
    d.location,
    d.city,
    d.neighborhood,
    resolvedCoords.lat,
    resolvedCoords.lng,
    d.bedrooms,
    d.bathrooms,
    d.coveredAreaSqft,
    d.plotSizeLabel || `${d.coveredAreaSqft} sq ft`,
    d.plotSizeSqft || d.coveredAreaSqft,
    d.yearBuilt,
    d.parkingSpaces,
    d.furnished,
    JSON.stringify(d.facilities),
    d.description,
    d.availability,
    status,
    req.user!.sub,
    req.user!.name,
    req.user!.role,
    profileRow?.phone || '',
    req.user!.email,
    now
  );

  const imgList = d.images.map(sanitizeImageUrl).filter(Boolean).slice(0, 6);
  const finalImages =
    imgList.length > 0 ? imgList : ['/assets/aistudio/House13_408f2aaa.jpeg'];
  finalImages.forEach((imgUrl, idx) => {
    db.prepare(
      `INSERT INTO property_images (id, property_id, image_url, is_local_upload, sort_order, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(`${id}-img-${idx}`, id, imgUrl, imgUrl.startsWith('/uploads/') ? 1 : 0, idx, now);
  });

  createNotification({
    userId: req.user!.sub,
    title: 'Listing Submitted',
    message: `"${d.title}" has been saved with status "${status}".`,
    category: 'Approvals',
    targetPage: 'dashboard',
  });

  const createdRow = db.prepare('SELECT * FROM properties WHERE id = ?').get(id) as Record<
    string,
    unknown
  >;
  res.status(201).json({ property: mapPropertyRow(createdRow) });
});

api.put('/properties/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db.prepare('SELECT * FROM properties WHERE id = ?').get(String(req.params.id)) as
    | Record<string, unknown>
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  if (existing.seller_id !== req.user!.sub && req.user!.role !== 'Admin') {
    res.status(403).json({ error: 'Only the listing owner or Admin can edit this property.' });
    return;
  }

  const parsed = propertyUpdateSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);
  const d = parsed.data;

  const nextStatus =
    d.listingStatus && req.user!.role === 'Admin'
      ? d.listingStatus
      : String(existing.listing_status);

  const nextCoords =
    d.latitude !== undefined && d.longitude !== undefined
      ? { lat: d.latitude, lng: d.longitude }
      : getPropertyCoordinates({
          id: String(req.params.id),
          city: d.city ?? String(existing.city),
          neighborhood: d.neighborhood ?? String(existing.neighborhood || ''),
          location: d.location ?? String(existing.location),
          latitude: isValidCoordinate(existing.latitude, existing.longitude)
            ? Number(existing.latitude)
            : undefined,
          longitude: isValidCoordinate(existing.latitude, existing.longitude)
            ? Number(existing.longitude)
            : undefined,
        });

  db.prepare(`
    UPDATE properties SET
      title = ?, purpose = ?, property_type = ?, price = ?, location = ?, city = ?,
      neighborhood = ?, latitude = ?, longitude = ?, bedrooms = ?, bathrooms = ?, covered_area_sqft = ?,
      plot_size_label = ?, plot_size_sqft = ?, year_built = ?, parking_spaces = ?,
      furnished = ?, facilities_json = ?, description = ?, availability = ?,
      listing_status = ?, featured = ?
    WHERE id = ?
  `).run(
    d.title ?? String(existing.title),
    d.purpose ?? String(existing.purpose),
    d.type ?? String(existing.property_type),
    d.price ?? Number(existing.price),
    d.location ?? String(existing.location),
    d.city ?? String(existing.city),
    d.neighborhood ?? (existing.neighborhood != null ? String(existing.neighborhood) : null),
    nextCoords.lat,
    nextCoords.lng,
    d.bedrooms ?? Number(existing.bedrooms),
    d.bathrooms ?? Number(existing.bathrooms),
    d.coveredAreaSqft ?? Number(existing.covered_area_sqft),
    d.plotSizeLabel ?? (existing.plot_size_label != null ? String(existing.plot_size_label) : null),
    d.plotSizeSqft ?? Number(existing.plot_size_sqft),
    d.yearBuilt ?? Number(existing.year_built),
    d.parkingSpaces ?? Number(existing.parking_spaces),
    d.furnished ?? String(existing.furnished),
    d.facilities ? JSON.stringify(d.facilities) : String(existing.facilities_json),
    d.description ?? String(existing.description),
    d.availability ?? String(existing.availability),
    nextStatus,
    d.featured !== undefined && req.user!.role === 'Admin' ? (d.featured ? 1 : 0) : Number(existing.featured),
    String(req.params.id)
  );

  const updatedRow = db.prepare('SELECT * FROM properties WHERE id = ?').get(String(req.params.id)) as Record<
    string,
    unknown
  >;
  res.json({ property: mapPropertyRow(updatedRow) });
});

api.patch('/properties/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db
    .prepare('SELECT id, title, seller_id FROM properties WHERE id = ?')
    .get(String(req.params.id)) as { id: string; title: string; seller_id: string | null } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  const parsed = z
    .object({ status: z.enum(['Active', 'Pending', 'Sold', 'Rented', 'Rejected']) })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const isAdmin = req.user!.role === 'Admin';
  const isOwner = existing.seller_id === req.user!.sub;
  if (!isAdmin && (!isOwner || !['Sold', 'Rented', 'Pending'].includes(parsed.data.status))) {
    res.status(403).json({ error: 'Only Admin can approve or reject listings.' });
    return;
  }

  db.prepare('UPDATE properties SET listing_status = ? WHERE id = ?').run(
    parsed.data.status,
    existing.id
  );
  if (existing.seller_id) {
    createNotification({
      userId: existing.seller_id,
      title: `Listing Status Updated: ${existing.title}`,
      message: `Your property listing is now marked "${parsed.data.status}".`,
      category: 'Approvals',
      targetPage: 'dashboard',
    });
  }

  res.json({ ok: true, id: existing.id, status: parsed.data.status });
});

api.delete('/properties/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db
    .prepare('SELECT id, seller_id FROM properties WHERE id = ?')
    .get(String(req.params.id)) as { id: string; seller_id: string | null } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }
  if (existing.seller_id !== req.user!.sub && req.user!.role !== 'Admin') {
    res.status(403).json({ error: 'Not authorized to delete this property.' });
    return;
  }

  const localImages = db
    .prepare('SELECT image_url FROM property_images WHERE property_id = ? AND is_local_upload = 1')
    .all(existing.id) as Array<{ image_url: string }>;
  localImages.forEach((img) => safeUnlinkUpload(img.image_url));

  db.prepare('DELETE FROM properties WHERE id = ?').run(existing.id);
  res.json({ ok: true });
});

/* ---------------- 5. FAVORITES API ---------------- */

api.get('/favorites', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = db
    .prepare('SELECT property_id FROM favorites WHERE user_id = ? ORDER BY created_at DESC')
    .all(req.user!.sub) as Array<{ property_id: string }>;
  res.json({ propertyIds: rows.map((r) => r.property_id) });
});

api.post('/favorites', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = z.object({ propertyId: z.string().trim().min(1) }).safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const prop = db.prepare('SELECT id FROM properties WHERE id = ?').get(parsed.data.propertyId);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  const now = new Date().toISOString();
  try {
    db.prepare(
      'INSERT INTO favorites (id, user_id, property_id, created_at) VALUES (?, ?, ?, ?)'
    ).run(`fav-${crypto.randomUUID()}`, req.user!.sub, parsed.data.propertyId, now);
  } catch {
    // UNIQUE constraint prevents duplicate favorites cleanly
  }
  res.status(201).json({ ok: true, propertyId: parsed.data.propertyId });
});

api.delete('/favorites/:propertyId', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND property_id = ?').run(
    req.user!.sub,
    String(req.params.propertyId)
  );
  res.json({ ok: true });
});

/* ---------------- 6. BOOKINGS API ---------------- */

const createBookingSchema = z.object({
  propertyId: z.string().trim().min(1),
  visitorName: z.string().trim().min(2).max(120),
  visitorEmail: z.string().trim().email().max(160),
  visitorPhone: z.string().trim().min(5).max(40),
  date: z.string().trim().min(6).max(40),
  timeSlot: z.string().trim().min(3).max(40),
  visitType: z.enum(['In-Person', 'Video Tour']).default('In-Person'),
  notes: z.string().trim().max(1000).optional().default(''),
});

function mapBookingRow(row: Record<string, unknown>) {
  const propId = String(row.property_id);
  const firstImg = db
    .prepare('SELECT image_url FROM property_images WHERE property_id = ? ORDER BY sort_order ASC LIMIT 1')
    .get(propId) as { image_url: string } | undefined;

  return {
    id: String(row.id),
    propertyId: propId,
    propertyTitle: String(row.property_title || 'Property Tour'),
    propertyImage: firstImg?.image_url || '/assets/aistudio/House13_408f2aaa.jpeg',
    userId: String(row.user_id || 'guest'),
    visitorName: String(row.visitor_name),
    visitorEmail: String(row.visitor_email),
    visitorPhone: String(row.visitor_phone),
    date: String(row.visit_date),
    timeSlot: String(row.time_slot),
    visitType: String(row.visit_type) === 'Video Tour' ? 'Video Tour' : 'In-Person',
    notes: String(row.notes || ''),
    status: String(row.status),
    createdAt: String(row.created_at),
  };
}

api.get('/bookings', requireAuth, (req: AuthenticatedRequest, res) => {
  const isAdmin = req.user!.role === 'Admin';
  const rows = isAdmin
    ? (db
        .prepare(
          `SELECT b.*, p.title AS property_title, p.seller_id
           FROM bookings b
           LEFT JOIN properties p ON p.id = b.property_id
           ORDER BY b.created_at DESC`
        )
        .all() as Array<Record<string, unknown>>)
    : (db
        .prepare(
          `SELECT b.*, p.title AS property_title, p.seller_id
           FROM bookings b
           LEFT JOIN properties p ON p.id = b.property_id
           WHERE b.user_id = ? OR p.seller_id = ?
           ORDER BY b.created_at DESC`
        )
        .all(req.user!.sub, req.user!.sub) as Array<Record<string, unknown>>);

  res.json({ bookings: rows.map(mapBookingRow) });
});

api.post('/bookings', optionalAuth, (req: AuthenticatedRequest, res) => {
  const parsed = createBookingSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const d = parsed.data;
  const prop = db
    .prepare('SELECT id, title, seller_id FROM properties WHERE id = ?')
    .get(d.propertyId) as { id: string; title: string; seller_id: string | null } | undefined;
  if (!prop) {
    res.status(404).json({ error: 'Selected property does not exist.' });
    return;
  }

  const id = `book-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString().slice(0, 10);

  db.prepare(`
    INSERT INTO bookings (
      id, property_id, user_id, visitor_name, visitor_email, visitor_phone,
      visit_date, time_slot, visit_type, notes, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
  `).run(
    id,
    prop.id,
    req.user?.sub ?? null,
    d.visitorName,
    d.visitorEmail,
    d.visitorPhone,
    d.date,
    d.timeSlot,
    d.visitType,
    d.notes,
    now
  );

  if (req.user?.sub) {
    createNotification({
      userId: req.user.sub,
      title: `Visit Requested: ${prop.title}`,
      message: `${d.visitType} visit requested for ${d.date} at ${d.timeSlot}.`,
      category: 'Bookings',
      targetPage: 'dashboard',
    });
  }
  if (prop.seller_id && prop.seller_id !== req.user?.sub) {
    createNotification({
      userId: prop.seller_id,
      title: `New Booking Request: ${prop.title}`,
      message: `${d.visitorName} requested a ${d.visitType} visit on ${d.date} at ${d.timeSlot}.`,
      category: 'Bookings',
      targetPage: 'dashboard',
    });
  }

  const row = db
    .prepare(
      `SELECT b.*, p.title AS property_title FROM bookings b LEFT JOIN properties p ON p.id = b.property_id WHERE b.id = ?`
    )
    .get(id) as Record<string, unknown>;
  res.status(201).json({ booking: mapBookingRow(row) });
});

api.patch('/bookings/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      status: z.enum(['Pending', 'Approved', 'Confirmed', 'Rejected', 'Cancelled', 'Completed']),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const existing = db
    .prepare(
      `SELECT b.id, b.user_id, b.property_id, p.title AS property_title, p.seller_id
       FROM bookings b
       LEFT JOIN properties p ON p.id = b.property_id
       WHERE b.id = ?`
    )
    .get(String(req.params.id)) as
    | {
        id: string;
        user_id: string | null;
        property_id: string;
        property_title: string;
        seller_id: string | null;
      }
    | undefined;

  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }

  const isAdmin = req.user!.role === 'Admin';
  const isSeller = existing.seller_id === req.user!.sub;
  const isBuyer = existing.user_id === req.user!.sub;
  const nextStatus = parsed.data.status;

  if (!isAdmin && !isSeller) {
    if (!isBuyer || nextStatus !== 'Cancelled') {
      res.status(403).json({ error: 'You are not authorized to update this booking status.' });
      return;
    }
  }

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(nextStatus, existing.id);

  if (existing.user_id) {
    createNotification({
      userId: existing.user_id,
      title: `Booking ${nextStatus}: ${existing.property_title}`,
      message: `Your property visit booking is now "${nextStatus}".`,
      category: 'Bookings',
      targetPage: 'dashboard',
    });
  }

  res.json({ ok: true, id: existing.id, status: nextStatus });
});

api.delete('/bookings/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const existing = db
    .prepare(
      `SELECT b.id, b.user_id, p.seller_id
       FROM bookings b LEFT JOIN properties p ON p.id = b.property_id
       WHERE b.id = ?`
    )
    .get(String(req.params.id)) as { id: string; user_id: string | null; seller_id: string | null } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Booking not found.' });
    return;
  }
  if (
    req.user!.role !== 'Admin' &&
    existing.user_id !== req.user!.sub &&
    existing.seller_id !== req.user!.sub
  ) {
    res.status(403).json({ error: 'Not authorized to delete this booking.' });
    return;
  }
  db.prepare('DELETE FROM bookings WHERE id = ?').run(existing.id);
  res.json({ ok: true });
});

/* ---------------- 7. REVIEWS API ---------------- */

api.get('/properties/:id/reviews', (req, res) => {
  const propId = String(req.params.id);
  const rows = db
    .prepare(
      `SELECT id, property_id, user_id, reviewer_name, rating, comment, created_at
       FROM reviews WHERE property_id = ? ORDER BY created_at DESC`
    )
    .all(propId) as Array<Record<string, unknown>>;

  const stats = db
    .prepare(
      'SELECT COALESCE(AVG(rating), 0) AS averageRating, COUNT(*) AS count FROM reviews WHERE property_id = ?'
    )
    .get(propId) as { averageRating: number; count: number };

  res.json({
    reviews: rows.map((r) => ({
      id: String(r.id),
      propertyId: String(r.property_id),
      userId: r.user_id ? String(r.user_id) : undefined,
      reviewerName: String(r.reviewer_name),
      rating: Number(r.rating),
      comment: String(r.comment),
      createdAt: String(r.created_at),
    })),
    averageRating: Number(Number(stats.averageRating || 0).toFixed(1)),
    count: stats.count,
  });
});

api.post('/properties/:id/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      rating: z.number().int().min(1).max(5),
      comment: z.string().trim().min(3).max(1500),
      reviewerName: z.string().trim().min(2).max(120).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const propId = String(req.params.id);
  const prop = db.prepare('SELECT id FROM properties WHERE id = ?').get(propId);
  if (!prop) {
    res.status(404).json({ error: 'Property not found.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM reviews WHERE property_id = ? AND user_id = ?')
    .get(propId, req.user!.sub);
  if (existing) {
    res.status(409).json({ error: 'You have already submitted a review for this property.' });
    return;
  }

  const id = `rev-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString().slice(0, 10);
  const reviewer = parsed.data.reviewerName || req.user!.name;

  db.prepare(
    `INSERT INTO reviews (id, property_id, user_id, reviewer_name, rating, comment, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, propId, req.user!.sub, reviewer, parsed.data.rating, parsed.data.comment, now);

  const stats = db
    .prepare(
      'SELECT COALESCE(AVG(rating), 0) AS averageRating, COUNT(*) AS count FROM reviews WHERE property_id = ?'
    )
    .get(propId) as { averageRating: number; count: number };

  res.status(201).json({
    review: {
      id,
      propertyId: propId,
      userId: req.user!.sub,
      reviewerName: reviewer,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
      createdAt: now,
    },
    averageRating: Number(Number(stats.averageRating || 0).toFixed(1)),
    count: stats.count,
  });
});

/* ---------------- 8. NOTIFICATIONS API ---------------- */

api.get('/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
  const rows = req.user
    ? (db
        .prepare(
          'SELECT * FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY rowid DESC LIMIT 100'
        )
        .all(req.user.sub) as Array<Record<string, unknown>>)
    : (db
        .prepare('SELECT * FROM notifications WHERE user_id IS NULL ORDER BY rowid DESC LIMIT 50')
        .all() as Array<Record<string, unknown>>);

  res.json({
    notifications: rows.map((n) => ({
      id: String(n.id),
      title: String(n.title),
      message: String(n.message),
      category: String(n.category || 'System'),
      time: String(n.created_at),
      read: Boolean(n.is_read),
      targetPage: n.target_page ? String(n.target_page) : undefined,
    })),
  });
});

api.patch('/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ? OR user_id IS NULL').run(
    req.user!.sub
  );
  res.json({ ok: true });
});

api.patch('/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)').run(
    String(req.params.id),
    req.user!.sub
  );
  res.json({ ok: true });
});

api.delete('/notifications/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  db.prepare('DELETE FROM notifications WHERE id = ? AND (user_id = ? OR ? = \'Admin\')').run(
    String(req.params.id),
    req.user!.sub,
    req.user!.role
  );
  res.json({ ok: true });
});

/* ---------------- 9. MESSAGES & INQUIRIES API ---------------- */

api.get('/messages', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.json({ messages: [] });
    return;
  }

  const rows =
    req.user.role === 'Admin'
      ? (db.prepare('SELECT * FROM messages ORDER BY rowid DESC LIMIT 100').all() as Array<
          Record<string, unknown>
        >)
      : (db
          .prepare('SELECT * FROM messages WHERE sender_user_id = ? ORDER BY rowid DESC LIMIT 100')
          .all(req.user.sub) as Array<Record<string, unknown>>);

  res.json({
    messages: rows.map((m) => ({
      id: String(m.id),
      senderName: String(m.sender_name),
      senderEmail: String(m.sender_email || ''),
      senderPhone: String(m.sender_phone || ''),
      senderRole: String(m.sender_role),
      propertyTitle: String(m.property_title),
      subject: String(m.subject || m.property_title || ''),
      preview: String(m.body).slice(0, 62),
      body: String(m.body),
      time: String(m.created_at),
      unread: Boolean(m.unread),
    })),
  });
});

api.patch('/messages/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT id, sender_user_id FROM messages WHERE id = ?')
    .get(String(req.params.id)) as { id: string; sender_user_id: string | null } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  if (req.user!.role !== 'Admin' && row.sender_user_id !== req.user!.sub) {
    res.status(403).json({ error: 'Not authorized to update this message.' });
    return;
  }
  db.prepare('UPDATE messages SET unread = 0 WHERE id = ?').run(row.id);
  res.json({ ok: true });
});

api.delete('/messages/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT id, sender_user_id FROM messages WHERE id = ?')
    .get(String(req.params.id)) as { id: string; sender_user_id: string | null } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  if (req.user!.role !== 'Admin' && row.sender_user_id !== req.user!.sub) {
    res.status(403).json({ error: 'Not authorized to delete this message.' });
    return;
  }
  db.prepare('DELETE FROM messages WHERE id = ?').run(row.id);
  res.json({ ok: true });
});

api.post('/inquiries', optionalAuth, (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      senderName: z.string().trim().min(2).max(120),
      senderEmail: z.string().trim().max(160).optional().default(''),
      senderPhone: z.string().trim().max(40).optional().default(''),
      subject: z.string().trim().min(2).max(200),
      body: z.string().trim().min(2).max(3000),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const d = parsed.data;
  const id = `msg-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });

  db.prepare(`
    INSERT INTO messages (
      id, sender_user_id, sender_name, sender_email, sender_phone,
      sender_role, property_title, subject, body, unread, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(
    id,
    req.user?.sub ?? null,
    d.senderName,
    d.senderEmail,
    d.senderPhone,
    req.user?.role ?? 'Website Inquiry',
    d.subject,
    d.subject,
    d.body,
    now
  );

  res.status(201).json({ ok: true, id });
});

const DEFAULT_N8N_CONTACT_WEBHOOK_URL =
  'https://smart-estate-ai.app.n8n.cloud/webhook/fcdbb7c1-f502-4e0a-9f0c-c2a972013005';

const DEFAULT_N8N_PROPERTY_INQUIRY_WEBHOOK_URL =
  'https://smart-estate-ai.app.n8n.cloud/webhook/214da311-2d63-43c7-920d-ece7404c44ea';

const DEFAULT_N8N_BOOKING_WEBHOOK_URL =
  'https://smart-estate-ai.app.n8n.cloud/webhook/a6750373-ddc0-4923-a41d-42f7f6da0cbf';

const propertyInquiryWebhookSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z.string().trim().max(40).optional().default(''),
  message: z.string().trim().min(5, 'Please enter your inquiry message (at least 5 characters).').max(3000),
  propertyId: z.string().trim().max(120).optional().default(''),
  propertyTitle: z.string().trim().min(1, 'Property title is required.').max(200),
  location: z.string().trim().max(240).optional().default(''),
  price: z.string().trim().max(80).optional().default(''),
  purpose: z.string().trim().max(40).optional().default(''),
});

const contactWebhookSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(120),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  phone: z.string().trim().max(40).optional().default(''),
  topic: z.string().trim().min(2, 'Please select a topic.').max(120),
  message: z.string().trim().min(10, 'Please enter a message (at least 10 characters).').max(3000),
});

const bookingWebhookSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Please enter your full name (at least 2 characters).').max(120),
    phone: z.string().trim().min(5, 'Please enter a valid phone number.').max(40),
    email: z.string().trim().email('Please enter a valid email address.').max(160),
    note: z.string().trim().max(3000).optional().default(''),
    propertyId: z.string().trim().max(120).optional().default(''),
    propertyTitle: z.string().trim().max(200).optional().default(''),
    location: z.string().trim().max(240).optional().default(''),
    price: z.string().trim().max(80).optional().default(''),
    visitType: z.string().trim().max(60).optional().default(''),
    date: z.string().trim().min(1, 'Please select your preferred visit date.').max(40),
    timeSlot: z.string().trim().min(1, 'Please select your preferred visit time.').max(40),
  })
  .refine((data) => Boolean(data.propertyId || data.propertyTitle), {
    message: 'Please select a property for your visit.',
    path: ['propertyTitle'],
  });

function resolveAllowedWebhookUrl(envValue: string | undefined, fallbackUrl: string): URL | null {
  const raw = envValue?.trim() || fallbackUrl;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (
      parsed.hostname !== 'smart-estate-ai.app.n8n.cloud' &&
      !parsed.hostname.endsWith('.app.n8n.cloud')
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function readUpstreamErrorDetail(response: globalThis.Response): Promise<string> {
  try {
    const raw = (await response.text()).slice(0, 1000).trim();
    if (!raw) return '';
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const msg =
        typeof parsed.message === 'string'
          ? parsed.message
          : typeof parsed.error === 'string'
          ? parsed.error
          : '';
      return msg.replace(/\s+/g, ' ').trim().slice(0, 220);
    } catch {
      return '';
    }
  } catch {
    return '';
  }
}

async function forwardToN8nWebhook(
  webhookUrl: URL,
  payload: Record<string, string>,
  label: string
): Promise<{ ok: true; status: number } | { ok: false; status: number; error: string; upstreamStatus?: number }> {
  try {
    const jsonBody = JSON.stringify(payload);
    const response = await fetch(webhookUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: jsonBody,
      // Never follow redirects on POST, because 301/302/303 silently convert POST into GET.
      redirect: 'manual',
      signal: AbortSignal.timeout(12000),
    });

    if (response.status >= 300 && response.status < 400) {
      return {
        ok: false,
        status: 502,
        upstreamStatus: response.status,
        error: `The n8n ${label} webhook returned a redirect (HTTP ${response.status}) instead of accepting the POST request directly. Please check the Production Webhook URL in n8n.`,
      };
    }

    if (!response.ok) {
      const detail = await readUpstreamErrorDetail(response);
      if (response.status === 404) {
        const isTestWebhook = webhookUrl.pathname.includes('/webhook-test/');
        const baseMessage = isTestWebhook
          ? `The n8n test ${label} webhook is not currently active. Open your n8n workflow and click 'Execute workflow' / 'Listen for test event', then try submitting again.`
          : `The n8n production ${label} webhook rejected the POST request (HTTP 404). Make sure your n8n workflow is published/activated and its Webhook node HTTP Method is set to POST.`;
        return {
          ok: false,
          status: 502,
          upstreamStatus: response.status,
          error: detail ? `${baseMessage} Details: ${detail}` : baseMessage,
        };
      }
      if (response.status === 405) {
        return {
          ok: false,
          status: 502,
          upstreamStatus: response.status,
          error: detail
            ? `The n8n ${label} webhook did not accept POST requests (HTTP 405): ${detail}`
            : `The n8n ${label} webhook did not accept POST requests (HTTP 405). Set the Webhook node HTTP Method to POST in n8n.`,
        };
      }
      return {
        ok: false,
        status: 502,
        upstreamStatus: response.status,
        error: detail
          ? `Could not deliver your ${label} to our automation service (HTTP ${response.status}): ${detail}`
          : `Could not deliver your ${label} to our automation service (HTTP ${response.status}). Please try again or email us directly.`,
      };
    }

    return { ok: true, status: response.status };
  } catch (err) {
    const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
    return {
      ok: false,
      status: 502,
      error: isTimeout
        ? `The ${label} request timed out while contacting the webhook service. Please try again shortly.`
        : `Unable to reach the webhook service right now. Please check your connection or email us directly.`,
    };
  }
}

api.post('/contact/webhook', async (req, res) => {
  const parsed = contactWebhookSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const webhookUrl = resolveAllowedWebhookUrl(
    process.env.N8N_CONTACT_WEBHOOK_URL,
    DEFAULT_N8N_CONTACT_WEBHOOK_URL
  );
  if (!webhookUrl) {
    res.status(500).json({ error: 'Webhook URL configuration is invalid.' });
    return;
  }

  const result = await forwardToN8nWebhook(
    webhookUrl,
    {
      formType: 'contact',
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      topic: parsed.data.topic,
      message: parsed.data.message,
    },
    'message'
  );

  if (!result.ok) {
    res.status(result.status).json({
      error: result.error,
      ...(result.upstreamStatus ? { upstreamStatus: result.upstreamStatus } : {}),
    });
    return;
  }

  res.status(200).json({ ok: true, status: result.status });
});

api.all('/contact/webhook', (_req, res) => {
  res.setHeader('Allow', 'POST');
  res.status(405).json({ error: 'Method not allowed. Use HTTP POST with application/json.' });
});

api.post('/inquiries/webhook', async (req, res) => {
  const parsed = propertyInquiryWebhookSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const webhookUrl = resolveAllowedWebhookUrl(
    process.env.N8N_PROPERTY_INQUIRY_WEBHOOK_URL,
    DEFAULT_N8N_PROPERTY_INQUIRY_WEBHOOK_URL
  );
  if (!webhookUrl) {
    res.status(500).json({ error: 'Property inquiry webhook URL configuration is invalid.' });
    return;
  }

  const result = await forwardToN8nWebhook(
    webhookUrl,
    {
      formType: 'property-inquiry',
      fullName: parsed.data.fullName,
      name: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      topic: `Property Inquiry: ${parsed.data.propertyTitle}`,
      message: parsed.data.message,
      propertyId: parsed.data.propertyId,
      propertyTitle: parsed.data.propertyTitle,
      property: parsed.data.propertyTitle,
      location: parsed.data.location,
      price: parsed.data.price,
      purpose: parsed.data.purpose,
    },
    'property inquiry'
  );

  if (!result.ok) {
    res.status(result.status).json({
      error: result.error,
      ...(result.upstreamStatus ? { upstreamStatus: result.upstreamStatus } : {}),
    });
    return;
  }

  res.status(200).json({ ok: true, status: result.status });
});

api.all('/inquiries/webhook', (_req, res) => {
  res.setHeader('Allow', 'POST');
  res.status(405).json({ error: 'Method not allowed. Use HTTP POST with application/json.' });
});

api.post('/bookings/webhook', async (req, res) => {
  const parsed = bookingWebhookSchema.safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const webhookUrl = resolveAllowedWebhookUrl(
    process.env.N8N_BOOKING_WEBHOOK_URL,
    DEFAULT_N8N_BOOKING_WEBHOOK_URL
  );
  if (!webhookUrl) {
    res.status(500).json({ error: 'Booking webhook URL configuration is invalid.' });
    return;
  }

  const result = await forwardToN8nWebhook(
    webhookUrl,
    {
      formType: 'book-visit',
      name: parsed.data.fullName,
      phone: parsed.data.phone,
      email: parsed.data.email,
      date: parsed.data.date,
      time: parsed.data.timeSlot,
      property: parsed.data.propertyTitle || parsed.data.propertyId,
      fullName: parsed.data.fullName,
      note: parsed.data.note,
      propertyId: parsed.data.propertyId,
      propertyTitle: parsed.data.propertyTitle,
      location: parsed.data.location,
      price: parsed.data.price,
      visitType: parsed.data.visitType,
      timeSlot: parsed.data.timeSlot,
    },
    'booking'
  );

  if (!result.ok) {
    res.status(result.status).json({
      error: result.error,
      ...(result.upstreamStatus ? { upstreamStatus: result.upstreamStatus } : {}),
    });
    return;
  }

  res.status(200).json({ ok: true, status: result.status });
});

api.all('/bookings/webhook', (_req, res) => {
  res.setHeader('Allow', 'POST');
  res.status(405).json({ error: 'Method not allowed. Use HTTP POST with application/json.' });
});

/* ---------------- 10. RENOVATION REQUESTS API ---------------- */

api.get('/renovations', requireAuth, (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.json({ plans: [] });
    return;
  }

  const rows =
    req.user.role === 'Admin'
      ? (db
          .prepare('SELECT * FROM renovation_requests ORDER BY rowid DESC LIMIT 100')
          .all() as Array<Record<string, unknown>>)
      : (db
          .prepare('SELECT * FROM renovation_requests WHERE user_id = ? ORDER BY rowid DESC LIMIT 100')
          .all(req.user.sub) as Array<Record<string, unknown>>);

  res.json({
    plans: rows.map((r) => ({
      id: String(r.id),
      customerName: String(r.customer_name),
      phone: String(r.phone || ''),
      spaceLabel: String(r.space_label),
      styleName: String(r.style_name),
      budgetRange: String(r.budget_range || ''),
      notes: String(r.notes || ''),
      originalImg: sanitizeImageUrl(String(r.original_img || '')) || '/assets/properties/house14_clean.jpg',
      targetImg:
        sanitizeImageUrl(String(r.target_img || '')) ||
        '/src/assets/images/reno_living_forest_gold_1797915069082.jpg',
      createdAt: String(r.created_at),
    })),
  });
});

api.post('/renovations', requireAuth, (req: AuthenticatedRequest, res) => {
  const parsed = z
    .object({
      customerName: z.string().trim().min(1).max(120),
      phone: z.string().trim().max(40).optional().default(''),
      spaceLabel: z.string().trim().min(1).max(120),
      styleName: z.string().trim().min(1).max(120),
      budgetRange: z.string().trim().max(120).optional().default(''),
      notes: z.string().trim().max(2000).optional().default(''),
      originalImg: z.string().optional().default(''),
      targetImg: z.string().optional().default(''),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const d = parsed.data;
  const id = `reno-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });

  db.prepare(`
    INSERT INTO renovation_requests (
      id, user_id, customer_name, phone, space_label, style_name,
      budget_range, notes, original_img, target_img, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    req.user?.sub ?? null,
    d.customerName,
    d.phone,
    d.spaceLabel,
    d.styleName,
    d.budgetRange,
    d.notes,
    sanitizeImageUrl(d.originalImg),
    sanitizeImageUrl(d.targetImg),
    now
  );

  res.status(201).json({ ok: true, id });
});

api.delete('/renovations/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const row = db
    .prepare('SELECT id, user_id FROM renovation_requests WHERE id = ?')
    .get(String(req.params.id)) as { id: string; user_id: string | null } | undefined;
  if (!row) {
    res.status(404).json({ error: 'Renovation request not found.' });
    return;
  }
  if (req.user!.role !== 'Admin' && row.user_id !== req.user!.sub) {
    res.status(403).json({ error: 'Not authorized to delete this plan.' });
    return;
  }
  db.prepare('DELETE FROM renovation_requests WHERE id = ?').run(row.id);
  res.json({ ok: true });
});

/* ---------------- 11. ADMIN API (RBAC: Admin ONLY) ---------------- */

api.get('/admin/stats', requireAuth, requireRoles('Admin'), (_req, res) => {
  const totalUsers = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  const totalProperties = (db.prepare('SELECT COUNT(*) as c FROM properties').get() as { c: number }).c;
  const activeListings = (
    db.prepare(`SELECT COUNT(*) as c FROM properties WHERE listing_status = 'Active'`).get() as { c: number }
  ).c;
  const pendingApprovals = (
    db.prepare(`SELECT COUNT(*) as c FROM properties WHERE listing_status = 'Pending'`).get() as { c: number }
  ).c;
  const totalBookings = (db.prepare('SELECT COUNT(*) as c FROM bookings').get() as { c: number }).c;
  const totalReviews = (db.prepare('SELECT COUNT(*) as c FROM reviews').get() as { c: number }).c;
  const totalMessages = (db.prepare('SELECT COUNT(*) as c FROM messages').get() as { c: number }).c;

  res.json({
    totalUsers,
    totalProperties,
    activeListings,
    pendingApprovals,
    totalBookings,
    totalReviews,
    totalMessages,
  });
});

api.get('/admin/users', requireAuth, requireRoles('Admin'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       ORDER BY u.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;
  res.json({ users: rows.map(mapUserWithProfileRow) });
});

api.post('/admin/users', requireAuth, requireRoles('Admin'), (req, res) => {
  const parsed = z
    .object({
      name: z.string().trim().min(2).max(120),
      email: z.string().trim().email().max(160),
      phone: z.string().trim().max(40).default(''),
      role: z.enum(ALL_ROLES as unknown as [UserRole, ...UserRole[]]),
      status: z.enum(['Active', 'Suspended', 'Pending Verification']).default('Active'),
      city: z.string().trim().max(120).default('Naushera, Soon Valley'),
      bio: z.string().trim().max(500).default(''),
      password: z.string().min(6).max(128).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const d = parsed.data;
  const cleanEmail = d.email.toLowerCase();
  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (exists) {
    res.status(409).json({ error: 'A user with this email already exists.' });
    return;
  }

  const id = `user-${crypto.randomUUID()}`;
  const now = new Date().toISOString().slice(0, 10);
  const pwHash = d.password ? hashPassword(d.password) : hashPassword(crypto.randomBytes(24).toString('hex'));

  db.prepare(`
    INSERT INTO users (id, full_name, email, password_hash, role, status, is_claimed_admin, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(id, d.name, cleanEmail, pwHash, d.role, d.status, now);

  db.prepare(`
    INSERT INTO profiles (user_id, phone, city, bio, avatar_initials, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, d.phone, d.city, d.bio, getInitials(d.name), now);

  const row = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(id) as Record<string, unknown>;
  res.status(201).json({ user: mapUserWithProfileRow(row) });
});

api.patch('/admin/users/:id', requireAuth, requireRoles('Admin'), (req, res) => {
  const userId = String(req.params.id);
  const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!existing) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const parsed = z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      role: z.enum(ALL_ROLES as unknown as [UserRole, ...UserRole[]]).optional(),
      status: z.enum(['Active', 'Suspended', 'Pending Verification']).optional(),
      phone: z.string().trim().max(40).optional(),
      city: z.string().trim().max(120).optional(),
      bio: z.string().trim().max(500).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return sendZodError(res, parsed.error);

  const d = parsed.data;
  const now = new Date().toISOString().slice(0, 10);
  if (d.name !== undefined) {
    db.prepare('UPDATE users SET full_name = ? WHERE id = ?').run(d.name, userId);
    db.prepare('UPDATE profiles SET avatar_initials = ?, updated_at = ? WHERE user_id = ?').run(
      getInitials(d.name),
      now,
      userId
    );
  }
  if (d.role !== undefined) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(d.role, userId);
  if (d.status !== undefined) db.prepare('UPDATE users SET status = ? WHERE id = ?').run(d.status, userId);
  if (d.phone !== undefined) db.prepare('UPDATE profiles SET phone = ?, updated_at = ? WHERE user_id = ?').run(d.phone, now, userId);
  if (d.city !== undefined) db.prepare('UPDATE profiles SET city = ?, updated_at = ? WHERE user_id = ?').run(d.city, now, userId);
  if (d.bio !== undefined) db.prepare('UPDATE profiles SET bio = ?, updated_at = ? WHERE user_id = ?').run(d.bio, now, userId);

  const row = db
    .prepare(
      `SELECT u.*, p.phone, p.city, p.bio, p.avatar_initials
       FROM users u LEFT JOIN profiles p ON p.user_id = u.id
       WHERE u.id = ?`
    )
    .get(userId) as Record<string, unknown>;
  res.json({ user: mapUserWithProfileRow(row) });
});

api.delete('/admin/users/:id', requireAuth, requireRoles('Admin'), (req: AuthenticatedRequest, res) => {
  const userId = String(req.params.id);
  if (userId === req.user!.sub) {
    res.status(400).json({ error: 'You cannot delete your own active Admin account.' });
    return;
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  res.json({ ok: true });
});

api.get('/admin/properties', requireAuth, requireRoles('Admin'), (_req, res) => {
  const rows = db.prepare('SELECT * FROM properties ORDER BY created_at DESC').all() as Array<
    Record<string, unknown>
  >;
  res.json({ properties: rows.map(mapPropertyRow) });
});

api.get('/admin/bookings', requireAuth, requireRoles('Admin'), (_req, res) => {
  const rows = db
    .prepare(
      `SELECT b.*, p.title AS property_title
       FROM bookings b LEFT JOIN properties p ON p.id = b.property_id
       ORDER BY b.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;
  res.json({ bookings: rows.map(mapBookingRow) });
});

api.get('/admin/reports', requireAuth, requireRoles('Admin'), (_req, res) => {
  const byCity = db
    .prepare('SELECT city, COUNT(*) as count, COALESCE(AVG(price), 0) as avgPrice FROM properties GROUP BY city ORDER BY count DESC')
    .all() as Array<{ city: string; count: number; avgPrice: number }>;

  const byType = db
    .prepare('SELECT property_type as type, COUNT(*) as count FROM properties GROUP BY property_type ORDER BY count DESC')
    .all() as Array<{ type: string; count: number }>;

  const bookingsByStatus = db
    .prepare('SELECT status, COUNT(*) as count FROM bookings GROUP BY status')
    .all() as Array<{ status: string; count: number }>;

  const usersByRole = db
    .prepare('SELECT role, COUNT(*) as count FROM users GROUP BY role')
    .all() as Array<{ role: string; count: number }>;

  res.json({ byCity, byType, bookingsByStatus, usersByRole });
});

export default api;
