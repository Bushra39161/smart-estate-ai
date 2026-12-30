import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Menu,
  X,
  Bell,
  Heart,
  ShieldCheck,
  User,
  Home,
  Bot,
  SlidersHorizontal,
  ArrowLeftRight,
  Calendar,
  Building2,
  Paintbrush,
  TrendingUp,
} from 'lucide-react';
import { BRAND_LOGO } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PageId } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { LanguageSelector } from './LanguageSelector';

export const Navbar: React.FC = () => {
  const { page, navigate, currentUser, notifications, favorites } = useApp();
  const [openMenu, setOpenMenu] = useState<'properties' | 'ai' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const go = (target: PageId) => {
    setOpenMenu(null);
    setMobileOpen(false);
    navigate(target);
  };

  const propActive = ['buy', 'rent', 'sell', 'compare', 'book-visit', 'property-details'].includes(page);
  const aiActive = ['ai-finder', 'ai-assistant', 'ai-renovation', 'ai-valuation'].includes(page);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 bg-[#0E2B20] border-b border-[#C89B3C]/25 text-[#FBF8F1]"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <button
          type="button"
          onClick={() => go('home')}
          className="flex items-center gap-2.5 shrink-0 group text-left"
        >
          <span className="h-10 w-14 px-1 py-0.5 rounded-lg bg-[#FCFAF3] flex items-center justify-center overflow-hidden border border-[#C89B3C]/60">
            <img
              src={BRAND_LOGO}
              alt="Smart Estate AI"
              className="h-full w-full object-contain"
            />
          </span>
          <span
            data-no-translate="true"
            className="hidden sm:inline font-bold text-lg tracking-tight text-[#FBF8F1] whitespace-nowrap"
          >
            Smart Estate <span className="text-[#DFB75B]">AI</span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium">
          <button
            type="button"
            onClick={() => go('home')}
            className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
              page === 'home'
                ? 'border-[#DFB75B] text-[#DFB75B]'
                : 'border-transparent text-[#FBF8F1]/90 hover:text-[#DFB75B]'
            }`}
          >
            Home
          </button>

          {/* Properties Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'properties' ? null : 'properties'))}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
                propActive
                  ? 'border-[#DFB75B] text-[#DFB75B]'
                  : 'border-transparent text-[#FBF8F1]/90 hover:text-[#DFB75B]'
              }`}
            >
              Properties
              <ChevronDown className={`w-4 h-4 transition-transform ${openMenu === 'properties' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'properties' && (
              <div className="absolute start-0 top-full mt-2 w-60 bg-[#FEFCF8] text-[#1C1F1D] rounded-xl border border-[#E6DEC9] shadow-xl p-2 z-50">
                {[
                  { id: 'buy' as PageId, label: 'Buy Property', desc: 'Verified homes for sale', icon: Home },
                  { id: 'rent' as PageId, label: 'Rent Property', desc: 'Monthly residential leases', icon: Building2 },
                  { id: 'sell' as PageId, label: 'Sell Property', desc: 'Submit a new listing', icon: SlidersHorizontal },
                  { id: 'compare' as PageId, label: 'Compare Properties', desc: 'Side-by-side A vs B view', icon: ArrowLeftRight },
                  { id: 'book-visit' as PageId, label: 'Book a Visit', desc: 'In-person or video tour', icon: Calendar },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition-colors ${
                      page === item.id ? 'bg-[#E5EFEA] text-[#0E2B20]' : 'hover:bg-[#F4EFE3]'
                    }`}
                  >
                    <item.icon className="w-4 h-4 mt-0.5 shrink-0 text-[#936E1E]" />
                    <div>
                      <div className="text-sm font-semibold leading-tight">{item.label}</div>
                      <div className="text-xs text-[#525954] mt-0.5">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* AI Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu((m) => (m === 'ai' ? null : 'ai'))}
              className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
                aiActive
                  ? 'border-[#DFB75B] text-[#DFB75B]'
                  : 'border-transparent text-[#FBF8F1]/90 hover:text-[#DFB75B]'
              }`}
            >
              AI Tools
              <ChevronDown className={`w-4 h-4 transition-transform ${openMenu === 'ai' ? 'rotate-180' : ''}`} />
            </button>
            {openMenu === 'ai' && (
              <div className="absolute start-0 top-full mt-2 w-64 bg-[#FEFCF8] text-[#1C1F1D] rounded-xl border border-[#E6DEC9] shadow-xl p-2 z-50">
                {[
                  { id: 'ai-finder' as PageId, label: 'AI Property Finder', desc: 'Smart requirement matching', icon: SlidersHorizontal },
                  { id: 'ai-assistant' as PageId, label: 'AI Assistant / Chatbot', desc: 'Interactive property Q&A', icon: Bot },
                  { id: 'ai-renovation' as PageId, label: 'AI Renovation Studio', desc: 'Room style & cost planner', icon: Paintbrush },
                  { id: 'ai-valuation' as PageId, label: 'AI Property Valuation', desc: 'Estimated market value', icon: TrendingUp },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => go(item.id)}
                    className={`w-full flex items-start gap-3 p-2.5 rounded-lg text-left transition-colors ${
                      page === item.id ? 'bg-[#E5EFEA] text-[#0E2B20]' : 'hover:bg-[#F4EFE3]'
                    }`}
                  >
                    <item.icon className="w-4 h-4 mt-0.5 shrink-0 text-[#936E1E]" />
                    <div>
                      <div className="text-sm font-semibold leading-tight">{item.label}</div>
                      <div className="text-xs text-[#525954] mt-0.5">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => go('compare')}
            className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
              page === 'compare'
                ? 'border-[#DFB75B] text-[#DFB75B]'
                : 'border-transparent text-[#FBF8F1]/90 hover:text-[#DFB75B]'
            }`}
          >
            Compare
          </button>

          <button
            type="button"
            onClick={() => go('about')}
            className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
              page === 'about'
                ? 'border-[#DFB75B] text-[#DFB75B]'
                : 'border-transparent text-[#FBF8F1]/90 hover:text-[#DFB75B]'
            }`}
          >
            About
          </button>

          <button
            type="button"
            onClick={() => go('contact')}
            className={`whitespace-nowrap shrink-0 py-1.5 transition-colors border-b-2 ${
              page === 'contact'
                ? 'border-[#DFB75B] text-[#DFB75B]'
                : 'border-transparent text-[#FBF8F1]/90 hover:text-[#DFB75B]'
            }`}
          >
            Contact
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageSelector variant="navbar" />
          <div className="hidden md:inline-flex">
            <PWAInstallButton variant="navbar" />
          </div>
          <button
            type="button"
            onClick={() => go('favorites')}
            aria-label="Saved properties"
            className="hidden sm:inline-flex relative p-2 rounded-lg text-[#FBF8F1]/90 hover:text-[#DFB75B] hover:bg-[#143A2C] transition-colors"
          >
            <Heart className="w-4 h-4" />
            {favorites.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#C89B3C] text-[#111413] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {favorites.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => go('notifications')}
            aria-label="Notifications"
            className="hidden sm:inline-flex relative p-2 rounded-lg text-[#FBF8F1]/90 hover:text-[#DFB75B] hover:bg-[#143A2C] transition-colors"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#DFB75B] text-[#111413] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {currentUser ? (
            <>
              {currentUser.role === 'Admin' && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#C89B3C]/40 text-xs font-medium text-[#EDD089] hover:bg-[#143A2C] transition-colors whitespace-nowrap shrink-0"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </button>
              )}
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C89B3C] text-[#111413] text-xs font-bold hover:bg-[#DFB75B] transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{currentUser.name.split(' ')[0]}</span>
                <span className="sm:hidden">Panel</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => go('login')}
                className="px-3.5 py-2 rounded-lg bg-[#DFB75B] text-[#111413] text-xs font-bold hover:bg-[#EDD089] transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => go('signup')}
                className="hidden sm:inline-flex px-3.5 py-2 rounded-lg border border-[#DFB75B] text-[#DFB75B] text-xs font-bold hover:bg-[#143A2C] transition-colors whitespace-nowrap shrink-0"
              >
                Sign Up
              </button>
            </>
          )}

          {/* Mobile Menu Trigger */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="lg:hidden p-2 rounded-lg text-[#FBF8F1] hover:bg-[#143A2C] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Drawer — lists ALL 23 pages */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#091E16] border-t border-[#C89B3C]/20 max-h-[80vh] overflow-y-auto px-4 py-5">
          <div className="max-w-2xl mx-auto">
            <LanguageSelector variant="drawer" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl mx-auto">
            <div>
              <p className="text-xs font-semibold text-[#DFB75B] mb-2">Main Website (10)</p>
              <div className="flex flex-col gap-1">
                {[
                  ['home', 'Home Page'],
                  ['buy', 'Buy Property'],
                  ['rent', 'Rent Property'],
                  ['sell', 'Sell Property'],
                  ['property-details', 'Property Details'],
                  ['ai-finder', 'AI Property Finder'],
                  ['compare', 'Compare Properties'],
                  ['book-visit', 'Book a Visit'],
                  ['about', 'About Us'],
                  ['contact', 'Contact Us'],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => go(id as PageId)}
                    className={`text-left px-3 py-2 rounded-lg text-sm ${
                      page === id ? 'bg-[#C89B3C] text-[#111413] font-semibold' : 'text-[#FBF8F1]/90 hover:bg-[#143A2C]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#DFB75B] mb-2">AI Features (3)</p>
                <div className="flex flex-col gap-1">
                  {[
                    ['ai-assistant', 'AI Assistant / Chatbot'],
                    ['ai-renovation', 'AI Renovation Studio'],
                    ['ai-valuation', 'AI Property Valuation'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => go(id as PageId)}
                      className={`text-left px-3 py-2 rounded-lg text-sm ${
                        page === id ? 'bg-[#C89B3C] text-[#111413] font-semibold' : 'text-[#FBF8F1]/90 hover:bg-[#143A2C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#DFB75B] mb-2">Account & User (5)</p>
                <div className="flex flex-col gap-1">
                  {[
                    ['login', 'Login'],
                    ['signup', 'Signup'],
                    ['dashboard', 'User Dashboard'],
                    ['favorites', 'Favorites / Saved'],
                    ['notifications', 'Notifications'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => go(id as PageId)}
                      className={`text-left px-3 py-2 rounded-lg text-sm ${
                        page === id ? 'bg-[#C89B3C] text-[#111413] font-semibold' : 'text-[#FBF8F1]/90 hover:bg-[#143A2C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-[#DFB75B] mb-2">Admin Console (5)</p>
                <div className="flex flex-col gap-1">
                  {[
                    ['login', 'Admin Login'],
                    ['admin', 'Admin Dashboard'],
                    ['admin-properties', 'Property Management'],
                    ['admin-users', 'User Management'],
                    ['admin-bookings', 'Booking Management'],
                    ['admin-reports', 'Reports & Analytics'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => go(id as PageId)}
                      className={`text-left px-3 py-2 rounded-lg text-sm ${
                        page === id ? 'bg-[#C89B3C] text-[#111413] font-semibold' : 'text-[#FBF8F1]/90 hover:bg-[#143A2C]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
