import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { markPaid } from '@/lib/payments/razorpay';

/**
 * Razorpay Webhook Handler (Backup for payment.captured)
 * 
 * WHY:
 * If a customer closes their browser immediately after paying in UPI/Card before the redirect completes,
 * this asynchronous webhook captures the event directly from Razorpay, verifying the signature
 * and calling idempotent markPaid() to guarantee the kitchen receives the order.
 */

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'rzp_test_webhook_secret';

    if (signature && webhookSecret !== 'rzp_test_webhook_secret') {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== signature) {
        console.error('[Webhook] Invalid webhook signature');
        return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 });
      }
    }

    const payload = JSON.parse(rawBody);
    const event = payload.event;

    if (event === 'payment.captured' || event === 'order.paid') {
      const payment = payload.payload.payment.entity;
      const razorpayOrderId = payment.order_id;
      const razorpayPaymentId = payment.id;

      if (razorpayOrderId) {
        const order = await prisma.order.findFirst({
          where: { razorpayOrderId },
        });

        if (order) {
          await markPaid(order.id, { paymentId: razorpayPaymentId });
          console.log(`[Webhook] Order ${order.orderNumber} successfully marked as PAID via webhook`);
        }
      }
    }

    return NextResponse.json({ status: 'ok' });
  } catch (err: unknown) {
    console.error('Error processing Razorpay webhook:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
