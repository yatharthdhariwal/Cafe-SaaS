import { NextResponse } from 'next/server';
import { clearCustomerSessionCookie } from '@/lib/auth/session';

export async function POST() {
  clearCustomerSessionCookie();
  return NextResponse.json({ success: true, message: 'Logged out successfully' });
}
