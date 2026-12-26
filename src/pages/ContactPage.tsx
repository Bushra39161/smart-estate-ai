import React, { useState } from 'react';
import {
  Mail,
  MapPin,
  Clock,
  CheckCircle2,
  ChevronDown,
  Send,
  ExternalLink,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  TEAM_EMAILS,
  PRIMARY_EMAIL,
  CC_EMAILS,
  TeamEmailDeliveryResult,
  sendToAllTeamEmails,
  buildTeamMailto,
} from '../utils/emailService';

const CONTACT_EMAILS = [...TEAM_EMAILS];

const FAQS = [
  {
    q: 'How do I compare two houses side by side?',
    a: 'Open Compare Properties from the main navigation bar. Choose Property A on the left and Property B on the right using the independent search boxes or dropdowns—both homes appear immediately next to each other with aligned specifications.',
  },
  {
    q: 'Can sellers and dealers submit listings directly?',
    a: 'Yes. Visit Sell Property to enter details, select facilities, and attach photographs. Listings enter Pending review so administrators can approve or request edits.',
  },
  {
    q: 'How are Phase 1 AI features handled?',
    a: 'AI Property Finder, AI Assistant, AI Renovation Studio, and AI Property Valuation provide full interactive frontend previews with realistic sample calculations. Live AI API integration connects in Phase 3.',
  },
  {
    q: 'Can I switch between Buyer, Seller, Tenant, Dealer, and Admin dashboards?',
    a: 'Yes. Open the Login page to switch between any of the 5 role accounts instantly during Phase 1 preview.',
  },
];

export const ContactPage: React.FC = () => {
  const { showToast, addInquiry, inquiries, deleteInquiry } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('General Inquiry');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [lastResult, setLastResult] = useState<{
    name: string;
    email: string;
    phone: string;
    topic: string;
    message: string;
    delivery: TeamEmailDeliveryResult;
  } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanMessage = message.trim();

    if (!cleanName || !cleanEmail || cleanMessage.length < 10) {
      const msg = 'Please enter your name, email address, and a message (at least 10 characters).';
      setErrorText(msg);
      showToast(msg, 'error');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      const msg = 'Please enter a valid email address.';
      setErrorText(msg);
      showToast(msg, 'error');
      return;
    }

    setSending(true);
    const delivery = await sendToAllTeamEmails({
      subject: `Smart Estate AI Inquiry: ${topic}`,
      replyTo: cleanEmail,
      fields: {
        Form: 'Contact Us Direct Inquiry',
        Name: cleanName,
        Email: cleanEmail,
        Phone: cleanPhone || 'Not provided',
        Topic: topic,
        Message: cleanMessage,
      },
    });
    setSending(false);

    addInquiry({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone || undefined,
      topic,
      message: cleanMessage,
      deliveryStatus: delivery.anySent ? 'Emailed' : 'Saved Locally',
    });

    setLastResult({
      name: cleanName,
      email: cleanEmail,
      phone: cleanPhone,
      topic,
      message: cleanMessage,
      delivery,
    });

    if (delivery.allSent) {
      showToast('Inquiry saved and emailed to all 3 team emails!', 'success');
    } else if (delivery.anySent) {
      showToast(
        `Sent to ${delivery.sentEmails.length}/3 emails. Remaining emails may need 1-time activation.`,
        'info'
      );
    } else if (delivery.needsActivationEmails.length > 0) {
      showToast(
        'Inquiry saved! Click the 1-time FormSubmit activation link in each Gmail inbox to receive emails.',
        'info'
      );
    } else {
      showToast('Inquiry saved! Use the Email App button to send to all 3 emails.', 'info');
    }
  };

  return (
    <div className="bg-[#FBF8F1] py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-[#E6DEC9]">
          <p className="text-sm font-semibold text-[#936E1E]">Get in Touch</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">Contact Us</h1>
          <p className="text-sm text-[#525954] mt-2 max-w-2xl">
            Have a question about buying, listing, visit scheduling, or broker partnerships? Reach our team anytime.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Contact Form + Direct Emails */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 sm:p-8">
              {lastResult ? (
                <div className="text-center py-6">
                  <div className="w-14 h-14 rounded-full bg-[#E5EFEA] text-[#0E2B20] flex items-center justify-center mx-auto mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h2 className="text-2xl font-bold text-[#1C1F1D]">
                    {lastResult.delivery.allSent
                      ? 'Sent to All 3 Emails'
                      : lastResult.delivery.anySent
                      ? `Sent to ${lastResult.delivery.sentEmails.length} of 3 Emails`
                      : 'Inquiry Saved'}
                  </h2>
                  <p className="text-sm text-[#525954] mt-2 max-w-lg mx-auto">
                    {lastResult.delivery.allSent ? (
                      <>
                        Thank you, <strong>{lastResult.name}</strong>. Your inquiry has been saved and delivered to{' '}
                        <span className="font-semibold text-[#0E2B20]">{TEAM_EMAILS.join(', ')}</span>.
                      </>
                    ) : (
                      <>
                        Thank you, <strong>{lastResult.name}</strong>. Your inquiry is saved below.
                        {lastResult.delivery.sentEmails.length > 0 && (
                          <>
                            {' '}Delivered to: <strong>{lastResult.delivery.sentEmails.join(', ')}</strong>.
                          </>
                        )}
                        {lastResult.delivery.needsActivationEmails.length > 0 && (
                          <>
                            {' '}Please check inbox/spam and click the one-time FormSubmit activation link in:{' '}
                            <strong>{lastResult.delivery.needsActivationEmails.join(', ')}</strong>.
                          </>
                        )}
                      </>
                    )}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <a
                      href={buildTeamMailto(`Smart Estate AI Inquiry: ${lastResult.topic}`, [
                        `Name: ${lastResult.name}`,
                        `Email: ${lastResult.email}`,
                        lastResult.phone ? `Phone: ${lastResult.phone}` : '',
                        `Topic: ${lastResult.topic}`,
                        '',
                        'Message:',
                        lastResult.message,
                      ])}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#C89B3C] bg-[#FDF9EE] text-[#936E1E] text-sm font-semibold hover:bg-[#FAF1D8]"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Open in Email App
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setLastResult(null);
                        setMessage('');
                        setPhone('');
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div>
                    <h2 className="text-xl font-bold text-[#1C1F1D]">Send a Direct Inquiry</h2>
                    <p className="text-xs text-[#525954] mt-1">
                      Submitted messages are saved and sent directly to our team emails listed below.
                    </p>
                  </div>

                  {errorText && (
                    <div className="px-4 py-3 rounded-xl border border-[#9B3B2B]/30 bg-[#FBECE9] text-sm text-[#7A2C1E]">
                      {errorText}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#0E2B20]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#0E2B20]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                        Phone Number (Optional)
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+92 300 1234567"
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#0E2B20]"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                        Topic
                      </label>
                      <select
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#0E2B20]"
                      >
                        <option>General Inquiry</option>
                        <option>Buying Assistance</option>
                        <option>Listing / Selling Support</option>
                        <option>Rental Lease Question</option>
                        <option>Dealer Partnership</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                      Message
                    </label>
                    <textarea
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How can our property team help you?"
                      className="w-full px-4 py-3 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:outline-none focus:border-[#0E2B20]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={sending}
                      className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-bold hover:bg-[#143A2C] disabled:opacity-60"
                    >
                      {sending ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin text-[#DFB75B]" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4 text-[#DFB75B]" />
                          Send Message
                        </>
                      )}
                    </button>
                    <a
                      href={`mailto:${PRIMARY_EMAIL}?cc=${encodeURIComponent(CC_EMAILS.join(','))}&subject=${encodeURIComponent(`Smart Estate AI Inquiry: ${topic}`)}`}
                      className="text-xs font-semibold text-[#936E1E] hover:underline inline-flex items-center gap-1"
                    >
                      Or email us directly <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </form>
              )}

              {/* Direct Team Emails directly under the form */}
              <div className="mt-6 pt-5 border-t border-[#E6DEC9]">
                <div className="text-xs font-semibold text-[#525954] mb-2.5">
                  Direct Contact Emails
                </div>
                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5">
                  {CONTACT_EMAILS.map((addr) => (
                    <a
                      key={addr}
                      href={`mailto:${addr}`}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-xs sm:text-sm font-medium text-[#0E2B20] hover:border-[#C89B3C] hover:text-[#936E1E] transition-colors break-all"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#936E1E] shrink-0" />
                      <span>{addr}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Saved Inquiries Log */}
            {inquiries.length > 0 && (
              <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h2 className="text-lg font-bold text-[#1C1F1D]">
                    Saved Inquiries ({inquiries.length})
                  </h2>
                  <span className="text-xs text-[#525954]">Stored locally &amp; synced to Admin</span>
                </div>
                <div className="space-y-3">
                  {inquiries.map((inq) => (
                    <div
                      key={inq.id}
                      className="p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] space-y-1.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#1C1F1D]">
                            {inq.topic} — {inq.name}
                          </div>
                          <div className="text-xs text-[#525954]">
                            {inq.email}
                            {inq.phone ? ` · ${inq.phone}` : ''} · {inq.createdAt}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#0E2B20]">
                            {inq.deliveryStatus}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteInquiry(inq.id)}
                            aria-label="Delete inquiry"
                            className="p-1 rounded-lg text-[#6B736D] hover:text-[#9B3B2B]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-[#2B302D] whitespace-pre-line">{inq.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Office Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/35 p-6 space-y-4">
              <h2 className="text-xl font-bold">Office &amp; Support</h2>
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#DFB75B] mt-1 shrink-0" />
                <div>
                  <div className="text-xs text-[#EDD089]">Head Office</div>
                  <div className="text-sm text-[#FBF8F1]/90">
                    Main Bazar, Naushera, Soon Valley, District Khushab
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#DFB75B] mt-1 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs text-[#EDD089]">Emails</div>
                  <div className="space-y-1 mt-0.5">
                    {CONTACT_EMAILS.map((addr) => (
                      <a
                        key={addr}
                        href={`mailto:${addr}`}
                        className="block text-sm text-[#FBF8F1]/90 hover:text-[#DFB75B] break-all"
                      >
                        {addr}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#DFB75B] mt-1 shrink-0" />
                <div>
                  <div className="text-xs text-[#EDD089]">Business Hours</div>
                  <div className="text-sm text-[#FBF8F1]/90">Mon – Sat, 9:00 AM – 7:00 PM</div>
                </div>
              </div>
            </div>

            {/* FAQ Accordion */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <h2 className="text-lg font-bold text-[#1C1F1D] mb-4">Frequently Asked Questions</h2>
              <div className="divide-y divide-[#E6DEC9]">
                {FAQS.map((item, idx) => (
                  <div key={item.q} className="py-3">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                      className="w-full flex items-center justify-between gap-2 text-left text-sm font-semibold text-[#1C1F1D]"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#936E1E] shrink-0 transition-transform ${
                          openFaq === idx ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openFaq === idx && (
                      <p className="mt-2 text-sm text-[#525954] leading-relaxed">{item.a}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

