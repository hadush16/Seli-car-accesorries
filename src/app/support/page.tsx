'use client';

import React, { useEffect, useState } from 'react';
import { MessageCircle, Send, Paperclip, CheckCircle2 } from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useStore } from '@/components/StoreProvider';

interface TicketUI {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  status: string;
  source: string;
  createdAt: string;
  messages: Array<{ id: string; senderName: string; senderType: string; message: string; createdAt: string }>;
}

export default function SupportPage() {
  const { user, notify } = useStore();
  const [tickets, setTickets] = useState<TicketUI[]>([]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('COMPATIBILITY');
  const [message, setMessage] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [createdTicket, setCreatedTicket] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setName((v) => v || user.name);
      setEmail((v) => v || user.email);
      fetch('/api/support/tickets').then((r) => r.json()).then((d) => setTickets(d.tickets ?? []));
    }
  }, [user]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (res.ok) {
      setAttachmentUrl(data.url);
      notify('Attachment uploaded!');
    } else notify(data.error || 'Upload failed', 'error');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/support/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName: name,
        customerEmail: email || undefined,
        orderNumber: orderNumber || undefined,
        subject,
        category,
        message,
        attachmentUrl: attachmentUrl || undefined,
        attachmentType: attachmentUrl ? 'IMAGE' : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || 'Failed to submit ticket', 'error');
    } else {
      setCreatedTicket(data.ticket.ticketNumber);
      notify(`Support ticket ${data.ticket.ticketNumber} created & routed to Telegram!`);
      setSubject('');
      setMessage('');
      setAttachmentUrl('');
      if (user) {
        fetch('/api/support/tickets').then((r) => r.json()).then((d) => setTickets(d.tickets ?? []));
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-10 space-y-8">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-electric">
            <MessageCircle className="h-4 w-4" /> 24/7 Fitment & Order Support
          </span>
          <h1 className="text-3xl font-extrabold mt-1">Customer Support Center</h1>
          <p className="text-sm text-slate-500 mt-1">
            Open a support ticket directly here or message our official Telegram Bot for real-time assistance. Every web ticket notifies our Telegram support desk immediately.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-obsidian-800 dark:bg-obsidian-900">
            <h2 className="text-lg font-extrabold">Open a Support Ticket</h2>
            {createdTicket && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-sm text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> Ticket <strong>{createdTicket}</strong> submitted!
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input required placeholder="Your Name" value={name} onChange={(e) => setName(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
              <input type="email" placeholder="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm dark:border-obsidian-700 dark:bg-obsidian-900">
                <option value="COMPATIBILITY">Vehicle Compatibility</option>
                <option value="ORDER">Order Tracking</option>
                <option value="PAYMENT">Payment Assistance</option>
                <option value="DELIVERY">Delivery Question</option>
                <option value="RETURN">Returns & Refunds</option>
                <option value="WARRANTY">Warranty Claim</option>
                <option value="PRODUCT">Product / Price Inquiry</option>
              </select>
              <input placeholder="Order # (optional)" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm font-mono dark:border-obsidian-700" />
            </div>
            <input required placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
            <textarea required rows={4} placeholder="Describe your vehicle, part, or question in detail..." value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-transparent px-3.5 py-2.5 text-sm dark:border-obsidian-700" />
            <label className="flex items-center gap-2 text-xs font-semibold text-electric cursor-pointer">
              <Paperclip className="h-4 w-4" /> Attach photo or PDF screenshot
              <input type="file" accept="image/*,.pdf" onChange={handleUpload} className="hidden" />
              {attachmentUrl && <span className="text-emerald-500">✓ Attached</span>}
            </label>
            <button className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-electric py-3 text-sm font-bold text-white shadow-glow">
              <Send className="h-4 w-4" /> Submit Support Ticket
            </button>
          </form>

          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-2xl bg-gradient-to-br from-obsidian-950 to-electric-royal/80 p-6 text-white border border-electric/30">
              <h2 className="text-lg font-extrabold flex items-center gap-2">
                <MessageCircle className="h-5 w-5 text-electric-light" /> Instant Telegram Customer Bot
              </h2>
              <p className="text-sm text-silver mt-1.5">
                Prefer Telegram? Browse parts, verify fitment, check prices, track orders, and chat live with our support specialists right inside Telegram.
              </p>
              <a
                href={`https://t.me/${process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME || 'SeliSparePartsBot'}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 mt-4 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-obsidian-950 hover:bg-slate-100"
              >
                Open @SeliSparePartsBot
              </a>
            </div>

            {tickets.length > 0 && (
              <div className="space-y-3">
                <h3 className="font-extrabold">Your Support Tickets</h3>
                {tickets.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-obsidian-800 dark:bg-obsidian-900">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-mono text-xs font-bold text-electric">{t.ticketNumber}</span>
                      <span className="rounded-full bg-electric/15 px-2.5 py-0.5 text-[10px] font-bold text-electric">{t.status}</span>
                    </div>
                    <div className="font-bold text-sm">{t.subject}</div>
                    <div className="mt-2 space-y-1.5 text-xs border-t border-slate-100 dark:border-obsidian-800 pt-2">
                      {t.messages.map((m) => (
                        <div key={m.id}>
                          <strong className={m.senderType === 'ADMIN' ? 'text-electric' : ''}>{m.senderName}:</strong> {m.message}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
