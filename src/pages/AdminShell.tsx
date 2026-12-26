import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  CalendarCheck,
  BarChart3,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getAuthToken } from '../services/api';
import { PageId } from '../types';

interface AdminShellProps {
  active: PageId;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'admin', label: 'Admin Dashboard', icon: LayoutDashboard },
  { id: 'admin-properties', label: 'Property Management', icon: Building2 },
  { id: 'admin-users', label: 'User Management', icon: Users },
  { id: 'admin-bookings', label: 'Booking Management', icon: CalendarCheck },
  { id: 'admin-reports', label: 'Reports & Analytics', icon: BarChart3 },
];

export const AdminShell: React.FC<AdminShellProps> = ({
  active,
  title,
  subtitle,
  actions,
  children,
}) => {
  const { navigate, currentUser } = useApp();

  if (!currentUser || currentUser.role !== 'Admin' || !getAuthToken()) {
    return (
      <div className="bg-[#FBF8F1] min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
        <div className="max-w-md w-full bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-8 text-center space-y-4">
          <div className="w-12 h-12 mx-auto rounded-xl bg-[#0E2B20] text-[#DFB75B] flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-[#1C1F1D]">Admin Access Required</h1>
          <p className="text-sm text-[#525954]">
            {currentUser
              ? `You are signed in as ${currentUser.role}. Only an authenticated Admin account can open the administration console.`
              : 'Please sign in with your configured Admin account to manage users, listings, bookings, inquiries, and reports.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-2">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
            >
              Sign In as Admin
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="px-5 py-2.5 rounded-xl border border-[#E6DEC9] text-[#1C1F1D] text-sm font-semibold hover:bg-[#F4EFE3]"
            >
              Back to Website
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FBF8F1] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sidebar */}
          <aside className="lg:col-span-3 xl:col-span-2 bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/30 p-3 lg:sticky lg:top-20">
            <div className="px-3 py-2 mb-2 border-b border-[#FBF8F1]/10">
              <div className="text-xs font-semibold text-[#DFB75B]">Administration</div>
              <div className="text-sm font-bold">Smart Estate Console</div>
            </div>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {NAV_ITEMS.map((item) => {
                const isActive = active === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'bg-[#DFB75B] text-[#111413] font-bold'
                        : 'text-[#FBF8F1]/85 hover:bg-[#143A2C]'
                    }`}
                  >
                    <item.icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="hidden lg:block mt-4 pt-3 border-t border-[#FBF8F1]/10">
              <button
                type="button"
                onClick={() => navigate('home')}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[#EDD089] hover:bg-[#143A2C]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Website
              </button>
            </div>
          </aside>

          {/* Main Admin Viewport */}
          <main className="lg:col-span-9 xl:col-span-10 space-y-6 min-w-0">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E6DEC9]">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1F1D]">{title}</h1>
                <p className="text-sm text-[#525954] mt-1">{subtitle}</p>
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
            </div>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
};
