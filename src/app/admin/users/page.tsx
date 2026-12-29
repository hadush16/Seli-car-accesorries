'use client';

import React, { useEffect, useState } from 'react';
import { Shield, Plus } from 'lucide-react';
import { useStore } from '@/components/StoreProvider';

interface AdminRow {
  id: string;
  isActive: boolean;
  user: { name: string; email: string; twoFactorEnabled: boolean };
  role: { id: string; name: string };
}

interface AuditRow {
  id: string;
  actorName: string;
  source: string;
  action: string;
  entityType: string;
  createdAt: string;
}

export default function AdminUsersPage() {
  const { notify } = useStore();
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [roles, setRoles] = useState<Array<{ id: string; name: string }>>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [form, setForm] = useState({ name: '', email: '', password: '', roleId: '' });

  const load = () =>
    fetch('/api/admin/users', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        setAdmins(d.admins ?? []);
        setRoles(d.roles ?? []);
        setLogs(d.auditLogs ?? []);
        if (d.roles?.length && !form.roleId) setForm((f) => ({ ...f, roleId: d.roles[0].id }));
      });

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      notify('Admin user added!');
      setForm({ name: '', email: '', password: '', roleId: roles[0]?.id ?? '' });
      load();
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-black flex items-center gap-2"><Shield className="h-6 w-6 text-seli-blue" /> Admin Users &amp; Audit Logs</h1>

      <form onSubmit={addAdmin} className="rounded-2xl border bg-white p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 dark:bg-obsidian-900 dark:border-obsidian-800 text-xs">
        <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
        <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
        <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700" />
        <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="rounded-lg border px-3 py-2 bg-transparent dark:border-obsidian-700">
          {roles.map((r) => <option key={r.id} value={r.id} className="text-obsidian-950">{r.name}</option>)}
        </select>
        <button className="inline-flex items-center justify-center gap-1 rounded-lg bg-seli-blue text-white font-bold py-2"><Plus className="h-4 w-4" /> Add Staff</button>
      </form>

      <div className="rounded-2xl border bg-white overflow-x-auto dark:bg-obsidian-900 dark:border-obsidian-800">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500"><tr><th className="p-3">User</th><th className="p-3">Email</th><th className="p-3">Role</th><th className="p-3">2FA</th></tr></thead>
          <tbody className="divide-y dark:divide-obsidian-800">
            {admins.map((a) => (
              <tr key={a.id}>
                <td className="p-3 font-bold">{a.user.name}</td>
                <td className="p-3">{a.user.email}</td>
                <td className="p-3 font-mono font-bold text-seli-blue">{a.role.name}</td>
                <td className="p-3">{a.user.twoFactorEnabled ? <span className="text-emerald-600 font-bold">Enabled</span> : <span className="text-slate-400">Off</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3">
        <h2 className="text-lg font-extrabold">Recent Security Audit Logs</h2>
        <div className="rounded-2xl border bg-white overflow-x-auto dark:bg-obsidian-900 dark:border-obsidian-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500"><tr><th className="p-3">Time</th><th className="p-3">Actor</th><th className="p-3">Source</th><th className="p-3">Action</th><th className="p-3">Entity</th></tr></thead>
            <tbody className="divide-y dark:divide-obsidian-800">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="p-3 text-slate-400 font-mono">{new Date(l.createdAt).toLocaleString()}</td>
                  <td className="p-3 font-bold">{l.actorName}</td>
                  <td className="p-3">{l.source}</td>
                  <td className="p-3 font-mono text-seli-blue">{l.action}</td>
                  <td className="p-3">{l.entityType}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
