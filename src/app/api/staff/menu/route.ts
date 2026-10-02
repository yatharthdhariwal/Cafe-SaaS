import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { getStaffSession } from '@/lib/auth/staff';

const createMenuItemSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  name: z.string().min(2, 'Item name must be at least 2 characters'),
  description: z.string().optional(),
  priceInRupees: z.number().positive('Price must be greater than 0'),
  isVeg: z.boolean().default(true),
  badge: z.string().optional(),
});

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const categories = await prisma.category.findMany({
      where: { cafeId: session.cafeId },
      orderBy: { sortOrder: 'asc' },
      include: {
        menuItems: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return NextResponse.json({
      success: true,
      categories: categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        sortOrder: cat.sortOrder,
        menuItems: cat.menuItems.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description,
          priceInPaise: item.priceInPaise,
          isVeg: item.isVeg,
          isAvailable: item.isAvailable,
          badge: item.badge,
        })),
      })),
    });
  } catch (err: unknown) {
    console.error('Error fetching staff menu:', err);
    return NextResponse.json({ error: 'Failed to fetch menu items' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const validated = createMenuItemSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid menu item data' },
        { status: 400 }
      );
    }

    const { categoryId, name, description, priceInRupees, isVeg, badge } = validated.data;

    // Convert Rupees input to strict integer Paise
    const priceInPaise = Math.round(priceInRupees * 100);

    const menuItem = await prisma.menuItem.create({
      data: {
        cafeId: session.cafeId,
        categoryId,
        name: name.trim(),
        description: description?.trim() || null,
        priceInPaise,
        isVeg,
        isAvailable: true,
        badge: badge?.trim() || null,
      },
    });

    return NextResponse.json({
      success: true,
      item: menuItem,
    });
  } catch (err: unknown) {
    console.error('Error creating menu item:', err);
    return NextResponse.json({ error: 'Failed to create menu item' }, { status: 500 });
  }
}
