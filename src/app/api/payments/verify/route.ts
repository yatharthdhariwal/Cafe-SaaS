import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyRazorpaySignature, markPaid } from '@/lib/payments/razorpay';
import { prisma } from '@/lib/prisma';

/**
 * Razorpay Payment Verification Route
 * 
 * WHY:
 * Never trusts client assertions of payment success. Validates HMAC SHA-256 signature
 * using the server secret key before transitioning order to PAID via idempotent markPaid().
 */

const verifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = verifyPaymentSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid payment verification payload' },
        { status: 400 }
      );
    }

    const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = validated.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { cafe: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Verify HMAC-SHA256 signature
    const isValid = verifyRazorpaySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    );

    if (!isValid) {
      console.error('[Payment Verification] Tampered or invalid Razorpay signature:', {
        orderId,
        razorpay_order_id,
        razorpay_payment_id,
      });
      return NextResponse.json(
        { error: 'Payment signature verification failed. Untrusted payment payload.' },
        { status: 400 }
      );
    }

    // Idempotently transition order to PAID
    const updatedOrder = await markPaid(order.id, {
      paymentId: razorpay_payment_id,
      signature: razorpay_signature,
    });

    return NextResponse.json({
      success: true,
      message: 'Payment verified successfully!',
      orderId: updatedOrder.id,
      orderNumber: updatedOrder.orderNumber,
      paymentStatus: updatedOrder.paymentStatus,
    });
  } catch (err: unknown) {
    console.error('Error in payment verify API:', err);
    return NextResponse.json(
      { error: 'Payment verification failed.' },
      { status: 500 }
    );
  }
}
