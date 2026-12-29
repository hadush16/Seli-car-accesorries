'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { SeliLogo } from '@/components/SeliLogo';
import { useStore } from '@/components/StoreProvider';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, notify } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), phone: phone.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Registration failed.');
        return;
      }
      await refreshUser();
      notify('Account created successfully!');
      router.push('/account');
    } catch {
      setError('Unable to reach server. Please try again.');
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
              <h1 className="text-2xl font-black tracking-tight text-obsidian-950 dark:text-white">
                Create Account
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                Save your Suzuki or BYD vehicles, request quotes, and track orders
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
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input
                required
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Email Address</label>
              <input
                required
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Phone Number (optional)</label>
              <input
                placeholder="+251 9..."
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Password (min 8 characters)</label>
              <input
                required
                type="password"
                minLength={8}
                placeholder="Create a strong password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-obsidian-950 outline-none focus:border-seli-blue focus:ring-2 focus:ring-seli-blue/20 dark:border-obsidian-700 dark:bg-obsidian-950 dark:text-white"
              />
            </div>
            <button
              disabled={loading}
              className="w-full rounded-xl bg-seli-blue py-3 text-sm font-bold text-white transition hover:bg-seli-blue-dark disabled:opacity-60"
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="pt-4 border-t border-slate-200 dark:border-obsidian-800 flex items-center justify-between text-xs">
            <Link href="/" className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-obsidian-950 dark:hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5" /> Store
            </Link>
            <Link href="/auth/login" className="font-bold text-seli-blue hover:underline">
              Already have an account? Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
