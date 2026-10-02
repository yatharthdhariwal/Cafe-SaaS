'use client';

import React from 'react';
import Link from 'next/navigation';
import { useRouter } from 'next/navigation';
import { X, Plus, Minus, Trash2, ArrowRight, ShieldCheck, FileText } from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { formatPaiseToRupees, calculateTaxInPaise } from '@/lib/money';

interface CartDrawerProps {
  slug: string;
  isOpen: boolean;
  onClose: () => void;
  taxRatePercent: number;
  tableNumber?: number;
}

export function CartDrawer({
  slug,
  isOpen,
  onClose,
  taxRatePercent,
  tableNumber,
}: CartDrawerProps) {
  const router = useRouter();
  const carts = useCartStore((state) => state.carts);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const setNotes = useCartStore((state) => state.setNotes);
  const clearCart = useCartStore((state) => state.clearCart);

  const currentCart = carts[slug] || { items: [], notes: '' };
  const items = currentCart.items;

  if (!isOpen) return null;

  const estimatedSubtotal = items.reduce((sum, i) => sum + i.priceInPaise * i.quantity, 0);
  const estimatedTax = calculateTaxInPaise(estimatedSubtotal, taxRatePercent);
  const estimatedTotal = estimatedSubtotal + estimatedTax;

  const handleProceedToCheckout = () => {
    onClose();
    router.push(`/c/${slug}/checkout`);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0, 0, 0, 0.45)',
          backdropFilter: 'blur(4px)',
        }}
      />

      {/* Drawer Panel */}
      <div
        className="glass-panel animate-slide-up"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: '460px',
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--bg)',
          borderRadius: 0,
          borderLeft: '1px solid var(--card-border)',
          zIndex: 51,
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--card-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800 }}>Your Table Cart</h3>
            <p style={{ fontSize: '0.8rem', opacity: 0.75 }}>
              {tableNumber ? `Table #${tableNumber}` : 'Ordering for dine-in'}
            </p>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(0,0,0,0.06)',
              border: 'none',
              borderRadius: '50%',
              width: '34px',
              height: '34px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Item List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.5rem' }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', opacity: 0.7 }}>
              <p style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>
                Your cart is empty
              </p>
              <p style={{ fontSize: '0.85rem' }}>
                Explore the menu and add your favorite dishes to get started.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {items.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingBottom: '1rem',
                    borderBottom: '1px dashed var(--card-border)',
                  }}
                >
                  <div style={{ flex: 1, paddingRight: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.2rem' }}>
                      <span
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: item.isVeg ? '#16a34a' : '#dc2626',
                          display: 'inline-block',
                        }}
                      />
                      <p style={{ fontSize: '0.9rem', fontWeight: 700 }}>{item.name}</p>
                    </div>
                    <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
                      {formatPaiseToRupees(item.priceInPaise)} × {item.quantity} ={' '}
                      <strong>{formatPaiseToRupees(item.priceInPaise * item.quantity)}</strong>
                    </p>
                  </div>

                  {/* Quantity controls */}
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      background: 'rgba(0,0,0,0.06)',
                      borderRadius: 'var(--radius)',
                      padding: '0.2rem',
                    }}
                  >
                    <button
                      onClick={() => updateQuantity(slug, item.id, -1)}
                      style={{
                        background: 'none',
                        border: 'none',
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      {item.quantity === 1 ? <Trash2 size={13} color="#ef4444" /> : <Minus size={13} />}
                    </button>
                    <span style={{ minWidth: '24px', textAlign: 'center', fontSize: '0.85rem', fontWeight: 700 }}>
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(slug, item.id, 1)}
                      style={{
                        background: 'none',
                        border: 'none',
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              ))}

              {/* Special Instructions */}
              <div style={{ marginTop: '0.5rem' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    marginBottom: '0.4rem',
                  }}
                >
                  <FileText size={14} />
                  <span>Cooking Requests / Notes</span>
                </label>
                <textarea
                  placeholder="e.g. Less sugar, extra crispy, no ice..."
                  value={currentCart.notes || ''}
                  onChange={(e) => setNotes(slug, e.target.value)}
                  className="theme-input"
                  rows={2}
                  style={{ fontSize: '0.85rem', resize: 'none' }}
                />
              </div>

              <div style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  onClick={() => clearCart(slug)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ef4444',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Clear all items
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Billing Estimate */}
        {items.length > 0 && (
          <div
            style={{
              padding: '1.25rem 1.5rem',
              borderTop: '1px solid var(--card-border)',
              background: 'rgba(0,0,0,0.02)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.4rem' }}>
              <span style={{ opacity: 0.8 }}>Item Subtotal</span>
              <span>{formatPaiseToRupees(estimatedSubtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
              <span style={{ opacity: 0.8 }}>GST / Tax ({taxRatePercent}%)</span>
              <span>{formatPaiseToRupees(estimatedTax)}</span>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.15rem',
                fontWeight: 800,
                paddingTop: '0.5rem',
                borderTop: '1px solid var(--card-border)',
                marginBottom: '1rem',
              }}
            >
              <span>Estimated Total</span>
              <span>{formatPaiseToRupees(estimatedTotal)}</span>
            </div>

            {/* Disclaimer per non-negotiable rule */}
            <p
              style={{
                fontSize: '0.725rem',
                opacity: 0.65,
                textAlign: 'center',
                marginBottom: '1rem',
              }}
            >
              * Estimated total. Authoritative final prices are calculated securely by the kitchen server.
            </p>

            <button
              onClick={handleProceedToCheckout}
              className="theme-button"
              style={{ width: '100%', padding: '0.9rem', fontSize: '1rem' }}
            >
              <span>Proceed to Checkout</span>
              <ArrowRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
