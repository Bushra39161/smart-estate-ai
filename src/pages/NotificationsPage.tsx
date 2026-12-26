import React, { useState } from 'react';
import { Bell, CheckCheck, Trash2, Check, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NotificationCategory } from '../types';

const CATEGORIES: ('All' | NotificationCategory)[] = [
  'All',
  'Bookings',
  'Price Alerts',
  'Messages',
  'Approvals',
  'System',
];

export const NotificationsPage: React.FC = () => {
  const { notifications, markNotificationRead, markAllNotificationsRead, deleteNotification, navigate } =
    useApp();
  const [filter, setFilter] = useState<'All' | NotificationCategory>('All');

  const visible = notifications.filter((n) => filter === 'All' || n.category === filter);
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="bg-[#FBF8F1] min-h-[75vh] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6DEC9]">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">Activity Center</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">Notifications</h1>
            <p className="text-sm text-[#525954] mt-1.5 tabular-nums">
              {unreadCount} unread updates across bookings, price alerts, and approvals.
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-semibold"
            >
              <CheckCheck className="w-4 h-4 text-[#DFB75B]" />
              Mark All Read
            </button>
          )}
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === cat
                  ? 'bg-[#0E2B20] text-[#FBF8F1]'
                  : 'bg-[#FEFCF8] border border-[#E6DEC9] text-[#2B302D] hover:border-[#C89B3C]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* List */}
        {visible.length === 0 ? (
          <div className="mt-8 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-12 text-center">
            <Bell className="w-8 h-8 text-[#936E1E] mx-auto mb-3" />
            <h2 className="text-lg font-bold text-[#1C1F1D]">No Notifications Here</h2>
            <p className="text-sm text-[#525954] mt-1">You are all caught up in this category.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {visible.map((n) => (
              <div
                key={n.id}
                className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 p-5 rounded-2xl border transition-colors ${
                  n.read ? 'border-[#E6DEC9] bg-[#FEFCF8]' : 'border-[#C89B3C] bg-[#FDF9EE]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#525954]">
                    <span className="font-semibold text-[#936E1E]">{n.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{n.time}</span>
                    {!n.read && <span className="font-bold text-[#0E2B20]">Unread</span>}
                  </div>
                  <h2 className="font-bold text-base text-[#1C1F1D]">{n.title}</h2>
                  <p className="text-sm text-[#525954] leading-relaxed">{n.message}</p>
                  {n.targetPage && (
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        navigate(n.targetPage!);
                      }}
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#0E2B20] hover:text-[#936E1E]"
                    >
                      Open related section <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="p-2 rounded-lg bg-[#0E2B20] text-[#DFB75B] hover:bg-[#143A2C]"
                      aria-label="Mark notification read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(n.id)}
                    className="p-2 rounded-lg border border-[#E6DEC9] text-[#525954] hover:text-red-700 hover:bg-red-50"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
