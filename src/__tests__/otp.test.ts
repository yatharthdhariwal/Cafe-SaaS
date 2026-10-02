import { describe, it, expect } from 'vitest';
import { hashOtp, MockOtpProvider } from '../lib/auth/otp';

describe('OTP Provider and Security', () => {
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
    expect(hash1.length).toBe(64); // Standard SHA-256 hex string length
  });
});
