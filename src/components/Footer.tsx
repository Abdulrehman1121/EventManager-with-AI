import React from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, ShieldCheck, CheckCircle2, ArrowRight } from 'lucide-react';
import MehfiloLogo from '@/components/MehfiloLogo';

export default function Footer() {
  return (
    <footer className="bg-[#1F2933] text-[#FAF9F6] pt-16 pb-12 border-t border-[#323F4B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <MehfiloLogo variant="horizontal" theme="dark" size="md" />
            </Link>
            <p className="text-[#9AA5B1] text-xs sm:text-sm leading-relaxed max-w-sm">
              Pakistan's All-in-One Event Marketplace &amp; AI Planner. Vetted venues, authentic catering, and wedding attire.
            </p>
            <p className="text-[#F3F1EB] text-xs font-semibold tracking-wide">
              &quot;Har Event, Sab Kuch Ek Jagah.&quot;
            </p>

            <div className="pt-2 flex flex-col gap-2 text-xs text-[#9AA5B1]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>CNIC &amp; Venue Vetted Pakistani Vendors</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Transparent PKR Rates &amp; Direct WhatsApp</span>
              </div>
            </div>
          </div>

          {/* Quick Categories */}
          <div>
            <h4 className="text-white text-xs font-bold mb-4 tracking-wider uppercase text-emerald-400">
              Event Categories
            </h4>
            <ul className="space-y-2 text-xs text-[#CBD2D9]">
              <li>
                <Link href="/marketplace?category=venue" className="hover:text-white transition">
                  Banquet Halls & Marquees
                </Link>
              </li>
              <li>
                <Link href="/marketplace?category=catering" className="hover:text-white transition">
                  Biryani & Food Catering
                </Link>
              </li>
              <li>
                <Link href="/marketplace?category=dress" className="hover:text-white transition">
                  Bridal Dresses & Sherwanis
                </Link>
              </li>
              <li>
                <Link href="/marketplace?category=decor" className="hover:text-white transition">
                  Stage Decor & Floral
                </Link>
              </li>
              <li>
                <Link href="/marketplace?category=photography" className="hover:text-white transition">
                  Photography & Videography
                </Link>
              </li>
              <li>
                <Link href="/marketplace?category=transport" className="hover:text-white transition">
                  Event Car Rentals & Vintage
                </Link>
              </li>
            </ul>
          </div>

          {/* Planning Tools */}
          <div>
            <h4 className="text-white text-xs font-bold mb-4 tracking-wider uppercase text-emerald-400">
              Planning Tools
            </h4>
            <ul className="space-y-2 text-xs text-[#CBD2D9]">
              <li>
                <Link href="/planner" className="hover:text-white transition flex items-center gap-1.5">
                  <span>AI Event Planner</span>
                  <span className="text-[9px] bg-[#065F46] text-white px-1.5 py-0.2 rounded font-bold">AI</span>
                </Link>
              </li>
              <li>
                <Link href="/budget" className="hover:text-white transition">
                  PKR Budget Calculator
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white transition">
                  Customer Dashboard
                </Link>
              </li>
              <li>
                <Link href="/vendor-dashboard" className="hover:text-white transition">
                  Vendor Portal
                </Link>
              </li>
              <li>
                <Link href="/janazah-services" className="hover:text-white transition">
                  Bereavement Support
                </Link>
              </li>
            </ul>
          </div>

          {/* Cities & Support */}
          <div>
            <h4 className="text-white text-xs font-bold mb-4 tracking-wider uppercase text-emerald-400">
              Major Cities
            </h4>
            <ul className="space-y-2 text-xs text-[#CBD2D9]">
              <li>
                <Link href="/marketplace?city=Karachi" className="hover:text-white transition">
                  Karachi Vendors
                </Link>
              </li>
              <li>
                <Link href="/marketplace?city=Lahore" className="hover:text-white transition">
                  Lahore Vendors
                </Link>
              </li>
              <li>
                <Link href="/marketplace?city=Islamabad" className="hover:text-white transition">
                  Islamabad & Rawalpindi
                </Link>
              </li>
              <li>
                <Link href="/marketplace?city=Faisalabad" className="hover:text-white transition">
                  Faisalabad Vendors
                </Link>
              </li>
              <li>
                <Link href="/marketplace?city=Peshawar" className="hover:text-white transition">
                  Peshawar Vendors
                </Link>
              </li>
              <li>
                <Link href="/marketplace?city=Multan" className="hover:text-white transition">
                  Multan Vendors
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-[#323F4B] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#9AA5B1]">
          <p>© {new Date().getFullYear()} Mehfilo. All rights reserved. Made for Pakistan.</p>
          <div className="flex items-center gap-6">
            <span>Har Event, Sab Kuch Ek Jagah.</span>
            <span className="text-stone-500">•</span>
            <span>Privacy & Terms</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
