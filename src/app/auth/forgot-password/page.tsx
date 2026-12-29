'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { SeliLogo } from '@/components/SeliLogo';
import { useStore } from '@/components/StoreProvider';

export default function ForgotPasswordPage() {
  const { notify } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSent(data.message);
        notify('Reset request submitted', 'info');
      } else {
        notify(data.error || 'Could not process request', 'error');
      }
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
            <Link href="/"><SeliLogo size="lg" /></Link>
            <div>
              <h1 className="text-xl font-black text-obsidian-950 dark:text-white">Reset Password</h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Enter your account email to request a password reset
              </p>
            </div>
          </div>

          {sent ? (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{sent}</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
                <input
                  required
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
                />
              </div>
              <button
                disabled={loading}
                className="w-full rounded-xl bg-seli-blue py-3 text-sm font-bold text-white transition hover:bg-seli-blue-dark disabled:opacity-60"
              >
                {loading ? 'Submitting...' : 'Send Reset Link'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 dark:border-obsidian-800 flex items-center justify-between text-xs">
            <Link href="/auth/login" className="inline-flex items-center gap-1 font-bold text-seli-blue hover:underline">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
            </Link>
            <Link href="/" className="font-semibold text-slate-500 hover:text-obsidian-950 dark:hover:text-white">
              Storefront
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
