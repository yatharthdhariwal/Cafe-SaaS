import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getStaffSession } from '@/lib/auth/staff';

const updateStatusSchema = z.object({
  status: z
    .enum(['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'SERVED', 'CANCELLED'])
    .optional(),
  paymentStatus: z.enum(['PENDING', 'PAID', 'FAILED']).optional(),
});

interface RouteParams {
  params: { id: string };
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orderId = params.id;
    const body = await req.json();
    const validated = updateStatusSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid status update' },
        { status: 400 }
      );
    }

    const { status, paymentStatus } = validated.data;

    // Verify order belongs to staff member's cafe
    const existingOrder = await prisma.order.findFirst({
      where: { id: orderId, cafeId: session.cafeId },
    });

    if (!existingOrder) {
      return NextResponse.json({ error: 'Order not found in this cafe' }, { status: 404 });
    }

    const updateData: Record<string, any> = {};
    if (status) updateData.status = status;
    if (paymentStatus) updateData.paymentStatus = paymentStatus;

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: updated.id,
        status: updated.status,
        paymentStatus: updated.paymentStatus,
      },
    });
  } catch (err: unknown) {
    console.error('Error updating order status:', err);
    return NextResponse.json({ error: 'Failed to update order status' }, { status: 500 });
  }
}
