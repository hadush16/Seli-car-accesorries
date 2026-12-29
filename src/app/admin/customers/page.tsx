'use client';

import React, { useEffect, useState } from 'react';
import { useStore } from '@/components/StoreProvider';

interface CustRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { orders: number; supportTickets: number; reviews: number };
}

export default function AdminCustomersPage() {
  const { notify } = useStore();
  const [customers, setCustomers] = useState<CustRow[]>([]);

  const load = () => fetch('/api/admin/customers', { cache: 'no-store' }).then((r) => r.json()).then((d) => setCustomers(d.customers ?? []));
  useEffect(() => { load(); }, []);

  const toggle = async (c: CustRow) => {
    await fetch('/api/admin/customers', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, isActive: !c.isActive }),
    });
    notify(`Customer ${!c.isActive ? 'activated' : 'suspended'}`);
    load();
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold">Customers ({customers.length})</h1>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto dark:border-obsidian-800 dark:bg-obsidian-900">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 dark:bg-obsidian-950 text-left text-slate-500">
            <tr><th className="p-3.5">Customer</th><th className="p-3.5">Phone</th><th className="p-3.5">Orders</th><th className="p-3.5">Tickets</th><th className="p-3.5">Status</th><th className="p-3.5 text-right">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-obsidian-800">
            {customers.map((c) => (
              <tr key={c.id}>
                <td className="p-3.5"><div className="font-bold">{c.name}</div><div className="text-slate-400">{c.email}</div></td>
                <td className="p-3.5">{c.phone ?? '—'}</td>
                <td className="p-3.5 font-bold">{c._count.orders}</td>
                <td className="p-3.5">{c._count.supportTickets}</td>
                <td className="p-3.5"><span className={c.isActive ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>{c.isActive ? 'Active' : 'Suspended'}</span></td>
                <td className="p-3.5 text-right"><button onClick={() => toggle(c)} className="text-electric hover:underline font-bold">{c.isActive ? 'Suspend' : 'Activate'}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
