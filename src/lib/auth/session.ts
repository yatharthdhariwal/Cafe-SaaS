import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

/**
 * Customer Session Management (JWT in HttpOnly Cookie)
 * 
 * WHY:
 * Customers ordering at a cafe don't want complex passwords. They verify via Phone OTP
 * and bind to a specific table. This session securely holds the customerId, cafeId,
 * phone, and assigned tableNumber in a tamper-proof HttpOnly JWT cookie.
 * Tenant isolation is reinforced by checking cafeId on every authenticated API operation.
 */

export interface CustomerSessionPayload {
  customerId: string;
  cafeId: string;
  cafeSlug: string;
  phone: string;
  tableNumber: number;
}

const JWT_SECRET = process.env.JWT_SECRET || 'cafe_saas_customer_jwt_secret_key_32_characters_long';
const COOKIE_NAME = 'cafe_customer_session';

export function signCustomerSession(payload: CustomerSessionPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '12h' });
}

export function verifyCustomerSession(token: string): CustomerSessionPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as CustomerSessionPayload;
  } catch {
    return null;
  }
}

export async function getCustomerSession(): Promise<CustomerSessionPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyCustomerSession(token);
}

export function setCustomerSessionCookie(token: string) {
  const cookieStore = cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 12 * 60 * 60, // 12 hours
  });
}

export function clearCustomerSessionCookie() {
  const cookieStore = cookies();
  cookieStore.delete(COOKIE_NAME);
}
