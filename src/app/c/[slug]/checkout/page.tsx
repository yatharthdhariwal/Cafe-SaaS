'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Script from 'next/script';
import Link from 'next/link';
import {
  ArrowLeft,
  Banknote,
  CreditCard,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Table,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useCartStore } from '@/store/cart-store';
import { formatPaiseToRupees, calculateTaxInPaise } from '@/lib/money';

declare global {
  interface Window {
    Razorpay: any;
  }
}

type PaymentOption = 'CASH' | 'CARD_COUNTER' | 'RAZORPAY';

export default function CheckoutPage() {
  const router = useRouter();
  const params = useParams();
  const slug = params.slug as string;

  const carts = useCartStore((state) => state.carts);
  const clearCart = useCartStore((state) => state.clearCart);

  const currentCart = carts[slug] || { items: [], notes: '' };
  const items = currentCart.items;

  const [paymentMethod, setPaymentMethod] = useState<PaymentOption>('RAZORPAY');
  const [session, setSession] = useState<{ phone: string; tableNumber: number } | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [taxRate, setTaxRate] = useState<number>(5.0);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrderId, setCreatedOrderId] = useState<string | null>(null);

  // Fetch customer session and cafe tax rate
  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/auth/me');
        if (!res.ok) {
          // Unauthenticated customer redirected to login
          router.replace(`/c/${slug}/login`);
          return;
        }
        const data = await res.json();
        setSession(data.session);
      } catch {
        router.replace(`/c/${slug}/login`);
      } finally {
        setLoadingSession(false);
      }
    }
    loadData();
  }, [slug, router]);

  const estimatedSubtotal = items.reduce((sum, i) => sum + i.priceInPaise * i.quantity, 0);
  const estimatedTax = calculateTaxInPaise(estimatedSubtotal, taxRate);
  const estimatedTotal = estimatedSubtotal + estimatedTax;

  // Handle Order Placement & Payment Flow
  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      setError('Your cart is empty. Please add items before checking out.');
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      let orderId = createdOrderId;

      // 1. Create order on backend if not already created during a retry
      if (!orderId) {
        const res = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            slug,
            items: items.map((i) => ({ menuItemId: i.id, quantity: i.quantity })),
            paymentMethod,
            notes: currentCart.notes,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to place order.');
        }

        orderId = data.order.id;
        setCreatedOrderId(orderId);
      }

      // 2. Branch by Payment Method
      if (paymentMethod === 'CASH' || paymentMethod === 'CARD_COUNTER') {
        // Clear cart and redirect to order status
        clearCart(slug);
        router.push(`/c/${slug}/order/${orderId}`);
        return;
      }

      // 3. Online Razorpay Checkout
      const payRes = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, slug }),
      });

      const payData = await payRes.json();
      if (!payRes.ok) {
        throw new Error(payData.error || 'Failed to initialize payment gateway.');
      }

      // Launch Razorpay popup
      if (typeof window.Razorpay !== 'undefined') {
        const options = {
          key: payData.keyId,
          amount: payData.amountInPaise,
          currency: payData.currency,
          name: payData.cafeName || 'Cafe SaaS',
          description: `Order ${payData.orderNumber} (Table #${session?.tableNumber})`,
          order_id: payData.razorpayOrderId,
          prefill: {
            contact: payData.customerPhone,
          },
          theme: {
            color: '#b45309',
          },
          handler: async (response: any) => {
            try {
              // Server-side signature verification
              const verifyRes = await fetch('/api/payments/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  orderId,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });

              const verifyData = await verifyRes.json();
              if (!verifyRes.ok) {
                throw new Error(verifyData.error || 'Payment verification failed');
              }

              clearCart(slug);
              router.push(`/c/${slug}/order/${orderId}`);
            } catch (vErr: unknown) {
              setError(vErr instanceof Error ? vErr.message : 'Verification failed');
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setProcessing(false);
              setError('Payment was cancelled or closed. You can retry anytime below.');
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (response: any) => {
          setProcessing(false);
          setError(`Payment failed: ${response.error.description}`);
        });
        rzp.open();
      } else {
        // Fallback for environment without live checkout.js
        console.warn('Razorpay SDK not loaded, auto-verifying sandbox test payment...');
        const verifyRes = await fetch('/api/payments/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            razorpay_order_id: payData.razorpayOrderId,
            razorpay_payment_id: `pay_test_${Date.now()}`,
            razorpay_signature: 'test_signature',
          }),
        });

        if (verifyRes.ok) {
          clearCart(slug);
          router.push(`/c/${slug}/order/${orderId}`);
        } else {
          throw new Error('Sandbox verification failed');
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Checkout encountered an unexpected error.');
      }
      setProcessing(false);
    }
  };

  if (loadingSession) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />

      <div style={{ minHeight: '100vh', padding: '1.5rem 1rem 5rem', maxWidth: '580px', margin: '0 auto' }}>
        {/* Top Navigation */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
          <Link
            href={`/c/${slug}`}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontSize: '0.85rem',
              color: 'inherit',
              opacity: 0.8,
              textDecoration: 'none',
            }}
          >
            <ArrowLeft size={16} />
            <span>Modify Cart</span>
          </Link>

          {session && (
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
              <span>Table #{session.tableNumber}</span>
            </div>
          )}
        </div>

        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '0.25rem' }}>Review & Pay</h1>
        <p style={{ fontSize: '0.85rem', opacity: 0.75, marginBottom: '1.5rem' }}>
          Verify your items and select how you would like to settle the bill.
        </p>

        {/* Error Alert */}
        {error && (
          <div
            className="animate-fade-in"
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 'var(--radius)',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#b91c1c',
              fontSize: '0.85rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Order Items Summary Card */}
        <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
            <ShoppingBag size={18} color="var(--primary)" />
            <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Order Items ({items.length})</h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
            {items.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: item.isVeg ? '#16a34a' : '#dc2626',
                    }}
                  />
                  <span>
                    {item.name} <strong>× {item.quantity}</strong>
                  </span>
                </div>
                <span>{formatPaiseToRupees(item.priceInPaise * item.quantity)}</span>
              </div>
            ))}
          </div>

          {currentCart.notes && (
            <div
              style={{
                background: 'rgba(0,0,0,0.03)',
                padding: '0.6rem 0.8rem',
                borderRadius: 'var(--radius-sm, 6px)',
                fontSize: '0.8rem',
                marginBottom: '1rem',
              }}
            >
              <strong>Note to Chef:</strong> {currentCart.notes}
            </div>
          )}

          {/* Pricing Breakdown */}
          <div style={{ borderTop: '1px dashed var(--card-border)', paddingTop: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.35rem' }}>
              <span style={{ opacity: 0.75 }}>Subtotal</span>
              <span>{formatPaiseToRupees(estimatedSubtotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
              <span style={{ opacity: 0.75 }}>GST / Taxes ({taxRate}%)</span>
              <span>{formatPaiseToRupees(estimatedTax)}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '1.15rem',
                fontWeight: 800,
                borderTop: '1px solid var(--card-border)',
                paddingTop: '0.5rem',
              }}
            >
              <span>Total Amount</span>
              <span>{formatPaiseToRupees(estimatedTotal)}</span>
            </div>
          </div>
        </div>

        {/* Payment Methods */}
        <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.75rem' }}>
          <h3 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.85rem' }}>Choose Payment Method</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {/* 1. Razorpay UPI / Online */}
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius)',
                border:
                  paymentMethod === 'RAZORPAY'
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--card-border)',
                background: paymentMethod === 'RAZORPAY' ? 'rgba(0,0,0,0.03)' : 'transparent',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="payment"
                value="RAZORPAY"
                checked={paymentMethod === 'RAZORPAY'}
                onChange={() => setPaymentMethod('RAZORPAY')}
              />
              <QrCode size={20} color="var(--primary)" />
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <p style={{ fontSize: '0.9rem', fontWeight: 700 }}>Online Payment (UPI / Card / Netbanking)</p>
                  <span
                    style={{
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      background: 'var(--primary)',
                      color: '#ffffff',
                      padding: '0.1rem 0.4rem',
                      borderRadius: '4px',
                    }}
                  >
                    TEST MODE
                  </span>
                </div>
                <p style={{ fontSize: '0.75rem', opacity: 0.7 }}>Instant checkout via Razorpay</p>
              </div>
            </label>

            {/* 2. Cash at Counter */}
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius)',
                border:
                  paymentMethod === 'CASH'
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--card-border)',
                background: paymentMethod === 'CASH' ? 'rgba(0,0,0,0.03)' : 'transparent',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="payment"
                value="CASH"
                checked={paymentMethod === 'CASH'}
                onChange={() => setPaymentMethod('CASH')}
              />
              <Banknote size={20} />
              <div>
                <p style={{ fontSize: '0.9rem', fontWeight: 700 }}>Pay Cash at Counter</p>
                <p style={{ fontSize: '0.75rem', opacity: 0.7 }}>Hand physical cash to cafe cashier</p>
              </div>
            </label>

            {/* 3. Card at Counter */}
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.85rem 1rem',
                borderRadius: 'var(--radius)',
                border:
                  paymentMethod === 'CARD_COUNTER'
                    ? '1.5px solid var(--primary)'
                    : '1px solid var(--card-border)',
                background: paymentMethod === 'CARD_COUNTER' ? 'rgba(0,0,0,0.03)' : 'transparent',
                cursor: 'pointer',
              }}
            >
              <input
                type="radio"
                name="payment"
                value="CARD_COUNTER"
                checked={paymentMethod === 'CARD_COUNTER'}
                onChange={() => setPaymentMethod('CARD_COUNTER')}
              />
              <CreditCard size={20} />
              <div>
                <p style={{ fontSize: '0.9rem', fontWeight: 700 }}>Pay Card at Counter (POS Machine)</p>
                <p style={{ fontSize: '0.75rem', opacity: 0.7 }}>Swipe or tap your card at billing desk</p>
              </div>
            </label>
          </div>
        </div>

        {/* Submit Order Action */}
        <button
          type="button"
          disabled={processing || items.length === 0}
          onClick={handlePlaceOrder}
          className="theme-button"
          style={{
            width: '100%',
            padding: '1rem',
            fontSize: '1.05rem',
            boxShadow: '0 8px 24px -4px rgba(0,0,0,0.2)',
          }}
        >
          {processing ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              <span>Processing Order...</span>
            </>
          ) : (
            <>
              <span>
                {paymentMethod === 'RAZORPAY'
                  ? `Pay ${formatPaiseToRupees(estimatedTotal)} via UPI/Card`
                  : `Place Dine-In Order (${formatPaiseToRupees(estimatedTotal)})`}
              </span>
              <CheckCircle2 size={18} />
            </>
          )}
        </button>
      </div>
    </>
  );
}
