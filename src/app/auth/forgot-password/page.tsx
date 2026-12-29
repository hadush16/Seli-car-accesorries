'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ApexDriveLogo } from '@/components/ApexDriveLogo';
import { useStore } from '@/components/StoreProvider';

export default function ForgotPasswordPage() {
  const { notify } = useStore();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    if (res.ok) {
      setSent(data.message);
      notify('Reset request submitted', 'info');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-obsidian-950 p-4">
      <div className="w-full max-w-md rounded-3xl border border-obsidian-700 bg-obsidian-900 p-8 text-white shadow-2xl space-y-5">
        <div className="flex flex-col items-center text-center">
          <Link href="/"><ApexDriveLogo /></Link>
          <h1 className="text-xl font-extrabold mt-4">Reset Password</h1>
        </div>
        {sent ? (
          <p className="text-sm text-emerald-400 bg-emerald-500/10 rounded-xl p-4">{sent}</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input required type="email" placeholder="Your account email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-obsidian-700 bg-obsidian-950 px-4 py-3 text-sm" />
            <button className="w-full rounded-xl bg-electric py-3 text-sm font-bold text-white">Send Reset Link</button>
          </form>
        )}
        <div className="text-center text-xs"><Link href="/auth/login" className="text-electric hover:underline">Back to Sign In</Link></div>
      </div>
    </div>
  );
}
