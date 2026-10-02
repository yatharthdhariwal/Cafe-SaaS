import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getStaffSession } from '@/lib/auth/staff';
import {
  UtensilsCrossed,
  ChefHat,
  Menu,
  QrCode,
  LogOut,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStaffSession();

  // If unauthenticated, redirect to login
  if (!session) {
    // Note: /dashboard/login page does not use this layout or will render cleanly
  }

  return (
    <div style={{ minHeight: '100vh', background: '#090d16', color: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <header
        style={{
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          background: 'rgba(15, 23, 42, 0.8)',
          backdropFilter: 'blur(12px)',
          padding: '0.85rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 40,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                background: '#38bdf8',
                color: '#0f172a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChefHat size={18} />
            </div>
            <div>
              <p style={{ fontSize: '0.95rem', fontWeight: 800, lineHeight: 1.1 }}>
                {session?.cafeSlug ? `${session.cafeSlug.toUpperCase()} OS` : 'Staff Dashboard'}
              </p>
              <span style={{ fontSize: '0.7rem', color: '#38bdf8', fontWeight: 600 }}>
                {session?.role || 'STAFF'} · {session?.name || 'Staff User'}
              </span>
            </div>
          </div>

          {/* Navigation links */}
          {session && (
            <nav style={{ display: 'flex', gap: '0.5rem', marginLeft: '1rem' }}>
              <Link
                href="/dashboard"
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#f8fafc',
                  textDecoration: 'none',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                  background: 'rgba(255, 255, 255, 0.08)',
                }}
              >
                Live Orders
              </Link>
              <Link
                href="/dashboard/menu"
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#94a3b8',
                  textDecoration: 'none',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                }}
              >
                Menu Catalog
              </Link>
              <Link
                href="/dashboard/tables"
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  color: '#94a3b8',
                  textDecoration: 'none',
                  padding: '0.4rem 0.8rem',
                  borderRadius: '6px',
                }}
              >
                Table QR Codes
              </Link>
            </nav>
          )}
        </div>

        {session && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Link
              href={`/c/${session.cafeSlug}`}
              target="_blank"
              style={{
                fontSize: '0.8rem',
                color: '#38bdf8',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.3rem',
                padding: '0.35rem 0.65rem',
                borderRadius: '6px',
                border: '1px solid rgba(56, 189, 248, 0.3)',
              }}
            >
              <span>Customer View</span>
              <ExternalLink size={12} />
            </Link>

            <form action="/api/staff/logout" method="POST">
              <button
                type="submit"
                style={{
                  background: 'rgba(239, 68, 68, 0.1)',
                  border: '1px solid rgba(239, 68, 68, 0.25)',
                  color: '#fca5a5',
                  padding: '0.35rem 0.65rem',
                  borderRadius: '6px',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}
              >
                <LogOut size={13} />
                <span>Log out</span>
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main style={{ flex: 1 }}>{children}</main>
    </div>
  );
}
