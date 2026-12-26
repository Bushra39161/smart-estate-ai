import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Users, Building2, CheckCircle2, Clock, CalendarCheck, ArrowRight, Mail, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MONTHLY_ANALYTICS, formatPrice } from '../data/mockData';
import { AdminShell } from './AdminShell';

export const AdminDashboardPage: React.FC = () => {
  const { users, properties, bookings, notifications, inquiries, deleteInquiry, navigate } = useApp();

  const activeListings = properties.filter((p) => p.listingStatus === 'Active').length;
  const pendingListings = properties.filter((p) => p.listingStatus === 'Pending').length;

  const kpis = [
    { label: 'Total Users', value: users.length, icon: Users, target: 'admin-users' as const },
    { label: 'Total Properties', value: properties.length, icon: Building2, target: 'admin-properties' as const },
    { label: 'Active Listings', value: activeListings, icon: CheckCircle2, target: 'admin-properties' as const },
    { label: 'Pending Approvals', value: pendingListings, icon: Clock, target: 'admin-properties' as const },
    { label: 'Total Bookings', value: bookings.length, icon: CalendarCheck, target: 'admin-bookings' as const },
  ];

  return (
    <AdminShell
      active="admin"
      title="Admin Dashboard"
      subtitle="Monitor users, property inventory, pending approvals, visit bookings, and monthly performance."
      actions={
        <button
          type="button"
          onClick={() => navigate('admin-reports')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-semibold hover:bg-[#143A2C]"
        >
          View Full Reports
          <ArrowRight className="w-3.5 h-3.5 text-[#DFB75B]" />
        </button>
      }
    >
      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => navigate(k.target)}
            className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] hover:border-[#C89B3C] p-5 text-left transition-colors"
          >
            <k.icon className="w-5 h-5 text-[#936E1E] mb-3" />
            <div className="text-3xl font-bold text-[#0E2B20] tabular-nums">{k.value}</div>
            <div className="text-xs font-medium text-[#525954] mt-1">{k.label}</div>
          </button>
        ))}
      </div>

      {/* Chart + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-[#1C1F1D]">Inquiries &amp; Bookings (6 Months)</h2>
            <span className="text-xs text-[#525954]">Sample Phase 1 data</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={MONTHLY_ANALYTICS}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC9" />
                <XAxis dataKey="month" stroke="#525954" fontSize={12} />
                <YAxis stroke="#525954" fontSize={12} />
                <Tooltip />
                <Bar dataKey="inquiries" name="Inquiries" fill="#0E2B20" radius={[6, 6, 0, 0]} />
                <Bar dataKey="bookings" name="Bookings" fill="#C89B3C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-lg text-[#1C1F1D]">Recent Activities</h2>
            <button
              type="button"
              onClick={() => navigate('notifications')}
              className="text-xs font-semibold text-[#936E1E] hover:underline"
            >
              View All
            </button>
          </div>
          <div className="space-y-3">
            {notifications.slice(0, 5).map((n) => (
              <div key={n.id} className="pb-3 border-b border-[#E6DEC9] last:border-0 last:pb-0">
                <div className="flex items-center justify-between text-xs text-[#525954]">
                  <span className="font-semibold text-[#936E1E]">{n.category}</span>
                  <span>{n.time}</span>
                </div>
                <div className="text-sm font-semibold text-[#1C1F1D] mt-0.5">{n.title}</div>
                <p className="text-xs text-[#525954] mt-0.5 line-clamp-1">{n.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Approvals Quick Queue */}
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-[#1C1F1D]">Listings Requiring Review</h2>
          <button
            type="button"
            onClick={() => navigate('admin-properties')}
            className="text-xs font-semibold text-[#0E2B20] hover:text-[#936E1E]"
          >
            Manage All Properties →
          </button>
        </div>
        {pendingListings === 0 ? (
          <p className="text-sm text-[#525954]">All submitted listings have been reviewed.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#525954] border-b border-[#E6DEC9]">
                  <th className="py-2 pr-4 font-semibold">Property</th>
                  <th className="py-2 pr-4 font-semibold">City</th>
                  <th className="py-2 pr-4 font-semibold">Seller</th>
                  <th className="py-2 pr-4 font-semibold text-right">Price</th>
                  <th className="py-2 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC9]">
                {properties
                  .filter((p) => p.listingStatus === 'Pending')
                  .map((p) => (
                    <tr key={p.id} className="hover:bg-[#FBF8F1]">
                      <td className="py-3 pr-4 font-semibold text-[#1C1F1D]">{p.title}</td>
                      <td className="py-3 pr-4 text-[#525954]">{p.city}</td>
                      <td className="py-3 pr-4 text-[#525954]">{p.sellerName}</td>
                      <td className="py-3 pr-4 text-right font-semibold tabular-nums">
                        {formatPrice(p.price, p.purpose, p.currency)}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigate('admin-properties')}
                          className="text-xs font-semibold text-[#0E2B20] hover:text-[#936E1E]"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Direct Contact Inquiries */}
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-[#1C1F1D]">
            Direct Inquiries ({inquiries.length})
          </h2>
          <button
            type="button"
            onClick={() => navigate('contact')}
            className="text-xs font-semibold text-[#0E2B20] hover:text-[#936E1E]"
          >
            Open Contact Form →
          </button>
        </div>
        {inquiries.length === 0 ? (
          <p className="text-sm text-[#525954]">No direct inquiries submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#525954] border-b border-[#E6DEC9]">
                  <th className="py-2 pr-4 font-semibold">Sender</th>
                  <th className="py-2 pr-4 font-semibold">Topic</th>
                  <th className="py-2 pr-4 font-semibold">Message</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6DEC9]">
                {inquiries.map((inq) => (
                  <tr key={inq.id} className="hover:bg-[#FBF8F1] align-top">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-[#1C1F1D]">{inq.name}</div>
                      <div className="text-xs text-[#525954]">{inq.email}</div>
                      {inq.phone && <div className="text-xs text-[#525954]">{inq.phone}</div>}
                    </td>
                    <td className="py-3 pr-4 text-[#525954] whitespace-nowrap">{inq.topic}</td>
                    <td className="py-3 pr-4 text-[#2B302D] max-w-md">{inq.message}</td>
                    <td className="py-3 pr-4 text-xs font-semibold text-[#0E2B20] whitespace-nowrap">
                      {inq.deliveryStatus}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <a
                          href={`mailto:${inq.email}?subject=${encodeURIComponent(`Re: ${inq.topic} - Smart Estate AI`)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E2B20] hover:text-[#936E1E]"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          Reply
                        </a>
                        <button
                          type="button"
                          onClick={() => deleteInquiry(inq.id)}
                          aria-label="Delete inquiry"
                          className="p-1 text-[#6B736D] hover:text-[#9B3B2B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
};
