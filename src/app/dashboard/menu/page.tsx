'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  Loader2,
  AlertCircle,
  Utensils,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { formatPaiseToRupees } from '@/lib/money';

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  priceInPaise: number;
  isVeg: boolean;
  isAvailable: boolean;
  badge: string | null;
}

interface Category {
  id: string;
  name: string;
  sortOrder: number;
  menuItems: MenuItem[];
}

export default function StaffMenuPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);

  // Form State
  const [categoryId, setCategoryId] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [priceInRupees, setPriceInRupees] = useState('');
  const [isVeg, setIsVeg] = useState(true);
  const [badge, setBadge] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchMenu = async () => {
    try {
      const res = await fetch('/api/staff/menu');
      if (!res.ok) {
        if (res.status === 401) {
          router.replace('/dashboard/login');
          return;
        }
        throw new Error('Failed to load menu');
      }
      const data = await res.json();
      setCategories(data.categories);
      if (data.categories.length > 0 && !categoryId) {
        setCategoryId(data.categories[0].id);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error loading catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  // Toggle Availability
  const handleToggleAvailability = async (item: MenuItem) => {
    setUpdatingItemId(item.id);
    try {
      const res = await fetch(`/api/staff/menu/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });

      if (!res.ok) throw new Error('Failed to update availability');
      await fetchMenu();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setUpdatingItemId(null);
    }
  };

  // Delete Item
  const handleDeleteItem = async (itemId: string) => {
    if (!confirm('Are you sure you want to delete this menu item?')) return;

    setUpdatingItemId(itemId);
    try {
      const res = await fetch(`/api/staff/menu/${itemId}`, {
        method: 'DELETE',
      });

      if (!res.ok) throw new Error('Failed to delete item');
      await fetchMenu();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setUpdatingItemId(null);
    }
  };

  // Create Item Handler
  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const priceNum = parseFloat(priceInRupees);
    if (isNaN(priceNum) || priceNum <= 0) {
      setError('Please enter a valid positive price in rupees.');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/staff/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categoryId,
          name: name.trim(),
          description: description.trim() || undefined,
          priceInRupees: priceNum,
          isVeg,
          badge: badge.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to create item');
      }

      // Reset form & close modal
      setName('');
      setDescription('');
      setPriceInRupees('');
      setBadge('');
      setShowAddModal(false);
      await fetchMenu();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Creation failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1000px', margin: '0 auto' }}>
      {/* Header */}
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
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Menu Catalog Management</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            Manage category items, stock availability, and prices in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          style={{
            background: '#38bdf8',
            color: '#0f172a',
            border: 'none',
            borderRadius: '8px',
            padding: '0.6rem 1rem',
            fontSize: '0.85rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
          }}
        >
          <Plus size={16} />
          <span>Add New Dish</span>
        </button>
      </div>

      {loading ? (
        <div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 className="animate-spin" size={32} color="#38bdf8" />
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {categories.map((category) => (
            <div
              key={category.id}
              style={{
                background: 'rgba(30, 41, 59, 0.5)',
                borderRadius: '1rem',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                padding: '1.25rem',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1rem',
                  paddingBottom: '0.5rem',
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: '#f8fafc' }}>
                  {category.name}{' '}
                  <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 500 }}>
                    ({category.menuItems.length} items)
                  </span>
                </h2>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {category.menuItems.map((item) => {
                  const isUpdating = updatingItemId === item.id;

                  return (
                    <div
                      key={item.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        background: item.isAvailable ? 'rgba(15, 23, 42, 0.6)' : 'rgba(15, 23, 42, 0.25)',
                        border: '1px solid rgba(255, 255, 255, 0.06)',
                        opacity: item.isAvailable ? 1 : 0.6,
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              background: item.isVeg ? '#16a34a' : '#dc2626',
                            }}
                          />
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{item.name}</h4>
                          {item.badge && (
                            <span
                              style={{
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                background: '#38bdf8',
                                color: '#0f172a',
                                padding: '0.1rem 0.4rem',
                                borderRadius: '4px',
                              }}
                            >
                              {item.badge}
                            </span>
                          )}
                        </div>

                        {item.description && (
                          <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.35rem' }}>
                            {item.description}
                          </p>
                        )}

                        <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#f8fafc' }}>
                          {formatPaiseToRupees(item.priceInPaise)}
                        </span>
                      </div>

                      {/* Actions */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        {/* Instant Stock Toggle */}
                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleToggleAvailability(item)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: item.isAvailable ? '#34d399' : '#94a3b8',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            padding: '0.4rem 0.6rem',
                            borderRadius: '6px',
                            backgroundColor: item.isAvailable
                              ? 'rgba(16, 185, 129, 0.1)'
                              : 'rgba(255, 255, 255, 0.05)',
                          }}
                        >
                          {item.isAvailable ? (
                            <>
                              <Check size={14} />
                              <span>In Stock</span>
                            </>
                          ) : (
                            <>
                              <X size={14} />
                              <span>Sold Out</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isUpdating}
                          onClick={() => handleDeleteItem(item.id)}
                          style={{
                            background: 'rgba(239, 68, 68, 0.1)',
                            border: 'none',
                            color: '#f87171',
                            padding: '0.4rem',
                            borderRadius: '6px',
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Dish Modal */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#1e293b',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              borderRadius: '1.25rem',
              padding: '1.75rem',
              maxWidth: '480px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.5)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Add New Menu Item</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            {error && (
              <div
                style={{
                  padding: '0.65rem 0.85rem',
                  borderRadius: '6px',
                  background: 'rgba(239, 68, 68, 0.15)',
                  border: '1px solid rgba(239, 68, 68, 0.3)',
                  color: '#fca5a5',
                  fontSize: '0.8rem',
                  marginBottom: '1rem',
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleCreateItem}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: '#cbd5e1' }}>
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    background: '#0f172a',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    outline: 'none',
                  }}
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: '#cbd5e1' }}>
                  Dish Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cinnamon Oat Milk Latte"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    background: '#0f172a',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    outline: 'none',
                  }}
                />
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: '#cbd5e1' }}>
                  Description
                </label>
                <textarea
                  rows={2}
                  placeholder="Short appetizing description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '0.65rem',
                    borderRadius: '8px',
                    background: '#0f172a',
                    color: '#ffffff',
                    border: '1px solid rgba(255, 255, 255, 0.15)',
                    outline: 'none',
                    resize: 'none',
                  }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: '#cbd5e1' }}>
                    Price in ₹ (Rupees)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="1"
                    required
                    placeholder="250"
                    value={priceInRupees}
                    onChange={(e) => setPriceInRupees(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem',
                      borderRadius: '8px',
                      background: '#0f172a',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      outline: 'none',
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.3rem', color: '#cbd5e1' }}>
                    Badge / Tag (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bestseller"
                    value={badge}
                    onChange={(e) => setBadge(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.65rem',
                      borderRadius: '8px',
                      background: '#0f172a',
                      color: '#ffffff',
                      border: '1px solid rgba(255, 255, 255, 0.15)',
                      outline: 'none',
                    }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={isVeg}
                    onChange={(e) => setIsVeg(e.target.checked)}
                  />
                  <span style={{ fontSize: '0.85rem', color: '#cbd5e1' }}>Vegetarian Dish</span>
                </label>
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '8px',
                    background: 'transparent',
                    color: '#94a3b8',
                    border: '1px solid rgba(255,255,255,0.15)',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    flex: 1,
                    padding: '0.75rem',
                    borderRadius: '8px',
                    background: '#38bdf8',
                    color: '#0f172a',
                    border: 'none',
                    cursor: 'pointer',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {submitting ? <Loader2 className="animate-spin" size={16} /> : 'Save Dish'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
