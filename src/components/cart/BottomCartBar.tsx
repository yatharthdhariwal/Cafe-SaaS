'use client';

import React from 'react';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { formatPaiseToRupees } from '@/lib/money';

interface BottomCartBarProps {
  slug: string;
  onOpenDrawer: () => void;
}

export function BottomCartBar({ slug, onOpenDrawer }: BottomCartBarProps) {
  const carts = useCartStore((state) => state.carts);
  const currentCart = carts[slug] || { items: [] };

  const totalCount = currentCart.items.reduce((sum, item) => sum + item.quantity, 0);
  const estimatedSubtotal = currentCart.items.reduce(
    (sum, item) => sum + item.priceInPaise * item.quantity,
    0
  );

  if (totalCount === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        bottom: '1.25rem',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'calc(100% - 2rem)',
        maxWidth: '560px',
        zIndex: 40,
      }}
    >
      <div
        className="glass-panel animate-slide-up"
        onClick={onOpenDrawer}
        style={{
          background: 'var(--primary)',
          color: '#ffffff',
          padding: '0.85rem 1.25rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 12px 30px -5px rgba(0,0,0,0.3)',
          cursor: 'pointer',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
          <div
            style={{
              position: 'relative',
              background: 'rgba(255, 255, 255, 0.2)',
              padding: '0.45rem',
              borderRadius: 'var(--radius-sm, 8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ShoppingBag size={20} />
            <span
              style={{
                position: 'absolute',
                top: '-6px',
                right: '-6px',
                background: '#ffffff',
                color: 'var(--primary)',
                fontSize: '0.7rem',
                fontWeight: 800,
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {totalCount}
            </span>
          </div>

          <div>
            <p style={{ fontSize: '0.75rem', opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {totalCount} {totalCount === 1 ? 'item' : 'items'} in table cart
            </p>
            <p style={{ fontSize: '1.1rem', fontWeight: 800 }}>
              {formatPaiseToRupees(estimatedSubtotal)}{' '}
              <span style={{ fontSize: '0.75rem', fontWeight: 400, opacity: 0.85 }}>(estimate)</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          style={{
            background: '#ffffff',
            color: 'var(--primary)',
            border: 'none',
            borderRadius: 'var(--radius-sm, 8px)',
            padding: '0.5rem 1rem',
            fontSize: '0.85rem',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            cursor: 'pointer',
          }}
        >
          <span>View Cart</span>
          <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}
