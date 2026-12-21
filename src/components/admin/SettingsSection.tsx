import { useState } from 'react';
import {
  Database,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  Shield,
  UserCog,
} from 'lucide-react';
import type {
  AdminSessionMeta,
  AdminUser,
  CategoryItem,
  EditableBusinessInfo,
  Enquiry,
  Product,
} from '../../types';
import { formatShortDate, formatTimeOnly } from '../../utils/formatters';
import { validateEmail } from '../../utils/validation';

interface SettingsSectionProps {
  adminUser: AdminUser | null;
  adminSession: AdminSessionMeta | null;
  adminAuthMode: 'env' | 'account';
  products: Product[];
  categories: CategoryItem[];
  enquiries: Enquiry[];
  businessInfo: EditableBusinessInfo;
  onUpdateProfile: (input: {
    name: string;
    email: string;
    sessionHours: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  onChangePassword: (input: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onRevokeSessions: () => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => Promise<void>;
}

export function SettingsSection({
  adminUser,
  adminSession,
  adminAuthMode,
  products,
  categories,
  enquiries,
  businessInfo,
  onUpdateProfile,
  onChangePassword,
  onRevokeSessions,
  onLogout,
}: SettingsSectionProps) {
  // Profile State
  const [profileName, setProfileName] = useState(adminUser?.name ?? '');
  const [profileEmail, setProfileEmail] = useState(adminUser?.email ?? '');
  const [sessionHours, setSessionHours] = useState<number>(adminSession?.sessionHours ?? 8);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [passSaving, setPassSaving] = useState(false);
  const [passError, setPassError] = useState<string | null>(null);
  const [passSuccess, setPassSuccess] = useState<string | null>(null);

  const [revoking, setRevoking] = useState(false);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(null);
    if (profileName.trim().length < 2) {
      setProfileError('Admin name must be at least 2 characters.');
      return;
    }
    const emailCheck = validateEmail(profileEmail);
    if (!emailCheck.valid) {
      setProfileError(emailCheck.error ?? 'Enter a valid email address.');
      return;
    }
    setProfileError(null);
    setProfileSaving(true);
    const res = await onUpdateProfile({
      name: profileName.trim(),
      email: profileEmail.trim(),
      sessionHours,
    });
    setProfileSaving(false);
    if (!res.ok) {
      setProfileError(res.error ?? 'Unable to update profile.');
      return;
    }
    setProfileSuccess('Admin profile and session settings updated.');
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassSuccess(null);
    if (!currentPassword) {
      setPassError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPassError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPassError('New password confirmation does not match.');
      return;
    }

    setPassError(null);
    setPassSaving(true);
    const res = await onChangePassword({
      currentPassword,
      newPassword,
    });
    setPassSaving(false);

    if (!res.ok) {
      setPassError(res.error ?? 'Failed to change password.');
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setPassSuccess('Password updated. Older sessions have been invalidated.');
  };

  const handleRevoke = async () => {
    setRevoking(true);
    await onRevokeSessions();
    setRevoking(false);
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      businessInfo,
      categories,
      products,
      enquiries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `brahma-techno-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Admin Profile & Session Duration */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
          <UserCog className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-display font-bold text-[#0B1528]">
              Admin Profile &amp; Session Settings
            </h2>
            <p className="text-xs text-slate-500">
              Manage your signed-in administrator profile and server session duration.
            </p>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
          {profileError && (
            <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {profileError}
            </div>
          )}
          {profileSuccess && (
            <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              {profileSuccess}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="settings-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Administrator Name
              </label>
              <input
                id="settings-name"
                type="text"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="settings-email" className="block text-xs font-semibold text-slate-700 mb-1">
                Admin Login Email
              </label>
              <input
                id="settings-email"
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="settings-timeout" className="block text-xs font-semibold text-slate-700 mb-1">
                Standard Session Lifetime
              </label>
              <select
                id="settings-timeout"
                value={sessionHours}
                onChange={(e) => setSessionHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#2563EB]"
              >
                <option value={1}>1 Hour</option>
                <option value={8}>8 Hours (Workday)</option>
                <option value={24}>24 Hours</option>
                <option value={168}>7 Days</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={profileSaving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0B1528] hover:bg-[#162744] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {profileSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Save Profile &amp; Session Settings</span>
          </button>
        </form>
      </section>

      {/* Change Password */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
          <KeyRound className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-display font-bold text-[#0B1528]">Change Password</h2>
            <p className="text-xs text-slate-500">
              Passwords are verified and salted-hashed on the server using scrypt.
            </p>
          </div>
        </div>

        {adminAuthMode === 'env' ? (
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700">
            Authentication is currently configured through the server{' '}
            <code className="font-mono">ADMIN_PASSWORD</code> environment secret. Update{' '}
            <code className="font-mono">ADMIN_PASSWORD</code> in your deployment secrets to change
            it.
          </div>
        ) : (
          <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4 max-w-md">
            {passError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {passError}
              </div>
            )}
            {passSuccess && (
              <div role="status" className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                {passSuccess}
              </div>
            )}

            <div>
              <label htmlFor="curr-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                Current Password
              </label>
              <div className="relative">
                <input
                  id="curr-pass"
                  type={showCurrent ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((p) => !p)}
                  aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="new-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                New Password <span className="text-slate-400 font-normal">(min 8 chars)</span>
              </label>
              <div className="relative">
                <input
                  id="new-pass"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-3 pr-10 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((p) => !p)}
                  aria-label={showNew ? 'Hide new password' : 'Show new password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm-new-pass" className="block text-xs font-semibold text-slate-700 mb-1">
                Confirm New Password
              </label>
              <input
                id="confirm-new-pass"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={passSaving}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {passSaving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Update Password</span>
            </button>
          </form>
        )}
      </section>

      {/* Active Session Security */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
          <Shield className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-display font-bold text-[#0B1528]">
              Session &amp; Security Controls
            </h2>
            <p className="text-xs text-slate-500">
              Your admin session uses a signed HttpOnly server cookie with origin validation.
            </p>
          </div>
        </div>

        {adminSession && (
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs">
            <div>
              <dt className="text-slate-500">Signed-In Account</dt>
              <dd className="font-semibold text-[#0F172A] mt-0.5 break-all">
                {adminUser?.email}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Session Expires</dt>
              <dd className="font-mono text-[#0F172A] mt-0.5">
                {formatShortDate(adminSession.expiresAt)} {formatTimeOnly(adminSession.expiresAt)}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Persistence Mode</dt>
              <dd className="font-medium text-[#0F172A] mt-0.5">
                {adminSession.rememberMe ? 'Remembered (7 days)' : 'Standard Session'}
              </dd>
            </div>
          </dl>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={revoking}
            onClick={handleRevoke}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-[#0B1528] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
          >
            {revoking ? 'Revoking...' : 'Revoke All Active Sessions'}
          </button>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Logout</span>
          </button>
        </div>
      </section>

      {/* Data Architecture & Backup */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
          <Database className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-display font-bold text-[#0B1528]">
              Data Storage &amp; Backup
            </h2>
            <p className="text-xs text-slate-500">
              Storage architecture notice for products, categories, enquiries, and business data.
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
          Product inventory, categories, customer enquiries, and business profile edits are stored
          locally in this browser&apos;s <code className="font-mono">localStorage</code> to stay
          compatible with the storefront. Because browser storage is device- and browser-specific,
          changes made here do not automatically sync across separate staff devices unless connected
          to a shared backend database.
        </p>

        <button
          type="button"
          onClick={handleExportBackup}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B1528] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export Store Data Backup (JSON)</span>
        </button>
      </section>
    </div>
  );
}
