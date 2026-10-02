import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getStaffSession } from '@/lib/auth/staff';

/**
 * Staff Orders API
 * 
 * WHY:
 * Fetches all orders belonging to the logged-in staff member's cafeId.
 * Orders are ordered by creation date descending so new incoming kitchen tickets appear first.
 */

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await prisma.order.findMany({
      where: { cafeId: session.cafeId },
      include: {
        items: true,
        customer: { select: { phone: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    return NextResponse.json({
      success: true,
      orders: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        tableNumber: order.tableNumber,
        subtotalInPaise: order.subtotalInPaise,
        taxInPaise: order.taxInPaise,
        totalInPaise: order.totalInPaise,
        notes: order.notes,
        createdAt: order.createdAt,
        customerPhone: order.customer.phone,
        items: order.items.map((item) => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          priceInPaise: item.priceInPaise,
          totalInPaise: item.totalInPaise,
        })),
      })),
    });
  } catch (err: unknown) {
    console.error('Error in staff orders API:', err);
    return NextResponse.json({ error: 'Failed to fetch staff orders' }, { status: 500 });
  }
}
