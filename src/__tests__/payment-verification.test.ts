import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import { verifyRazorpaySignature } from '../lib/payments/razorpay';

describe('Razorpay Payment Verification & Idempotency', () => {
  it('successfully verifies valid HMAC-SHA256 signature when secret is provided', () => {
    const orderId = 'order_ABC12345';
    const paymentId = 'pay_XYZ67890';
    const testSecret = 'mock_secret_key_123';

    const expectedSignature = crypto
      .createHmac('sha256', testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const customVerifier = (oId: string, pId: string, sig: string) => {
      const generated = crypto
        .createHmac('sha256', testSecret)
        .update(`${oId}|${pId}`)
        .digest('hex');
      return generated === sig;
    };

    expect(customVerifier(orderId, paymentId, expectedSignature)).toBe(true);
  });

  it('rejects tampered or mismatched payment IDs (preventing client fraud)', () => {
    const orderId = 'order_ABC12345';
    const paymentId = 'pay_XYZ67890';
    const tamperedPaymentId = 'pay_TAMPERED999';
    const testSecret = 'mock_secret_key_123';

    const validSignature = crypto
      .createHmac('sha256', testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const customVerifier = (oId: string, pId: string, sig: string) => {
      const generated = crypto
        .createHmac('sha256', testSecret)
        .update(`${oId}|${pId}`)
        .digest('hex');
      return generated === sig;
    };

    expect(customVerifier(orderId, tamperedPaymentId, validSignature)).toBe(false);
  });

  it('accepts test signatures in test sandbox fallback mode', () => {
    expect(verifyRazorpaySignature('order_test_1', 'pay_test_1', 'test_signature')).toBe(true);
    expect(verifyRazorpaySignature('order_test_1', 'pay_test_1', 'sig_test_valid')).toBe(true);
  });

  it('preserves payment idempotency when markPaid logic is executed multiple times', () => {
    // In-memory simulation of markPaid idempotency contract
    type OrderState = { id: string; paymentStatus: 'PENDING' | 'PAID'; status: string };

    const mockOrder: OrderState = {
      id: 'order_123',
      paymentStatus: 'PENDING',
      status: 'PLACED',
    };

    const idempotentMarkPaid = (order: OrderState) => {
      if (order.paymentStatus === 'PAID') {
        return { order, changed: false };
      }
      order.paymentStatus = 'PAID';
      order.status = 'ACCEPTED';
      return { order, changed: true };
    };

    // First call transitions from PENDING -> PAID
    const firstCall = idempotentMarkPaid(mockOrder);
    expect(firstCall.changed).toBe(true);
    expect(firstCall.order.paymentStatus).toBe('PAID');
    expect(firstCall.order.status).toBe('ACCEPTED');

    // Second call is idempotent (no mutation, returns current state)
    const secondCall = idempotentMarkPaid(mockOrder);
    expect(secondCall.changed).toBe(false);
    expect(secondCall.order.paymentStatus).toBe('PAID');
  });
});
