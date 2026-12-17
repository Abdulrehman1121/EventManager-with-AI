import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import AppShell from '@/components/AppShell';
import AIChatModal from '@/components/AIChatModal';

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: 'Mehfilo — Pakistan’s All-in-One Event Marketplace & AI Planner',
  description:
    'Plan any event across Pakistan with Mehfilo. Discover verified venues, authentic catering, bridal lehenga rental, stage decor, sound systems, and 24/7 Janazah services with intelligent Mehfilo AI budgeting. Har Event, Sab Kuch Ek Jagah.',
  keywords: [
    'Mehfilo',
    'Pakistan event planner',
    'shadi hall karachi',
    'wedding marquees lahore',
    'biryani catering',
    'bridal lehenga rent',
    'janazah services pakistan',
    'mehfilo ai event planner',
  ],
  authors: [{ name: 'Mehfilo Pakistan' }],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '32x32' },
      { url: '/icon.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF9F6] text-[#1F2933] selection:bg-emerald-200 selection:text-emerald-950">
        <AppProvider>
          <AppShell>{children}</AppShell>
          <AIChatModal />
        </AppProvider>
      </body>
    </html>
  );
}
