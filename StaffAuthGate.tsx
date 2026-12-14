import { useState, type FormEvent } from 'react';
import { KeyRound, ShieldCheck } from 'lucide-react';
import type { AuthStatusResponse, StaffRole } from '../types/vc360.ts';

interface StaffAuthGateProps {
  authStatus: AuthStatusResponse;
  requiredRoles: StaffRole[];
  sectionTitle: string;
  onClaimAdmin: (adminPasscode: string, kitchenPin: string) => Promise<void>;
  onLogin: (role: StaffRole, passcode: string) => Promise<void>;
  authError: string | null;
  submitting: boolean;
}

export function StaffAuthGate({
  authStatus,
  requiredRoles,
  sectionTitle,
  onClaimAdmin,
  onLogin,
  authError,
  submitting,
}: StaffAuthGateProps) {
  const [role, setRole] = useState<StaffRole>(
    requiredRoles.includes('kitchen') && authStatus.kitchenPinConfigured && !requiredRoles.every((r) => r === 'admin')
      ? 'kitchen'
      : 'admin'
  );
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [kitchenPin, setKitchenPin] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const isRoleInsufficient =
    authStatus.authenticated &&
    authStatus.role !== null &&
    !requiredRoles.includes(authStatus.role);

  const handleSetupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (passcode.length < 8) {
      setLocalError('Administrator passcode must be at least 8 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setLocalError('Passcodes do not match.');
      return;
    }
    if (kitchenPin && kitchenPin.length < 4) {
      setLocalError('Optional Kitchen PIN must be at least 4 characters.');
      return;
    }
    await onClaimAdmin(passcode, kitchenPin);
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!passcode.trim()) {
      setLocalError('Please enter your passcode.');
      return;
    }
    await onLogin(role, passcode);
  };

  if (authStatus.requiresInitialSetup) {
    return (
      <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121a35]">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              First-Run Admin Setup
            </h1>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Claim administrator access before opening {sectionTitle}
            </p>
          </div>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          No administrator passcode is configured in environment secrets yet. Set an initial administrator passcode (stored hashed with scrypt on the server) to lock Admin Portal, Kitchen TV, Business Hub, and Security Audit.
        </p>

        <form onSubmit={handleSetupSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="setup-admin-passcode"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              New Administrator Passcode (min 8 chars)
            </label>
            <input
              id="setup-admin-passcode"
              type="password"
              required
              minLength={8}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter strong admin passcode"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="setup-confirm-passcode"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Confirm Administrator Passcode
            </label>
            <input
              id="setup-confirm-passcode"
              type="password"
              required
              minLength={8}
              value={confirmPasscode}
              onChange={(e) => setConfirmPasscode(e.target.value)}
              placeholder="Re-enter admin passcode"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="setup-kitchen-pin"
              className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Optional Kitchen Display PIN (min 4 chars)
            </label>
            <input
              id="setup-kitchen-pin"
              type="password"
              value={kitchenPin}
              onChange={(e) => setKitchenPin(e.target.value)}
              placeholder="Optional separate PIN for kitchen staff"
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>

          {(localError || authError) && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:bg-red-950/40 dark:text-red-300"
            >
              {localError || authError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[42px] w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? 'Securing & Signing In...' : 'Claim Admin Access & Continue'}
          </button>
        </form>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#121a35]">
      <div className="mb-4 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600/15 text-blue-600 dark:text-blue-400">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white">
            {isRoleInsufficient ? 'Administrator Elevation Required' : `Sign In for ${sectionTitle}`}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Protected enterprise operations · Session kept in memory only
          </p>
        </div>
      </div>

      {isRoleInsufficient && (
        <p className="mb-4 rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
          You are currently signed in as Kitchen Operator. Sign in with Administrator credentials to access {sectionTitle}.
        </p>
      )}

      <form onSubmit={handleLoginSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1 dark:bg-[#0b1021]">
          <button
            type="button"
            onClick={() => setRole('admin')}
            className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
              role === 'admin'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Administrator
          </button>
          <button
            type="button"
            disabled={!authStatus.kitchenPinConfigured || !requiredRoles.includes('kitchen')}
            onClick={() => setRole('kitchen')}
            className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              role === 'kitchen'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
            }`}
          >
            Kitchen PIN
          </button>
        </div>

        <div>
          <label
            htmlFor="staff-login-passcode"
            className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
          >
            {role === 'admin' ? 'Administrator Passcode' : 'Kitchen Operator PIN'}
          </label>
          <input
            id="staff-login-passcode"
            type="password"
            required
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder={role === 'admin' ? 'Enter admin passcode' : 'Enter kitchen PIN'}
            className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
          />
        </div>

        {(localError || authError) && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/40 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 dark:bg-red-950/40 dark:text-red-300"
          >
            {localError || authError}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="min-h-[42px] w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
        >
          {submitting ? 'Verifying...' : 'Sign In'}
        </button>
      </form>
    </section>
  );
}
