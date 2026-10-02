'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useSearchParams, useParams } from 'next/navigation';
import Link from 'next/link';
import { Smartphone, KeyRound, Hash, ArrowLeft, ArrowRight, Loader2, Sparkles, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

/**
 * Customer 3-Step Onboarding Flow
 * 
 * WHY:
 * Designed for mobile table dining. Minimizes user friction by breaking login into
 * three progressive steps:
 * 1. Mobile Phone (10-digit)
 * 2. OTP Code (with instant Demo code helper in dev & 30s cooldown timer)
 * 3. Table Number Selection (auto-locked if scanned via QR code ?table=N)
 */

type Step = 'PHONE' | 'OTP' | 'TABLE';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const params = useParams();
  const slug = params.slug as string;

  const prefilledTable = searchParams.get('table');
  const [step, setStep] = useState<Step>('PHONE');
  
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [tableNumber, setTableNumber] = useState(prefilledTable || '');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devOtpCode, setDevOtpCode] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number>(0);

  // 30-second resend countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // Request OTP Handler
  const handleRequestOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, phone: cleanPhone }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to request OTP');
      }

      if (data.devCode) {
        setDevOtpCode(data.devCode);
      }
      setCountdown(30);
      setStep('OTP');
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Submit Verification & Table Assignment
  const handleVerifyAndProceed = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const tableNumInt = parseInt(tableNumber, 10);
    if (isNaN(tableNumInt) || tableNumInt < 1) {
      setError('Please provide a valid table number.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug,
          phone: phone.trim(),
          otp: otp.trim(),
          tableNumber: tableNumInt,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Verification failed');
      }

      // Success: redirect customer to interactive menu
      router.push(`/c/${slug}`);
      router.refresh();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Verification failed');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '1.5rem',
      }}
    >
      <div
        className="glass-panel animate-slide-up"
        style={{
          width: '100%',
          maxWidth: '440px',
          padding: '2rem 1.75rem',
          boxShadow: '0 20px 40px -15px rgba(0,0,0,0.15)',
        }}
      >
        {/* Back Link */}
        <Link
          href={`/c/${slug}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.85rem',
            color: 'inherit',
            opacity: 0.75,
            textDecoration: 'none',
            marginBottom: '1.25rem',
          }}
        >
          <ArrowLeft size={16} />
          <span>Back to Menu</span>
        </Link>

        {/* Step Indicator */}
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
          {['1. Phone', '2. OTP', '3. Table'].map((label, idx) => {
            const currentIdx = step === 'PHONE' ? 0 : step === 'OTP' ? 1 : 2;
            const isActive = idx === currentIdx;
            const isCompleted = idx < currentIdx;

            return (
              <div
                key={label}
                style={{
                  flex: 1,
                  height: '4px',
                  borderRadius: '9999px',
                  background: isActive || isCompleted ? 'var(--primary)' : 'rgba(0,0,0,0.1)',
                  transition: 'all 0.3s ease',
                }}
              />
            );
          })}
        </div>

        {/* Header */}
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: '0.25rem' }}>
            {step === 'PHONE' && 'Enter Mobile Number'}
            {step === 'OTP' && 'Verify 6-Digit OTP'}
            {step === 'TABLE' && 'Select Your Table'}
          </h2>
          <p style={{ fontSize: '0.85rem', opacity: 0.8 }}>
            {step === 'PHONE' && "We'll send a one-time verification code to order from your table."}
            {step === 'OTP' && `Enter the 6-digit code sent to +91 ${phone}`}
            {step === 'TABLE' && 'Enter your table number to route your food directly to you.'}
          </p>
        </div>

        {/* Demo OTP Banner */}
        {devOtpCode && (
          <div
            className="animate-fade-in"
            style={{
              padding: '0.75rem 1rem',
              borderRadius: 'var(--radius)',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sparkles size={18} color="#0284c7" />
              <div>
                <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0369a1' }}>Demo OTP Code</p>
                <p style={{ fontSize: '1.1rem', fontWeight: 800, letterSpacing: '0.1em', color: '#0c4a6e' }}>
                  {devOtpCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOtp(devOtpCode)}
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '0.35rem 0.65rem',
                background: '#0284c7',
                color: '#ffffff',
                border: 'none',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              Auto-Fill
            </button>
          </div>
        )}

        {/* Error Notice */}
        {error && (
          <div
            className="animate-fade-in"
            style={{
              padding: '0.75rem',
              borderRadius: 'var(--radius)',
              background: 'rgba(239, 68, 68, 0.1)',
              border: '1px solid rgba(239, 68, 68, 0.25)',
              color: '#b91c1c',
              fontSize: '0.85rem',
              marginBottom: '1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* STEP 1: Phone Input */}
        {step === 'PHONE' && (
          <form onSubmit={handleRequestOtp}>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                Phone Number
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <span
                  style={{
                    position: 'absolute',
                    left: '1rem',
                    fontSize: '0.95rem',
                    fontWeight: 600,
                    opacity: 0.7,
                  }}
                >
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  autoFocus
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className="theme-input"
                  style={{ paddingLeft: '3.5rem' }}
                  required
                />
              </div>
              <p style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '0.4rem' }}>
                Tip: Use demo number <strong>9999999999</strong> for instant testing
              </p>
            </div>

            <button
              type="submit"
              disabled={loading || phone.length !== 10}
              className="theme-button"
              style={{ width: '100%', padding: '0.85rem' }}
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <><span>Continue</span><ArrowRight size={16} /></>}
            </button>
          </form>
        )}

        {/* STEP 2: OTP Input */}
        {step === 'OTP' && (
          <div>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                6-Digit Verification Code
              </label>
              <input
                type="text"
                maxLength={6}
                autoFocus
                placeholder="123456"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                className="theme-input"
                style={{ textAlign: 'center', fontSize: '1.3rem', letterSpacing: '0.25em', fontWeight: 700 }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.6rem' }}>
                <button
                  type="button"
                  onClick={() => setStep('PHONE')}
                  style={{ background: 'transparent', border: 'none', color: 'inherit', opacity: 0.7, fontSize: '0.8rem', cursor: 'pointer' }}
                >
                  Edit phone number
                </button>

                <button
                  type="button"
                  disabled={countdown > 0 || loading}
                  onClick={() => handleRequestOtp()}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: countdown > 0 ? 'inherit' : 'var(--primary)',
                    opacity: countdown > 0 ? 0.5 : 1,
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    cursor: countdown > 0 ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                  }}
                >
                  <RefreshCw size={12} />
                  <span>{countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}</span>
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={loading || otp.length !== 6}
              onClick={() => {
                if (prefilledTable) {
                  // If table was prefilled from QR code, directly proceed with verification
                  handleVerifyAndProceed({ preventDefault: () => {} } as React.FormEvent);
                } else {
                  setStep('TABLE');
                }
              }}
              className="theme-button"
              style={{ width: '100%', padding: '0.85rem' }}
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <><span>Proceed</span><ArrowRight size={16} /></>}
            </button>
          </div>
        )}

        {/* STEP 3: Table Number Selection */}
        {step === 'TABLE' && (
          <form onSubmit={handleVerifyAndProceed}>
            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.4rem' }}>
                Table Number {prefilledTable && '(Locked from QR Code)'}
              </label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <Hash size={18} style={{ position: 'absolute', left: '1rem', opacity: 0.6 }} />
                <input
                  type="number"
                  min={1}
                  max={50}
                  autoFocus={!prefilledTable}
                  readOnly={Boolean(prefilledTable)}
                  placeholder="e.g. 5"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  className="theme-input"
                  style={{
                    paddingLeft: '2.75rem',
                    background: prefilledTable ? 'rgba(0,0,0,0.04)' : undefined,
                    cursor: prefilledTable ? 'not-allowed' : 'text',
                  }}
                  required
                />
              </div>
              <p style={{ fontSize: '0.75rem', opacity: 0.6, marginTop: '0.4rem' }}>
                Look at the sticker on your cafe table (e.g. Table 1, Table 2).
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                type="button"
                onClick={() => setStep('OTP')}
                className="theme-button-outline"
                style={{ padding: '0.85rem 1rem' }}
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading || !tableNumber}
                className="theme-button"
                style={{ flex: 1, padding: '0.85rem' }}
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <><span>Enter Cafe</span><CheckCircle2 size={16} /></>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
