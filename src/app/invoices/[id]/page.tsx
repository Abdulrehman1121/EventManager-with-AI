'use client';

export const dynamic = 'force-dynamic';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { formatPKR } from '@/lib/format';
import MehfiloLogo from '@/components/MehfiloLogo';
import {
  Printer,
  Download,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building,
  Phone,
  Mail,
  MapPin,
  Calendar,
  FileText,
} from 'lucide-react';
import { Invoice } from '@/types';

export default function InvoiceDetailPage() {
  const params = useParams();
  const router = useRouter();
  const invoiceId = params.id as string;
  const { currentUser } = useApp();

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchInvoice() {
      try {
        setLoading(true);
        const res = await fetch(`/api/invoices?id=${encodeURIComponent(invoiceId)}`);
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Invoice not found');
        }
        setInvoice(data.invoice);
      } catch (err: any) {
        setError(err.message || 'Failed to load invoice');
      } finally {
        setLoading(false);
      }
    }
    if (invoiceId) {
      fetchInvoice();
    }
  }, [invoiceId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-[#065F46] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-[#667085]">Loading Official Invoice...</p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-[#E5E2D9] text-center space-y-4 shadow-sm">
          <AlertCircle className="w-12 h-12 text-rose-600 mx-auto" />
          <h1 className="text-xl font-bold font-serif text-[#1F2933]">Invoice Not Available</h1>
          <p className="text-xs text-[#667085] leading-relaxed">
            {error || 'The requested invoice could not be located or you lack authorization to inspect it.'}
          </p>
          <Link
            href="/dashboard"
            className="inline-block btn-primary px-5 py-2.5 rounded-xl text-xs font-bold"
          >
            Return to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = invoice.paymentStatus === 'paid';
  const isPartial = invoice.paymentStatus === 'partial';

  return (
    <div className="min-h-screen bg-[#FAF9F6] py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          header, footer, .no-print {
            display: none !important;
          }
          .invoice-card {
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
        }
      `}</style>

      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Top Control Bar (Hidden when printing) */}
        <div className="no-print flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-[#E5E2D9] shadow-xs">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#065F46] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handlePrint}
              type="button"
              className="btn-outline px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Invoice</span>
            </button>

            <button
              onClick={handlePrint}
              type="button"
              className="btn-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
          </div>
        </div>

        {/* ── Official Invoice Document ── */}
        <div className="invoice-card bg-white rounded-3xl border border-[#E5E2D9] p-6 sm:p-12 shadow-md space-y-8">
          
          {/* Header & Mehfilo Branding */}
          <div className="flex flex-col sm:flex-row justify-between items-start gap-6 pb-6 border-b border-[#E5E2D9]">
            <div className="space-y-2">
              <MehfiloLogo variant="mark" size="md" />
              <p className="text-xs text-[#667085] max-w-xs leading-relaxed">
                Pakistan&apos;s All-in-One Event Marketplace &amp; Verified Booking Network
              </p>
              <div className="text-[11px] text-[#667085] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#065F46]" />
                <span>Verified Transaction Platform • NTN 9843210-4</span>
              </div>
            </div>

            <div className="text-left sm:text-right space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#667085]">
                Commercial Invoice
              </span>
              <h2 className="text-xl sm:text-2xl font-bold font-mono text-[#1F2933]">
                {invoice.invoiceNumber}
              </h2>
              <div className="inline-block mt-1">
                <span
                  className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider ${
                    isPaid
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : isPartial
                      ? 'bg-amber-100 text-amber-800 border border-amber-200'
                      : 'bg-rose-100 text-rose-800 border border-rose-200'
                  }`}
                >
                  {isPaid ? 'Payment Confirmed' : isPartial ? 'Partially Paid' : 'Payment Due'}
                </span>
              </div>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 text-xs">
            {/* Customer (Billed To) */}
            <div className="space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">
                Billed To (Customer):
              </span>
              <div className="text-sm font-bold text-[#1F2933]">{invoice.customerName}</div>
              {invoice.customerEmail && (
                <div className="text-[#667085] flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-[#667085]" />
                  <span>{invoice.customerEmail}</span>
                </div>
              )}
              <div className="text-[#667085] flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-[#667085]" />
                <span>{invoice.customerPhone}</span>
              </div>
              {invoice.customerAddress && (
                <div className="text-[#667085] flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-[#667085]" />
                  <span>{invoice.customerAddress}</span>
                </div>
              )}
            </div>

            {/* Vendor / Supplier */}
            <div className="space-y-2 sm:text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085] block">
                Service Provider / Vendor:
              </span>
              <div className="text-sm font-bold text-[#1F2933]">{invoice.vendorName}</div>
              {invoice.vendorPhone && (
                <div className="text-[#667085] sm:justify-end flex items-center gap-1.5">
                  <span>{invoice.vendorPhone}</span>
                  <Phone className="w-3 h-3 text-[#667085]" />
                </div>
              )}
              {invoice.vendorAddress && (
                <div className="text-[#667085] sm:justify-end flex items-center gap-1.5">
                  <span>{invoice.vendorAddress}</span>
                  <MapPin className="w-3 h-3 text-[#667085]" />
                </div>
              )}

              <div className="pt-2 text-[11px] space-y-0.5">
                <div>
                  <span className="text-[#667085]">Issue Date: </span>
                  <strong className="text-[#1F2933]">{invoice.issueDate}</strong>
                </div>
                <div>
                  <span className="text-[#667085]">Event / Due Date: </span>
                  <strong className="text-[#1F2933]">{invoice.dueDate}</strong>
                </div>
                <div>
                  <span className="text-[#667085]">Reference: </span>
                  <strong className="text-[#065F46] font-mono">{invoice.orderReference}</strong>
                </div>
              </div>
            </div>
          </div>

          {/* Itemized Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b-2 border-[#1F2933] text-[#1F2933]">
                  <th className="py-3 font-bold uppercase tracking-wider">Item / Service Description</th>
                  <th className="py-3 font-bold uppercase tracking-wider text-center w-20">Qty</th>
                  <th className="py-3 font-bold uppercase tracking-wider text-right w-32">Unit Price</th>
                  <th className="py-3 font-bold uppercase tracking-wider text-right w-36">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E2D9]">
                {invoice.items.map((item, index) => (
                  <tr key={index}>
                    <td className="py-3.5 pr-4">
                      <span className="font-bold text-[#1F2933] block">{item.name}</span>
                      {item.description && (
                        <span className="text-[11px] text-[#667085] block mt-0.5">
                          {item.description}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 text-center text-[#667085] font-semibold">{item.quantity}</td>
                    <td className="py-3.5 text-right font-medium text-[#1F2933]">
                      {formatPKR(item.unitPrice)}
                    </td>
                    <td className="py-3.5 text-right font-bold text-[#1F2933]">
                      {formatPKR(item.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Demo Transaction / Gateway Notice Banner */}
          <div className={`p-4 rounded-2xl border text-xs flex items-start gap-3 ${
            isPaid 
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}>
            <ShieldCheck className={`w-5 h-5 shrink-0 mt-0.5 ${isPaid ? 'text-emerald-700' : 'text-amber-700'}`} />
            <div>
              <span className="font-bold block text-sm">
                {isPaid ? 'Official Verified Receipt' : 'Payment Integration Pending — Demo Transaction'}
              </span>
              <p className="text-[11px] leading-relaxed mt-0.5 opacity-90">
                {isPaid
                  ? 'All funds for this transaction have been verified and settled. Retain this invoice as proof of booking/purchase.'
                  : 'Direct online payment gateways (JazzCash, EasyPaisa, Raast) operate in demonstration mode. Advance deposits and payments must be recorded and verified by the merchant.'}
              </p>
            </div>
          </div>

          {/* Financial Breakdown Summary */}
          <div className="pt-4 border-t border-[#E5E2D9] flex flex-col sm:flex-row justify-between items-start gap-6">
            <div className="max-w-sm space-y-2 text-xs">
              <span className="font-bold text-[#1F2933] block">Payment Method</span>
              <p className="text-[#667085] bg-[#FAF9F6] p-2.5 rounded-xl border border-[#E5E2D9]">
                {invoice.paymentMethod || 'Bank Transfer (Raast / IBAN)'}
              </p>
              {invoice.terms && (
                <div className="pt-2">
                  <span className="font-bold text-[#1F2933] block">Terms &amp; Cancellation Policy</span>
                  <p className="text-[11px] text-[#667085] leading-relaxed mt-0.5">
                    {invoice.terms}
                  </p>
                </div>
              )}
            </div>

            <div className="w-full sm:w-72 space-y-2 text-xs">
              <div className="flex justify-between text-[#667085]">
                <span>Subtotal:</span>
                <span className="font-semibold text-[#1F2933]">{formatPKR(invoice.subtotal)}</span>
              </div>

              {invoice.deliveryCharges > 0 && (
                <div className="flex justify-between text-[#667085]">
                  <span>Delivery / Logistics:</span>
                  <span className="font-semibold text-[#1F2933]">{formatPKR(invoice.deliveryCharges)}</span>
                </div>
              )}

              {invoice.securityDeposit > 0 && (
                <div className="flex justify-between text-blue-700 bg-blue-50/70 px-2 py-1 rounded-lg">
                  <span>Refundable Security Deposit:</span>
                  <span className="font-bold">{formatPKR(invoice.securityDeposit)}</span>
                </div>
              )}

              {invoice.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Platform Discount:</span>
                  <span className="font-bold">-{formatPKR(invoice.discount)}</span>
                </div>
              )}

              <div className="pt-2 border-t-2 border-[#1F2933] flex justify-between text-sm sm:text-base font-bold text-[#1F2933]">
                <span>Total Payable:</span>
                <span>{formatPKR(invoice.totalAmount)}</span>
              </div>

              {invoice.orderType === 'booking' && (
                <div className="flex justify-between text-xs text-amber-700 font-semibold pt-1">
                  <span>Advance Required (30%):</span>
                  <span>{formatPKR(Math.round(invoice.totalAmount * 0.3))}</span>
                </div>
              )}

              <div className="flex justify-between text-xs text-emerald-700 font-semibold pt-1">
                <span>Verified Amount Paid:</span>
                <span>{formatPKR(invoice.paidAmount)}</span>
              </div>

              <div className="flex justify-between text-xs font-bold pt-1 border-t border-[#E5E2D9]">
                <span className={invoice.balanceDue > 0 ? 'text-rose-700' : 'text-[#667085]'}>
                  Outstanding Balance Due:
                </span>
                <span className={invoice.balanceDue > 0 ? 'text-rose-700 text-sm' : 'text-[#667085]'}>
                  {formatPKR(invoice.balanceDue)}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Official Stamp */}
          <div className="pt-8 border-t border-[#E5E2D9] text-center space-y-1 text-[11px] text-[#667085]">
            <p className="font-bold text-[#1F2933]">
              Thank you for trusting Mehfilo for your celebration!
            </p>
            <p>
              For queries or billing assistance, email support@mehfilo.pk or call our 24/7 concierge at +92 300 0000000.
            </p>
          </div>

        </div>
      </div>
    </div>
  );
}
