'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  Clock,
  CheckCircle,
  ChefHat,
  Bell,
  UtensilsCrossed,
  Table,
  ShoppingBag,
  ArrowLeft,
  AlertCircle,
  Loader2,
  RefreshCw,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { formatPaiseToRupees } from '@/lib/money';

interface OrderItemData {
  id: string;
  name: string;
  quantity: number;
  priceInPaise: number;
  totalInPaise: number;
}

interface OrderData {
  id: string;
  orderNumber: string;
  status: 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  paymentMethod: 'CASH' | 'CARD_COUNTER' | 'RAZORPAY';
  subtotalInPaise: number;
  taxInPaise: number;
  totalInPaise: number;
  tableNumber: number;
  notes: string | null;
  createdAt: string;
  cafeName: string;
  cafeSlug: string;
  items: OrderItemData[];
}

const STEPS = [
  { key: 'PLACED', label: 'Placed', icon: Clock, desc: 'Received by kitchen' },
  { key: 'ACCEPTED', label: 'Accepted', icon: CheckCircle, desc: 'Chef confirmed' },
  { key: 'PREPARING', label: 'Cooking', icon: ChefHat, desc: 'Being handcrafted' },
  { key: 'READY', label: 'Ready', icon: Bell, desc: 'Ready for table delivery' },
  { key: 'SERVED', label: 'Served', icon: UtensilsCrossed, desc: 'Enjoy your meal!' },
];

export default function OrderTrackingPage() {
  const params = useParams();
  const slug = params.slug as string;
  const orderId = params.id as string;

  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  const fetchOrder = async (isManual = false) => {
    try {
      const res = await fetch(`/api/orders/${orderId}?slug=${slug}`);
      if (!res.ok) {
        if (res.status === 404) {
          setError('Order not found or you do not have permission to view it.');
        } else {
          setError('Failed to refresh order status.');
        }
        return;
      }
      const data = await res.json();
      setOrder(data.order);
      setLastUpdated(new Date());
    } catch {
      setError('Network connection interrupted.');
    } finally {
      if (isManual) setLoading(false);
      else setLoading(false);
    }
  };

  // Initial fetch + 5-second polling interval
  useEffect(() => {
    fetchOrder();

    const interval = setInterval(() => {
      // Stop polling once the order is finished or cancelled
      if (order?.status === 'SERVED' || order?.status === 'CANCELLED') {
        clearInterval(interval);
        return;
      }
      fetchOrder();
    }, 5000);

    return () => clearInterval(interval);
  }, [orderId, slug, order?.status]);

  if (loading && !order) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 className="animate-spin" size={32} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', textAlign: 'center' }}>
        <div className="glass-panel" style={{ padding: '2rem', maxWidth: '400px', width: '100%' }}>
          <AlertCircle size={36} color="#ef4444" style={{ margin: '0 auto 1rem' }} />
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.5rem' }}>Access Denied</h2>
          <p style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '1.5rem' }}>
            {error || 'This order does not exist or belongs to another session.'}
          </p>
          <Link href={`/c/${slug}`} className="theme-button" style={{ padding: '0.75rem 1.25rem', textDecoration: 'none' }}>
            Back to Cafe
          </Link>
        </div>
      </div>
    );
  }

  const currentStepIdx = STEPS.findIndex((s) => s.key === order.status);

  return (
    <div style={{ minHeight: '100vh', padding: '1.5rem 1rem 5rem', maxWidth: '580px', margin: '0 auto' }}>
      {/* Header */}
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
          <span>Menu</span>
        </Link>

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
          <span>Table #{order.tableNumber}</span>
        </div>
      </div>

      {/* Hero Live Status Card */}
      <div
        className="glass-panel animate-slide-up"
        style={{
          padding: '1.5rem',
          marginBottom: '1.5rem',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
          <div>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                padding: '0.2rem 0.5rem',
                borderRadius: '4px',
                background: 'var(--primary)',
                color: '#ffffff',
              }}
            >
              {order.orderNumber}
            </span>
            <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '0.4rem' }}>
              {order.status === 'SERVED' ? 'Order Complete!' : 'Live Kitchen Tracking'}
            </h1>
          </div>

          <button
            onClick={() => fetchOrder(true)}
            title="Refresh now"
            style={{
              background: 'rgba(0,0,0,0.05)',
              border: 'none',
              padding: '0.4rem',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              cursor: 'pointer',
              color: 'inherit',
            }}
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Payment Alert / Badge */}
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: 'var(--radius-sm, 8px)',
            background:
              order.paymentStatus === 'PAID'
                ? 'rgba(22, 163, 74, 0.12)'
                : 'rgba(234, 179, 8, 0.15)',
            border:
              order.paymentStatus === 'PAID'
                ? '1px solid rgba(22, 163, 74, 0.3)'
                : '1px solid rgba(234, 179, 8, 0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {order.paymentStatus === 'PAID' ? (
              <CheckCircle2 size={18} color="#15803d" />
            ) : (
              <Clock size={18} color="#a16207" />
            )}
            <div>
              <p
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  color: order.paymentStatus === 'PAID' ? '#15803d' : '#854d0e',
                }}
              >
                {order.paymentStatus === 'PAID'
                  ? 'Payment Settled'
                  : 'Payment Pending at Counter'}
              </p>
              <p style={{ fontSize: '0.75rem', opacity: 0.8 }}>
                {order.paymentMethod === 'RAZORPAY'
                  ? 'Paid Online via Razorpay'
                  : order.paymentMethod === 'CASH'
                  ? 'Please pay cash to the cafe counter'
                  : 'Please tap/swipe your card at POS desk'}
              </p>
            </div>
          </div>

          <span
            style={{
              fontSize: '0.9rem',
              fontWeight: 800,
              color: order.paymentStatus === 'PAID' ? '#15803d' : '#854d0e',
            }}
          >
            {formatPaiseToRupees(order.totalInPaise)}
          </span>
        </div>

        {/* Progress Stepper */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', position: 'relative' }}>
          {STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isCompleted = currentStepIdx >= idx;
            const isCurrent = currentStepIdx === idx;

            return (
              <div
                key={step.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  opacity: isCompleted ? 1 : 0.45,
                  transition: 'all 0.3s ease',
                }}
              >
                <div
                  style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '50%',
                    background: isCurrent
                      ? 'var(--primary)'
                      : isCompleted
                      ? 'rgba(0,0,0,0.1)'
                      : 'rgba(0,0,0,0.05)',
                    color: isCurrent ? '#ffffff' : 'inherit',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: isCurrent ? '0 0 12px var(--primary)' : 'none',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={18} />
                </div>

                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: '0.95rem', fontWeight: isCurrent ? 800 : 600 }}>{step.label}</p>
                  <p style={{ fontSize: '0.75rem', opacity: 0.75 }}>{step.desc}</p>
                </div>

                {isCompleted && (
                  <CheckCircle size={16} color={isCurrent ? 'var(--primary)' : '#16a34a'} />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Order Summary & Item Snapshot */}
      <div className="glass-panel" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <ShoppingBag size={18} color="var(--primary)" />
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Ordered Items</h3>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
          {order.items.map((item) => (
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem' }}>
              <span>
                {item.name} <strong>× {item.quantity}</strong>
              </span>
              <span>{formatPaiseToRupees(item.totalInPaise)}</span>
            </div>
          ))}
        </div>

        {order.notes && (
          <div
            style={{
              background: 'rgba(0,0,0,0.03)',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              fontSize: '0.775rem',
              marginBottom: '0.75rem',
            }}
          >
            <strong>Notes:</strong> {order.notes}
          </div>
        )}

        {/* Bill Breakdown */}
        <div style={{ borderTop: '1px dashed var(--card-border)', paddingTop: '0.65rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
            <span style={{ opacity: 0.75 }}>Subtotal</span>
            <span>{formatPaiseToRupees(order.subtotalInPaise)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
            <span style={{ opacity: 0.75 }}>Taxes (GST)</span>
            <span>{formatPaiseToRupees(order.taxInPaise)}</span>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '1.05rem',
              fontWeight: 800,
              borderTop: '1px solid var(--card-border)',
              paddingTop: '0.5rem',
            }}
          >
            <span>Total</span>
            <span>{formatPaiseToRupees(order.totalInPaise)}</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div style={{ textAlign: 'center' }}>
        <Link
          href={`/c/${slug}`}
          className="theme-button"
          style={{ width: '100%', padding: '0.85rem', textDecoration: 'none' }}
        >
          <span>Order More Items</span>
        </Link>
        <p style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '0.75rem' }}>
          Auto-refreshing live every 5 seconds
        </p>
      </div>
    </div>
  );
}
