import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getStaffSession } from '@/lib/auth/staff';

const updateMenuItemSchema = z.object({
  name: z.string().min(2).optional(),
  description: z.string().optional(),
  priceInRupees: z.number().positive().optional(),
  isVeg: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  badge: z.string().optional().nullable(),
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

    const itemId = params.id;
    const body = await req.json();
    const validated = updateMenuItemSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid update data' },
        { status: 400 }
      );
    }

    // Verify item belongs to staff member's cafe
    const existing = await prisma.menuItem.findFirst({
      where: { id: itemId, cafeId: session.cafeId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    const updateData: Record<string, any> = {};
    if (validated.data.name !== undefined) updateData.name = validated.data.name.trim();
    if (validated.data.description !== undefined) updateData.description = validated.data.description.trim();
    if (validated.data.isVeg !== undefined) updateData.isVeg = validated.data.isVeg;
    if (validated.data.isAvailable !== undefined) updateData.isAvailable = validated.data.isAvailable;
    if (validated.data.badge !== undefined) updateData.badge = validated.data.badge?.trim() || null;
    if (validated.data.priceInRupees !== undefined) {
      updateData.priceInPaise = Math.round(validated.data.priceInRupees * 100);
    }

    const updated = await prisma.menuItem.update({
      where: { id: itemId },
      data: updateData,
    });

    return NextResponse.json({ success: true, item: updated });
  } catch (err: unknown) {
    console.error('Error updating menu item:', err);
    return NextResponse.json({ error: 'Failed to update menu item' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const itemId = params.id;
    const existing = await prisma.menuItem.findFirst({
      where: { id: itemId, cafeId: session.cafeId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    await prisma.menuItem.delete({ where: { id: itemId } });
    return NextResponse.json({ success: true, message: 'Item deleted successfully' });
  } catch (err: unknown) {
    console.error('Error deleting menu item:', err);
    return NextResponse.json({ error: 'Failed to delete menu item' }, { status: 500 });
  }
}
