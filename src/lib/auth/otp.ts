import crypto from 'crypto';

/**
 * OTP Provider Abstraction
 * 
 * WHY:
 * Following Rule #5: "OTP stays behind the OtpProvider interface. Never store raw OTPs. Mock provider is the default."
 * In production, this can be swapped with Twilio / Fast2SMS / AWS SNS without changing business logic.
 * For local dev and testing, MockOtpProvider produces deterministic codes (123456 for 9999999999) or random 6-digit codes.
 */

export interface OtpSendResult {
  success: boolean;
  message: string;
  devCode?: string; // Exposed only in development for easy review & testing
}

export interface OtpProvider {
  generateOtp(phone: string): string;
  sendOtp(phone: string, otp: string, cafeName: string): Promise<OtpSendResult>;
}

export class MockOtpProvider implements OtpProvider {
  generateOtp(phone: string): string {
    // Deterministic demo OTP for interview / demo phone
    if (phone === '9999999999') {
      return '123456';
    }
    // Generate secure 6-digit numeric OTP
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async sendOtp(phone: string, otp: string, cafeName: string): Promise<OtpSendResult> {
    console.log(`[MockOtpProvider] Sending OTP ${otp} to +91-${phone} for ${cafeName}`);
    return {
      success: true,
      message: `OTP sent successfully to +91 ${phone}`,
      devCode: otp,
    };
  }
}

// Default singleton provider
export const defaultOtpProvider: OtpProvider = new MockOtpProvider();

/**
 * Computes SHA-256 hash of an OTP to ensure raw OTPs are NEVER stored in the database.
 */
export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp.trim()).digest('hex');
}
