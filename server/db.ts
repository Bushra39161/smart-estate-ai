import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import {
  INITIAL_BOOKINGS,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROPERTIES,
  INITIAL_USERS,
} from '../src/data/mockData';
import {
  generateRandomUnusablePasswordHash,
  getInitials,
  hashPassword,
} from './security';
import { getPropertyCoordinates, isValidCoordinate } from '../src/utils/propertyCoordinates';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
export const DB_PATH = path.resolve(DATA_DIR, 'smart_estate.sqlite');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new DatabaseSync(DB_PATH);

export function initDatabase(): void {
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA journal_mode = WAL;');

  // 8 Core Requested Tables + supporting tables (messages, renovation_requests, password_resets)
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('Buyer', 'Seller', 'Tenant', 'Property Dealer', 'Admin')),
      status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Suspended', 'Pending Verification')),
      is_claimed_admin INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY,
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT 'Naushera, Soon Valley',
      bio TEXT NOT NULL DEFAULT '',
      avatar_initials TEXT NOT NULL DEFAULT 'SE',
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('sale', 'rent')),
      property_type TEXT NOT NULL,
      price REAL NOT NULL CHECK (price >= 0),
      currency TEXT NOT NULL DEFAULT 'Rs.',
      location TEXT NOT NULL,
      city TEXT NOT NULL,
      neighborhood TEXT NOT NULL DEFAULT '',
      latitude REAL,
      longitude REAL,
      bedrooms INTEGER NOT NULL DEFAULT 1,
      bathrooms INTEGER NOT NULL DEFAULT 1,
      covered_area_sqft REAL NOT NULL DEFAULT 0,
      plot_size_label TEXT NOT NULL DEFAULT '',
      plot_size_sqft REAL NOT NULL DEFAULT 0,
      year_built INTEGER NOT NULL DEFAULT 2024,
      parking_spaces INTEGER NOT NULL DEFAULT 1,
      furnished TEXT NOT NULL DEFAULT 'Semi-Furnished',
      facilities_json TEXT NOT NULL DEFAULT '[]',
      description TEXT NOT NULL DEFAULT '',
      availability TEXT NOT NULL DEFAULT 'Available',
      listing_status TEXT NOT NULL DEFAULT 'Pending' CHECK (listing_status IN ('Active', 'Pending', 'Sold', 'Rented', 'Rejected')),
      featured INTEGER NOT NULL DEFAULT 0,
      seller_id TEXT,
      seller_name TEXT NOT NULL DEFAULT 'Smart Estate Representative',
      seller_role TEXT NOT NULL DEFAULT 'Property Dealer',
      seller_phone TEXT NOT NULL DEFAULT '',
      seller_email TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS property_images (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL,
      image_url TEXT NOT NULL,
      is_local_upload INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      property_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (user_id, property_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL,
      user_id TEXT,
      visitor_name TEXT NOT NULL,
      visitor_email TEXT NOT NULL,
      visitor_phone TEXT NOT NULL,
      visit_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      visit_type TEXT NOT NULL DEFAULT 'In-Person',
      notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Confirmed', 'Rejected', 'Cancelled', 'Completed')),
      created_at TEXT NOT NULL,
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL,
      user_id TEXT,
      reviewer_name TEXT NOT NULL,
      rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE (property_id, user_id),
      FOREIGN KEY (property_id) REFERENCES properties(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'System',
      target_page TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      sender_user_id TEXT,
      sender_name TEXT NOT NULL,
      sender_email TEXT NOT NULL DEFAULT '',
      sender_phone TEXT NOT NULL DEFAULT '',
      sender_role TEXT NOT NULL DEFAULT 'Inquiry',
      property_title TEXT NOT NULL DEFAULT 'General Inquiry',
      subject TEXT NOT NULL DEFAULT 'Inquiry',
      body TEXT NOT NULL,
      unread INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS renovation_requests (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      customer_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      space_label TEXT NOT NULL,
      style_name TEXT NOT NULL,
      budget_range TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      original_img TEXT NOT NULL DEFAULT '',
      target_img TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS password_resets (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
    CREATE INDEX IF NOT EXISTS idx_properties_purpose ON properties(purpose);
    CREATE INDEX IF NOT EXISTS idx_properties_type ON properties(property_type);
    CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(listing_status);
    CREATE INDEX IF NOT EXISTS idx_properties_price ON properties(price);
    CREATE INDEX IF NOT EXISTS idx_property_images_prop ON property_images(property_id);
    CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings(user_id);
    CREATE INDEX IF NOT EXISTS idx_bookings_prop ON bookings(property_id);
    CREATE INDEX IF NOT EXISTS idx_reviews_prop ON reviews(property_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
  `);

  ensurePropertyCoordinateColumns();
  seedInitialData();
  backfillPropertyCoordinates();
  syncEnvAdmin();
}

function ensurePropertyCoordinateColumns(): void {
  const cols = db.prepare('PRAGMA table_info(properties)').all() as Array<{ name: string }>;
  const names = new Set(cols.map((c) => c.name));
  if (!names.has('latitude')) {
    db.exec('ALTER TABLE properties ADD COLUMN latitude REAL;');
  }
  if (!names.has('longitude')) {
    db.exec('ALTER TABLE properties ADD COLUMN longitude REAL;');
  }
}

function backfillPropertyCoordinates(): void {
  const rows = db
    .prepare(
      'SELECT id, city, neighborhood, location, latitude, longitude FROM properties WHERE latitude IS NULL OR longitude IS NULL OR (latitude = 0 AND longitude = 0)'
    )
    .all() as Array<{
    id: string;
    city: string;
    neighborhood: string;
    location: string;
    latitude: number | null;
    longitude: number | null;
  }>;

  if (rows.length === 0) return;

  const updateStmt = db.prepare('UPDATE properties SET latitude = ?, longitude = ? WHERE id = ?');
  for (const row of rows) {
    const coords = getPropertyCoordinates({
      id: row.id,
      city: row.city,
      neighborhood: row.neighborhood,
      location: row.location,
      latitude: isValidCoordinate(row.latitude, row.longitude) ? Number(row.latitude) : undefined,
      longitude: isValidCoordinate(row.latitude, row.longitude) ? Number(row.longitude) : undefined,
    });
    updateStmt.run(coords.lat, coords.lng, row.id);
  }
}

function seedInitialData(): void {
  const userCount = (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT OR IGNORE INTO users (id, full_name, email, password_hash, role, status, is_claimed_admin, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertProfile = db.prepare(`
      INSERT OR IGNORE INTO profiles (user_id, phone, city, bio, avatar_initials, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    for (const u of INITIAL_USERS) {
      // Seeded users receive unusable random hashes (never hardcoded passwords)
      insertUser.run(
        u.id,
        u.name,
        u.email.toLowerCase(),
        generateRandomUnusablePasswordHash(),
        u.role,
        u.status,
        0,
        u.joinedDate
      );
      insertProfile.run(
        u.id,
        u.phone,
        u.city,
        u.bio,
        u.avatarInitials || getInitials(u.name),
        u.joinedDate
      );
    }
  }

  const propCount = (db.prepare('SELECT COUNT(*) as c FROM properties').get() as { c: number }).c;
  if (propCount === 0) {
    const insertProp = db.prepare(`
      INSERT OR IGNORE INTO properties (
        id, title, purpose, property_type, price, currency, location, city, neighborhood,
        latitude, longitude,
        bedrooms, bathrooms, covered_area_sqft, plot_size_label, plot_size_sqft,
        year_built, parking_spaces, furnished, facilities_json, description,
        availability, listing_status, featured, seller_id, seller_name, seller_role,
        seller_phone, seller_email, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertImg = db.prepare(`
      INSERT OR IGNORE INTO property_images (id, property_id, image_url, is_local_upload, sort_order, created_at)
      VALUES (?, ?, ?, 0, ?, ?)
    `);

    const userExistsStmt = db.prepare('SELECT id FROM users WHERE id = ?');

    for (const p of INITIAL_PROPERTIES) {
      const sellerExists = Boolean(userExistsStmt.get(p.sellerId));
      const coords = getPropertyCoordinates(p);
      insertProp.run(
        p.id,
        p.title,
        p.purpose,
        p.type,
        p.price,
        p.currency,
        p.location,
        p.city,
        p.neighborhood,
        coords.lat,
        coords.lng,
        p.bedrooms,
        p.bathrooms,
        p.coveredAreaSqft,
        p.plotSizeLabel,
        p.plotSizeSqft,
        p.yearBuilt,
        p.parkingSpaces,
        p.furnished,
        JSON.stringify(p.facilities),
        p.description,
        p.availability,
        p.listingStatus,
        p.featured ? 1 : 0,
        sellerExists ? p.sellerId : null,
        p.sellerName,
        p.sellerRole,
        p.sellerPhone,
        p.sellerEmail,
        p.createdAt
      );
      p.images.forEach((imgUrl, idx) => {
        insertImg.run(`${p.id}-img-${idx}`, p.id, imgUrl, idx, p.createdAt);
      });
    }
  }

  const bookingCount = (db.prepare('SELECT COUNT(*) as c FROM bookings').get() as { c: number }).c;
  if (bookingCount === 0) {
    const insertBooking = db.prepare(`
      INSERT OR IGNORE INTO bookings (
        id, property_id, user_id, visitor_name, visitor_email, visitor_phone,
        visit_date, time_slot, visit_type, notes, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const propExistsStmt = db.prepare('SELECT id FROM properties WHERE id = ?');
    const userExistsStmt = db.prepare('SELECT id FROM users WHERE id = ?');

    for (const b of INITIAL_BOOKINGS) {
      if (!propExistsStmt.get(b.propertyId)) continue;
      const userExists = Boolean(userExistsStmt.get(b.userId));
      insertBooking.run(
        b.id,
        b.propertyId,
        userExists ? b.userId : null,
        b.visitorName,
        b.visitorEmail,
        b.visitorPhone,
        b.date,
        b.timeSlot,
        b.visitType,
        b.notes,
        b.status,
        b.createdAt
      );
    }
  }

  const notifCount = (db.prepare('SELECT COUNT(*) as c FROM notifications').get() as { c: number }).c;
  if (notifCount === 0) {
    const insertNotif = db.prepare(`
      INSERT OR IGNORE INTO notifications (id, user_id, title, message, category, target_page, is_read, created_at)
      VALUES (?, NULL, ?, ?, ?, ?, ?, ?)
    `);
    for (const n of INITIAL_NOTIFICATIONS) {
      insertNotif.run(n.id, n.title, n.message, n.category, n.targetPage ?? null, n.read ? 1 : 0, n.time);
    }
  }

  const msgCount = (db.prepare('SELECT COUNT(*) as c FROM messages').get() as { c: number }).c;
  if (msgCount === 0) {
    const insertMsg = db.prepare(`
      INSERT OR IGNORE INTO messages (
        id, sender_user_id, sender_name, sender_email, sender_phone,
        sender_role, property_title, subject, body, unread, created_at
      ) VALUES (?, NULL, ?, '', '', ?, ?, ?, ?, ?, ?)
    `);
    for (const m of INITIAL_MESSAGES) {
      insertMsg.run(m.id, m.senderName, m.senderRole, m.propertyTitle, m.propertyTitle, m.body, m.unread ? 1 : 0, m.time);
    }
  }
}

function syncEnvAdmin(): void {
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = (process.env.ADMIN_PASSWORD || '').trim();
  if (!adminEmail || !adminPassword) return;

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(adminEmail) as { id: string } | undefined;
  const now = new Date().toISOString().slice(0, 10);
  const pwHash = hashPassword(adminPassword);

  if (existing) {
    db.prepare(`UPDATE users SET password_hash = ?, role = 'Admin', status = 'Active', is_claimed_admin = 1 WHERE id = ?`).run(
      pwHash,
      existing.id
    );
  } else {
    const adminId = 'admin-env-root';
    db.prepare(`
      INSERT INTO users (id, full_name, email, password_hash, role, status, is_claimed_admin, created_at)
      VALUES (?, ?, ?, ?, 'Admin', 'Active', 1, ?)
    `).run(adminId, 'Smart Estate Admin', adminEmail, pwHash, now);
    db.prepare(`
      INSERT OR REPLACE INTO profiles (user_id, phone, city, bio, avatar_initials, updated_at)
      VALUES (?, '', 'Naushera, Soon Valley', 'System Administrator', 'SA', ?)
    `).run(adminId, now);
  }
}

export function isAdminSetupRequired(): boolean {
  if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0) {
    return false;
  }
  const claimed = db.prepare(`SELECT id FROM users WHERE role = 'Admin' AND is_claimed_admin = 1 LIMIT 1`).get();
  return !claimed;
}

export function mapPropertyRow(row: Record<string, unknown>) {
  const id = String(row.id);
  const images = (
    db
      .prepare('SELECT image_url FROM property_images WHERE property_id = ? ORDER BY sort_order ASC, created_at ASC')
      .all(id) as Array<{ image_url: string }>
  ).map((r) => r.image_url);

  let facilities: string[] = [];
  try {
    const parsed = JSON.parse(String(row.facilities_json || '[]'));
    if (Array.isArray(parsed)) facilities = parsed.map(String);
  } catch {
    facilities = [];
  }

  const fallbackCoords = getPropertyCoordinates({
    id,
    city: String(row.city),
    neighborhood: String(row.neighborhood || ''),
    location: String(row.location),
    latitude: isValidCoordinate(row.latitude, row.longitude) ? Number(row.latitude) : undefined,
    longitude: isValidCoordinate(row.latitude, row.longitude) ? Number(row.longitude) : undefined,
  });

  return {
    id,
    title: String(row.title),
    purpose: String(row.purpose) === 'rent' ? 'rent' : 'sale',
    price: Number(row.price),
    currency: String(row.currency || 'Rs.'),
    location: String(row.location),
    city: String(row.city),
    neighborhood: String(row.neighborhood || ''),
    latitude: fallbackCoords.lat,
    longitude: fallbackCoords.lng,
    type: String(row.property_type),
    bedrooms: Number(row.bedrooms),
    bathrooms: Number(row.bathrooms),
    coveredAreaSqft: Number(row.covered_area_sqft),
    plotSizeLabel: String(row.plot_size_label || ''),
    plotSizeSqft: Number(row.plot_size_sqft || 0),
    yearBuilt: Number(row.year_built || 2024),
    parkingSpaces: Number(row.parking_spaces || 1),
    furnished: String(row.furnished || 'Semi-Furnished'),
    facilities,
    description: String(row.description || ''),
    images: images.length > 0 ? images : ['/assets/aistudio/House13_408f2aaa.jpeg'],
    availability: String(row.availability || 'Available'),
    listingStatus: String(row.listing_status || 'Pending'),
    featured: Boolean(row.featured),
    sellerId: String(row.seller_id || 'owner'),
    sellerName: String(row.seller_name || 'Smart Estate Representative'),
    sellerRole: String(row.seller_role || 'Property Dealer'),
    sellerPhone: String(row.seller_phone || ''),
    sellerEmail: String(row.seller_email || ''),
    createdAt: String(row.created_at || new Date().toISOString().slice(0, 10)),
  };
}

export function mapUserWithProfileRow(row: Record<string, unknown>) {
  const name = String(row.full_name || 'Member');
  return {
    id: String(row.id),
    name,
    email: String(row.email),
    phone: String(row.phone || 'Not provided'),
    role: String(row.role),
    status: String(row.status || 'Active'),
    joinedDate: String(row.created_at || '').slice(0, 10),
    city: String(row.city || 'Naushera, Soon Valley'),
    bio: String(row.bio || ''),
    avatarInitials: String(row.avatar_initials || getInitials(name)),
  };
}

export function createNotification(input: {
  userId?: string | null;
  title: string;
  message: string;
  category?: string;
  targetPage?: string | null;
}) {
  const id = `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
  const now = new Date().toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' });
  db.prepare(`
    INSERT INTO notifications (id, user_id, title, message, category, target_page, is_read, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(
    id,
    input.userId ?? null,
    input.title,
    input.message,
    input.category || 'System',
    input.targetPage ?? null,
    now
  );
  return {
    id,
    title: input.title,
    message: input.message,
    category: input.category || 'System',
    time: now,
    read: false,
    targetPage: input.targetPage ?? undefined,
  };
}
