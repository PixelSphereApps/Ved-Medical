import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#064E3B',
          borderRadius: '36px',
          color: '#FFFFFF',
          fontSize: '84px',
          fontWeight: 800,
          border: '6px solid #0D9488',
        }}
      >
        +
      </div>
    ),
    { ...size }
  );
}
