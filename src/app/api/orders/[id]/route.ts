import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCustomerSession } from '@/lib/auth/session';
import { getStaffSession } from '@/lib/auth/staff';

/**
 * Order Details API Route
 * 
 * WHY:
 * Enforces strict multi-tenant ownership. An order can only be retrieved by:
 * 1. The customer who placed it (matching customerId + matching cafeId in JWT cookie)
 * 2. An authorized staff member belonging to the same cafe tenant.
 * Any cross-tenant or unauthenticated request returns 404 to avoid leaking order existence.
 */

interface RouteParams {
  params: { id: string };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const orderId = params.id;
    const url = new URL(req.url);
    const slug = url.searchParams.get('slug');

    const customerSession = await getCustomerSession();
    const staffSession = await getStaffSession();

    if (!customerSession && !staffSession) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        cafe: {
          select: { id: true, slug: true, name: true, taxRatePercent: true },
        },
        items: true,
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Slug validation if supplied in query
    if (slug && order.cafe.slug !== slug) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Check customer session permission
    const isCustomerOwner =
      customerSession &&
      customerSession.cafeId === order.cafeId &&
      customerSession.customerId === order.customerId;

    // Check staff session permission
    const isStaffAuthorized =
      staffSession && staffSession.cafeId === order.cafeId;

    if (!isCustomerOwner && !isStaffAuthorized) {
      // Return 404 for tenant isolation security
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        subtotalInPaise: order.subtotalInPaise,
        taxInPaise: order.taxInPaise,
        totalInPaise: order.totalInPaise,
        tableNumber: order.tableNumber,
        notes: order.notes,
        createdAt: order.createdAt,
        cafeName: order.cafe.name,
        cafeSlug: order.cafe.slug,
        items: order.items.map((item) => ({
          id: item.id,
          name: item.name,
          quantity: item.quantity,
          priceInPaise: item.priceInPaise,
          totalInPaise: item.totalInPaise,
        })),
      },
    });
  } catch (err: unknown) {
    console.error('Error fetching order:', err);
    return NextResponse.json({ error: 'Failed to fetch order' }, { status: 500 });
  }
}
