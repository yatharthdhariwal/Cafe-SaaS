'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Tenant-Scoped Cart Store (Zustand)
 * 
 * WHY:
 * Customers may visit multiple cafes in the same browser session. To prevent cart contamination
 * (e.g. adding items from 'brew-bros' and having them appear in 'neon-nights'), all cart state
 * is isolated per cafe slug. Prices in the cart are strictly for client-side estimation;
 * the backend re-computes all authoritative totals upon order placement.
 */

export interface CartItem {
  id: string; // menuItemId
  name: string;
  priceInPaise: number;
  isVeg: boolean;
  quantity: number;
}

interface CafeCartState {
  // Keyed by cafeSlug: { items: CartItem[], notes: string }
  carts: Record<string, { items: CartItem[]; notes?: string }>;
  
  addItem: (cafeSlug: string, item: Omit<CartItem, 'quantity'>) => void;
  removeItem: (cafeSlug: string, menuItemId: string) => void;
  updateQuantity: (cafeSlug: string, menuItemId: string, delta: number) => void;
  setNotes: (cafeSlug: string, notes: string) => void;
  clearCart: (cafeSlug: string) => void;
}

export const useCartStore = create<CafeCartState>()(
  persist(
    (set, get) => ({
      carts: {},

      addItem: (cafeSlug, item) => {
        set((state) => {
          const currentCafeCart = state.carts[cafeSlug] || { items: [] };
          const existingIndex = currentCafeCart.items.findIndex((i) => i.id === item.id);

          let updatedItems: CartItem[];
          if (existingIndex > -1) {
            updatedItems = currentCafeCart.items.map((i, index) =>
              index === existingIndex ? { ...i, quantity: i.quantity + 1 } : i
            );
          } else {
            updatedItems = [...currentCafeCart.items, { ...item, quantity: 1 }];
          }

          return {
            carts: {
              ...state.carts,
              [cafeSlug]: {
                ...currentCafeCart,
                items: updatedItems,
              },
            },
          };
        });
      },

      removeItem: (cafeSlug, menuItemId) => {
        set((state) => {
          const currentCafeCart = state.carts[cafeSlug] || { items: [] };
          const updatedItems = currentCafeCart.items.filter((i) => i.id !== menuItemId);

          return {
            carts: {
              ...state.carts,
              [cafeSlug]: {
                ...currentCafeCart,
                items: updatedItems,
              },
            },
          };
        });
      },

      updateQuantity: (cafeSlug, menuItemId, delta) => {
        set((state) => {
          const currentCafeCart = state.carts[cafeSlug] || { items: [] };
          const updatedItems = currentCafeCart.items
            .map((item) => {
              if (item.id === menuItemId) {
                const newQty = item.quantity + delta;
                return newQty > 0 ? { ...item, quantity: newQty } : null;
              }
              return item;
            })
            .filter((item): item is CartItem => item !== null);

          return {
            carts: {
              ...state.carts,
              [cafeSlug]: {
                ...currentCafeCart,
                items: updatedItems,
              },
            },
          };
        });
      },

      setNotes: (cafeSlug, notes) => {
        set((state) => {
          const currentCafeCart = state.carts[cafeSlug] || { items: [] };
          return {
            carts: {
              ...state.carts,
              [cafeSlug]: {
                ...currentCafeCart,
                notes,
              },
            },
          };
        });
      },

      clearCart: (cafeSlug) => {
        set((state) => {
          const updatedCarts = { ...state.carts };
          delete updatedCarts[cafeSlug];
          return { carts: updatedCarts };
        });
      },
    }),
    {
      name: 'cafe_saas_multi_tenant_cart',
    }
  )
);
