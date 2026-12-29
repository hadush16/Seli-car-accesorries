'use client';

import React, { useEffect, useState } from 'react';
import { Save, ShieldCheck, Download } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

export default function AdminSettingsPage() {
  const { notify } = useStore();
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [twoFAEnabled, setTwoFAEnabled] = useState(false);
  const [secret, setSecret] = useState('');
  const [totpCode, setTotpCode] = useState('');

  useEffect(() => {
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setSettings(d.settings ?? {}));
    fetch('/api/admin/security/2fa', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setTwoFAEnabled(Boolean(d.twoFactorEnabled)));
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) notify('Store settings saved & synced!');
  };

  const generate2FA = async () => {
    const res = await fetch('/api/admin/security/2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate' }),
    });
    const d = await res.json();
    if (res.ok) setSecret(d.secret);
  };

  const enable2FA = async () => {
    const res = await fetch('/api/admin/security/2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'enable', secret, code: totpCode }),
    });
    const d = await res.json();
    if (!res.ok) return notify(d.error || 'Invalid code', 'error');
    setTwoFAEnabled(true);
    setSecret('');
    setTotpCode('');
    notify('Two-Factor Authentication enabled!');
  };

  const disable2FA = async () => {
    await fetch('/api/admin/security/2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'disable' }),
    });
    setTwoFAEnabled(false);
    notify('Two-Factor Authentication disabled.', 'info');
  };

  const fields = [
    ['store_name', 'Business Name'],
    ['store_tagline', 'Tagline'],
    ['store_email', 'Contact Email'],
    ['store_phone', 'Phone / WhatsApp'],
    ['store_address', 'Address'],
    ['store_hours', 'Business Hours'],
    ['announcement_bar_text', 'Homepage Announcement Bar'],
    ['telegram_bot_username', 'Telegram Bot Username'],
  ];

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-black">Website Settings &amp; Security</h1>
        <a
          href="/api/admin/backup"
          className="inline-flex items-center gap-1.5 rounded-xl bg-obsidian-950 px-4 py-2 text-xs font-bold text-white hover:bg-seli-blue dark:bg-white dark:text-obsidian-950"
        >
          <Download className="h-4 w-4" /> Download JSON Backup
        </a>
      </div>

      <form onSubmit={save} className="rounded-2xl border bg-white p-6 space-y-4 dark:bg-obsidian-900 dark:border-obsidian-800">
        <h2 className="text-sm font-extrabold">Company &amp; Storefront Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          {fields.map(([key, label]) => (
            <div key={key} className={key === 'announcement_bar_text' ? 'sm:col-span-2' : ''}>
              <label className="font-bold block mb-1">{label}</label>
              <input
                value={settings[key] ?? ''}
                onChange={(e) => setSettings((s) => ({ ...s, [key]: e.target.value }))}
                className="w-full rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700"
              />
            </div>
          ))}
        </div>
        <div>
          <label className="text-xs font-bold block mb-1">About Us Description</label>
          <textarea
            rows={3}
            value={settings.store_about ?? ''}
            onChange={(e) => setSettings((s) => ({ ...s, store_about: e.target.value }))}
            className="w-full rounded-lg border px-3 py-2 text-xs bg-transparent dark:border-obsidian-700"
          />
        </div>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-seli-blue px-5 py-2.5 text-xs font-bold text-white">
          <Save className="h-4 w-4" /> Save Settings
        </button>
      </form>

      {/* Two-Factor Authentication */}
      <div className="rounded-2xl border bg-white p-6 space-y-4 dark:bg-obsidian-900 dark:border-obsidian-800">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-extrabold flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Two-Factor Authentication (TOTP 2FA)</h2>
            <p className="text-xs text-slate-500">Protect the Owner Admin Login with Google Authenticator / Authy</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${twoFAEnabled ? 'bg-emerald-500/15 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
            {twoFAEnabled ? 'Active' : 'Disabled'}
          </span>
        </div>

        {twoFAEnabled ? (
          <button onClick={disable2FA} className="rounded-xl border border-rose-500/40 px-4 py-2 text-xs font-bold text-rose-600">
            Disable 2FA
          </button>
        ) : !secret ? (
          <button onClick={generate2FA} className="rounded-xl bg-seli-blue px-4 py-2 text-xs font-bold text-white">
            Set Up 2FA Authenticator
          </button>
        ) : (
          <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-obsidian-950 text-xs">
            <p>Add this secret key manually in your Authenticator app:</p>
            <code className="block rounded-lg bg-white p-2.5 font-mono text-sm font-black tracking-widest dark:bg-obsidian-900">{secret}</code>
            <div className="flex gap-2">
              <input value={totpCode} onChange={(e) => setTotpCode(e.target.value)} maxLength={6} placeholder="Enter 6-digit code" className="rounded-lg border px-3 py-2 font-mono bg-white dark:bg-obsidian-900 dark:border-obsidian-700" />
              <button onClick={enable2FA} className="rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white">Verify &amp; Enable</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
