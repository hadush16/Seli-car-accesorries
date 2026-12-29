'use client';

import React, { useEffect, useState } from 'react';
import { Bot, Send, ShieldCheck, UserPlus, Trash2, Radio } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface SimMessage {
  chatId: string;
  text: string;
  buttons?: Array<Array<{ text: string; callback_data?: string }>>;
  documentName?: string;
  timestamp: string;
}

interface TelegramConfig {
  liveConfigured: boolean;
  botUsername: string;
  envAdminIds: string[];
  admins: Array<{ id: string; telegramId: string; label: string; isActive: boolean }>;
  notifications: Array<{ id: string; type: string; title: string; body: string; createdAt: string; sentAt: string | null }>;
  usersCount: number;
}

export default function AdminTelegramPage() {
  const { notify } = useStore();
  const [config, setConfig] = useState<TelegramConfig | null>(null);
  const [role, setRole] = useState<'ADMIN' | 'CUSTOMER'>('ADMIN');
  const [inputText, setInputText] = useState('');
  const [chatLog, setChatLog] = useState<Array<{ from: 'USER' | 'BOT'; text: string; buttons?: SimMessage['buttons']; documentName?: string }>>([]);
  const [newAdminId, setNewAdminId] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');

  const loadConfig = () => {
    fetch('/api/admin/telegram', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setConfig(d));
  };

  useEffect(() => {
    loadConfig();
    sendSim({ text: '/start' }, 'ADMIN');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const sendSim = async (payload: { text?: string; callbackData?: string }, asRole: 'ADMIN' | 'CUSTOMER' = role) => {
    if (payload.text) {
      setChatLog((prev) => [...prev, { from: 'USER', text: payload.text! }]);
    }
    const res = await fetch('/api/admin/telegram/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ asRole, ...payload }),
    });
    const data = await res.json();
    const msgs: SimMessage[] = data.messages ?? [];
    setChatLog((prev) => [
      ...prev,
      ...msgs.map((m) => ({
        from: 'BOT' as const,
        text: m.text,
        buttons: m.buttons,
        documentName: m.documentName,
      })),
    ]);
    loadConfig();
  };

  const addAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'add_admin', telegramId: newAdminId, label: newAdminLabel }),
    });
    const data = await res.json();
    if (!res.ok) notify(data.error || 'Failed adding admin', 'error');
    else {
      notify('Authorized numeric Telegram Admin ID added!');
      setNewAdminId('');
      setNewAdminLabel('');
      loadConfig();
    }
  };

  const deleteAdmin = async (id: string) => {
    await fetch('/api/admin/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_admin', id }),
    });
    loadConfig();
  };

  const registerWebhook = async () => {
    const res = await fetch('/api/admin/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_webhook', webhookUrl }),
    });
    const data = await res.json();
    notify(data.result?.ok ? 'Webhook registered!' : data.result?.description || 'Set TELEGRAM_BOT_TOKEN in .env first', data.result?.ok ? 'success' : 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            <Bot className="h-7 w-7 text-seli-blue" /> SELI Telegram Bot Control Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Official Telegram Bot API integration connected to your live database, inventory, orders, and support tickets.
          </p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${config?.liveConfigured ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500' : 'border-amber-500/40 bg-amber-500/10 text-amber-500'}`}>
          <Radio className="h-3.5 w-3.5" />
          {config?.liveConfigured ? 'Live Bot Connected' : 'Simulator Mode (Add TELEGRAM_BOT_TOKEN for live)'}
        </span>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Live Interactive Bot Simulator */}
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col h-[640px] dark:border-obsidian-800 dark:bg-obsidian-900">
          <div className="bg-obsidian-950 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-obsidian-800">
            <div>
              <div className="text-sm font-extrabold">@{config?.botUsername ?? 'SeliSparePartsBot'} — Live Simulator</div>
              <div className="text-[10px] text-silver-muted">Executes REAL backend handlers & database writes</div>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => {
                  setRole('ADMIN');
                  setChatLog([]);
                  sendSim({ text: '/start' }, 'ADMIN');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${role === 'ADMIN' ? 'bg-electric text-white' : 'bg-obsidian-800 text-slate-300'}`}
              >
                Admin Bot
              </button>
              <button
                onClick={() => {
                  setRole('CUSTOMER');
                  setChatLog([]);
                  sendSim({ text: '/start' }, 'CUSTOMER');
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold ${role === 'CUSTOMER' ? 'bg-emerald-600 text-white' : 'bg-obsidian-800 text-slate-300'}`}
              >
                Customer Bot
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-100 dark:bg-obsidian-950">
            {chatLog.map((m, idx) => (
              <div key={idx} className={`flex flex-col ${m.from === 'USER' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-xs whitespace-pre-wrap leading-relaxed shadow ${
                    m.from === 'USER'
                      ? 'bg-electric text-white'
                      : 'bg-white text-obsidian-950 border border-slate-200 dark:bg-obsidian-900 dark:text-slate-100 dark:border-obsidian-700'
                  }`}
                >
                  {m.text}
                  {m.documentName && (
                    <div className="mt-2 rounded-lg bg-emerald-500/15 px-2.5 py-1 font-mono text-[11px] text-emerald-500">
                      📎 Generated CSV: {m.documentName}
                    </div>
                  )}
                </div>
                {m.buttons && m.buttons.length > 0 && (
                  <div className="mt-1.5 space-y-1 max-w-[88%]">
                    {m.buttons.map((row, rIdx) => (
                      <div key={rIdx} className="flex flex-wrap gap-1">
                        {row.map((btn, bIdx) => (
                          <button
                            key={bIdx}
                            onClick={() => btn.callback_data && sendSim({ callbackData: btn.callback_data })}
                            className="rounded-lg border border-electric/40 bg-white px-2.5 py-1.5 text-[11px] font-bold text-electric hover:bg-electric hover:text-white transition dark:bg-obsidian-900"
                          >
                            {btn.text}
                          </button>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!inputText.trim()) return;
              sendSim({ text: inputText });
              setInputText('');
            }}
            className="p-3 border-t border-slate-200 bg-white flex gap-2 dark:border-obsidian-800 dark:bg-obsidian-900"
          >
            <input
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Send command (/start, /addproduct, /cancel) or wizard reply..."
              className="flex-1 rounded-xl border border-slate-300 bg-transparent px-3.5 py-2 text-xs dark:border-obsidian-700"
            />
            <button className="inline-flex items-center gap-1 rounded-xl bg-electric px-4 py-2 text-xs font-bold text-white">
              <Send className="h-3.5 w-3.5" /> Send
            </button>
          </form>
        </div>

        {/* Config, Authorized IDs & Notification Log */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-obsidian-800 dark:bg-obsidian-900">
            <h2 className="font-extrabold text-sm flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-500" /> Authorized Numeric Telegram Admins
            </h2>
            <p className="text-[11px] text-slate-500">
              Only verified numeric Telegram user IDs can open admin menus (usernames are never trusted).
            </p>
            <div className="space-y-2">
              {config?.admins.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-obsidian-800">
                  <div>
                    <div className="font-mono font-bold">{a.telegramId}</div>
                    <div className="text-[11px] text-slate-500">{a.label}</div>
                  </div>
                  <button onClick={() => deleteAdmin(a.id)} className="text-rose-500 hover:opacity-75"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
            </div>
            <form onSubmit={addAdmin} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
              <input required placeholder="Numeric ID" value={newAdminId} onChange={(e) => setNewAdminId(e.target.value)} className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-2 text-xs font-mono dark:border-obsidian-700" />
              <input required placeholder="Label" value={newAdminLabel} onChange={(e) => setNewAdminLabel(e.target.value)} className="rounded-lg border border-slate-300 bg-transparent px-2.5 py-2 text-xs dark:border-obsidian-700" />
              <button className="inline-flex items-center justify-center gap-1 rounded-lg bg-electric px-3 py-2 text-xs font-bold text-white"><UserPlus className="h-3.5 w-3.5" /> Add</button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 dark:border-obsidian-800 dark:bg-obsidian-900">
            <h2 className="font-extrabold text-sm">Live Webhook Configuration</h2>
            <p className="text-[11px] text-slate-500">
              Endpoint: <code className="text-electric">/api/telegram/webhook</code> (protected by <code>X-Telegram-Bot-Api-Secret-Token</code>).
              For local testing without HTTPS, run <code className="text-electric">npm.cmd run bot:dev</code>.
            </p>
            <div className="flex gap-2">
              <input placeholder="https://yourdomain.com/api/telegram/webhook" value={webhookUrl} onChange={(e) => setWebhookUrl(e.target.value)} className="flex-1 rounded-lg border border-slate-300 bg-transparent px-2.5 py-2 text-xs dark:border-obsidian-700" />
              <button onClick={registerWebhook} className="rounded-lg border border-electric px-3 py-2 text-xs font-bold text-electric">Set</button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 dark:border-obsidian-800 dark:bg-obsidian-900 max-h-64 overflow-y-auto">
            <h2 className="font-extrabold text-sm">Recent Sync Events ({config?.notifications.length ?? 0})</h2>
            {config?.notifications.map((n) => (
              <div key={n.id} className="text-xs border-b border-slate-100 dark:border-obsidian-800 pb-2">
                <span className="font-bold text-electric">{n.type}</span> — {n.title}
                <div className="text-[10px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
