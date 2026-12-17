'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { MarketplaceItem } from '@/types';
import { useApp } from '@/context/AppContext';
import { formatPKR, buildWhatsAppLink } from '@/lib/format';
import {
  X,
  Calendar,
  User,
  Phone,
  Users,
  CreditCard,
  CheckCircle,
  MessageCircle,
  Sparkles,
  Star,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface BookingModalProps {
  item: MarketplaceItem;
  isOpen: boolean;
  onClose: () => void;
}

export default function BookingModal({ item, isOpen, onClose }: BookingModalProps) {
  const { addBooking, currentUser } = useApp();

  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [eventDate, setEventDate] = useState('2026-11-25');
  const [guestsCount, setGuestsCount] = useState<number>(item.capacity || 200);
  const [paymentMethod, setPaymentMethod] = useState<'JazzCash' | 'EasyPaisa' | 'Bank Transfer (Raast)' | 'Cash on Event'>('JazzCash');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [bookingId, setBookingId] = useState('');

  React.useEffect(() => {
    if (currentUser?.name && !customerName) setCustomerName(currentUser.name);
    if (currentUser?.phone && !customerPhone) setCustomerPhone(currentUser.phone);
  }, [currentUser]);

  if (!isOpen) return null;

  const totalAmount = item.pricingType === 'quote' ? 0 : item.price;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerPhone) return;

    const id = await addBooking({
      itemId: item.id,
      itemTitle: item.title,
      category: item.category,
      vendorName: item.vendorName,
      customerName,
      customerPhone,
      eventDate,
      guestsCount,
      totalAmount,
      paidAmount: 0,
      status: 'inquiry_submitted',
      paymentMethod,
      paymentStatus: 'unpaid',
      type: item.pricingType,
      notes,
    });

    setBookingId(id);
    setSubmitted(true);

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch {}
  };

  const whatsappMessage = `Assalam-o-Alaikum ${item.vendorName}!
I booked/inquired about *${item.title}* on Mehfilo.
- Booking ID: #${bookingId || 'PENDING'}
- Customer: ${customerName} (${customerPhone})
- Event Date: ${eventDate}
- Guests/Qty: ${guestsCount}
- City: ${item.city}
Please confirm availability and advance details. Shukriya!`;

  const waLink = buildWhatsAppLink(item.vendorWhatsapp, whatsappMessage);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-stone-100">
        {/* Modal Header */}
        <div className="bg-stone-900 text-white p-5 flex items-start justify-between">
          <div>
            <span className="text-[10px] uppercase tracking-wider font-bold bg-white/10 text-stone-200 px-2 py-0.5 rounded-full inline-block mb-1.5">
              {item.pricingType === 'rent'
                ? 'Rent Item'
                : item.pricingType === 'buy'
                ? 'Buy Product'
                : item.pricingType === 'quote'
                ? 'Request Official Quote'
                : 'Book Service / Venue'}
            </span>
            <h3 className="text-base font-bold line-clamp-1">{item.title}</h3>
            <p className="text-xs text-stone-400 mt-0.5">
              By {item.vendorName} • {item.city}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-full text-stone-400 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          /* Success Screen */
          <div className="p-8 text-center space-y-5">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle className="w-10 h-10" />
            </div>

            <div>
              <h4 className="text-xl font-bold text-stone-900 font-serif">
                Mubarak! Booking Request Received
              </h4>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                Booking reference <span className="font-mono font-bold text-emerald-800">#{bookingId}</span> has been logged to your Customer Dashboard.
              </p>
            </div>

            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-stone-500">Service:</span>
                <span className="font-semibold text-stone-800">{item.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Event Date:</span>
                <span className="font-semibold text-stone-800">{eventDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Total Estimated:</span>
                <span className="font-bold text-emerald-700">
                  {totalAmount > 0 ? formatPKR(totalAmount) : 'Custom Quote Pending'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500">Payment Channel:</span>
                <span className="font-semibold text-stone-800">{paymentMethod}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-md transition"
              >
                <MessageCircle className="w-4 h-4 fill-white text-emerald-600" />
                <span>Confirm on WhatsApp</span>
              </a>
              <Link
                href="/dashboard"
                onClick={onClose}
                className="flex-1 bg-stone-900 hover:bg-black text-white font-semibold py-3 px-4 rounded-xl text-xs flex items-center justify-center transition"
              >
                Track in Dashboard
              </Link>
            </div>
          </div>
        ) : (
          /* Booking Form */
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {/* Price Preview */}
            <div className="bg-stone-50 rounded-2xl p-3.5 border border-stone-200/70 flex items-center justify-between">
              <div>
                <span className="text-[11px] text-stone-500 block">Rate / Package:</span>
                <span className="text-lg font-bold text-emerald-900">
                  {formatPKR(item.price)}
                </span>
                <span className="text-xs text-stone-500 ml-1">({item.priceUnit})</span>
              </div>
              <div className="text-right text-[11px] text-stone-500">
                <span>Verified Provider</span>
                <span className="flex items-center justify-end gap-1 text-emerald-700 font-medium mt-0.5">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{item.rating}</span>
                  <span className="text-stone-400">({item.reviewCount} reviews)</span>
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-stone-400" />
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Tariq Mehmood"
                  className="w-full text-xs border border-stone-200 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-stone-400" />
                  WhatsApp / Phone
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0300 1234567"
                  className="w-full text-xs border border-stone-200 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-stone-400" />
                  Event Date
                </label>
                <input
                  type="date"
                  required
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  className="w-full text-xs border border-stone-200 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1 flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-stone-400" />
                  Guests / Quantity
                </label>
                <input
                  type="number"
                  min={1}
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Number(e.target.value))}
                  className="w-full text-xs border border-stone-200 rounded-xl px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition"
                />
              </div>
            </div>

            {/* Payment Method Selector & Demonstration Notice */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-stone-700 flex items-center justify-between">
                <span className="flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-stone-400" />
                  Preferred Payment Channel
                </span>
                <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                  Demonstration Mode
                </span>
              </label>

              <div className="p-2.5 rounded-xl bg-stone-50 border border-stone-200 text-[11px] text-stone-600">
                Payment gateway is in demonstration mode. Advance deposits via JazzCash, Raast, or Cash are settled directly with the verified vendor upon quotation acceptance. No online payment is processed today.
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                {(['JazzCash', 'EasyPaisa', 'Bank Transfer (Raast)', 'Cash on Event'] as const).map(
                  (method) => (
                    <label
                      key={method}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer transition ${
                        paymentMethod === method
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                        className="text-emerald-700 focus:ring-emerald-600"
                      />
                      <span>{method}</span>
                    </label>
                  )
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Special Requests or Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Segregation partition needed, mild spices for daawat, stage color theme..."
                className="w-full text-xs border border-stone-200 rounded-xl px-3 py-2 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-gradient-to-r from-emerald-700 to-emerald-900 hover:from-emerald-800 hover:to-emerald-950 text-white font-bold py-3.5 rounded-2xl text-xs shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2 transition active:scale-98"
            >
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>
                {item.pricingType === 'quote' ? 'Submit Official Quotation Request' : 'Submit Reservation Inquiry'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
