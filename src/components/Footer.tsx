import React from 'react';
import Link from 'next/link';
import { ShieldCheck, Truck, MessageCircle, FileText, Phone, Mail, MapPin } from 'lucide-react';
import { SeliLogo } from './SeliLogo';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-obsidian-950 text-slate-300 mt-16">
      <div className="seli-accent-bar" />
      {/* Value Strip */}
      <div className="border-b border-obsidian-800">
        <div className="mx-auto grid max-w-7xl grid-cols-2 md:grid-cols-4 gap-6 px-4 py-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-seli-blue/15 text-seli-blue-light">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Verified Fitment</div>
              <div className="text-xs text-slate-400">Suzuki &amp; BYD OEM matched</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-seli-red/15 text-seli-red-light">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Photo Quotations</div>
              <div className="text-xs text-slate-400">Fast price &amp; stock reply</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-seli-blue/15 text-seli-blue-light">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Telegram Control</div>
              <div className="text-xs text-slate-400">Live tracking &amp; parts help</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-seli-red/15 text-seli-red-light">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-white">Pickup &amp; Delivery</div>
              <div className="text-xs text-slate-400">Local counter &amp; regional cargo</div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Links */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 px-4 py-12">
        <div className="lg:col-span-2 space-y-4">
          <SeliLogo darkSurface size="lg" />
          <p className="text-sm text-slate-400 max-w-sm leading-relaxed">
            <strong className="text-white">SELI SUZUKI AND BYD SPARE PARTS</strong> — your dedicated digital catalog for verified Genuine, OEM, and Aftermarket Suzuki &amp; BYD electric/hybrid spare parts.
          </p>
          <div className="space-y-1.5 text-xs text-slate-400">
            <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-seli-blue-light" /> +251 911 000 000</p>
            <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-seli-red-light" /> owner@selispareparts.com</p>
            <p className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-seli-blue-light" /> Bole Sub-City, Auto Parts District, Addis Ababa</p>
          </div>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Spare Parts</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/suzuki" className="hover:text-seli-red-light">Suzuki Spare Parts</Link></li>
            <li><Link href="/byd" className="hover:text-seli-blue-light">BYD EV &amp; Hybrid Parts</Link></li>
            <li><Link href="/vehicles" className="hover:text-white">Vehicle Models</Link></li>
            <li><Link href="/categories/byd-ev-components" className="hover:text-white">BYD EV Components</Link></li>
            <li><Link href="/categories/engine-and-mechanical" className="hover:text-white">Engine &amp; Mechanical</Link></li>
            <li><Link href="/categories/braking-systems" className="hover:text-white">Braking Systems</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Customer Care</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/quotations" className="hover:text-seli-red-light">Request a Quotation</Link></li>
            <li><Link href="/orders/track" className="hover:text-white">Track Your Order</Link></li>
            <li><Link href="/support" className="hover:text-white">Customer Support</Link></li>
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-white">Contact Us</Link></li>
            <li><Link href="/guides" className="hover:text-white">Technical Guides</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-white mb-4">Owner &amp; Platform</h3>
          <ul className="space-y-2 text-sm text-slate-400">
            <li><Link href="/admin/login" className="hover:text-seli-blue-light">Owner Login</Link></li>
            <li><Link href="/admin" className="hover:text-white">Admin Dashboard</Link></li>
            <li><Link href="/admin/telegram" className="hover:text-white">Telegram Bot Center</Link></li>
            <li><Link href="/products?onSale=true" className="hover:text-white">Special Offers</Link></li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-1.5">
            {['TELEBIRR', 'CHAPA', 'CBE BIRR', 'STRIPE', 'PAYPAL', 'COD'].map((p) => (
              <span
                key={p}
                className="rounded border border-obsidian-700 bg-obsidian-900 px-2 py-0.5 text-[10px] font-bold text-slate-300"
              >
                {p}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-obsidian-800">
        <div className="mx-auto flex flex-col sm:flex-row max-w-7xl items-center justify-between gap-2 px-4 py-5 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} SELI SUZUKI AND BYD SPARE PARTS. All rights reserved.</p>
          <p>Database-driven catalog • Verified compatibility • Telegram synchronized</p>
        </div>
      </div>
    </footer>
  );
}
