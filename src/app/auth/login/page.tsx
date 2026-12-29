'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { ApexDriveLogo } from '@/components/ApexDriveLogo';
import { useStore } from '@/components/StoreProvider';

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser, notify } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Login failed', 'error');
      } else {
        await refreshUser();
        notify(`Welcome back, ${data.user.name}!`);
        router.push(data.user.isAdmin ? '/admin' : '/account');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-obsidian-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-obsidian-700 bg-obsidian-900 p-8 text-white shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/"><ApexDriveLogo /></Link>
          <h1 className="text-2xl font-extrabold mt-5">Sign In to ApexDrive</h1>
          <p className="text-xs text-silver-muted mt-1">Access your garage, orders, wishlist & admin panel</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm outline-none focus:border-electric" />
          <input required type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm outline-none focus:border-electric" />
          <button disabled={loading} className="w-full flex items-center justify-center gap-2 rounded-xl bg-electric py-3.5 text-sm font-bold text-white shadow-glow hover:bg-electric-dark disabled:opacity-60">
            <Lock className="h-4 w-4" /> {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="rounded-xl bg-obsidian-950/80 border border-obsidian-800 p-3 text-[11px] text-silver-muted space-y-1">
          <div className="font-bold text-electric-light">Development Seed Accounts:</div>
          <div>Admin: <code>admin@apexdrive.auto</code> / <code>Admin@12345!</code></div>
          <div>Customer: <code>customer@apexdrive.auto</code> / <code>Customer@12345!</code></div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <Link href="/auth/register" className="text-electric hover:underline">Create account</Link>
          <Link href="/auth/forgot-password" className="hover:text-white">Forgot password?</Link>
        </div>
      </div>
    </div>
  );
}
