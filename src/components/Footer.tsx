import React from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';
import { SeliLogo } from './SeliLogo';

export function Footer() {
  return (
    <footer className="bg-obsidian-950 text-slate-300 mt-12">
      <div className="seli-accent-bar" />
      <div className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 px-4 py-12">
        <div className="space-y-4">
          <SeliLogo darkSurface size="lg" />
          <p className="text-sm text-slate-400 leading-relaxed">
            Genuine, OEM &amp; Aftermarket spare parts for Suzuki and BYD electric &amp; hybrid vehicles.
          </p>
          <div className="space-y-1.5 text-xs text-slate-300">
            <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-seli-blue-light" /> +251 911 000 000</p>
            <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-seli-red-light" /> owner@selispareparts.com</p>
            <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-seli-blue-light" /> Bole Sub-City, Addis Ababa</p>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Catalog</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/suzuki" className="hover:text-white">Suzuki Spare Parts</Link></li>
            <li><Link href="/byd" className="hover:text-white">BYD EV &amp; Hybrid Parts</Link></li>
            <li><Link href="/vehicles" className="hover:text-white">Vehicle Models</Link></li>
            <li><Link href="/products" className="hover:text-white">All Products</Link></li>
            <li><Link href="/products?onSale=true" className="hover:text-white">Special Offers</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Customer Service</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/quotations" className="hover:text-white">Request a Quotation</Link></li>
            <li><Link href="/orders/track" className="hover:text-white">Track Your Order</Link></li>
            <li><Link href="/support" className="hover:text-white">Customer Support</Link></li>
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Account &amp; Management</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/auth/login" className="hover:text-white">Customer Sign In</Link></li>
            <li><Link href="/admin/login" className="hover:text-seli-blue-light font-semibold">Owner Portal Login</Link></li>
            <li><Link href="/admin" className="hover:text-white">Admin Dashboard</Link></li>
            <li><Link href="/admin/telegram" className="hover:text-white">Telegram Bot Center</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex flex-col sm:flex-row max-w-7xl items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SELI SUZUKI AND BYD SPARE PARTS. All rights reserved.</p>
          <p>Genuine • OEM • Aftermarket</p>
        </div>
      </div>
    </footer>
  );
}
