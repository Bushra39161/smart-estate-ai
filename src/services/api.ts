import type {
  AppNotification,
  Booking,
  BookingStatus,
  DirectMessage,
  ListingStatus,
  Property,
  UserAccount,
  UserRole,
} from '../types';

export interface AuthResult {
  ok: boolean;
  user?: UserAccount;
  token?: string;
  error?: string;
}

export interface ReviewRecord {
  id: string;
  propertyId: string;
  userId?: string;
  reviewerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface RenovationPlanRecord {
  id: string;
  customerName: string;
  phone: string;
  spaceLabel: string;
  styleName: string;
  budgetRange: string;
  notes: string;
  originalImg: string;
  targetImg: string;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalProperties: number;
  activeListings: number;
  pendingApprovals: number;
  totalBookings: number;
  totalReviews: number;
  totalMessages: number;
}

// Hold JWT Bearer token strictly in JS memory (never in localStorage or sessionStorage)
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function getAuthToken(): string | null {
  return authToken;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<{ ok: boolean; status: number; data?: T; error?: string }> {
  const headers = new Headers(options.headers || {});
  if (authToken) {
    headers.set('Authorization', `Bearer ${authToken}`);
  }
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const res = await fetch(`/api${path}`, { ...options, headers });
    const text = await res.text();
    const json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: typeof json.error === 'string' ? json.error : `Request failed (${res.status})`,
      };
    }
    return { ok: true, status: res.status, data: json as T };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network error connecting to backend API.',
    };
  }
}

/* ---------- HEALTH ---------- */
export async function checkApiHealth() {
  return apiRequest<{ ok: boolean; database: string; adminSetupRequired: boolean }>('/health');
}

/* ---------- AUTH ---------- */
export async function apiRegister(payload: {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  city: string;
  role: UserRole;
}): Promise<AuthResult> {
  const res = await apiRequest<{ token: string; user: UserAccount }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok || !res.data) return { ok: false, error: res.error };
  setAuthToken(res.data.token);
  return { ok: true, user: res.data.user, token: res.data.token };
}

export async function apiLogin(email: string, password: string): Promise<AuthResult> {
  const res = await apiRequest<{ token: string; user: UserAccount }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok || !res.data) return { ok: false, error: res.error };
  setAuthToken(res.data.token);
  return { ok: true, user: res.data.user, token: res.data.token };
}

export async function apiSetupAdmin(payload: {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  city?: string;
}): Promise<AuthResult> {
  const res = await apiRequest<{ token: string; user: UserAccount }>('/auth/setup-admin', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  if (!res.ok || !res.data) return { ok: false, error: res.error };
  setAuthToken(res.data.token);
  return { ok: true, user: res.data.user, token: res.data.token };
}

export async function apiLogout() {
  if (authToken) {
    await apiRequest('/auth/logout', { method: 'POST' });
  }
  setAuthToken(null);
}

export async function apiChangePassword(currentPassword: string, newPassword: string) {
  return apiRequest<{ ok: boolean; message: string }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function apiForgotPassword(email: string) {
  return apiRequest<{ ok: boolean; message: string }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

/* ---------- PROFILE ---------- */
export async function apiUpdateProfile(patch: Partial<Pick<UserAccount, 'name' | 'phone' | 'city' | 'bio'>>) {
  return apiRequest<{ user: UserAccount }>('/users/profile', {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

/* ---------- PROPERTIES & SEARCH ---------- */
export async function apiFetchProperties() {
  return apiRequest<{ properties: Property[] }>('/properties');
}

export async function apiSearchProperties(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== '') sp.set(k, String(v));
  });
  return apiRequest<{ properties: Property[]; total: number; page: number; limit: number }>(
    `/search?${sp.toString()}`
  );
}

export async function apiCreateProperty(payload: Omit<Property, 'id' | 'createdAt'>) {
  return apiRequest<{ property: Property }>('/properties', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateProperty(id: string, patch: Partial<Property>) {
  return apiRequest<{ property: Property }>(`/properties/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(patch),
  });
}

export async function apiUpdatePropertyStatus(id: string, status: ListingStatus) {
  return apiRequest<{ ok: boolean }>(`/properties/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function apiDeleteProperty(id: string) {
  return apiRequest<{ ok: boolean }>(`/properties/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function apiUploadImages(files: File[]) {
  const form = new FormData();
  files.forEach((file) => form.append('images', file));
  return apiRequest<{ urls: string[] }>('/uploads', {
    method: 'POST',
    body: form,
  });
}

/* ---------- FAVORITES ---------- */
export async function apiFetchFavorites() {
  return apiRequest<{ propertyIds: string[] }>('/favorites');
}

export async function apiAddFavorite(propertyId: string) {
  return apiRequest<{ ok: boolean }>('/favorites', {
    method: 'POST',
    body: JSON.stringify({ propertyId }),
  });
}

export async function apiRemoveFavorite(propertyId: string) {
  return apiRequest<{ ok: boolean }>(`/favorites/${encodeURIComponent(propertyId)}`, {
    method: 'DELETE',
  });
}

/* ---------- BOOKINGS ---------- */
export async function apiFetchBookings() {
  return apiRequest<{ bookings: Booking[] }>('/bookings');
}

export async function apiCreateBooking(payload: Omit<Booking, 'id' | 'createdAt' | 'status'>) {
  return apiRequest<{ booking: Booking }>('/bookings', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSubmitBookingWebhook(payload: {
  fullName: string;
  phone: string;
  email: string;
  note: string;
  propertyId?: string;
  propertyTitle?: string;
  location?: string;
  price?: string;
  visitType?: string;
  date?: string;
  timeSlot?: string;
}) {
  return apiRequest<{ ok: boolean; status: number }>('/bookings/webhook', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiUpdateBookingStatus(id: string, status: BookingStatus) {
  return apiRequest<{ ok: boolean }>(`/bookings/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function apiDeleteBooking(id: string) {
  return apiRequest<{ ok: boolean }>(`/bookings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/* ---------- REVIEWS ---------- */
export async function apiFetchReviews(propertyId: string) {
  return apiRequest<{ reviews: ReviewRecord[]; averageRating: number; count: number }>(
    `/properties/${encodeURIComponent(propertyId)}/reviews`
  );
}

export async function apiSubmitReview(propertyId: string, rating: number, comment: string, reviewerName?: string) {
  return apiRequest<{ review: ReviewRecord; averageRating: number; count: number }>(
    `/properties/${encodeURIComponent(propertyId)}/reviews`,
    {
      method: 'POST',
      body: JSON.stringify({ rating, comment, reviewerName }),
    }
  );
}

/* ---------- NOTIFICATIONS ---------- */
export async function apiFetchNotifications() {
  return apiRequest<{ notifications: AppNotification[] }>('/notifications');
}

export async function apiMarkNotificationRead(id: string) {
  return apiRequest<{ ok: boolean }>(`/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function apiMarkAllNotificationsRead() {
  return apiRequest<{ ok: boolean }>('/notifications/read-all', {
    method: 'PATCH',
  });
}

export async function apiDeleteNotification(id: string) {
  return apiRequest<{ ok: boolean }>(`/notifications/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/* ---------- MESSAGES & INQUIRIES ---------- */
export type ApiMessageRecord = DirectMessage & {
  senderEmail?: string;
  senderPhone?: string;
  subject?: string;
};

export async function apiFetchMessages() {
  return apiRequest<{ messages: ApiMessageRecord[] }>('/messages');
}

export async function apiMarkMessageRead(id: string) {
  return apiRequest<{ ok: boolean }>(`/messages/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  });
}

export async function apiDeleteMessage(id: string) {
  return apiRequest<{ ok: boolean }>(`/messages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function apiSendInquiry(payload: {
  senderName: string;
  senderEmail?: string;
  senderPhone?: string;
  subject: string;
  body: string;
}) {
  return apiRequest<{ ok: boolean; id: string }>('/inquiries', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSubmitContactWebhook(payload: {
  fullName: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
}) {
  return apiRequest<{ ok: boolean; status: number }>('/contact/webhook', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiSubmitPropertyInquiryWebhook(payload: {
  fullName: string;
  email: string;
  phone: string;
  message: string;
  propertyId: string;
  propertyTitle: string;
  location: string;
  price: string;
  purpose: string;
}) {
  return apiRequest<{ ok: boolean; status: number }>('/inquiries/webhook', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/* ---------- RENOVATION REQUESTS ---------- */
export async function apiFetchRenovations() {
  return apiRequest<{ plans: RenovationPlanRecord[] }>('/renovations');
}

export async function apiCreateRenovation(plan: Omit<RenovationPlanRecord, 'id' | 'createdAt'>) {
  return apiRequest<{ ok: boolean; id: string }>('/renovations', {
    method: 'POST',
    body: JSON.stringify(plan),
  });
}

export async function apiDeleteRenovation(id: string) {
  return apiRequest<{ ok: boolean }>(`/renovations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

/* ---------- ADMIN ---------- */
export async function apiAdminStats() {
  return apiRequest<AdminStats>('/admin/stats');
}

export async function apiAdminUsers() {
  return apiRequest<{ users: UserAccount[] }>('/admin/users');
}

export async function apiAdminCreateUser(payload: Omit<UserAccount, 'id' | 'joinedDate' | 'avatarInitials'>) {
  return apiRequest<{ user: UserAccount }>('/admin/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function apiAdminUpdateUser(id: string, patch: Partial<UserAccount>) {
  return apiRequest<{ user: UserAccount }>(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export async function apiAdminDeleteUser(id: string) {
  return apiRequest<{ ok: boolean }>(`/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
