import React, { useState } from 'react';
import {
  User,
  Home,
  Calendar,
  Heart,
  Bell,
  MessageSquare,
  Settings,
  LogOut,
  Plus,
  Check,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPrice } from '../data/mockData';
import { PropertyCard } from '../components/PropertyCard';
import { SafeImage } from '../components/SafeImage';
import { sendToAllTeamEmails } from '../utils/emailService';
import { apiChangePassword } from '../services/api';

type Tab = 'profile' | 'properties' | 'bookings' | 'saved' | 'notifications' | 'messages' | 'settings';

export const UserDashboardPage: React.FC = () => {
  const {
    currentUser,
    properties,
    bookings,
    favorites,
    notifications,
    messages,
    updateCurrentUser,
    markNotificationRead,
    markMessageRead,
    sendMessage,
    addInquiry,
    logout,
    navigate,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<Tab>('bookings');
  const [name, setName] = useState(currentUser?.name ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [city, setCity] = useState(currentUser?.city ?? '');
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [changingPw, setChangingPw] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPw || newPw.length < 6) {
      showToast('Enter your current password and a new password (min 6 chars).', 'error');
      return;
    }
    setChangingPw(true);
    const res = await apiChangePassword(currentPw, newPw);
    setChangingPw(false);
    if (!res.ok) {
      showToast(res.error || 'Could not update password.', 'error');
      return;
    }
    setCurrentPw('');
    setNewPw('');
    showToast('Password updated securely in SQLite!', 'success');
  };
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [replyText, setReplyText] = useState('');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [visitReminders, setVisitReminders] = useState(true);

  if (!currentUser) {
    return (
      <div className="bg-[#FBF8F1] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-8 text-center">
          <h1 className="text-2xl font-bold text-[#1C1F1D]">Sign In Required</h1>
          <p className="text-sm text-[#525954] mt-2">
            Please sign in with your registered account to access your dashboard.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold"
            >
              Go to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const myProperties =
    currentUser.role === 'Seller' || currentUser.role === 'Property Dealer'
      ? properties.filter((p) => p.sellerId === currentUser.id)
      : properties.slice(0, 2);

  const savedList = properties.filter((p) => favorites.includes(p.id));
  const myBookings =
    currentUser.role === 'Admin'
      ? bookings
      : bookings.filter((b) => b.userId === currentUser.id || b.visitorEmail === currentUser.email);

  const tabs: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'properties', label: 'My Properties', icon: Home },
    { id: 'bookings', label: 'My Bookings', icon: Calendar },
    { id: 'saved', label: 'Saved Properties', icon: Heart },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'settings', label: 'Account Settings', icon: Settings },
  ];

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCurrentUser({ name, phone, city, bio });
  };

  return (
    <div className="bg-[#FBF8F1] min-h-screen py-8">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Role Banner */}
        <div className="bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/35 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#DFB75B] text-[#111413] font-bold text-xl flex items-center justify-center shrink-0">
              {currentUser.avatarInitials}
            </div>
            <div>
              <div className="text-xs font-semibold text-[#DFB75B]">{currentUser.role} Dashboard</div>
              <h1 className="text-2xl font-bold leading-tight">{currentUser.name}</h1>
              <p className="text-xs text-[#FBF8F1]/75 mt-0.5">{currentUser.email} · {currentUser.city}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {currentUser.role === 'Admin' && (
              <button
                type="button"
                onClick={() => navigate('admin')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DFB75B] text-[#111413] text-xs font-bold"
              >
                <ShieldCheck className="w-4 h-4" />
                Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('sell')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#143A2C] border border-[#C89B3C]/40 text-xs font-semibold text-[#FBF8F1]"
            >
              <Plus className="w-4 h-4 text-[#DFB75B]" />
              Add Listing
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#FBF8F1]/25 text-xs font-semibold text-[#FBF8F1]/85 hover:bg-[#143A2C]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary KPI Row */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Saved Properties', val: savedList.length, action: () => setTab('saved') },
            { label: 'Visit Bookings', val: myBookings.length, action: () => setTab('bookings') },
            { label: 'Unread Alerts', val: notifications.filter((n) => !n.read).length, action: () => setTab('notifications') },
            { label: 'Role Listings', val: myProperties.length, action: () => setTab('properties') },
          ].map((stat) => (
            <button
              key={stat.label}
              type="button"
              onClick={stat.action}
              className="bg-[#FEFCF8] rounded-xl border border-[#E6DEC9] hover:border-[#C89B3C] p-4 text-left transition-colors"
            >
              <div className="text-xs text-[#525954]">{stat.label}</div>
              <div className="text-2xl font-bold text-[#0E2B20] tabular-nums mt-1">{stat.val}</div>
            </button>
          ))}
        </div>

        {/* Main Workspace Split */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-3">
            <nav className="flex lg:flex-col gap-1 overflow-x-auto">
              {tabs.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    tab === item.id
                      ? 'bg-[#0E2B20] text-[#FBF8F1]'
                      : 'text-[#2B302D] hover:bg-[#F4EFE3]'
                  }`}
                >
                  <item.icon className={`w-4 h-4 ${tab === item.id ? 'text-[#DFB75B]' : 'text-[#936E1E]'}`} />
                  {item.label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Active Tab Content */}
          <section className="lg:col-span-9 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
            {tab === 'profile' && (
              <form onSubmit={handleProfileSave} className="space-y-5 max-w-2xl">
                <h2 className="text-xl font-bold text-[#1C1F1D]">Profile Management</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Full Name</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Phone</label>
                    <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">City</label>
                    <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Assigned Role</label>
                    <input disabled value={currentUser.role} className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#F4EFE3] text-sm text-[#525954]" />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Bio / Preferences</label>
                    <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
                  </div>
                </div>
                <button type="submit" className="px-6 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold">
                  Save Profile Changes
                </button>
              </form>
            )}

            {tab === 'properties' && (
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <h2 className="text-xl font-bold text-[#1C1F1D]">
                    {currentUser.role === 'Buyer' || currentUser.role === 'Tenant'
                      ? 'Recommended & Tracked Properties'
                      : 'My Property Listings'}
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigate('sell')}
                    className="px-4 py-2 rounded-xl bg-[#DFB75B] text-[#111413] text-xs font-bold"
                  >
                    + Submit Property
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {myProperties.map((p) => (
                    <div key={p.id} className="space-y-1.5">
                      <div className="flex justify-between text-xs px-1">
                        <span className="font-semibold text-[#0E2B20]">Status: {p.listingStatus}</span>
                        <span className="text-[#525954] tabular-nums">{formatPrice(p.price, p.purpose, p.currency)}</span>
                      </div>
                      <PropertyCard property={p} compact />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'bookings' && (
              <div>
                <div className="flex items-center justify-between gap-3 mb-5">
                  <h2 className="text-xl font-bold text-[#1C1F1D]">My Visit Bookings</h2>
                  <button
                    type="button"
                    onClick={() => navigate('book-visit')}
                    className="px-4 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-semibold"
                  >
                    + Schedule Visit
                  </button>
                </div>
                {myBookings.length === 0 ? (
                  <p className="text-sm text-[#525954] py-8 text-center">No bookings scheduled yet.</p>
                ) : (
                  <div className="space-y-3">
                    {myBookings.map((b) => (
                      <div
                        key={b.id}
                        className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1]"
                      >
                        <div className="w-full sm:w-24 h-16 rounded-lg overflow-hidden shrink-0">
                          <SafeImage src={b.propertyImage} alt={b.propertyTitle} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold text-sm text-[#1C1F1D] truncate">{b.propertyTitle}</div>
                          <div className="text-xs text-[#525954] mt-0.5 tabular-nums">
                            {b.date} · {b.timeSlot} · {b.visitType}
                          </div>
                          {b.notes && <div className="text-xs text-[#6B736D] mt-1 line-clamp-1">{b.notes}</div>}
                        </div>
                        <span className="text-xs font-bold text-[#0E2B20] px-3 py-1 rounded-lg bg-[#E5EFEA] w-fit">
                          {b.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'saved' && (
              <div>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-xl font-bold text-[#1C1F1D]">Saved Properties</h2>
                  <button
                    type="button"
                    onClick={() => navigate('favorites')}
                    className="text-xs font-semibold text-[#936E1E] hover:underline"
                  >
                    Open Full Page
                  </button>
                </div>
                {savedList.length === 0 ? (
                  <p className="text-sm text-[#525954] py-8 text-center">You haven’t saved any properties yet.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {savedList.map((p) => (
                      <PropertyCard key={p.id} property={p} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'notifications' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-xl font-bold text-[#1C1F1D]">Recent Notifications</h2>
                  <button
                    type="button"
                    onClick={() => navigate('notifications')}
                    className="text-xs font-semibold text-[#936E1E] hover:underline"
                  >
                    Manage All
                  </button>
                </div>
                {notifications.slice(0, 6).map((n) => (
                  <div
                    key={n.id}
                    className={`flex items-start justify-between gap-3 p-4 rounded-xl border ${
                      n.read ? 'border-[#E6DEC9] bg-[#FBF8F1]' : 'border-[#C89B3C] bg-[#FDF9EE]'
                    }`}
                  >
                    <div>
                      <div className="text-xs text-[#936E1E] font-semibold">{n.category} · {n.time}</div>
                      <div className="text-sm font-bold text-[#1C1F1D] mt-0.5">{n.title}</div>
                      <p className="text-xs text-[#525954] mt-1">{n.message}</p>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        className="p-1.5 rounded-lg bg-[#0E2B20] text-[#DFB75B]"
                        aria-label="Mark as read"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {tab === 'messages' && (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-[#1C1F1D]">Messages</h2>
                <div className="space-y-3">
                  {messages.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => markMessageRead(m.id)}
                      className={`w-full text-left p-4 rounded-xl border ${
                        m.unread ? 'border-[#C89B3C] bg-[#FDF9EE]' : 'border-[#E6DEC9] bg-[#FBF8F1]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs text-[#525954]">
                        <span className="font-bold text-[#0E2B20]">{m.senderName} ({m.senderRole})</span>
                        <span>{m.time}</span>
                      </div>
                      <div className="text-xs font-semibold text-[#936E1E] mt-0.5">{m.propertyTitle}</div>
                      <p className="text-sm text-[#2B302D] mt-1.5">{m.body}</p>
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const text = replyText.trim();
                    if (!text) return;
                    sendMessage('Smart Estate Concierge', 'General Inquiry', text);
                    setReplyText('');
                    const delivery = await sendToAllTeamEmails({
                      subject: 'Dashboard Inquiry - Smart Estate AI',
                      replyTo: currentUser?.email,
                      fields: {
                        Form: 'User Dashboard Message',
                        Name: currentUser?.name ?? 'Member',
                        Email: currentUser?.email ?? 'Not provided',
                        Phone: currentUser?.phone ?? 'Not provided',
                        Message: text,
                      },
                    });
                    addInquiry({
                      name: currentUser?.name ?? 'Member',
                      email: currentUser?.email ?? 'Not provided',
                      phone: currentUser?.phone,
                      topic: 'Dashboard Message',
                      message: text,
                      deliveryStatus: delivery.anySent ? 'Emailed' : 'Saved Locally',
                    });
                    if (delivery.allSent) {
                      showToast('Message sent to all 3 team emails!', 'success');
                    }
                  }}
                  className="flex gap-2 pt-2"
                >
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a quick message..."
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                  />
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold">
                    Send
                  </button>
                </form>
              </div>
            )}

            {tab === 'settings' && (
              <div className="space-y-5 max-w-xl">
                <h2 className="text-xl font-bold text-[#1C1F1D]">Account Settings</h2>
                <div className="space-y-3">
                  <label className="flex items-center justify-between p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] cursor-pointer">
                    <div>
                      <div className="text-sm font-semibold text-[#1C1F1D]">Price &amp; Listing Email Alerts</div>
                      <div className="text-xs text-[#525954]">Receive updates when saved homes change price.</div>
                    </div>
                    <input type="checkbox" checked={emailAlerts} onChange={(e) => setEmailAlerts(e.target.checked)} className="accent-[#0E2B20] w-4 h-4" />
                  </label>
                  <label className="flex items-center justify-between p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] cursor-pointer">
                    <div>
                      <div className="text-sm font-semibold text-[#1C1F1D]">Visit Booking Reminders</div>
                      <div className="text-xs text-[#525954]">Notify 24 hours prior to scheduled property tours.</div>
                    </div>
                    <input type="checkbox" checked={visitReminders} onChange={(e) => setVisitReminders(e.target.checked)} className="accent-[#0E2B20] w-4 h-4" />
                  </label>
                </div>
                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => showToast('Preferences saved.', 'success')}
                    className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold"
                  >
                    Save Preferences
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('login')}
                    className="px-5 py-2.5 rounded-xl border border-[#E6DEC9] text-sm font-semibold text-[#1C1F1D]"
                  >
                    Switch User Role
                  </button>
                </div>

                <form
                  onSubmit={handleChangePassword}
                  className="pt-5 border-t border-[#E6DEC9] space-y-3"
                >
                  <h3 className="text-base font-bold text-[#1C1F1D]">Change Password</h3>
                  <input
                    type="password"
                    required
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    placeholder="Current password"
                    autoComplete="current-password"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New password (min 6 characters)"
                    autoComplete="new-password"
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                  />
                  <button
                    type="submit"
                    disabled={changingPw}
                    className="px-5 py-2.5 rounded-xl bg-[#DFB75B] hover:bg-[#C89B3C] text-[#111413] text-sm font-bold disabled:opacity-60"
                  >
                    {changingPw ? 'Updating Password...' : 'Update Password'}
                  </button>
                </form>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
