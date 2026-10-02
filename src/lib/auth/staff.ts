import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

/**
 * Staff Session Management (JWT in HttpOnly Cookie)
 * 
 * WHY:
 * Cafe staff (Kitchen, Cashier, Manager, Owner) access a distinct dashboard at /dashboard.
 * Storing their cafeId, role, and staffUserId in a separate HttpOnly cookie guarantees that
 * staff permissions never collide with dining customer sessions.
 */

export interface StaffSessionPayload {
  staffUserId: string;
  cafeId: string;
  cafeSlug: string;
  email: string;
  name: string;
  role: 'OWNER' | 'MANAGER' | 'KITCHEN' | 'CASHIER';
}

const STAFF_JWT_SECRET = process.env.STAFF_JWT_SECRET || 'cafe_saas_staff_jwt_secret_key_32_characters_long';
const STAFF_COOKIE_NAME = 'cafe_staff_session';

export function signStaffSession(payload: StaffSessionPayload): string {
  return jwt.sign(payload, STAFF_JWT_SECRET, { expiresIn: '24h' });
}

export function verifyStaffSession(token: string): StaffSessionPayload | null {
  try {
    return jwt.verify(token, STAFF_JWT_SECRET) as StaffSessionPayload;
  } catch {
    return null;
  }
}

export async function getStaffSession(): Promise<StaffSessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(STAFF_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStaffSession(token);
}

export function setStaffSessionCookie(token: string) {
  const cookieStore = cookies();
  cookieStore.set(STAFF_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 24 * 60 * 60, // 24 hours
  });
}

export function clearStaffSessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(STAFF_COOKIE_NAME);
}
