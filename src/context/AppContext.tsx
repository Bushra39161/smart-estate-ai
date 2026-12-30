import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  AppNotification,
  Booking,
  BookingStatus,
  ContactInquiry,
  DirectMessage,
  FilterPreset,
  ListingStatus,
  PageId,
  Property,
  UserAccount,
  UserRole,
} from '../types';
import {
  INITIAL_PROPERTIES,
} from '../data/mockData';
import {
  AuthResult,
  apiAddFavorite,
  apiAdminCreateUser,
  apiAdminDeleteUser,
  apiAdminUpdateUser,
  apiAdminUsers,
  apiCreateBooking,
  apiCreateProperty,
  apiDeleteBooking,
  apiDeleteMessage,
  apiDeleteNotification,
  apiDeleteProperty,
  apiFetchBookings,
  apiFetchFavorites,
  apiFetchMessages,
  apiFetchNotifications,
  apiFetchProperties,
  apiForgotPassword,
  apiLogin,
  apiLogout,
  apiMarkAllNotificationsRead,
  apiMarkMessageRead,
  apiMarkNotificationRead,
  apiRegister,
  apiRemoveFavorite,
  apiSendInquiry,
  apiSetupAdmin,
  apiUpdateBookingStatus,
  apiUpdateProfile,
  apiUpdateProperty,
  apiUpdatePropertyStatus,
  getAuthToken,
} from '../services/api';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface AppContextValue {
  page: PageId;
  navigate: (page: PageId, options?: { propertyId?: string; preset?: FilterPreset; compareA?: string; compareB?: string }) => void;
  selectedPropertyId: string;
  setSelectedPropertyId: (id: string) => void;
  filterPreset: FilterPreset;
  clearFilterPreset: () => void;

  compareLeftId: string;
  compareRightId: string;
  setCompareLeftId: (id: string) => void;
  setCompareRightId: (id: string) => void;
  clearComparison: () => void;
  addToCompareQuick: (id: string) => void;

  properties: Property[];
  addProperty: (property: Omit<Property, 'id' | 'createdAt'>) => Property;
  updateProperty: (id: string, patch: Partial<Property>) => void;
  updatePropertyStatus: (id: string, status: ListingStatus) => void;
  deleteProperty: (id: string) => void;

  favorites: string[];
  toggleFavorite: (id: string) => void;

  users: UserAccount[];
  currentUser: UserAccount | null;
  isAuthenticated: boolean;
  loginWithEmail: (email: string, password: string) => Promise<AuthResult>;
  signupWithEmail: (payload: { name: string; email: string; password: string; phone: string; role: UserRole; city: string }) => Promise<AuthResult>;
  setupAdminAccount: (payload: { fullName: string; email: string; password: string; phone?: string; city?: string }) => Promise<AuthResult>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => void;
  updateCurrentUser: (patch: Partial<UserAccount>) => void;
  addUserAdmin: (user: Omit<UserAccount, 'id' | 'joinedDate' | 'avatarInitials'>) => void;
  updateUserAdmin: (id: string, patch: Partial<UserAccount>) => void;
  deleteUserAdmin: (id: string) => void;

  bookings: Booking[];
  createBooking: (booking: Omit<Booking, 'id' | 'createdAt' | 'status'>) => Booking;
  registerSavedBooking: (booking: Booking) => void;
  updateBookingStatus: (id: string, status: BookingStatus) => void;
  deleteBooking: (id: string) => void;

  notifications: AppNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  deleteNotification: (id: string) => void;
  pushNotification: (n: Omit<AppNotification, 'id' | 'read' | 'time'>) => void;

  messages: DirectMessage[];
  sendMessage: (recipient: string, propertyTitle: string, body: string) => void;
  markMessageRead: (id: string) => void;

  inquiries: ContactInquiry[];
  addInquiry: (payload: Omit<ContactInquiry, 'id' | 'createdAt'>) => ContactInquiry;
  deleteInquiry: (id: string) => void;

  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const ADMIN_PAGES: PageId[] = [
  'admin',
  'admin-properties',
  'admin-users',
  'admin-bookings',
  'admin-reports',
];

const USER_PRIVATE_PAGES: PageId[] = ['dashboard', 'favorites', 'notifications'];

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPage] = useState<PageId>('home');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>(INITIAL_PROPERTIES[0].id);
  const [filterPreset, setFilterPreset] = useState<FilterPreset>({});
  const [compareLeftId, setCompareLeftId] = useState<string>('prop-101');
  const [compareRightId, setCompareRightId] = useState<string>('prop-103');

  const [properties, setProperties] = useState<Property[]>(INITIAL_PROPERTIES);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [inquiries, setInquiries] = useState<ContactInquiry[]>([]);
  const [toast, setToast] = useState<ToastState | null>(null);

  const currentUser = currentUserId ? users.find((u) => u.id === currentUserId) ?? null : null;
  const isAuthenticated = Boolean(currentUser && getAuthToken());

  const refreshPublicData = async () => {
    const propsRes = await apiFetchProperties();
    if (propsRes.ok && propsRes.data) {
      setProperties(propsRes.data.properties);
      if (propsRes.data.properties.length > 0) {
        setSelectedPropertyId((prev) =>
          propsRes.data!.properties.some((p) => p.id === prev) ? prev : propsRes.data!.properties[0].id
        );
      }
    }
  };

  const refreshAuthedData = async (role?: UserRole) => {
    const [propsRes, favRes, bookRes, notifRes, msgRes] = await Promise.all([
      apiFetchProperties(),
      apiFetchFavorites(),
      apiFetchBookings(),
      apiFetchNotifications(),
      apiFetchMessages(),
    ]);
    if (propsRes.ok && propsRes.data) {
      setProperties(propsRes.data.properties);
      if (propsRes.data.properties.length > 0) {
        setSelectedPropertyId((prev) =>
          propsRes.data!.properties.some((p) => p.id === prev) ? prev : propsRes.data!.properties[0].id
        );
      }
    }
    if (favRes.ok && favRes.data) setFavorites(favRes.data.propertyIds);
    if (bookRes.ok && bookRes.data) setBookings(bookRes.data.bookings);
    if (notifRes.ok && notifRes.data) setNotifications(notifRes.data.notifications);
    if (msgRes.ok && msgRes.data) {
      setMessages(msgRes.data.messages);
      if (role === 'Admin') {
        setInquiries(
          msgRes.data.messages.map((m) => ({
            id: m.id,
            name: m.senderName,
            email: m.senderEmail || '',
            phone: m.senderPhone || '',
            topic: m.subject || m.propertyTitle || 'General Inquiry',
            message: m.body,
            deliveryStatus: 'Saved Locally',
            createdAt: m.time,
          }))
        );
      }
    }

    if (role === 'Admin') {
      const usersRes = await apiAdminUsers();
      if (usersRes.ok && usersRes.data) setUsers(usersRes.data.users);
    }
  };

  useEffect(() => {
    void refreshPublicData();
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace('#', '').split('?')[0] as PageId;
      const valid: PageId[] = [
        'home', 'buy', 'rent', 'sell', 'property-details', 'ai-finder', 'compare',
        'book-visit', 'about', 'contact', 'ai-assistant', 'ai-renovation', 'ai-valuation',
        'login', 'signup', 'dashboard', 'favorites', 'notifications',
        'admin', 'admin-properties', 'admin-users', 'admin-bookings', 'admin-reports',
      ];
      if (!hash || !valid.includes(hash)) {
        setPage('home');
        return;
      }
      if (ADMIN_PAGES.includes(hash) && (!getAuthToken() || currentUser?.role !== 'Admin')) {
        setPage('login');
        if (window.location.hash !== '#login') {
          window.location.hash = 'login';
        }
        return;
      }
      if (USER_PRIVATE_PAGES.includes(hash) && !getAuthToken()) {
        setPage('login');
        if (window.location.hash !== '#login') {
          window.location.hash = 'login';
        }
        return;
      }
      setPage(hash);
    };
    onHashChange();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [currentUser?.role]);

  const showToast = (message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev && prev.id === id ? null : prev));
    }, 3400);
  };

  const navigate = (
    nextPage: PageId,
    options?: { propertyId?: string; preset?: FilterPreset; compareA?: string; compareB?: string }
  ) => {
    const authed = Boolean(getAuthToken());
    if (ADMIN_PAGES.includes(nextPage)) {
      if (!authed) {
        showToast('Please sign in with your Admin account to open the Admin Dashboard.', 'info');
        setPage('login');
        if (window.location.hash !== '#login') {
          window.location.hash = 'login';
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (currentUser?.role !== 'Admin') {
        showToast('Only authorized Administrators can access the Admin Dashboard.', 'error');
        return;
      }
    }
    if (USER_PRIVATE_PAGES.includes(nextPage) && !authed) {
      showToast('Please sign in to access your account page.', 'info');
      setPage('login');
      if (window.location.hash !== '#login') {
        window.location.hash = 'login';
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (options?.propertyId) setSelectedPropertyId(options.propertyId);
    if (options?.preset) setFilterPreset(options.preset);
    if (options?.compareA) setCompareLeftId(options.compareA);
    if (options?.compareB) setCompareRightId(options.compareB);
    setPage(nextPage);
    if (window.location.hash !== `#${nextPage}`) {
      window.location.hash = nextPage;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilterPreset = () => setFilterPreset({});

  const clearComparison = () => {
    setCompareLeftId('');
    setCompareRightId('');
    showToast('Comparison cleared. Choose Property A and Property B.', 'info');
  };

  const addToCompareQuick = (id: string) => {
    if (!compareLeftId || compareLeftId === id) {
      setCompareLeftId(id);
      showToast('Added as Property A in comparison.', 'success');
    } else if (!compareRightId || compareRightId === id) {
      setCompareRightId(id);
      showToast('Added as Property B in comparison.', 'success');
    } else {
      setCompareRightId(id);
      showToast('Replaced Property B in comparison.', 'info');
    }
  };

  const pushNotification = (n: Omit<AppNotification, 'id' | 'read' | 'time'>) => {
    setNotifications((prev) => [
      { ...n, id: `notif-${Date.now()}`, read: false, time: 'Just now' },
      ...prev,
    ]);
  };

  const upsertLocalUser = (account: UserAccount) => {
    setUsers((prev) => {
      const idx = prev.findIndex(
        (u) => u.id === account.id || u.email.toLowerCase() === account.email.toLowerCase()
      );
      if (idx === -1) return [account, ...prev];
      const next = [...prev];
      next[idx] = account;
      return next;
    });
  };

  const addProperty = (payload: Omit<Property, 'id' | 'createdAt'>): Property => {
    const temp: Property = {
      ...payload,
      id: `prop-${Date.now()}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setProperties((prev) => [temp, ...prev]);

    void apiCreateProperty(payload).then((res) => {
      if (res.ok && res.data?.property) {
        const saved = res.data.property;
        setProperties((prev) => prev.map((p) => (p.id === temp.id ? saved : p)));
        showToast('Property saved to SQLite database!', 'success');
        void apiFetchNotifications().then((n) => n.ok && n.data && setNotifications(n.data.notifications));
      } else {
        setProperties((prev) => prev.filter((p) => p.id !== temp.id));
        showToast(res.error || 'Please sign in to save a property listing to SQLite.', 'error');
      }
    });
    return temp;
  };

  const updateProperty = (id: string, patch: Partial<Property>) => {
    setProperties((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
    void apiUpdateProperty(id, patch).then((res) => {
      if (res.ok && res.data?.property) {
        setProperties((prev) => prev.map((p) => (p.id === id ? res.data!.property : p)));
        showToast('Property updated in database.', 'success');
      } else {
        showToast(res.error || 'Sign in as owner/Admin to edit this listing.', 'error');
        void refreshPublicData();
      }
    });
  };

  const updatePropertyStatus = (id: string, status: ListingStatus) => {
    setProperties((prev) => prev.map((p) => (p.id === id ? { ...p, listingStatus: status } : p)));
    void apiUpdatePropertyStatus(id, status).then((res) => {
      if (res.ok) {
        showToast(`Listing status updated to ${status}.`, 'success');
      } else {
        showToast(res.error || 'Not authorized to change listing status.', 'error');
        void refreshPublicData();
      }
    });
  };

  const deleteProperty = (id: string) => {
    setProperties((prev) => prev.filter((p) => p.id !== id));
    setFavorites((prev) => prev.filter((fid) => fid !== id));
    if (compareLeftId === id) setCompareLeftId('');
    if (compareRightId === id) setCompareRightId('');
    void apiDeleteProperty(id).then((res) => {
      if (res.ok) {
        showToast('Property deleted from SQLite database.', 'info');
      } else {
        showToast(res.error || 'Not authorized to delete this listing.', 'error');
        void refreshPublicData();
      }
    });
  };

  const toggleFavorite = (id: string) => {
    if (!currentUserId) {
      showToast('Please sign in to save favorite properties.', 'error');
      navigate('login');
      return;
    }
    const exists = favorites.includes(id);
    if (exists) {
      setFavorites((prev) => prev.filter((fid) => fid !== id));
      void apiRemoveFavorite(id).then((res) => {
        if (res.ok) showToast('Removed from Saved Properties.', 'info');
        else showToast(res.error || 'Could not update favorites.', 'error');
      });
    } else {
      setFavorites((prev) => [id, ...prev]);
      void apiAddFavorite(id).then((res) => {
        if (res.ok) showToast('Saved to your Favorites in SQLite.', 'success');
        else showToast(res.error || 'Could not save favorite.', 'error');
      });
    }
  };

  const loginWithEmail = async (email: string, password: string): Promise<AuthResult> => {
    const res = await apiLogin(email, password);
    if (!res.ok || !res.user) return res;

    upsertLocalUser(res.user);
    setCurrentUserId(res.user.id);
    await refreshAuthedData(res.user.role);
    showToast(`Signed in as ${res.user.name} (${res.user.role}).`, 'success');
    return res;
  };

  const signupWithEmail = async (payload: {
    name: string;
    email: string;
    password: string;
    phone: string;
    role: UserRole;
    city: string;
  }): Promise<AuthResult> => {
    const res = await apiRegister({
      fullName: payload.name,
      email: payload.email,
      password: payload.password,
      phone: payload.phone,
      city: payload.city,
      role: payload.role,
    });
    if (!res.ok || !res.user) return res;

    upsertLocalUser(res.user);
    setCurrentUserId(res.user.id);
    await refreshAuthedData(res.user.role);
    showToast(`Account created & saved to SQLite for ${res.user.name}!`, 'success');
    return res;
  };

  const setupAdminAccount = async (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    city?: string;
  }): Promise<AuthResult> => {
    const res = await apiSetupAdmin(payload);
    if (!res.ok || !res.user) return res;

    upsertLocalUser(res.user);
    setCurrentUserId(res.user.id);
    await refreshAuthedData('Admin');
    showToast('Admin account claimed & saved to SQLite!', 'success');
    return res;
  };

  const requestPasswordReset = async (email: string) => {
    const res = await apiForgotPassword(email);
    if (res.ok && res.data) return { ok: true, message: res.data.message };
    return { ok: false, message: res.error || 'Could not process reset request.' };
  };

  const logout = () => {
    void apiLogout();
    setCurrentUserId(null);
    setUsers([]);
    setFavorites([]);
    setBookings([]);
    setNotifications([]);
    setMessages([]);
    setInquiries([]);
    setPage('home');
    if (window.location.hash !== '#home') {
      window.location.hash = 'home';
    }
    void refreshPublicData();
    showToast('Signed out successfully.', 'info');
  };

  const updateCurrentUser = (patch: Partial<UserAccount>) => {
    if (!currentUserId) return;
    setUsers((prev) => prev.map((u) => (u.id === currentUserId ? { ...u, ...patch } : u)));
    void apiUpdateProfile({
      name: patch.name,
      phone: patch.phone,
      city: patch.city,
      bio: patch.bio,
    }).then((res) => {
      if (res.ok && res.data?.user) {
        upsertLocalUser(res.data.user);
        showToast('Profile saved to SQLite database.', 'success');
      } else {
        showToast(res.error || 'Please sign in to save profile changes.', 'error');
      }
    });
  };

  const addUserAdmin = (payload: Omit<UserAccount, 'id' | 'joinedDate' | 'avatarInitials'>) => {
    void apiAdminCreateUser(payload).then((res) => {
      if (res.ok && res.data?.user) {
        setUsers((prev) => [res.data!.user, ...prev]);
        showToast(`Added user ${res.data.user.name} to SQLite.`, 'success');
      } else {
        showToast(res.error || 'Admin sign-in required to add users.', 'error');
      }
    });
  };

  const updateUserAdmin = (id: string, patch: Partial<UserAccount>) => {
    void apiAdminUpdateUser(id, patch).then((res) => {
      if (res.ok && res.data?.user) {
        setUsers((prev) => prev.map((u) => (u.id === id ? res.data!.user : u)));
        showToast('User updated in SQLite.', 'success');
      } else {
        showToast(res.error || 'Admin sign-in required to edit users.', 'error');
      }
    });
  };

  const deleteUserAdmin = (id: string) => {
    void apiAdminDeleteUser(id).then((res) => {
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== id));
        if (currentUserId === id) setCurrentUserId(null);
        showToast('User deleted from SQLite.', 'info');
      } else {
        showToast(res.error || 'Admin sign-in required to delete users.', 'error');
      }
    });
  };

  const createBooking = (payload: Omit<Booking, 'id' | 'createdAt' | 'status'>): Booking => {
    const temp: Booking = {
      ...payload,
      id: `book-${Date.now()}`,
      status: 'Pending',
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setBookings((prev) => [temp, ...prev]);
    void apiCreateBooking(payload).then((res) => {
      if (res.ok && res.data?.booking) {
        setBookings((prev) => prev.map((b) => (b.id === temp.id ? res.data!.booking : b)));
        showToast('Booking saved to SQLite database!', 'success');
        void apiFetchNotifications().then((n) => n.ok && n.data && setNotifications(n.data.notifications));
      } else {
        setBookings((prev) => prev.filter((b) => b.id !== temp.id));
        showToast(res.error || 'Could not save booking.', 'error');
      }
    });
    return temp;
  };

  const registerSavedBooking = (saved: Booking) => {
    setBookings((prev) => (prev.some((b) => b.id === saved.id) ? prev : [saved, ...prev]));
    if (getAuthToken()) {
      void apiFetchNotifications().then((n) => n.ok && n.data && setNotifications(n.data.notifications));
    }
  };

  const updateBookingStatus = (id: string, status: BookingStatus) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
    void apiUpdateBookingStatus(id, status).then((res) => {
      if (res.ok) {
        showToast(`Booking marked as ${status}.`, 'success');
        void apiFetchNotifications().then((n) => n.ok && n.data && setNotifications(n.data.notifications));
      } else {
        showToast(res.error || 'Not authorized to update booking status.', 'error');
        if (currentUser) void refreshAuthedData(currentUser.role);
      }
    });
  };

  const deleteBooking = (id: string) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
    void apiDeleteBooking(id).then((res) => {
      if (res.ok) showToast('Booking deleted from SQLite.', 'info');
      else showToast(res.error || 'Not authorized to delete booking.', 'error');
    });
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void apiMarkNotificationRead(id);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    void apiMarkAllNotificationsRead();
    showToast('All notifications marked as read.', 'info');
  };

  const deleteNotification = (id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    void apiDeleteNotification(id);
  };

  const sendMessage = (recipient: string, propertyTitle: string, body: string) => {
    const msg: DirectMessage = {
      id: `msg-${Date.now()}`,
      senderName: `You → ${recipient}`,
      senderRole: currentUser?.role ?? 'Buyer',
      propertyTitle,
      preview: body.slice(0, 62),
      body,
      time: 'Just now',
      unread: false,
    };
    setMessages((prev) => [msg, ...prev]);
    void apiSendInquiry({
      senderName: currentUser?.name ?? 'Website Visitor',
      senderEmail: currentUser?.email,
      subject: `${recipient} — ${propertyTitle}`,
      body,
    });
    showToast(`Message sent to ${recipient}.`, 'success');
  };

  const markMessageRead = (id: string) => {
    setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, unread: false } : m)));
    void apiMarkMessageRead(id);
  };

  const addInquiry = (payload: Omit<ContactInquiry, 'id' | 'createdAt'>): ContactInquiry => {
    const tempId = `inq-${Date.now()}`;
    const created: ContactInquiry = {
      ...payload,
      id: tempId,
      createdAt: new Date().toLocaleString('en-PK', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }),
    };
    setInquiries((prev) => [created, ...prev]);
    setMessages((prev) => [
      {
        id: tempId,
        senderName: created.name,
        senderRole: 'Website Inquiry',
        propertyTitle: created.topic,
        preview: created.message.slice(0, 62),
        body: `${created.message}\n\nContact: ${created.email}${created.phone ? ` · ${created.phone}` : ''}`,
        time: 'Just now',
        unread: true,
      },
      ...prev,
    ]);
    void apiSendInquiry({
      senderName: created.name,
      senderEmail: created.email,
      senderPhone: created.phone,
      subject: created.topic,
      body: created.message,
    }).then((res) => {
      if (res.ok && res.data?.id) {
        const savedId = res.data.id;
        setInquiries((prev) => prev.map((i) => (i.id === tempId ? { ...i, id: savedId } : i)));
        setMessages((prev) => prev.map((m) => (m.id === tempId ? { ...m, id: savedId } : m)));
      }
    });
    return created;
  };

  const deleteInquiry = (id: string) => {
    setInquiries((prev) => prev.filter((item) => item.id !== id));
    setMessages((prev) => prev.filter((m) => m.id !== id));
    void apiDeleteMessage(id).then((res) => {
      if (res.ok) showToast('Inquiry deleted from SQLite.', 'info');
      else showToast(res.error || 'Removed from view. Sign in as Admin to delete saved records.', 'info');
    });
  };

  return (
    <AppContext.Provider
      value={{
        page,
        navigate,
        selectedPropertyId,
        setSelectedPropertyId,
        filterPreset,
        clearFilterPreset,
        compareLeftId,
        compareRightId,
        setCompareLeftId,
        setCompareRightId,
        clearComparison,
        addToCompareQuick,
        properties,
        addProperty,
        updateProperty,
        updatePropertyStatus,
        deleteProperty,
        favorites,
        toggleFavorite,
        users,
        currentUser,
        isAuthenticated,
        loginWithEmail,
        signupWithEmail,
        setupAdminAccount,
        requestPasswordReset,
        logout,
        updateCurrentUser,
        addUserAdmin,
        updateUserAdmin,
        deleteUserAdmin,
        bookings,
        createBooking,
        registerSavedBooking,
        updateBookingStatus,
        deleteBooking,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        pushNotification,
        messages,
        sendMessage,
        markMessageRead,
        inquiries,
        addInquiry,
        deleteInquiry,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
