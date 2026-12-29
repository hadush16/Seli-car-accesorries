'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck, ArrowLeft, AlertCircle } from 'lucide-react';
import { SeliLogo } from '@/components/SeliLogo';
import { useStore } from '@/components/StoreProvider';

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, notify } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [needs2FA, setNeeds2FA] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          totpCode: needs2FA ? totpCode.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Invalid email or password.');
        return;
      }
      if (data.requires2FA) {
        setNeeds2FA(true);
        return;
      }
      await refreshUser();
      notify(`Welcome back, ${data.user.name}!`);
      router.push(data.user.isAdmin ? '/admin' : '/account');
    } catch {
      setError('Unable to reach server. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-100 px-4 py-10 dark:bg-obsidian-950">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden dark:border-obsidian-800 dark:bg-obsidian-900">
        <div className="seli-accent-bar" />
        <div className="p-8 space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <Link href="/" className="inline-flex">
              <SeliLogo size="lg" />
            </Link>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-obsidian-950 dark:text-white">
                {needs2FA ? 'Two-Factor Verification' : 'Sign In'}
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                {needs2FA
                  ? 'Enter the 6-digit code from your authenticator app'
                  : 'Access your orders, saved vehicles, quotations, or Owner Dashboard'}
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-seli-red/40 bg-seli-red/10 px-3.5 py-2.5 text-xs font-semibold text-seli-red-dark dark:text-seli-red-light">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {!needs2FA ? (
              <>
                <div>
                  <label htmlFor="email" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="email"
                    required
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none transition focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="password" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Password
                    </label>
                    <Link href="/auth/forgot-password" className="text-[11px] font-semibold text-seli-blue hover:underline">
                      Forgot password?
                    </Link>
                  </div>
                  <input
                    id="password"
                    required
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none transition focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                  />
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="totp" className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  6-Digit Authenticator Code
                </label>
                <input
                  id="totp"
                  required
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  className="w-full rounded-xl border border-seli-blue bg-white px-4 py-3 text-center text-lg font-mono tracking-[0.35em] text-obsidian-950 outline-none focus:ring-2 focus:ring-seli-blue/20 dark:bg-obsidian-950 dark:text-white"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-seli-blue py-3 text-sm font-bold text-white transition hover:bg-seli-blue-dark disabled:opacity-60"
            >
              <Lock className="h-4 w-4" />
              {loading ? 'Signing In...' : needs2FA ? 'Verify & Sign In' : 'Sign In'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-obsidian-800 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">New customer?</span>
              <Link href="/auth/register" className="font-bold text-seli-blue hover:underline">
                Create an account
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <Link href="/" className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-obsidian-950 dark:hover:text-white">
                <ArrowLeft className="h-3.5 w-3.5" /> Back to Store
              </Link>
              <Link href="/admin/login" className="inline-flex items-center gap-1 font-bold text-obsidian-950 hover:text-seli-blue dark:text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-seli-blue" /> Owner Portal
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
