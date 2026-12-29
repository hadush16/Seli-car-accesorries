'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApexDriveLogo } from '@/components/ApexDriveLogo';
import { useStore } from '@/components/StoreProvider';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser, notify } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await res.json();
      if (!res.ok) notify(data.error || 'Registration failed', 'error');
      else {
        await refreshUser();
        notify('Account created successfully!');
        router.push('/account');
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
          <h1 className="text-2xl font-extrabold mt-5">Create Your Account</h1>
          <p className="text-xs text-silver-muted mt-1">Save vehicles, track orders, and manage wishlists</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input required placeholder="Full Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm outline-none focus:border-electric" />
          <input required type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm outline-none focus:border-electric" />
          <input placeholder="Phone Number (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm outline-none focus:border-electric" />
          <input required type="password" minLength={8} placeholder="Password (min 8 characters)" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm outline-none focus:border-electric" />
          <button disabled={loading} className="w-full rounded-xl bg-electric py-3.5 text-sm font-bold text-white shadow-glow hover:bg-electric-dark">
            {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>
        <p className="text-center text-xs text-slate-400">
          Already have an account? <Link href="/auth/login" className="text-electric hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
