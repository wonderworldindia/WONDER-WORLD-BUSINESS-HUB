import { useMemo, useState, type FormEvent } from 'react';
import { KeyRound, RefreshCw, RotateCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { AuditEvent, AuditSeverity, SecurityPostureSummary } from '../types/vc360.ts';

interface SecurityConsoleViewProps {
  posture: SecurityPostureSummary | null;
  auditLogs: AuditEvent[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onUpdateAdminPasscode: (currentPasscode: string, newPasscode: string) => Promise<void>;
  onUpdateKitchenPin: (pin: string) => Promise<void>;
  onRotateQrKeys: () => Promise<void>;
  onRevokeAllSessions: () => Promise<void>;
}

export function SecurityConsoleView({
  posture,
  auditLogs,
  loading,
  onRefresh,
  onUpdateAdminPasscode,
  onUpdateKitchenPin,
  onRotateQrKeys,
  onRevokeAllSessions,
}: SecurityConsoleViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentAdminPasscode, setCurrentAdminPasscode] = useState('');
  const [newAdminPasscode, setNewAdminPasscode] = useState('');
  const [confirmAdminPasscode, setConfirmAdminPasscode] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);
  const [adminErr, setAdminErr] = useState<string | null>(null);
  const [newKitchenPin, setNewKitchenPin] = useState('');
  const [pinMsg, setPinMsg] = useState<string | null>(null);
  const [pinErr, setPinErr] = useState<string | null>(null);

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return auditLogs.filter((evt) => {
      if (severityFilter !== 'all' && evt.severity !== severityFilter) return false;
      if (q) {
        return (
          evt.eventType.toLowerCase().includes(q) ||
          evt.summary.toLowerCase().includes(q) ||
          evt.actor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, severityFilter, searchTerm]);

  const handlePinSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPinMsg(null);
    setPinErr(null);
    if (newKitchenPin.trim().length < 4) {
      setPinErr('Kitchen PIN must be at least 4 characters.');
      return;
    }
    try {
      await onUpdateKitchenPin(newKitchenPin.trim());
      setNewKitchenPin('');
      setPinMsg('Kitchen operator PIN updated and hashed on server.');
    } catch (err) {
      setPinErr(err instanceof Error ? err.message : 'Failed to update Kitchen PIN.');
    }
  };

  const handleAdminPasscodeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAdminMsg(null);
    setAdminErr(null);
    if (!currentAdminPasscode) {
      setAdminErr('Enter your current administrator passcode.');
      return;
    }
    if (newAdminPasscode.length < 8) {
      setAdminErr('New administrator passcode must be at least 8 characters.');
      return;
    }
    if (newAdminPasscode !== confirmAdminPasscode) {
      setAdminErr('New passcodes do not match.');
      return;
    }
    try {
      await onUpdateAdminPasscode(currentAdminPasscode, newAdminPasscode);
      setCurrentAdminPasscode('');
      setNewAdminPasscode('');
      setConfirmAdminPasscode('');
      setAdminMsg('Administrator passcode updated and prior sessions rotated.');
    } catch (err) {
      setAdminErr(err instanceof Error ? err.message : 'Failed to update administrator passcode.');
    }
  };

  const safeguards = [
    {
      label: 'Server-Side Pricing Authority',
      detail: 'Subtotals, 5% GST, and delivery fees are computed exclusively from the server catalog.',
      enabled: posture?.serverSidePricing ?? true,
    },
    {
      label: 'Scrypt Credential Hashing',
      detail: 'Passcodes and Kitchen PINs use per-credential random salts and scrypt key derivation.',
      enabled: posture?.scryptHashing ?? true,
    },
    {
      label: 'In-Memory HMAC Session Tokens',
      detail: 'Bearer session tokens remain in React memory only and are never written to browser storage.',
      enabled: posture?.hmacSessionTokens ?? true,
    },
    {
      label: 'Sliding-Window Rate Limiting',
      detail: 'Authentication and order routes throttle burst traffic and log abuse attempts.',
      enabled: posture?.rateLimitingActive ?? true,
    },
    {
      label: 'Input Sanitization & React Escaping',
      detail: 'User-entered fields are stripped of markup/control bytes and rendered safely without innerHTML.',
      enabled: posture?.xssSanitizationActive ?? true,
    },
    {
      label: 'Strict CSP & Same-Origin Enforcement',
      detail: 'Content-Security-Policy, nosniff, and origin checks protect API mutations.',
      enabled: posture?.cspHeadersActive ?? true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Enterprise Security Protocols & Audit Console
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Verified safeguards, credential management, signed Table QR key rotation, and immutable event ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#121a35] dark:text-slate-200"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{loading ? 'Syncing...' : 'Refresh Audit Log'}</span>
        </button>
      </div>

      {/* Counters */}
      <section aria-label="Security telemetry counters" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Blocked / Tampered Requests
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {posture?.blockedRequestsCount ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Sanitized Payloads
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {posture?.sanitizedInputsCount ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Failed Sign-In Attempts
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {posture?.failedLoginsCount ?? 0}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#121a35]">
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Table QR Key Version
          </p>
          <p className="font-mono tabular-nums mt-1 text-2xl font-bold text-amber-700 dark:text-amber-400">
            v{posture?.qrKeyVersion ?? 1}
          </p>
        </div>
      </section>

      {/* Active Safeguards + Protocol Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.35fr_1fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
          <h2 className="mb-3 text-base font-bold text-slate-900 dark:text-white">
            Verified Security Safeguards
          </h2>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {safeguards.map((sg) => (
              <div key={sg.label} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {sg.label}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {sg.detail}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{sg.enabled ? 'Active' : 'Inactive'}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Access & Key Controls
          </h2>

          <form
            onSubmit={handleAdminPasscodeSubmit}
            className="space-y-2.5 border-b border-slate-200 pb-4 dark:border-slate-800"
          >
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Update Administrator Passcode (min 8 chars)
            </p>
            {posture?.envAdminOverrideActive ? (
              <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-400">
                Managed by the server&apos;s <span className="font-mono">ADMIN_PASSCODE</span> secret. Update it in environment Secrets.
              </p>
            ) : (
              <>
                <input
                  id="current-admin-passcode"
                  aria-label="Current Administrator Passcode"
                  type="password"
                  value={currentAdminPasscode}
                  onChange={(e) => setCurrentAdminPasscode(e.target.value)}
                  placeholder="Current administrator passcode"
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    id="new-admin-passcode"
                    aria-label="New Administrator Passcode"
                    type="password"
                    value={newAdminPasscode}
                    onChange={(e) => setNewAdminPasscode(e.target.value)}
                    placeholder="New passcode (min 8)"
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
                  />
                  <input
                    id="confirm-admin-passcode"
                    aria-label="Confirm New Administrator Passcode"
                    type="password"
                    value={confirmAdminPasscode}
                    onChange={(e) => setConfirmAdminPasscode(e.target.value)}
                    placeholder="Confirm new passcode"
                    className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Update Passcode</span>
                </button>
              </>
            )}
            {adminMsg && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{adminMsg}</p>}
            {adminErr && <p className="text-xs font-medium text-red-600 dark:text-red-400">{adminErr}</p>}
          </form>

          <form onSubmit={handlePinSubmit} className="space-y-2.5 border-b border-slate-200 pb-4 dark:border-slate-800">
            <label
              htmlFor="update-kitchen-pin"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Set / Rotate Kitchen Operator PIN (min 4 chars)
            </label>
            <div className="flex gap-2">
              <input
                id="update-kitchen-pin"
                type="password"
                value={newKitchenPin}
                onChange={(e) => setNewKitchenPin(e.target.value)}
                placeholder="Enter new Kitchen PIN"
                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
              />
              <button
                type="submit"
                className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save PIN</span>
              </button>
            </div>
            {pinMsg && <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">{pinMsg}</p>}
            {pinErr && <p className="text-xs font-medium text-red-600 dark:text-red-400">{pinErr}</p>}
          </form>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onRotateQrKeys}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rotate Table QR Signing Keys (Currently v{posture?.qrKeyVersion ?? 1})</span>
            </button>

            <button
              type="button"
              onClick={onRevokeAllSessions}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-red-500/40 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/50"
            >
              <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Revoke All Staff Sessions Globally</span>
            </button>
          </div>
        </section>
      </div>

      {/* Audit Log Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#121a35]">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Immutable Security & Order Audit Trail
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-slate-100 p-1 dark:bg-[#0b1021]">
              {(['all', 'info', 'warning', 'critical'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`min-h-[30px] rounded-md px-2.5 text-xs font-semibold capitalize transition-colors ${
                    severityFilter === sev
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-blue-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            <input
              type="search"
              aria-label="Search audit events"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter events..."
              className="min-h-[36px] rounded-lg border border-slate-300 bg-slate-50 px-3 py-1 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0b1021] dark:text-slate-100"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <th className="py-2 pr-3 font-semibold">Timestamp</th>
                <th className="py-2 pr-3 font-semibold">Event Type</th>
                <th className="py-2 pr-3 font-semibold">Severity</th>
                <th className="py-2 pr-3 font-semibold">Actor</th>
                <th className="py-2 pr-3 font-semibold">Source IP</th>
                <th className="py-2 font-semibold">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800 dark:divide-slate-800 dark:text-slate-200">
              {filteredLogs.map((evt) => {
                const sevClass =
                  evt.severity === 'critical'
                    ? 'text-red-700 dark:text-red-400 font-bold'
                    : evt.severity === 'warning'
                    ? 'text-amber-700 dark:text-amber-400 font-semibold'
                    : 'text-emerald-700 dark:text-emerald-400 font-medium';
                return (
                  <tr key={evt.id} className="hover:bg-slate-50 dark:hover:bg-[#0b1021]/60">
                    <td className="font-mono tabular-nums whitespace-nowrap py-2 pr-3 text-slate-500 dark:text-slate-400">
                      {new Date(evt.timestamp).toLocaleTimeString('en-IN')}
                    </td>
                    <td className="font-mono whitespace-nowrap py-2 pr-3 font-semibold">
                      {evt.eventType}
                    </td>
                    <td className={`whitespace-nowrap py-2 pr-3 capitalize ${sevClass}`}>
                      {evt.severity}
                    </td>
                    <td className="whitespace-nowrap py-2 pr-3">{evt.actor}</td>
                    <td className="font-mono whitespace-nowrap py-2 pr-3 text-slate-500 dark:text-slate-400">
                      {evt.ipMasked}
                    </td>
                    <td className="py-2">{evt.summary}</td>
                  </tr>
                );
              })}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 dark:text-slate-400">
                    No audit records match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
