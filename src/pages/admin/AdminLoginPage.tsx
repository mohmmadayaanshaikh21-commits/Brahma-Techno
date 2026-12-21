import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { BUSINESS_CONFIG } from '../../config/businessConfig';
import { useStore } from '../../context/StoreContext';
import { validateEmail } from '../../utils/validation';

export function AdminLoginPage() {
  const {
    adminAuthStatus,
    adminSetupRequired,
    adminDefaultEmailHint,
    loginAdmin,
    setupInitialAdmin,
  } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (adminAuthStatus === 'authenticated') {
    return <Navigate to="/admin" replace />;
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      setError(emailCheck.error ?? 'Enter a valid admin email.');
      return;
    }
    if (!password) {
      setError('Password is required.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await loginAdmin({ email: email.trim(), password, rememberMe });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Invalid admin credentials.');
      return;
    }
    navigate('/admin', { replace: true });
  };

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Admin name must be at least 2 characters.');
      return;
    }
    const emailToUse = email.trim() || adminDefaultEmailHint || '';
    const emailCheck = validateEmail(emailToUse);
    if (!emailCheck.valid) {
      setError(emailCheck.error ?? 'Enter a valid admin email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password confirmation does not match.');
      return;
    }

    setError(null);
    setSubmitting(true);
    const res = await setupInitialAdmin({
      name: name.trim(),
      email: emailToUse,
      password,
      rememberMe,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error ?? 'Unable to complete admin setup.');
      return;
    }
    navigate('/admin', { replace: true });
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#F8FAFC] px-4 py-10">
      <div className="max-w-md w-full mx-auto my-auto space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="text-xl font-display font-bold tracking-[0.06em] text-[#0B1528]">
            {BUSINESS_CONFIG.businessName}
          </div>
          <p className="text-xs font-medium text-slate-500">
            {BUSINESS_CONFIG.shortLocation}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          {adminAuthStatus === 'loading' ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-6 h-6 animate-spin text-[#2563EB]" aria-hidden="true" />
              <span className="text-sm font-medium">Checking session status...</span>
            </div>
          ) : adminSetupRequired ? (
            <>
              <div className="flex items-start gap-3 pb-5 border-b border-slate-100">
                <div className="w-10 h-10 rounded-lg bg-[#0B1528] text-white flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-xl font-display font-bold text-[#0B1528]">
                    Admin Panel Setup
                  </h1>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Create your administrator account to protect access to inventory, categories,
                    and customer enquiries.
                  </p>
                </div>
              </div>

              <form onSubmit={handleSetupSubmit} noValidate className="mt-5 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="setup-admin-name"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Administrator Name <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="setup-admin-name"
                    type="text"
                    autoComplete="name"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="e.g. Mr. Yash Bajaj"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-admin-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Admin Email <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="setup-admin-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder={adminDefaultEmailHint || 'Brahmatechno.co@gmail.com'}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="setup-admin-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Create Password <span className="text-slate-400 font-normal">(min 8 chars)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="setup-admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter a strong password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="setup-admin-confirm"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Confirm Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="setup-admin-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Re-enter password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>Remember me on this browser (7 days)</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1528] hover:bg-[#162744] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{submitting ? 'Creating Account...' : 'Create Admin Account & Enter'}</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <div className="flex items-center gap-3 pb-5 border-b border-slate-100">
                <div className="w-10 h-10 rounded-lg bg-[#0B1528] text-white flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-xl font-display font-bold text-[#0B1528]">Admin Panel</h1>
                  <p className="text-xs text-slate-500">
                    Sign in to manage {BUSINESS_CONFIG.businessName} products &amp; enquiries
                  </p>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} noValidate className="mt-5 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700"
                  >
                    {error}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="admin-login-email"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Email Address <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="admin-login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter admin email"
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-login-password"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Password <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <input
                      id="admin-login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter your password"
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-lg border border-slate-300 text-[#0F172A] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#2563EB] focus:ring-[#2563EB]"
                  />
                  <span>Remember me on this browser (7 days)</span>
                </label>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1528] hover:bg-[#162744] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                  <span>{submitting ? 'Signing in...' : 'Login to Admin Panel'}</span>
                </button>
              </form>
            </>
          )}
        </div>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#0B1528] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to {BUSINESS_CONFIG.businessName} Website</span>
          </Link>
        </div>
      </div>

      <footer className="text-center text-xs text-slate-400 pt-6">
        {BUSINESS_CONFIG.businessName} · Authorized Staff Access Only
      </footer>
    </div>
  );
}
