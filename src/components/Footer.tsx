import React from 'react';
import { Mail, MapPin } from 'lucide-react';
import { BRAND_LOGO } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PageId } from '../types';

export const Footer: React.FC = () => {
  const { navigate } = useApp();

  const linkBtn = (id: PageId, label: string) => (
    <button
      key={id}
      type="button"
      onClick={() => navigate(id)}
      className="text-left text-sm text-[#FBF8F1]/75 hover:text-[#DFB75B] transition-colors"
    >
      {label}
    </button>
  );

  return (
    <footer className="bg-[#091E16] text-[#FBF8F1] border-t border-[#C89B3C]/25">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-1">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="inline-flex items-center gap-3 text-left"
            >
              <span className="h-12 w-16 px-1.5 py-1 rounded-lg bg-[#FCFAF3] inline-flex items-center justify-center border border-[#C89B3C]/50 shrink-0">
                <img src={BRAND_LOGO} alt="Smart Estate AI" className="h-full w-full object-contain" />
              </span>
              <span
                data-no-translate="true"
                className="font-bold text-lg tracking-tight text-[#FBF8F1] leading-tight"
              >
                Smart Estate <span className="text-[#DFB75B]">AI</span>
              </span>
            </button>
            <p className="text-sm text-[#FBF8F1]/70 mt-4 leading-relaxed">
              Smart Estate AI connects buyers, sellers, tenants, dealers, and administrators in one organized property management platform.
            </p>
            <div className="mt-5 space-y-2 text-xs text-[#FBF8F1]/70">
              <div className="space-y-1.5">
                {[
                  'bushraiqbal18112006@gmail.com',
                  'hinanaseer1215@gmail.com',
                  'afzalammara120@gmail.com',
                ].map((addr) => (
                  <a
                    key={addr}
                    href={`mailto:${addr}`}
                    dir="ltr"
                    data-no-translate="true"
                    className="flex items-center gap-2 hover:text-[#DFB75B] transition-colors break-all"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#DFB75B] shrink-0" />
                    <span>{addr}</span>
                  </a>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <MapPin className="w-3.5 h-3.5 text-[#DFB75B]" />
                <span>Naushera, Soon Valley, Khushab</span>
              </div>
            </div>
          </div>

          {/* Main Website (10) */}
          <div>
            <h3 className="text-sm font-semibold text-[#DFB75B] mb-4">Main Pages</h3>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 lg:grid-cols-1">
              {linkBtn('home', 'Home Page')}
              {linkBtn('buy', 'Buy Property')}
              {linkBtn('rent', 'Rent Property')}
              {linkBtn('sell', 'Sell Property')}
              {linkBtn('property-details', 'Property Details')}
              {linkBtn('compare', 'Compare Properties')}
              {linkBtn('book-visit', 'Book a Visit')}
              {linkBtn('about', 'About Us')}
              {linkBtn('contact', 'Contact Us')}
            </div>
          </div>

          {/* AI Features */}
          <div>
            <h3 className="text-sm font-semibold text-[#DFB75B] mb-4">AI Tools</h3>
            <div className="flex flex-col gap-2.5">
              {linkBtn('ai-finder', 'AI Property Finder')}
              {linkBtn('ai-assistant', 'AI Assistant / Chatbot')}
              {linkBtn('ai-renovation', 'AI Renovation Studio')}
              {linkBtn('ai-valuation', 'AI Property Valuation')}
            </div>
          </div>

          {/* Account & User */}
          <div>
            <h3 className="text-sm font-semibold text-[#DFB75B] mb-4">Account & User</h3>
            <div className="flex flex-col gap-2.5">
              {linkBtn('login', 'Login')}
              {linkBtn('signup', 'Signup')}
              {linkBtn('dashboard', 'User Dashboard')}
              {linkBtn('favorites', 'Favorites / Saved')}
              {linkBtn('notifications', 'Notifications')}
            </div>
          </div>

          {/* Admin Console */}
          <div>
            <h3 className="text-sm font-semibold text-[#DFB75B] mb-4">Admin Management</h3>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate('login')}
                className="text-left text-sm font-semibold text-[#EDD089] hover:text-[#DFB75B] transition-colors"
              >
                Admin Login
              </button>
              {linkBtn('admin', 'Admin Dashboard')}
              {linkBtn('admin-properties', 'Property Management')}
              {linkBtn('admin-users', 'User Management')}
              {linkBtn('admin-bookings', 'Booking Management')}
              {linkBtn('admin-reports', 'Reports & Analytics')}
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#FBF8F1]/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#FBF8F1]/60">
          <p>© {new Date().getFullYear()} Smart Estate AI. All rights reserved.</p>
          <p>Public Property Portal · Protected Admin Console · SQLite Backend</p>
        </div>
      </div>
    </footer>
  );
};
