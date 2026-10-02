import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashOtp } from '@/lib/auth/otp';
import { signCustomerSession, setCustomerSessionCookie } from '@/lib/auth/session';

/**
 * Verify OTP & Issue Customer Session
 * 
 * WHY:
 * Verifies the customer's 6-digit OTP against the SHA-256 hash.
 * Enforces brute-force protection (max 3 attempts before invalidation).
 * On successful verification, registers or looks up the Customer within the cafe tenant,
 * assigns their table number, and issues a tamper-proof HttpOnly JWT session cookie.
 */

const verifyOtpSchema = z.object({
  slug: z.string().min(1, 'Cafe slug is required'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid phone number'),
  otp: z.string().length(6, 'OTP must be exactly 6 digits'),
  tableNumber: z.number().int().min(1, 'Please enter a valid table number'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = verifyOtpSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { slug, phone, otp, tableNumber } = validated.data;

    const cafe = await prisma.cafe.findUnique({
      where: { slug },
      select: { id: true, slug: true, name: true, totalTables: true },
    });

    if (!cafe) {
      return NextResponse.json({ error: 'Cafe not found' }, { status: 404 });
    }

    if (tableNumber > cafe.totalTables) {
      return NextResponse.json(
        { error: `Table number must be between 1 and ${cafe.totalTables}` },
        { status: 400 }
      );
    }

    // Find the active OTP verification record
    const verification = await prisma.otpVerification.findFirst({
      where: {
        cafeId: cafe.id,
        phone,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!verification) {
      return NextResponse.json(
        { error: 'No active OTP request found. Please request a new OTP.' },
        { status: 400 }
      );
    }

    // Check expiry
    if (new Date() > verification.expiresAt) {
      await prisma.otpVerification.delete({ where: { id: verification.id } });
      return NextResponse.json(
        { error: 'OTP has expired. Please request a new one.' },
        { status: 400 }
      );
    }

    // Check brute-force attempts
    if (verification.attempts >= 3) {
      await prisma.otpVerification.delete({ where: { id: verification.id } });
      return NextResponse.json(
        { error: 'Too many incorrect attempts. Please request a new OTP.' },
        { status: 429 }
      );
    }

    // Compare SHA-256 hash
    const inputHash = hashOtp(otp);
    if (inputHash !== verification.otpHash) {
      await prisma.otpVerification.update({
        where: { id: verification.id },
        data: { attempts: { increment: 1 } },
      });

      const remaining = 3 - (verification.attempts + 1);
      return NextResponse.json(
        { error: `Invalid OTP code. ${remaining > 0 ? `${remaining} attempts remaining.` : 'Please request a new OTP.'}` },
        { status: 400 }
      );
    }

    // OTP is valid! Invalidate the OTP record
    await prisma.otpVerification.delete({ where: { id: verification.id } });

    // Upsert customer record scoped to this cafe
    const customer = await prisma.customer.upsert({
      where: {
        cafeId_phone: {
          cafeId: cafe.id,
          phone,
        },
      },
      update: {},
      create: {
        cafeId: cafe.id,
        phone,
      },
    });

    // Create Customer JWT Session
    const token = signCustomerSession({
      customerId: customer.id,
      cafeId: cafe.id,
      cafeSlug: cafe.slug,
      phone: customer.phone,
      tableNumber,
    });

    setCustomerSessionCookie(token);

    return NextResponse.json({
      success: true,
      message: 'Authentication successful!',
      customer: {
        id: customer.id,
        phone: customer.phone,
        tableNumber,
      },
    });
  } catch (err: unknown) {
    console.error('Error in verify-otp API:', err);
    return NextResponse.json(
      { error: 'Verification failed. Please try again.' },
      { status: 500 }
    );
  }
}
