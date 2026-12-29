'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';

export default function ContactPage() {
  const { notify } = useStore();
  const [form, setForm] = useState({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    subject: '',
    category: 'GENERAL',
    message: '',
  });
  const [sentTicket, setSentTicket] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) return notify(data.error || 'Could not send message', 'error');
    setSentTicket(data.ticket?.ticketNumber || 'RECEIVED');
    notify('Message sent to SELI support desk!');
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto max-w-6xl w-full px-4 py-12 space-y-8">
        <div>
          <h1 className="text-3xl font-black">Contact SELI SUZUKI AND BYD SPARE PARTS</h1>
          <p className="text-sm text-slate-500 mt-1">Reach our parts counter, technical specialists, or Telegram support desk.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
            {[
              { icon: Phone, title: 'Phone & WhatsApp', val: '+251 911 000 000', color: 'text-seli-blue' },
              { icon: Mail, title: 'Email', val: 'owner@selispareparts.com', color: 'text-seli-red' },
              { icon: MapPin, title: 'Parts Counter Location', val: 'Bole Sub-City, Auto Parts Commercial District, Addis Ababa', color: 'text-seli-blue' },
              { icon: MessageCircle, title: 'Telegram Bot Support', val: '@SeliSparePartsBot (Browse, Quotes & Tracking)', color: 'text-seli-red' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 flex items-start gap-3 dark:border-obsidian-800 dark:bg-obsidian-900">
                  <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${item.color}`} />
                  <div>
                    <div className="text-xs font-extrabold uppercase text-slate-400">{item.title}</div>
                    <div className="text-sm font-bold mt-0.5">{item.val}</div>
                  </div>
                </div>
              );
            })}
            <Link href="/quotations" className="block rounded-2xl bg-obsidian-950 text-white p-5 text-center text-sm font-bold hover:bg-seli-red transition">
              Need a price for a specific part photo? Submit a Quotation →
            </Link>
          </div>

          <div className="lg:col-span-7">
            {sentTicket ? (
              <div className="rounded-3xl border border-emerald-500/40 bg-emerald-500/10 p-10 text-center space-y-3">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
                <h2 className="text-2xl font-black">Message Received!</h2>
                <p className="text-sm">Reference Ticket: <strong className="font-mono">{sentTicket}</strong></p>
                <button onClick={() => setSentTicket(null)} className="rounded-xl bg-seli-blue px-5 py-2 text-xs font-bold text-white">Send Another Message</button>
              </div>
            ) : (
              <form onSubmit={submit} className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 dark:border-obsidian-800 dark:bg-obsidian-900">
                <h2 className="text-lg font-extrabold">Send Us a Message</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Full Name *" value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <input required placeholder="Phone Number *" value={form.customerPhone} onChange={(e) => setForm({ ...form, customerPhone: e.target.value })} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                </div>
                <input type="email" placeholder="Email Address" value={form.customerEmail} onChange={(e) => setForm({ ...form, customerEmail: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Subject *" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700">
                    <option value="GENERAL" className="text-obsidian-950">General Inquiry</option>
                    <option value="COMPATIBILITY" className="text-obsidian-950">Vehicle Compatibility</option>
                    <option value="PRICE" className="text-obsidian-950">Price &amp; Stock</option>
                    <option value="ORDER" className="text-obsidian-950">Order Support</option>
                    <option value="DELIVERY" className="text-obsidian-950">Pickup &amp; Delivery</option>
                  </select>
                </div>
                <textarea required rows={4} placeholder="How can we help with your Suzuki or BYD vehicle?" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
                <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-seli-blue px-6 py-3 text-sm font-bold text-white hover:bg-seli-blue-dark">
                  <Send className="h-4 w-4" /> Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
