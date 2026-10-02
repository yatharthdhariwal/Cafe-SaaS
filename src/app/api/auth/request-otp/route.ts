import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { defaultOtpProvider, hashOtp } from '@/lib/auth/otp';

/**
 * Request OTP Route Handler
 * 
 * WHY:
 * Validates 10-digit phone, enforces a 30-second rate-limiting window per phone/cafe,
 * generates an OTP through the OtpProvider interface, hashes it via SHA-256 before DB insertion,
 * and passes the devCode back in development/demo mode for rapid evaluation.
 */

const requestOtpSchema = z.object({
  slug: z.string().min(1, 'Cafe slug is required'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian phone number'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const validated = requestOtpSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.errors[0]?.message || 'Invalid input' },
        { status: 400 }
      );
    }

    const { slug, phone } = validated.data;

    // Tenant Scoping
    const cafe = await prisma.cafe.findUnique({
      where: { slug },
      select: { id: true, name: true },
    });

    if (!cafe) {
      return NextResponse.json({ error: 'Cafe not found' }, { status: 404 });
    }

    // Rate Limiting: Check if an OTP was generated within the last 30 seconds
    const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
    const recentOtp = await prisma.otpVerification.findFirst({
      where: {
        cafeId: cafe.id,
        phone,
        createdAt: { gte: thirtySecondsAgo },
      },
    });

    if (recentOtp) {
      return NextResponse.json(
        { error: 'Please wait 30 seconds before requesting another OTP.' },
        { status: 429 }
      );
    }

    // Generate OTP via Provider
    const otp = defaultOtpProvider.generateOtp(phone);
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes validity

    // Invalidate any old unused OTPs for this phone & cafe
    await prisma.otpVerification.deleteMany({
      where: { cafeId: cafe.id, phone },
    });

    // Store hashed OTP
    await prisma.otpVerification.create({
      data: {
        cafeId: cafe.id,
        phone,
        otpHash,
        expiresAt,
        attempts: 0,
      },
    });

    const sendResult = await defaultOtpProvider.sendOtp(phone, otp, cafe.name);

    return NextResponse.json({
      success: true,
      message: sendResult.message,
      devCode: sendResult.devCode,
      expiresInSeconds: 300,
    });
  } catch (err: unknown) {
    console.error('Error in request-otp API:', err);
    return NextResponse.json(
      { error: 'Failed to request OTP. Please try again later.' },
      { status: 500 }
    );
  }
}
