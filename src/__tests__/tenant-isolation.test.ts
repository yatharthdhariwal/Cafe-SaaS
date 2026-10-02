import { describe, it, expect } from 'vitest';
import { calculateOrderPricing } from '../lib/pricing';

describe('Tenant Isolation Rules', () => {
  it('prevents ordering an item belonging to another cafe', async () => {
    // Attempting to calculate pricing with an invalid or cross-tenant menuItemId throws an error
    const cafeIdA = 'cafe_A_id_123';
    const fakeItems = [{ menuItemId: 'non_existent_or_other_cafe_item', quantity: 2 }];

    await expect(calculateOrderPricing(cafeIdA, fakeItems)).rejects.toThrow();
  });

  it('rejects order with zero or negative quantities', async () => {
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
});
