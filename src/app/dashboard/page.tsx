'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Clock,
  CheckCircle,
  ChefHat,
  Bell,
  UtensilsCrossed,
  DollarSign,
  Table,
  RefreshCw,
  Loader2,
  AlertCircle,
  XCircle,
  CheckCircle2,
  ArrowRight,
  Phone,
} from 'lucide-react';
import { formatPaiseToRupees } from '@/lib/money';

interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  priceInPaise: number;
  totalInPaise: number;
}

interface StaffOrder {
  id: string;
  orderNumber: string;
  status: 'PLACED' | 'ACCEPTED' | 'PREPARING' | 'READY' | 'SERVED' | 'CANCELLED';
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED';
  paymentMethod: 'CASH' | 'CARD_COUNTER' | 'RAZORPAY';
  tableNumber: number;
  subtotalInPaise: number;
  taxInPaise: number;
  totalInPaise: number;
  notes: string | null;
  createdAt: string;
  customerPhone: string;
  items: OrderItem[];
}

const STATUS_COLUMNS = [
  { key: 'PLACED', label: 'New Tickets', icon: Clock, color: '#f59e0b' },
  { key: 'ACCEPTED', label: 'Accepted', icon: CheckCircle, color: '#38bdf8' },
  { key: 'PREPARING', label: 'In Kitchen', icon: ChefHat, color: '#a855f7' },
  { key: 'READY', label: 'Ready to Serve', icon: Bell, color: '#ec4899' },
  { key: 'SERVED', label: 'Completed', icon: UtensilsCrossed, color: '#10b981' },
];

export default function StaffOrdersDashboard() {
  const router = useRouter();
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('ACTIVE');

  const fetchOrders = async () => {
    try {
      const res = await fetch('/api/staff/orders');
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/dashboard/login');
          return;
        }
        throw new Error('Failed to fetch orders');
      }
      const data = await res.json();
      setOrders(data.orders);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error fetching orders');
    } finally {
      setLoading(false);
    }
  };

  // Poll every 5 seconds for live kitchen updates
  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, []);

  // Update Status Handler
  const handleUpdateStatus = async (orderId: string, nextStatus: string) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/staff/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (!res.ok) throw new Error('Failed to advance order status');
      await fetchOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Status update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  // Mark Counter Payment as Paid Handler
  const handleMarkPaid = async (orderId: string) => {
    setUpdatingId(orderId);
    try {
      const res = await fetch(`/api/staff/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      });

      if (!res.ok) throw new Error('Failed to settle payment');
      await fetchOrders();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Payment update failed');
    } finally {
      setUpdatingId(null);
    }
  };

  const getNextStatusAction = (currentStatus: string) => {
    switch (currentStatus) {
      case 'PLACED':
        return { label: 'Accept Ticket', next: 'ACCEPTED' };
      case 'ACCEPTED':
        return { label: 'Start Cooking', next: 'PREPARING' };
      case 'PREPARING':
        return { label: 'Mark Ready', next: 'READY' };
      case 'READY':
        return { label: 'Mark Served', next: 'SERVED' };
      default:
        return null;
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (selectedFilter === 'ACTIVE') return o.status !== 'SERVED' && o.status !== 'CANCELLED';
    if (selectedFilter === 'COMPLETED') return o.status === 'SERVED';
    if (selectedFilter === 'ALL') return true;
    return o.status === selectedFilter;
  });

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1400px', margin: '0 auto' }}>
      {/* Dashboard Action Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '1.5rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Live Kitchen & Counter Board</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            Real-time multi-tenant order lifecycle dispatch (Auto-refreshing every 5s)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.05)',
              padding: '0.25rem',
              borderRadius: '8px',
              display: 'flex',
              gap: '0.25rem',
            }}
          >
            {['ACTIVE', 'COMPLETED', 'ALL'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setSelectedFilter(f)}
                style={{
                  padding: '0.35rem 0.75rem',
                  borderRadius: '6px',
                  border: 'none',
                  background: selectedFilter === f ? '#38bdf8' : 'transparent',
                  color: selectedFilter === f ? '#0f172a' : '#cbd5e1',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {f} ({orders.filter((o) => (f === 'ACTIVE' ? o.status !== 'SERVED' && o.status !== 'CANCELLED' : f === 'COMPLETED' ? o.status === 'SERVED' : true)).length})
              </button>
            ))}
          </div>

          <button
            onClick={() => fetchOrders()}
            style={{
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              color: '#f8fafc',
              padding: '0.5rem 0.85rem',
              borderRadius: '8px',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {loading && orders.length === 0 ? (
        <div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 className="animate-spin" size={32} color="#38bdf8" />
        </div>
      ) : filteredOrders.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '4rem 1.5rem',
            background: 'rgba(30, 41, 59, 0.4)',
            borderRadius: '1rem',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <UtensilsCrossed size={42} color="#94a3b8" style={{ margin: '0 auto 1rem', opacity: 0.6 }} />
          <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '0.4rem' }}>
            No tickets matching filter
          </h3>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            New customer orders will automatically appear here in real time.
          </p>
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {filteredOrders.map((order) => {
            const nextAction = getNextStatusAction(order.status);
            const isUpdating = updatingId === order.id;

            return (
              <div
                key={order.id}
                style={{
                  background: 'rgba(30, 41, 59, 0.7)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: '1rem',
                  padding: '1.25rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.4)',
                }}
              >
                <div>
                  {/* Card Header: Table + Code + Time */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '0.75rem',
                      paddingBottom: '0.65rem',
                      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        style={{
                          background: '#38bdf8',
                          color: '#0f172a',
                          fontSize: '0.85rem',
                          fontWeight: 800,
                          padding: '0.2rem 0.6rem',
                          borderRadius: '6px',
                        }}
                      >
                        Table #{order.tableNumber}
                      </span>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f8fafc' }}>
                        {order.orderNumber}
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        background:
                          order.status === 'PLACED'
                            ? '#f59e0b'
                            : order.status === 'PREPARING'
                            ? '#a855f7'
                            : order.status === 'READY'
                            ? '#ec4899'
                            : order.status === 'SERVED'
                            ? '#10b981'
                            : '#38bdf8',
                        color: '#0f172a',
                      }}
                    >
                      {order.status}
                    </span>
                  </div>

                  {/* Customer Phone */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.775rem', color: '#94a3b8', marginBottom: '0.75rem' }}>
                    <Phone size={12} />
                    <span>+91 {order.customerPhone}</span>
                    <span>•</span>
                    <span>{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>

                  {/* Item List */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem',
                      marginBottom: '1rem',
                      background: 'rgba(15, 23, 42, 0.4)',
                      padding: '0.75rem',
                      borderRadius: '8px',
                    }}
                  >
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.85rem',
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>
                          <span style={{ color: '#38bdf8', marginRight: '0.35rem' }}>{item.quantity}×</span>
                          {item.name}
                        </span>
                        <span style={{ color: '#94a3b8' }}>{formatPaiseToRupees(item.totalInPaise)}</span>
                      </div>
                    ))}

                    {order.notes && (
                      <div style={{ fontSize: '0.75rem', color: '#f59e0b', marginTop: '0.25rem', borderTop: '1px dashed rgba(255,255,255,0.1)', paddingTop: '0.35rem' }}>
                        <strong>Note:</strong> {order.notes}
                      </div>
                    )}
                  </div>

                  {/* Payment Info */}
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.5rem 0.75rem',
                      borderRadius: '6px',
                      background: order.paymentStatus === 'PAID' ? 'rgba(16, 185, 129, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                      border: order.paymentStatus === 'PAID' ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid rgba(245, 158, 11, 0.3)',
                      marginBottom: '1rem',
                    }}
                  >
                    <div>
                      <p
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          color: order.paymentStatus === 'PAID' ? '#34d399' : '#fbbf24',
                        }}
                      >
                        {order.paymentStatus === 'PAID' ? 'PAID' : 'PAYMENT DUE'} ({order.paymentMethod})
                      </p>
                      <p style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                        Total: {formatPaiseToRupees(order.totalInPaise)}
                      </p>
                    </div>

                    {order.paymentStatus === 'PENDING' && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => handleMarkPaid(order.id)}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          padding: '0.35rem 0.65rem',
                          background: '#f59e0b',
                          color: '#0f172a',
                          border: 'none',
                          borderRadius: '6px',
                          cursor: 'pointer',
                        }}
                      >
                        Mark as Paid
                      </button>
                    )}
                  </div>
                </div>

                {/* Status Action Buttons */}
                <div>
                  {nextAction && order.status !== 'SERVED' && order.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(order.id, nextAction.next)}
                      style={{
                        width: '100%',
                        padding: '0.65rem',
                        borderRadius: '8px',
                        background: '#38bdf8',
                        color: '#0f172a',
                        border: 'none',
                        fontWeight: 700,
                        fontSize: '0.85rem',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '0.4rem',
                      }}
                    >
                      {isUpdating ? (
                        <Loader2 className="animate-spin" size={16} />
                      ) : (
                        <>
                          <span>{nextAction.label}</span>
                          <ArrowRight size={14} />
                        </>
                      )}
                    </button>
                  )}

                  {order.status === 'PLACED' && (
                    <button
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleUpdateStatus(order.id, 'CANCELLED')}
                      style={{
                        width: '100%',
                        padding: '0.4rem',
                        marginTop: '0.5rem',
                        borderRadius: '6px',
                        background: 'transparent',
                        color: '#ef4444',
                        border: '1px solid rgba(239, 68, 68, 0.3)',
                        fontWeight: 600,
                        fontSize: '0.75rem',
                        cursor: 'pointer',
                      }}
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
