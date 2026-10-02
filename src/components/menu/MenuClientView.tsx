'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Sparkles,
  Utensils,
  Plus,
  Minus,
  Check,
  ShoppingBag,
  Leaf,
  Coffee,
  Table,
  ArrowRight,
  LogOut,
} from 'lucide-react';
import { formatPaiseToRupees } from '@/lib/money';
import { useCartStore } from '@/store/cart-store';
import { BottomCartBar } from '@/components/cart/BottomCartBar';
import { CartDrawer } from '@/components/cart/CartDrawer';

interface SerializedMenuItem {
  id: string;
  name: string;
  description: string | null;
  priceInPaise: number;
  isVeg: boolean;
  isAvailable: boolean;
  imageUrl: string | null;
  badge: string | null;
  categoryId: string;
}

interface SerializedCategory {
  id: string;
  name: string;
  sortOrder: number;
  menuItems: SerializedMenuItem[];
}

interface MenuClientViewProps {
  cafe: {
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    totalTables: number;
    taxRatePercent: number;
    categories: SerializedCategory[];
  };
  customerSession?: {
    customerId: string;
    phone: string;
    tableNumber: number;
  } | null;
  tableQueryParam?: string;
}

export function MenuClientView({ cafe, customerSession, tableQueryParam }: MenuClientViewProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [vegOnly, setVegOnly] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Cart Store hooks
  const carts = useCartStore((state) => state.carts);
  const addItem = useCartStore((state) => state.addItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);

  const currentCart = carts[cafe.slug] || { items: [] };
  const cartItemMap = useMemo(() => {
    return new Map(currentCart.items.map((i) => [i.id, i.quantity]));
  }, [currentCart.items]);

  const activeTable = customerSession?.tableNumber || (tableQueryParam ? parseInt(tableQueryParam, 10) : undefined);

  // Filter Categories & Items
  const filteredCategories = useMemo(() => {
    return cafe.categories
      .map((cat) => {
        if (selectedCategory !== 'ALL' && cat.id !== selectedCategory) {
          return null;
        }

        const items = cat.menuItems.filter((item) => {
          if (vegOnly && !item.isVeg) return false;
          if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            const nameMatch = item.name.toLowerCase().includes(q);
            const descMatch = item.description?.toLowerCase().includes(q) || false;
            return nameMatch || descMatch;
          }
          return true;
        });

        if (items.length === 0) return null;
        return { ...cat, menuItems: items };
      })
      .filter((cat): cat is SerializedCategory => cat !== null);
  }, [cafe.categories, selectedCategory, vegOnly, searchQuery]);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.refresh();
  };

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '7rem' }}>
      {/* Dynamic Floating Feature Ticker Strip */}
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
          gap: '1.25rem',
        }}
      >
        <span>⚡ Live Table-Side Ordering</span>
        <span>•</span>
        <span>🌿 100% Fresh Daily Preparation</span>
        <span>•</span>
        <span>💳 Cash / Card / UPI via Razorpay</span>
      </div>

      {/* Header with Table Info and Auth Status */}
      <header
        style={{
          padding: '1.25rem 1rem',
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
              width: '44px',
              height: '44px',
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
            <h1 style={{ fontSize: '1.3rem', fontWeight: 800, lineHeight: 1.15 }}>{cafe.name}</h1>
            <p style={{ fontSize: '0.8rem', opacity: 0.8 }}>{cafe.tagline}</p>
          </div>
        </div>

        <div>
          {customerSession ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div
                style={{
                  background: 'rgba(0,0,0,0.06)',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 'var(--radius)',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                }}
              >
                <Table size={14} color="var(--primary)" />
                <span>Table #{customerSession.tableNumber}</span>
              </div>
              <button
                onClick={handleLogout}
                title="Log out"
                style={{
                  background: 'none',
                  border: 'none',
                  opacity: 0.6,
                  cursor: 'pointer',
                  padding: '0.4rem',
                  display: 'flex',
                  alignItems: 'center',
                  color: 'inherit',
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              href={`/c/${cafe.slug}/login${tableQueryParam ? `?table=${tableQueryParam}` : ''}`}
              className="theme-button"
              style={{
                padding: '0.5rem 0.85rem',
                fontSize: '0.825rem',
                textDecoration: 'none',
              }}
            >
              <span>{tableQueryParam ? `Table #${tableQueryParam} · Login` : 'Login to Order'}</span>
              <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </header>

      {/* Floating Dynamic Hero Sticker Badge Section (Wix Cafe Dynamic Style) */}
      <section style={{ maxWidth: '680px', margin: '0.25rem auto 1.25rem', padding: '0 1rem' }}>
        <div
          className="glass-panel"
          style={{
            padding: '1.25rem 1.5rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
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
              <Sparkles size={12} color="var(--primary)" /> Live Chef Counter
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
              <Table size={12} color="var(--primary)" /> {cafe.totalTables} Live Tables
            </span>
          </div>

          <h2 style={{ fontSize: '1.35rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            Explore Our Curated Menu
          </h2>
          <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
            Add your favorites to the cart and pay directly or at the counter.
          </p>
        </div>
      </section>

      {/* Search & Veg Filter Bar */}
      <section style={{ maxWidth: '680px', margin: '0 auto 1rem', padding: '0 1rem' }}>
        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', opacity: 0.5 }} />
            <input
              type="text"
              placeholder="Search coffee, toast, burgers, mocktails..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="theme-input"
              style={{ paddingLeft: '2.5rem', fontSize: '0.9rem', paddingBlock: '0.65rem' }}
            />
          </div>

          {/* Veg-Only Toggle Chip */}
          <button
            type="button"
            onClick={() => setVegOnly(!vegOnly)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.65rem 0.9rem',
              borderRadius: 'var(--radius)',
              border: vegOnly ? '1.5px solid #16a34a' : '1px solid var(--card-border)',
              background: vegOnly ? 'rgba(22, 163, 74, 0.12)' : 'var(--card-bg)',
              color: vegOnly ? '#15803d' : 'inherit',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.2s ease',
            }}
          >
            <Leaf size={14} color={vegOnly ? '#16a34a' : 'currentColor'} />
            <span>Veg Only</span>
          </button>
        </div>
      </section>

      {/* Category Pills (Sticky Navigation) */}
      <section
        style={{
          maxWidth: '680px',
          margin: '0 auto 1.25rem',
          padding: '0 1rem',
          position: 'sticky',
          top: '0.5rem',
          zIndex: 30,
        }}
      >
        <div
          style={{
            display: 'flex',
            gap: '0.5rem',
            overflowX: 'auto',
            paddingBottom: '0.35rem',
            scrollbarWidth: 'none',
          }}
        >
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            style={{
              padding: '0.45rem 0.9rem',
              borderRadius: '9999px',
              border: 'none',
              background: selectedCategory === 'ALL' ? 'var(--primary)' : 'var(--card-bg)',
              color: selectedCategory === 'ALL' ? '#ffffff' : 'inherit',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              boxShadow: 'var(--shadow-subtle)',
              transition: 'all 0.2s ease',
            }}
          >
            All Items
          </button>

          {cafe.categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: '9999px',
                  border: 'none',
                  background: isSelected ? 'var(--primary)' : 'var(--card-bg)',
                  color: isSelected ? '#ffffff' : 'inherit',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  boxShadow: 'var(--shadow-subtle)',
                  transition: 'all 0.2s ease',
                }}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Menu Categories & Item Cards */}
      <main style={{ maxWidth: '680px', margin: '0 auto', padding: '0 1rem' }}>
        {filteredCategories.length === 0 ? (
          <div className="glass-panel" style={{ textAlign: 'center', padding: '3rem 1rem', opacity: 0.8 }}>
            <Utensils size={36} style={{ margin: '0 auto 0.75rem', opacity: 0.5 }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.25rem' }}>No items found</h3>
            <p style={{ fontSize: '0.85rem' }}>Try searching with a different keyword or resetting filters.</p>
          </div>
        ) : (
          filteredCategories.map((category) => (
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
                <Utensils size={16} color="var(--primary)" />
                <span>{category.name}</span>
                <span style={{ fontSize: '0.75rem', opacity: 0.6, fontWeight: 500 }}>
                  ({category.menuItems.length})
                </span>
              </h3>

              <div style={{ display: 'grid', gap: '0.75rem' }}>
                {category.menuItems.map((item) => {
                  const qty = cartItemMap.get(item.id) || 0;

                  return (
                    <div
                      key={item.id}
                      className="glass-panel"
                      style={{
                        padding: '1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '1rem',
                        boxShadow: 'var(--shadow-subtle)',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.25rem' }}>
                          <span
                            title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              background: item.isVeg ? '#16a34a' : '#dc2626',
                              display: 'inline-block',
                              flexShrink: 0,
                            }}
                          />
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{item.name}</h4>
                          {item.badge && (
                            <span
                              style={{
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                padding: '0.15rem 0.45rem',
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

                        <span style={{ fontSize: '1rem', fontWeight: 800 }}>
                          {formatPaiseToRupees(item.priceInPaise)}
                        </span>
                      </div>

                      {/* +/- Counter or Add Button */}
                      <div>
                        {qty === 0 ? (
                          <button
                            type="button"
                            onClick={() => {
                              addItem(cafe.slug, {
                                id: item.id,
                                name: item.name,
                                priceInPaise: item.priceInPaise,
                                isVeg: item.isVeg,
                              });
                            }}
                            className="theme-button"
                            style={{
                              padding: '0.45rem 0.9rem',
                              fontSize: '0.825rem',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <Plus size={14} />
                            <span>Add</span>
                          </button>
                        ) : (
                          <div
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              background: 'var(--primary)',
                              color: '#ffffff',
                              borderRadius: 'var(--radius)',
                              padding: '0.2rem',
                            }}
                          >
                            <button
                              type="button"
                              onClick={() => updateQuantity(cafe.slug, item.id, -1)}
                              style={{
                                background: 'none',
                                border: 'none',
                                width: '28px',
                                height: '28px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#ffffff',
                              }}
                            >
                              <Minus size={14} />
                            </button>
                            <span style={{ minWidth: '22px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 700 }}>
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(cafe.slug, item.id, 1)}
                              style={{
                                background: 'none',
                                border: 'none',
                                width: '28px',
                                height: '28px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                cursor: 'pointer',
                                color: '#ffffff',
                              }}
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </main>

      {/* Sticky Bottom Cart Bar */}
      <BottomCartBar slug={cafe.slug} onOpenDrawer={() => setIsCartOpen(true)} />

      {/* Cart Drawer */}
      <CartDrawer
        slug={cafe.slug}
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        taxRatePercent={cafe.taxRatePercent}
        tableNumber={activeTable}
      />
    </div>
  );
}
