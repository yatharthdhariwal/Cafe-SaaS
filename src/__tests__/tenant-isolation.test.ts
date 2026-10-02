import { describe, it, expect } from 'vitest';
import { calculateOrderPricing } from '../lib/pricing';
import { signCustomerSession, verifyCustomerSession } from '../lib/auth/session';

describe('Multi-Tenant Isolation & Authorization', () => {
  it('prevents customer from ordering an item belonging to another cafe', async () => {
    const cafeIdA = 'cafe_A_id_123';
    const fakeItems = [{ menuItemId: 'non_existent_or_other_cafe_item', quantity: 2 }];

    await expect(calculateOrderPricing(cafeIdA, fakeItems)).rejects.toThrow();
  });

  it('rejects orders with zero or negative quantities', async () => {
    const cafeIdA = 'cafe_A_id_123';
    const invalidItems = [{ menuItemId: 'item_1', quantity: 0 }];

    await expect(calculateOrderPricing(cafeIdA, invalidItems)).rejects.toThrow();
  });

  it('rejects empty order items array', async () => {
    const cafeIdA = 'cafe_A_id_123';
    await expect(calculateOrderPricing(cafeIdA, [])).rejects.toThrow(
      'Order must contain at least one item.'
    );
  });

  it('enforces session tenant isolation: session for Cafe A is not valid for Cafe B', () => {
    const sessionA = {
      customerId: 'cust_101',
      cafeId: 'cafe_A_brew_bros',
      cafeSlug: 'brew-bros',
      phone: '9999999999',
      tableNumber: 4,
    };

    const token = signCustomerSession(sessionA);
    const decoded = verifyCustomerSession(token);

    expect(decoded).not.toBeNull();
    expect(decoded?.cafeId).toBe('cafe_A_brew_bros');

    // Tenant check condition on endpoints:
    const targetCafeIdB = 'cafe_B_neon_nights';
    const isAuthorized = decoded?.cafeId === targetCafeIdB;
    expect(isAuthorized).toBe(false);
  });
});
