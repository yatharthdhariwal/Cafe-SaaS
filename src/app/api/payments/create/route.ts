import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getCustomerSession } from '@/lib/auth/session';
import { createRazorpayOrder } from '@/lib/payments/razorpay';

/**
 * Initialize Razorpay Payment Order
 * 
 * WHY:
 * Generates an official Razorpay order with amount strictly matching order.totalInPaise.
 * Stores the razorpayOrderId on the order record for future signature validation.
 */

const createPaymentSchema = z.object({
  orderId: z.string().min(1, 'Order ID is required'),
  slug: z.string().min(1, 'Cafe slug is required'),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const validated = createPaymentSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { orderId, slug } = validated.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { cafe: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Tenant & Customer isolation
    if (order.cafe.slug !== slug || order.customerId !== session.customerId) {
      return NextResponse.json({ error: 'Unauthorized access to order' }, { status: 403 });
    }

    if (order.paymentStatus === 'PAID') {
      return NextResponse.json({ error: 'Order has already been paid' }, { status: 400 });
    }

    // Create Razorpay Order
    const razorpayOrder = await createRazorpayOrder(order.id, order.totalInPaise, {
      cafeId: order.cafeId,
      orderNumber: order.orderNumber,
      tableNumber: String(order.tableNumber),
    });

    // Update Order with Razorpay Order ID
    await prisma.order.update({
      where: { id: order.id },
      data: { razorpayOrderId: razorpayOrder.id },
    });

    return NextResponse.json({
      success: true,
      razorpayOrderId: razorpayOrder.id,
      amountInPaise: order.totalInPaise,
      currency: 'INR',
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_placeholder_id',
      orderNumber: order.orderNumber,
      cafeName: order.cafe.name,
      customerPhone: session.phone,
    });
  } catch (err: unknown) {
    console.error('Error in payment create API:', err);
    return NextResponse.json(
      { error: 'Failed to initiate payment.' },
      { status: 500 }
    );
  }
}
