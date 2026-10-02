import Link from 'next/link';
import { Coffee, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        background: '#0f172a',
        color: '#f8fafc',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          width: '64px',
          height: '64px',
          borderRadius: '1.25rem',
          background: 'rgba(56, 189, 248, 0.15)',
          border: '1px solid rgba(56, 189, 248, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#38bdf8',
          marginBottom: '1.5rem',
        }}
      >
        <Coffee size={32} />
      </div>

      <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>404 - Table Not Found</h1>
      <p style={{ fontSize: '1rem', color: '#94a3b8', maxWidth: '420px', marginBottom: '2rem', lineHeight: 1.5 }}>
        The cafe or menu page you are looking for does not exist or has been moved.
      </p>

      <Link
        href="/"
        style={{
          padding: '0.75rem 1.5rem',
          borderRadius: '0.75rem',
          background: '#38bdf8',
          color: '#0f172a',
          fontWeight: 700,
          textDecoration: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        <ArrowLeft size={16} />
        <span>Return to Home</span>
      </Link>
    </div>
  );
}
