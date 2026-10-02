import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { signStaffSession, setStaffSessionCookie } from '@/lib/auth/staff';

/**
 * Staff Authentication Route
 * 
 * WHY:
 * Authenticates cafe staff (Owner, Kitchen, Manager) via bcrypt password comparison.
 * Issues a separate, dedicated staff session cookie carrying cafeId and role
 * to ensure strict RBAC tenant boundaries.
 */

const loginSchema = z.object({
  email: z.string().email('Please enter a valid staff email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = loginSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { email, password } = validated.data;

    const staffUser = await prisma.staffUser.findFirst({
      where: { email: email.toLowerCase().trim() },
      include: { cafe: true },
    });

    if (!staffUser) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, staffUser.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const token = signStaffSession({
      staffUserId: staffUser.id,
      cafeId: staffUser.cafeId,
      cafeSlug: staffUser.cafe.slug,
      email: staffUser.email,
      name: staffUser.name,
      role: staffUser.role as any,
    });

    setStaffSessionCookie(token);

    return NextResponse.json({
      success: true,
      user: {
        id: staffUser.id,
        name: staffUser.name,
        email: staffUser.email,
        role: staffUser.role,
        cafeName: staffUser.cafe.name,
        cafeSlug: staffUser.cafe.slug,
      },
    });
  } catch (err: unknown) {
    console.error('Error in staff login API:', err);
    return NextResponse.json({ error: 'Internal server error during login' }, { status: 500 });
  }
}
