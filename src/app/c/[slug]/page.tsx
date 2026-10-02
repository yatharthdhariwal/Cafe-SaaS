import { notFound } from 'next/navigation';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { formatPaiseToRupees } from '@/lib/money';
import { Sparkles, Utensils, ArrowRight, Table, Coffee } from 'lucide-react';

interface TenantPageProps {
  params: { slug: string };
  searchParams?: { table?: string };
}

export const dynamic = 'force-dynamic';

export default async function TenantPage({ params, searchParams }: TenantPageProps) {
  const cafe = await prisma.cafe.findUnique({
    where: { slug: params.slug },
    include: {
      categories: {
        orderBy: { sortOrder: 'asc' },
        include: {
          menuItems: {
            where: { isAvailable: true },
          },
        },
      },
    },
  });

  if (!cafe) {
    notFound();
  }

  const tableNumber = searchParams?.table;

  return (
    <div style={{ paddingBottom: '5rem' }}>
      {/* Dynamic Floating Badge Ticker */}
      <div
        style={{
          background: 'var(--primary)',
          color: '#ffffff',
          padding: '0.45rem 1rem',
          fontSize: '0.8rem',
          fontWeight: 600,
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          gap: '1.5rem',
        }}
      >
        <span>⚡ Table-Side Digital Ordering</span>
        <span>•</span>
        <span>🌿 Fresh Handcrafted Ingredients</span>
        <span>•</span>
        <span>💳 Instant Cash / Card / UPI</span>
      </div>

      {/* Header */}
      <header
        style={{
          padding: '1.5rem 1rem',
          maxWidth: '680px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '42px',
              height: '42px',
              borderRadius: 'var(--radius)',
              background: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
            }}
          >
            <Coffee size={22} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 800, lineHeight: 1.2 }}>{cafe.name}</h1>
            <p style={{ fontSize: '0.825rem', opacity: 0.8 }}>{cafe.tagline}</p>
          </div>
        </div>

        <Link
          href={`/c/${cafe.slug}/login${tableNumber ? `?table=${tableNumber}` : ''}`}
          className="theme-button"
          style={{ padding: '0.5rem 0.9rem', fontSize: '0.85rem', textDecoration: 'none' }}
        >
          <span>{tableNumber ? `Table #${tableNumber}` : 'Login / Order'}</span>
          <ArrowRight size={14} />
        </Link>
      </header>

      {/* Hero Floating Showcase (Wix Dynamic Cafe Style) */}
      <section style={{ maxWidth: '680px', margin: '0.5rem auto 1.5rem', padding: '0 1rem' }}>
        <div
          className="glass-panel"
          style={{
            padding: '1.5rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Floating dynamic tags */}
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            <span
              className="animate-float"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                background: 'rgba(0,0,0,0.06)',
                padding: '0.3rem 0.65rem',
                borderRadius: '9999px',
              }}
            >
              <Sparkles size={12} /> Live Kitchen Queue
            </span>
            <span
              className="animate-float-delayed"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                background: 'rgba(0,0,0,0.06)',
                padding: '0.3rem 0.65rem',
                borderRadius: '9999px',
              }}
            >
              <Table size={12} /> {cafe.totalTables} Tables Available
            </span>
          </div>

          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
            Discover Our Signature Menu
          </h2>
          <p style={{ fontSize: '0.9rem', opacity: 0.85, marginBottom: '1.25rem' }}>
            Browse items, add to your table cart, and verify with your phone number to dispatch straight to the kitchen.
          </p>

          <Link
            href={`/c/${cafe.slug}/login${tableNumber ? `?table=${tableNumber}` : ''}`}
            className="theme-button"
            style={{ width: '100%', padding: '0.85rem', textDecoration: 'none', fontSize: '0.95rem' }}
          >
            Start Table Order
          </Link>
        </div>
      </section>

      {/* Menu Categories Preview */}
      <main style={{ maxWidth: '680px', margin: '0 auto', padding: '0 1rem' }}>
        {cafe.categories.map((category) => (
          <div key={category.id} style={{ marginBottom: '2rem' }}>
            <h3
              style={{
                fontSize: '1.15rem',
                fontWeight: 700,
                marginBottom: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <Utensils size={18} />
              <span>{category.name}</span>
            </h3>

            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {category.menuItems.map((item) => (
                <div
                  key={item.id}
                  className="glass-panel"
                  style={{
                    padding: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <span
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          background: item.isVeg ? '#16a34a' : '#dc2626',
                          display: 'inline-block',
                        }}
                      />
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{item.name}</h4>
                      {item.badge && (
                        <span
                          style={{
                            fontSize: '0.65rem',
                            fontWeight: 700,
                            padding: '0.15rem 0.4rem',
                            borderRadius: '4px',
                            background: 'var(--primary)',
                            color: '#ffffff',
                          }}
                        >
                          {item.badge}
                        </span>
                      )}
                    </div>
                    {item.description && (
                      <p style={{ fontSize: '0.8rem', opacity: 0.75, marginBottom: '0.5rem', lineHeight: 1.4 }}>
                        {item.description}
                      </p>
                    )}
                    <span style={{ fontSize: '0.95rem', fontWeight: 800 }}>
                      {formatPaiseToRupees(item.priceInPaise)}
                    </span>
                  </div>

                  <Link
                    href={`/c/${cafe.slug}/login${tableNumber ? `?table=${tableNumber}` : ''}`}
                    className="theme-button"
                    style={{
                      padding: '0.45rem 0.85rem',
                      fontSize: '0.8rem',
                      textDecoration: 'none',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Add +
                  </Link>
                </div>
              ))}
            </div>
          </div>
        ))}
      </main>
    </div>
  );
}
