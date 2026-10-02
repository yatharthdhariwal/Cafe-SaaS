import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cafe SaaS | Multi-Tenant Digital Menu & Ordering Platform',
  description: 'Instant QR-code digital ordering, dynamic theming, and real-time kitchen operations for modern cafes.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
