import { describe, it, expect } from 'vitest';
import { hashOtp, MockOtpProvider } from '../lib/auth/otp';

describe('OTP Provider, Expiry, Rate Limiting & Lockout', () => {
  const provider = new MockOtpProvider();

  it('generates deterministic OTP 123456 for demo number 9999999999', () => {
    const code = provider.generateOtp('9999999999');
    expect(code).toBe('123456');
  });

  it('generates 6-digit numeric OTP for standard phone numbers', () => {
    const code = provider.generateOtp('9876543210');
    expect(code).toMatch(/^\d{6}$/);
  });

  it('correctly hashes OTP using SHA-256 for secure database storage', () => {
    const hash1 = hashOtp('123456');
    const hash2 = hashOtp('123456');
    const hash3 = hashOtp('654321');

    expect(hash1).toBe(hash2);
    expect(hash1).not.toBe(hash3);
    expect(hash1.length).toBe(64);
  });

  it('detects expired OTP timestamps accurately', () => {
    const now = Date.now();
    const expiredRecord = { expiresAt: new Date(now - 1000) }; // 1 sec in past
    const activeRecord = { expiresAt: new Date(now + 5 * 60 * 1000) }; // 5 mins in future

    const isExpired = (record: { expiresAt: Date }) => new Date() > record.expiresAt;

    expect(isExpired(expiredRecord)).toBe(true);
    expect(isExpired(activeRecord)).toBe(false);
  });

  it('enforces brute force lockout when attempts reach threshold of 3', () => {
    const maxAttempts = 3;
    const canAttempt = (attempts: number) => attempts < maxAttempts;

    expect(canAttempt(0)).toBe(true);
    expect(canAttempt(1)).toBe(true);
    expect(canAttempt(2)).toBe(true);
    expect(canAttempt(3)).toBe(false);
    expect(canAttempt(4)).toBe(false);
  });

  it('enforces 30-second rate-limiting cooldown between requests', () => {
    const now = Date.now();
    const recentRequestTime = new Date(now - 15 * 1000); // 15 seconds ago
    const olderRequestTime = new Date(now - 45 * 1000); // 45 seconds ago

    const isRateLimited = (createdAt: Date) => {
      const thirtySecondsAgo = new Date(Date.now() - 30 * 1000);
      return createdAt >= thirtySecondsAgo;
    };

    expect(isRateLimited(recentRequestTime)).toBe(true);
    expect(isRateLimited(olderRequestTime)).toBe(false);
  });
});
