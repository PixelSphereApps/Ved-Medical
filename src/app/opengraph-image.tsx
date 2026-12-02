import { ImageResponse } from 'next/og';

export const alt = 'Ved Medical Agency – Medical Distribution & QR Catalogue';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #064E3B 0%, #0F766E 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '18px',
              background: '#0D9488',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '46px',
              fontWeight: 800,
              border: '3px solid #5EEAD4',
            }}
          >
            +
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '20px', color: '#99F6E4', fontWeight: 600 }}>
              PHARMACEUTICAL DISTRIBUTION
            </span>
            <span style={{ fontSize: '24px', color: '#FFFFFF', fontWeight: 700 }}>
              Bhadohi, Uttar Pradesh – 221409
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ fontSize: '64px', fontWeight: 800, lineHeight: 1.1 }}>
            Ved Medical Agency
          </div>
          <div style={{ fontSize: '30px', color: '#CCFBF1', maxWidth: '900px' }}>
            Hospital-Wise Medicine Rate List, Inventory &amp; QR Catalogue Management System
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid rgba(255,255,255,0.2)',
            paddingTop: '24px',
            fontSize: '20px',
            color: '#99F6E4',
          }}
        >
          <span>Instant QR Catalogue Access for Hospitals</span>
          <span>By Pixel Sphere – Aditya Yadav</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
