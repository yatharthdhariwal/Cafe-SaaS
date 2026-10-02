import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCustomerSession } from '@/lib/auth/session';
import { calculateOrderPricing } from '@/lib/pricing';

/**
 * Order Creation Route Handler
 * 
 * WHY:
 * Enforces server-side authoritative pricing (Rule #2) and tenant isolation (Rule #3).
 * Accepts ONLY item IDs and quantities from the client, fetches fresh snapshots from the DB,
 * validates customer session ownership, and initializes the Order record.
 */

const createOrderSchema = z.object({
  slug: z.string().min(1, 'Cafe slug is required'),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        quantity: z.number().int().min(1),
      })
    )
    .min(1, 'At least one item is required'),
  paymentMethod: z.enum(['CASH', 'CARD_COUNTER', 'RAZORPAY']),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized. Please login with your phone number to place an order.' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const validated = createOrderSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid order parameters' },
        { status: 400 }
      );
    }

    const { slug, items, paymentMethod, notes } = validated.data;

    // Tenant Scoping & Verification
    const cafe = await prisma.cafe.findUnique({
      where: { slug },
      select: { id: true, slug: true, name: true, taxRatePercent: true },
    });

    if (!cafe || cafe.id !== session.cafeId) {
      return NextResponse.json(
        { error: 'Tenant mismatch or cafe not found.' },
        { status: 403 }
      );
    }

    // Authoritative Server-Side Pricing Engine
    const pricing = await calculateOrderPricing(cafe.id, items);

    // Generate Order Code (e.g. #BB-104)
    const count = await prisma.order.count({ where: { cafeId: cafe.id } });
    const prefix = cafe.slug.slice(0, 2).toUpperCase();
    const orderNumber = `#${prefix}-${101 + count}`;

    // Create Order with Snapshot Items in a transaction
    const order = await prisma.order.create({
      data: {
        orderNumber,
        cafeId: cafe.id,
        customerId: session.customerId,
        tableNumber: session.tableNumber,
        subtotalInPaise: pricing.subtotalInPaise,
        taxInPaise: pricing.taxInPaise,
        totalInPaise: pricing.totalInPaise,
        paymentMethod,
        paymentStatus: 'PENDING',
        status: 'PLACED',
        notes: notes?.trim() || null,
        items: {
          create: pricing.lines.map((line) => ({
            menuItemId: line.menuItemId,
            name: line.name,
            priceInPaise: line.priceInPaise,
            quantity: line.quantity,
            totalInPaise: line.totalInPaise,
          })),
        },
      },
      include: {
        items: true,
      },
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        totalInPaise: order.totalInPaise,
        subtotalInPaise: order.subtotalInPaise,
        taxInPaise: order.taxInPaise,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        tableNumber: order.tableNumber,
      },
    });
  } catch (err: unknown) {
    console.error('Error creating order:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create order' },
      { status: 500 }
    );
  }
}
