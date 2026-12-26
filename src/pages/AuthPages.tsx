import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { BRAND_LOGO, HERO_IMAGE } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { UserRole } from '../types';
import { SafeImage } from '../components/SafeImage';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { checkApiHealth } from '../services/api';

export const LoginPage: React.FC = () => {
  const { loginWithEmail, setupAdminAccount, requestPasswordReset, navigate, showToast } =
    useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [adminSetupNeeded, setAdminSetupNeeded] = useState(false);
  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminName, setAdminName] = useState('Smart Estate Admin');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [claimingAdmin, setClaimingAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    void checkApiHealth().then((res) => {
      if (active && res.ok && res.data?.adminSetupRequired) {
        setAdminSetupNeeded(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !password.trim()) {
      setFormError('Please enter your email address and password.');
      return;
    }

    setIsSubmitting(true);
    const result = await loginWithEmail(cleanEmail, password);
    setIsSubmitting(false);

    if (!result.ok || !result.user) {
      const msg = result.error || 'Unable to sign in. Please check your credentials.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    navigate(result.user.role === 'Admin' ? 'admin' : 'dashboard');
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!adminEmail.trim() || adminPassword.length < 8) {
      setFormError('Admin setup requires a valid email and a password of at least 8 characters.');
      return;
    }
    setClaimingAdmin(true);
    const res = await setupAdminAccount({
      fullName: adminName.trim() || 'Smart Estate Admin',
      email: adminEmail.trim(),
      password: adminPassword,
    });
    setClaimingAdmin(false);
    if (!res.ok || !res.user) {
      setFormError(res.error || 'Could not claim admin account.');
      return;
    }
    setAdminSetupNeeded(false);
    setShowAdminSetup(false);
    navigate('admin');
  };

  const handleForgotPassword = async () => {
    setFormError(null);
    if (!email.trim()) {
      const msg = 'Enter your email address above first.';
      setFormError(msg);
      showToast(msg, 'info');
      return;
    }
    const res = await requestPasswordReset(email.trim());
    showToast(res.message, res.ok ? 'success' : 'error');
    if (!res.ok) setFormError(res.message);
  };

  return (
    <div className="bg-[#FBF8F1] min-h-[calc(100vh-4rem)] py-10 px-4">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-[#E6DEC9] bg-[#FEFCF8] shadow-lg">
        {/* Visual Brand Side */}
        <div className="lg:col-span-5 relative bg-[#0E2B20] text-[#FBF8F1] p-8 flex flex-col justify-between overflow-hidden">
          <div className="relative z-10">
            <div className="inline-block bg-[#FBF8F1] px-3 py-1.5 rounded-xl border border-[#C89B3C]/60">
              <img src={BRAND_LOGO} alt="Smart Estate AI" className="h-10 w-auto object-contain" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mt-6 leading-tight">
              Welcome Back to Smart Estate AI
            </h1>
            <p className="text-sm text-[#FBF8F1]/80 mt-3 leading-relaxed">
              Manage your saved houses, visit bookings, property listings, messages, and platform tools from one account backed by our SQLite database.
            </p>
          </div>

          <div className="relative z-10 mt-8 rounded-2xl overflow-hidden border border-[#C89B3C]/35 aspect-[16/10]">
            <SafeImage src={HERO_IMAGE} alt="Modern luxury residence" className="w-full h-full object-cover" />
          </div>
        </div>

        {/* Form Side */}
        <div className="lg:col-span-7 p-6 sm:p-10">
          <h2 className="text-2xl font-bold text-[#1C1F1D]">Sign In</h2>
          <p className="text-sm text-[#525954] mt-1">
            Sign in with your registered email and password (JWT + scrypt security).
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {formError && (
              <div className="p-3 rounded-xl border border-[#9B3B2B]/30 bg-[#9B3B2B]/10 text-xs font-medium text-[#7A271A]">
                {formError}
              </div>
            )}

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-4 pr-11 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((s) => !s)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B736D] hover:text-[#1C1F1D]"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-[#525954]">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-[#0E2B20]"
                />
                Keep session active
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-semibold text-[#936E1E] hover:underline"
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-bold hover:bg-[#143A2C] transition-colors disabled:opacity-60"
            >
              {isSubmitting ? 'Signing In...' : 'Sign In'}
            </button>
          </form>

          {/* One-time Admin Setup (only shown when no Admin is claimed and ADMIN_PASSWORD env var is unset) */}
          {adminSetupNeeded && (
            <div className="mt-5 p-4 rounded-xl border border-[#C89B3C]/60 bg-[#FAF1D8]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#6B4E12]">
                  First-Run Admin Setup Available
                </span>
                <button
                  type="button"
                  onClick={() => setShowAdminSetup((v) => !v)}
                  className="text-xs font-semibold text-[#0E2B20] underline"
                >
                  {showAdminSetup ? 'Hide' : 'Claim Admin Account'}
                </button>
              </div>
              {showAdminSetup && (
                <form onSubmit={handleClaimAdmin} className="mt-3 space-y-2.5">
                  <input
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Admin full name"
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DEC9] bg-[#FEFCF8] text-xs"
                  />
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="Admin email"
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DEC9] bg-[#FEFCF8] text-xs"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Choose password (min 8 chars)"
                    className="w-full px-3 py-2 rounded-lg border border-[#E6DEC9] bg-[#FEFCF8] text-xs"
                  />
                  <button
                    type="submit"
                    disabled={claimingAdmin}
                    className="w-full py-2 rounded-lg bg-[#0E2B20] text-[#FBF8F1] text-xs font-bold disabled:opacity-60"
                  >
                    {claimingAdmin ? 'Saving Admin...' : 'Claim & Lock Admin Account'}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="mt-6 flex justify-center">
            <PWAInstallButton variant="auth" />
          </div>

          <p className="mt-5 text-center text-sm text-[#525954]">
            Don’t have an account?{' '}
            <button
              type="button"
              onClick={() => navigate('signup')}
              className="font-bold text-[#0E2B20] hover:text-[#936E1E]"
            >
              Create Account
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};

export const SignupPage: React.FC = () => {
  const { signupWithEmail, navigate, showToast } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Naushera, Soon Valley');
  const [role, setRole] = useState<UserRole>('Buyer');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (name.trim().length < 2 || !email.trim() || password.length < 6) {
      const msg = 'Enter your full name, valid email, and a password of at least 6 characters.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!phone.trim()) {
      const msg = 'Please enter your phone number.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (!city.trim()) {
      const msg = 'Please enter your city or mohalla.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    if (password !== confirmPw) {
      const msg = 'Passwords do not match.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    setIsSubmitting(true);
    const result = await signupWithEmail({
      name: name.trim(),
      email: email.trim(),
      password,
      phone: phone.trim(),
      role,
      city: city.trim(),
    });
    setIsSubmitting(false);

    if (!result.ok || !result.user) {
      const msg = result.error || 'Could not create your account. Please try again.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    navigate(result.user.role === 'Admin' ? 'admin' : 'dashboard');
  };

  return (
    <div className="bg-[#FBF8F1] min-h-[calc(100vh-4rem)] py-10 px-4">
      <div className="max-w-2xl mx-auto bg-[#FEFCF8] rounded-3xl border border-[#E6DEC9] shadow-lg p-6 sm:p-10">
        <div className="flex items-center justify-between gap-4 pb-6 border-b border-[#E6DEC9]">
          <div>
            <p className="text-xs font-semibold text-[#936E1E]">Create Your Account</p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#1C1F1D] mt-0.5">Sign Up</h1>
          </div>
          <div className="bg-[#FBF8F1] px-2.5 py-1 rounded-xl border border-[#C89B3C]/50">
            <img src={BRAND_LOGO} alt="Smart Estate AI" className="h-9 w-auto object-contain" />
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {formError && (
            <div className="p-3 rounded-xl border border-[#9B3B2B]/30 bg-[#9B3B2B]/10 text-xs font-medium text-[#7A271A]">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold text-[#1C1F1D] mb-2">Select Your Role</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(['Buyer', 'Seller', 'Tenant', 'Property Dealer'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRole(r)}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-semibold transition-colors ${
                    role === r
                      ? 'bg-[#0E2B20] text-[#FBF8F1] border-[#0E2B20]'
                      : 'bg-[#FBF8F1] text-[#2B302D] border-[#E6DEC9]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Mohalla Qazian Wala, Naushera"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Phone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                autoComplete="tel"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                autoComplete="new-password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Confirm Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPw}
                onChange={(e) => setConfirmPw(e.target.value)}
                placeholder="Repeat password"
                autoComplete="new-password"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#DFB75B] hover:bg-[#C89B3C] text-[#111413] text-sm font-bold transition-colors disabled:opacity-60"
          >
            {isSubmitting ? 'Creating Account...' : `Create ${role} Account`}
          </button>
        </form>

        <div className="mt-5 flex justify-center">
          <PWAInstallButton variant="auth" />
        </div>

        <p className="mt-4 text-center text-sm text-[#525954]">
          Already registered?{' '}
          <button
            type="button"
            onClick={() => navigate('login')}
            className="font-bold text-[#0E2B20] hover:text-[#936E1E]"
          >
            Sign In
          </button>
        </p>
      </div>
    </div>
  );
};
