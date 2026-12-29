'use client';

import React, { useEffect, useState } from 'react';
import { Send, Lock } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface TicketRow {
  id: string;
  ticketNumber: string;
  customerName: string;
  subject: string;
  status: string;
  source: string;
  telegramUser: { telegramId: string; username: string | null } | null;
  messages: Array<{ id: string; senderName: string; senderType: string; message: string; isInternal: boolean; createdAt: string }>;
}

export default function AdminSupportPage() {
  const { notify } = useStore();
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const load = () => {
    fetch('/api/admin/support', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setTickets(d.tickets ?? []);
        if (!activeId && d.tickets?.[0]) setActiveId(d.tickets[0].id);
      });
  };
  useEffect(() => { load(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const active = tickets.find((t) => t.id === activeId);

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !reply.trim()) return;
    await fetch('/api/admin/support', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ticketId: active.id, message: reply, isInternal }),
    });
    notify(isInternal ? 'Private internal note saved.' : 'Reply sent & synced to Telegram if customer originated there!');
    setReply('');
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Support Ticket Inbox ({tickets.length})</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-2">
          {tickets.map((t) => (
            <button
              key={t.id}
              onClick={() => setActiveId(t.id)}
              className={`w-full text-left rounded-2xl border p-4 transition ${
                activeId === t.id ? 'border-electric bg-electric/10' : 'border-slate-200 bg-white dark:border-obsidian-800 dark:bg-obsidian-900'
              }`}
            >
              <div className="flex justify-between text-[11px]">
                <span className="font-mono font-bold text-electric">{t.ticketNumber}</span>
                <span className="rounded bg-slate-100 dark:bg-obsidian-800 px-1.5 py-0.5 font-bold">{t.source}</span>
              </div>
              <div className="font-bold text-sm mt-1 truncate">{t.subject}</div>
              <div className="text-xs text-slate-500">{t.customerName} • {t.status}</div>
            </button>
          ))}
          {tickets.length === 0 && <p className="text-sm text-slate-500">No support tickets yet.</p>}
        </div>

        <div className="lg:col-span-8">
          {active ? (
            <div className="rounded-2xl border border-slate-200 bg-white flex flex-col h-[520px] dark:border-obsidian-800 dark:bg-obsidian-900">
              <div className="p-4 border-b border-slate-200 dark:border-obsidian-800">
                <div className="font-extrabold">{active.subject}</div>
                <div className="text-xs text-slate-500">{active.ticketNumber} • {active.customerName} ({active.source})</div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {active.messages.map((m) => (
                  <div key={m.id} className={`rounded-xl p-3 text-xs ${m.isInternal ? 'bg-amber-500/15 border border-amber-500/30' : m.senderType === 'ADMIN' ? 'bg-electric/15 ml-8' : 'bg-slate-100 dark:bg-obsidian-800 mr-8'}`}>
                    <div className="font-bold mb-1 flex items-center gap-1">
                      {m.isInternal && <Lock className="h-3 w-3 text-amber-500" />}
                      {m.senderName} {m.isInternal && <span className="text-amber-500">(Internal — hidden from customer)</span>}
                    </div>
                    <div>{m.message}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendReply} className="p-4 border-t border-slate-200 dark:border-obsidian-800 space-y-2">
                <label className="flex items-center gap-1.5 text-xs text-amber-500 cursor-pointer">
                  <input type="checkbox" checked={isInternal} onChange={(e) => setIsInternal(e.target.checked)} />
                  Internal Admin Note (never sent to customer)
                </label>
                <div className="flex gap-2">
                  <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Type reply..." className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-xs dark:border-obsidian-700" />
                  <button className="inline-flex items-center gap-1 rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white"><Send className="h-3.5 w-3.5" /> Send</button>
                </div>
              </form>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-obsidian-800 dark:bg-obsidian-900">
              Select a support ticket to view conversation history.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
