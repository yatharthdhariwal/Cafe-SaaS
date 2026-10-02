import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { Coffee, ShieldCheck, Zap, Sparkles, Smartphone, ArrowRight } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const cafes = await prisma.cafe.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      tagline: true,
      primaryColor: true,
      bgColor: true,
      textColor: true,
      _count: {
        select: { menuItems: true },
      },
    },
  });

  return (
    <main style={{ minHeight: '100vh', padding: '3rem 1.5rem', background: '#0f172a', color: '#f8fafc' }}>
      {/* SaaS Hero */}
      <div style={{ maxWidth: '1100px', margin: '0 auto', textAlign: 'center' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.4rem 1rem',
            background: 'rgba(255, 255, 255, 0.08)',
            borderRadius: '9999px',
            fontSize: '0.875rem',
            fontWeight: 500,
            marginBottom: '1.5rem',
            border: '1px solid rgba(255, 255, 255, 0.15)',
          }}
        >
          <Sparkles size={16} color="#38bdf8" />
          <span>Multi-Tenant Dining Operating System</span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(2.5rem, 5vw, 4rem)',
            fontWeight: 800,
            lineHeight: 1.1,
            letterSpacing: '-0.03em',
            marginBottom: '1.25rem',
            background: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 50%, #38bdf8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Dynamic Themed Ordering <br /> For Modern Cafes
        </h1>

        <p
          style={{
            maxWidth: '680px',
            margin: '0 auto 2.5rem',
            fontSize: '1.125rem',
            color: '#94a3b8',
            lineHeight: 1.6,
          }}
        >
          Each cafe gets its own branded domain with dynamic CSS themes, mobile-first phone OTP checkout, table routing, and live staff order dispatching.
        </p>

        {/* Demo Cafes Showcase */}
        <div style={{ margin: '3rem 0', textAlign: 'left' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.25rem', color: '#e2e8f0' }}>
            Live Demo Tenants
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {cafes.map((cafe) => (
              <div
                key={cafe.id}
                style={{
                  background: 'rgba(30, 41, 59, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  borderRadius: '1.25rem',
                  padding: '1.75rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 10px 30px -10px rgba(0,0,0,0.5)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '9999px',
                        background: cafe.primaryColor,
                        color: '#ffffff',
                      }}
                    >
                      Theme: {cafe.slug}
                    </span>
                    <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                      {cafe._count.menuItems} Items
                    </span>
                  </div>

                  <h3 style={{ fontSize: '1.4rem', fontWeight: 700, color: '#f8fafc', marginBottom: '0.5rem' }}>
                    {cafe.name}
                  </h3>
                  <p style={{ fontSize: '0.925rem', color: '#94a3b8', marginBottom: '1.5rem', lineHeight: 1.5 }}>
                    {cafe.tagline || 'Experience custom dining with instant phone verification and real-time orders.'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <Link
                    href={`/c/${cafe.slug}`}
                    style={{
                      flex: 1,
                      padding: '0.75rem 1rem',
                      background: cafe.primaryColor,
                      color: '#ffffff',
                      borderRadius: '0.75rem',
                      fontWeight: 600,
                      textAlign: 'center',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.5rem',
                      fontSize: '0.9rem',
                    }}
                  >
                    <span>View Customer Site</span>
                    <ArrowRight size={16} />
                  </Link>

                  <Link
                    href={`/dashboard/login`}
                    style={{
                      padding: '0.75rem 1rem',
                      background: 'rgba(255, 255, 255, 0.05)',
                      color: '#cbd5e1',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      borderRadius: '0.75rem',
                      fontWeight: 600,
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.9rem',
                    }}
                  >
                    Staff Portal
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Feature Highlights for Resume / Interview */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1.25rem',
            marginTop: '3rem',
            textAlign: 'left',
          }}
        >
          <div style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '1rem', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <ShieldCheck color="#38bdf8" size={24} style={{ marginBottom: '0.75rem' }} />
            <h4 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Strict Tenant Isolation</h4>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Every query scoped by database-verified cafeId with integer Paise pricing authority.</p>
          </div>
          <div style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '1rem', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <Smartphone color="#38bdf8" size={24} style={{ marginBottom: '0.75rem' }} />
            <h4 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Mobile-First OTP Flow</h4>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Phone + OTP authentication with SHA-256 hashed storage behind an OtpProvider interface.</p>
          </div>
          <div style={{ padding: '1.25rem', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '1rem', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
            <Zap color="#38bdf8" size={24} style={{ marginBottom: '0.75rem' }} />
            <h4 style={{ fontWeight: 700, marginBottom: '0.25rem' }}>Razorpay + Multi-Payment</h4>
            <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>Counter cash/card or instant Razorpay test mode with server-side HMAC verification.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
