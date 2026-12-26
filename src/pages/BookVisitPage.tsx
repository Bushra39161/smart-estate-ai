import React, { useState } from 'react';
import { Calendar, Clock, Video, MapPin, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPrice } from '../data/mockData';
import { SafeImage } from '../components/SafeImage';
import { TEAM_EMAILS, sendToAllTeamEmails, buildTeamMailto } from '../utils/emailService';

const TIME_SLOTS = ['09:30 AM', '11:00 AM', '01:30 PM', '03:00 PM', '04:30 PM', '06:00 PM'];

export const BookVisitPage: React.FC = () => {
  const { properties, selectedPropertyId, currentUser, createBooking, navigate, showToast } =
    useApp();

  const [propertyId, setPropertyId] = useState(selectedPropertyId || properties[0]?.id || '');
  const [visitType, setVisitType] = useState<'In-Person' | 'Video Tour'>('In-Person');
  const [date, setDate] = useState('2026-12-27');
  const [timeSlot, setTimeSlot] = useState('11:00 AM');
  const [name, setName] = useState(currentUser?.name ?? '');
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [phone, setPhone] = useState(currentUser?.phone ?? '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [sentSummary, setSentSummary] = useState<string>('');

  const selected = properties.find((p) => p.id === propertyId) ?? properties[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!name.trim() || !email.trim() || !phone.trim() || !date) {
      setError('Please complete your name, email, phone number, and preferred date.');
      showToast('Please fill in all required booking details.', 'error');
      return;
    }
    setError('');
    setSending(true);

    const delivery = await sendToAllTeamEmails({
      subject: `Visit Booking: ${selected.title}`,
      replyTo: email.trim(),
      fields: {
        Form: 'Book a Visit Request',
        Property: selected.title,
        Location: selected.location,
        Price: formatPrice(selected.price, selected.purpose, selected.currency),
        Format: visitType,
        Date: date,
        Time: timeSlot,
        Name: name.trim(),
        Email: email.trim(),
        Phone: phone.trim(),
        Notes: notes.trim() || 'None',
      },
    });
    setSending(false);

    createBooking({
      propertyId: selected.id,
      propertyTitle: selected.title,
      propertyImage: selected.images[0],
      userId: currentUser?.id ?? 'guest',
      visitorName: name.trim(),
      visitorEmail: email.trim(),
      visitorPhone: phone.trim(),
      date,
      timeSlot,
      visitType,
      notes: notes.trim(),
    });

    if (delivery.allSent) {
      setSentSummary(`Emailed to all 3 addresses: ${TEAM_EMAILS.join(', ')}`);
      showToast('Visit booked & emailed to all 3 team emails!', 'success');
    } else if (delivery.anySent) {
      setSentSummary(`Emailed to ${delivery.sentEmails.length}/3 addresses (${delivery.sentEmails.join(', ')}).`);
      showToast(`Visit saved & emailed to ${delivery.sentEmails.length}/3 emails.`, 'info');
    } else {
      setSentSummary(`Saved locally. Confirm FormSubmit activation in ${TEAM_EMAILS.join(', ')} to receive emails automatically.`);
    }

    setConfirmed(true);
  };

  if (confirmed && selected) {
    return (
      <div className="bg-[#FBF8F1] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-[#E5EFEA] text-[#0E2B20] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#1C1F1D]">Visit Request Confirmed</h1>
          <p className="text-sm text-[#525954] mt-3 leading-relaxed">
            Your <strong>{visitType}</strong> visit for <strong>{selected.title}</strong> is scheduled for{' '}
            <strong>{date}</strong> at <strong>{timeSlot}</strong>. You can track or manage it in your dashboard.
          </p>
          {sentSummary && (
            <p className="text-xs text-[#0E2B20] font-medium mt-3 break-all">{sentSummary}</p>
          )}
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center flex-wrap">
            <a
              href={buildTeamMailto(`Visit Booking: ${selected.title}`, [
                `Property: ${selected.title}`,
                `Format: ${visitType}`,
                `Date & Time: ${date} at ${timeSlot}`,
                `Name: ${name}`,
                `Email: ${email}`,
                `Phone: ${phone}`,
                notes ? `Notes: ${notes}` : '',
              ])}
              className="px-5 py-2.5 rounded-xl border border-[#C89B3C] bg-[#FDF9EE] text-[#936E1E] text-sm font-semibold"
            >
              Open in Email App
            </a>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold"
            >
              View My Bookings
            </button>
            <button
              type="button"
              onClick={() => setConfirmed(false)}
              className="px-5 py-2.5 rounded-xl border border-[#E6DEC9] text-sm font-semibold text-[#1C1F1D]"
            >
              Book Another Visit
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FBF8F1] py-10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-[#E6DEC9]">
          <p className="text-sm font-semibold text-[#936E1E]">Schedule a Walkthrough</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">Book a Visit</h1>
          <p className="text-sm text-[#525954] mt-2">
            Reserve an in-person tour or guided live video walkthrough with our verified property representatives.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Booking Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-7 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 sm:p-8 space-y-6">
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Select Property</label>
              <select
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              >
                {properties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} — {p.city} ({formatPrice(p.price, p.purpose, p.currency)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-2">Tour Format</label>
              <div className="grid grid-cols-2 gap-3">
                {(['In-Person', 'Video Tour'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setVisitType(mode)}
                    className={`flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold transition-colors ${
                      visitType === mode
                        ? 'bg-[#0E2B20] text-[#FBF8F1] border-[#0E2B20]'
                        : 'bg-[#FBF8F1] text-[#2B302D] border-[#E6DEC9] hover:border-[#C89B3C]'
                    }`}
                  >
                    {mode === 'In-Person' ? <MapPin className="w-4 h-4" /> : <Video className="w-4 h-4" />}
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                  <Calendar className="w-4 h-4 inline mr-1.5 text-[#936E1E]" />
                  Preferred Date
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                  <Clock className="w-4 h-4 inline mr-1.5 text-[#936E1E]" />
                  Time Slot
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2 px-1 rounded-lg border text-xs font-semibold tabular-nums transition-colors ${
                        timeSlot === slot
                          ? 'bg-[#DFB75B] text-[#111413] border-[#C89B3C]'
                          : 'bg-[#FBF8F1] text-[#2B302D] border-[#E6DEC9]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E6DEC9]">
              <div>
                <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92 300 0000000"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Notes / Questions (Optional)</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share any questions about documentation, parking, or renovation potential."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                />
              </div>
            </div>

            {error && <p className="text-sm text-red-700 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={sending}
              className="w-full py-3.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-bold hover:bg-[#143A2C] transition-colors disabled:opacity-60"
            >
              {sending ? 'Sending Booking to Team...' : 'Confirm Visit Request'}
            </button>
          </form>

          {/* Property Preview Summary */}
          {selected && (
            <aside className="lg:col-span-5 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] overflow-hidden">
              <div className="aspect-[16/10] bg-[#111413]">
                <SafeImage src={selected.images[0]} alt={selected.title} className="w-full h-full object-cover" />
              </div>
              <div className="p-6 space-y-3">
                <span className="text-xs font-semibold text-[#936E1E]">Selected Property</span>
                <h2 className="text-xl font-bold text-[#1C1F1D]">{selected.title}</h2>
                <p className="text-sm text-[#525954] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#936E1E]" />
                  {selected.location}
                </p>
                <div className="text-2xl font-bold text-[#0E2B20] tabular-nums">
                  {formatPrice(selected.price, selected.purpose, selected.currency)}
                </div>
                <div className="pt-4 border-t border-[#E6DEC9] text-sm text-[#525954] space-y-1.5">
                  <div className="flex justify-between">
                    <span>Tour Format</span>
                    <strong className="text-[#1C1F1D]">{visitType}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Date &amp; Time</span>
                    <strong className="text-[#1C1F1D] tabular-nums">{date} · {timeSlot}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Representative</span>
                    <strong className="text-[#1C1F1D]">{selected.sellerName}</strong>
                  </div>
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
};
