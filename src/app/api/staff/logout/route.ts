import { NextResponse } from 'next/server';
import { clearStaffSessionCookie } from '@/lib/auth/staff';

export async function POST() {
  clearStaffSessionCookie();
  return NextResponse.json({ success: true, message: 'Staff logged out successfully' });
}
