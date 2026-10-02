import { prisma } from './prisma';
import { calculateTaxInPaise } from './money';

/**
 * Server-Side Order Pricing Engine
 * 
 * WHY:
 * Never trust prices or totals submitted by the client browser. Malicious users can alter
 * client-side JSON payloads. The server fetches fresh MenuItem snapshots directly from
 * the database scoped strictly by the tenant's cafeId, verifies availability, and
 * calculates subtotal, taxes, and final total in integer Paise.
 */

export interface OrderItemInput {
  menuItemId: string;
  quantity: number;
}

export interface CalculatedOrderLine {
  menuItemId: string;
  name: string;
  priceInPaise: number;
  quantity: number;
  totalInPaise: number;
}

export interface PricingCalculationResult {
  lines: CalculatedOrderLine[];
  subtotalInPaise: number;
  taxInPaise: number;
  totalInPaise: number;
  taxRatePercent: number;
}

export async function calculateOrderPricing(
  cafeId: string,
  items: OrderItemInput[]
): Promise<PricingCalculationResult> {
  if (!items || items.length === 0) {
    throw new Error('Order must contain at least one item.');
  }

  // 1. Fetch cafe details to obtain current tax rate
  const cafe = await prisma.cafe.findUnique({
    where: { id: cafeId },
    select: { id: true, taxRatePercent: true },
  });

  if (!cafe) {
    throw new Error('Cafe not found.');
  }

  // 2. Fetch all requested menu items scoped strictly to this cafeId
  const itemIds = items.map((i) => i.menuItemId);
  const dbItems = await prisma.menuItem.findMany({
    where: {
      id: { in: itemIds },
      cafeId: cafe.id, // Enforce tenant isolation
    },
    select: {
      id: true,
      name: true,
      priceInPaise: true,
      isAvailable: true,
    },
  });

  const dbItemMap = new Map(dbItems.map((item) => [item.id, item]));

  let subtotalInPaise = 0;
  const lines: CalculatedOrderLine[] = [];

  for (const item of items) {
    const dbItem = dbItemMap.get(item.menuItemId);

    if (!dbItem) {
      throw new Error(`Item ${item.menuItemId} is invalid or does not belong to this cafe.`);
    }

    if (!dbItem.isAvailable) {
      throw new Error(`Item "${dbItem.name}" is currently unavailable.`);
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error(`Invalid quantity for item "${dbItem.name}".`);
    }

    const lineTotal = dbItem.priceInPaise * item.quantity;
    subtotalInPaise += lineTotal;

    lines.push({
      menuItemId: dbItem.id,
      name: dbItem.name,
      priceInPaise: dbItem.priceInPaise,
      quantity: item.quantity,
      totalInPaise: lineTotal,
    });
  }

  const taxInPaise = calculateTaxInPaise(subtotalInPaise, cafe.taxRatePercent);
  const totalInPaise = subtotalInPaise + taxInPaise;

  return {
    lines,
    subtotalInPaise,
    taxInPaise,
    totalInPaise,
    taxRatePercent: cafe.taxRatePercent,
  };
}
