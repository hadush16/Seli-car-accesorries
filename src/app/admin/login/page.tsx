'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock, ShieldCheck, ArrowLeft } from 'lucide-react';
import { SeliLogo } from '@/components/SeliLogo';
import { useStore } from '@/components/StoreProvider';

export default function OwnerLoginPage() {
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
        body: JSON.stringify({ email, password, totpCode: needs2FA ? totpCode : undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        setLoading(false);
        return;
      }
      if (data.requires2FA) {
        setNeeds2FA(true);
        setLoading(false);
        return;
      }
      if (!data.user?.isAdmin) {
        setError('This portal is restricted to authorized SELI administrators.');
        setLoading(false);
        return;
      }
      await refreshUser();
      notify('Welcome to SELI Owner Control Dashboard!');
      router.push('/admin');
    } catch {
      setError('Network error. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-obsidian-950 text-white flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(230,30,30,0.2),transparent_45%),radial-gradient(circle_at_80%_80%,rgba(0,102,230,0.25),transparent_45%)]" />
      <div className="relative w-full max-w-md rounded-3xl border border-white/10 bg-obsidian-900/90 backdrop-blur-xl p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <SeliLogo darkSurface size="lg" />
          <div>
            <h1 className="text-xl font-black flex items-center justify-center gap-2">
              <ShieldCheck className="h-5 w-5 text-seli-blue-light" /> Owner Administration Login
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Private management portal for SELI Suzuki &amp; BYD Spare Parts
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-semibold text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!needs2FA ? (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Administrator Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@selispareparts.com"
                  className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-2.5 text-sm outline-none focus:border-seli-blue"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-2.5 text-sm outline-none focus:border-seli-blue"
                />
              </div>
            </>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">6-Digit Two-Factor Auth Code</label>
              <input
                type="text"
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                className="w-full rounded-xl border border-seli-blue bg-obsidian-950 px-4 py-3 text-center text-lg font-mono tracking-widest outline-none"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-seli-blue py-3 text-sm font-extrabold text-white shadow-glow hover:bg-seli-blue-dark disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {loading ? 'Authenticating...' : needs2FA ? 'Verify & Sign In' : 'Sign In to Owner Dashboard'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-white/10">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-white">
            <ArrowLeft className="h-3.5 w-3.5" /> Storefront
          </Link>
          <Link href="/auth/forgot-password" className="hover:text-seli-blue-light">
            Recover Password
          </Link>
        </div>
      </div>
    </div>
  );
}
