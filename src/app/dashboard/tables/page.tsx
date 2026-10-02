'use client';

import React, { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Printer, QrCode, Sparkles, Loader2, ArrowLeft } from 'lucide-react';

interface TableQr {
  tableNumber: number;
  url: string;
  dataUrl: string;
}

export default function TableQrPage() {
  const [qrs, setQrs] = useState<TableQr[]>([]);
  const [cafeSlug, setCafeSlug] = useState<string>('brew-bros');
  const [cafeName, setCafeName] = useState<string>('Cafe');
  const [totalTables, setTotalTables] = useState<number>(15);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCafeAndGenerate() {
      try {
        const res = await fetch('/api/staff/me');
        if (res.ok) {
          const data = await res.json();
          const slug = data.user.cafeSlug;
          setCafeSlug(slug);
          setCafeName(data.user.cafeName || slug);

          const origin = window.location.origin;
          const qrList: TableQr[] = [];

          for (let i = 1; i <= totalTables; i++) {
            const tableUrl = `${origin}/c/${slug}/login?table=${i}`;
            const dataUrl = await QRCode.toDataURL(tableUrl, {
              width: 256,
              margin: 1,
              color: {
                dark: '#000000',
                light: '#ffffff',
              },
            });

            qrList.push({
              tableNumber: i,
              url: tableUrl,
              dataUrl,
            });
          }

          setQrs(qrList);
        }
      } catch (err) {
        console.error('Error generating QR codes:', err);
      } finally {
        setLoading(false);
      }
    }

    loadCafeAndGenerate();
  }, [totalTables]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '1200px', margin: '0 auto' }}>
      {/* Header (Hidden on Print) */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 800 }}>Table QR Code Generator</h1>
          <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
            Instant scan-to-order QR standees for all {totalTables} dining tables at {cafeName}.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePrint}
          style={{
            background: '#38bdf8',
            color: '#0f172a',
            border: 'none',
            borderRadius: '8px',
            padding: '0.65rem 1.25rem',
            fontSize: '0.9rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <Printer size={18} />
          <span>Print All Table Stands</span>
        </button>
      </div>

      {loading ? (
        <div style={{ minHeight: '50vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Loader2 className="animate-spin" size={32} color="#38bdf8" />
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: '1.5rem',
          }}
        >
          {qrs.map((qr) => (
            <div
              key={qr.tableNumber}
              className="table-stand-card"
              style={{
                background: '#ffffff',
                color: '#0f172a',
                borderRadius: '1rem',
                padding: '1.5rem 1rem',
                textAlign: 'center',
                boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
                border: '2px solid #e2e8f0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                pageBreakInside: 'avoid',
              }}
            >
              <p
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.1em',
                  color: '#64748b',
                  marginBottom: '0.25rem',
                }}
              >
                {cafeName}
              </p>

              <h3
                style={{
                  fontSize: '1.5rem',
                  fontWeight: 900,
                  marginBottom: '0.75rem',
                  color: '#0f172a',
                }}
              >
                TABLE #{qr.tableNumber}
              </h3>

              {/* QR Image */}
              <div
                style={{
                  padding: '0.5rem',
                  background: '#f8fafc',
                  borderRadius: '0.75rem',
                  border: '1px solid #cbd5e1',
                  marginBottom: '0.75rem',
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qr.dataUrl}
                  alt={`QR code for Table ${qr.tableNumber}`}
                  style={{ width: '180px', height: '180px', display: 'block' }}
                />
              </div>

              <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0284c7', marginBottom: '0.2rem' }}>
                Scan to View Menu & Order
              </p>
              <p style={{ fontSize: '0.65rem', color: '#94a3b8' }}>
                Powered by Multi-Tenant Cafe SaaS
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Print Stylesheet */}
      <style jsx global>{`
        @media print {
          body {
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print,
          header,
          nav {
            display: none !important;
          }
          .table-stand-card {
            box-shadow: none !important;
            border: 1px dashed #000000 !important;
            margin-bottom: 2rem !important;
          }
        }
      `}</style>
    </div>
  );
}
