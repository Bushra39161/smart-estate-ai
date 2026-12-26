import React, { useMemo, useState } from 'react';
import { Search, Check, CheckCheck, X, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BookingStatus } from '../types';
import { AdminShell } from './AdminShell';
import { SafeImage } from '../components/SafeImage';

export const AdminBookingsPage: React.FC = () => {
  const { bookings, updateBookingStatus, deleteBooking } = useApp();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings
      .filter((b) => statusFilter === 'All' || b.status === statusFilter)
      .filter(
        (b) =>
          !q ||
          b.propertyTitle.toLowerCase().includes(q) ||
          b.visitorName.toLowerCase().includes(q) ||
          b.visitorEmail.toLowerCase().includes(q)
      );
  }, [bookings, query, statusFilter]);

  return (
    <AdminShell
      active="admin-bookings"
      title="Booking Management"
      subtitle="Track property visit requests, confirm tours, mark completed walkthroughs, or handle cancellations."
    >
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <label className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B736D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search visitor or property..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
          />
        </label>
        <div className="flex gap-1.5 overflow-x-auto">
          {(['All', 'Pending', 'Approved', 'Confirmed', 'Completed', 'Rejected', 'Cancelled'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[#0E2B20] text-[#FBF8F1]'
                  : 'bg-[#FBF8F1] border border-[#E6DEC9] text-[#525954]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F4EFE3] text-xs text-[#525954]">
              <tr className="text-left">
                <th className="py-3 px-4 font-semibold">Property</th>
                <th className="py-3 px-4 font-semibold">Visitor</th>
                <th className="py-3 px-4 font-semibold">Schedule</th>
                <th className="py-3 px-4 font-semibold">Format</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DEC9]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#525954]">
                    No booking requests match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-[#FBF8F1]">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[210px]">
                        <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0">
                          <SafeImage src={b.propertyImage} alt={b.propertyTitle} className="w-full h-full object-cover" />
                        </div>
                        <span className="font-bold text-[#1C1F1D] truncate">{b.propertyTitle}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#1C1F1D] whitespace-nowrap">{b.visitorName}</div>
                      <div className="text-xs text-[#6B736D] whitespace-nowrap">{b.visitorPhone}</div>
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap">
                      <div className="font-medium text-[#1C1F1D]">{b.date}</div>
                      <div className="text-xs text-[#6B736D]">{b.timeSlot}</div>
                    </td>
                    <td className="py-3 px-4 text-[#525954] whitespace-nowrap">{b.visitType}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-bold ${
                          b.status === 'Confirmed' || b.status === 'Approved'
                            ? 'text-[#0E2B20]'
                            : b.status === 'Pending'
                              ? 'text-[#936E1E]'
                              : b.status === 'Cancelled' || b.status === 'Rejected'
                                ? 'text-red-700'
                                : 'text-[#525954]'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        {b.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => updateBookingStatus(b.id, 'Approved')}
                              title="Approve booking"
                              className="p-1.5 rounded-lg bg-[#E5EFEA] text-[#0E2B20] hover:bg-[#0E2B20] hover:text-white"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateBookingStatus(b.id, 'Rejected')}
                              title="Reject booking"
                              className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-700 hover:text-white"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                        {(b.status === 'Pending' || b.status === 'Approved' || b.status === 'Confirmed') && (
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, 'Completed')}
                            title="Mark completed"
                            className="p-1.5 rounded-lg bg-[#FAF1D8] text-[#936E1E] hover:bg-[#C89B3C] hover:text-[#111413]"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {b.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => updateBookingStatus(b.id, 'Cancelled')}
                            title="Cancel booking"
                            className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-700 hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteBooking(b.id)}
                          title="Delete booking"
                          className="p-1.5 rounded-lg border border-[#E6DEC9] text-[#525954] hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};
