import { NextResponse } from 'next/server';
import { getCustomerSession, clearCustomerSessionCookie } from '@/lib/auth/session';

export async function GET() {
  const session = await getCustomerSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, session: null }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, session });
}

export async function POST() {
  clearCustomerSessionCookie();
  return NextResponse.json({ success: true, message: 'Logged out successfully' });
}
