import { ImageResponse } from 'next/og';

// The preview card shown when a SkillSwap link is shared.
export const alt = 'SkillSwap: teach what you know, learn what you love';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: 80,
          background: 'linear-gradient(135deg, #0b0a12 40%, #3b0764 75%, #7c2d12)',
          color: 'white',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 36, fontWeight: 700, color: '#fdba74' }}>SkillSwap</div>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 800, marginTop: 24, lineHeight: 1.05 }}>
          Teach what you know.
        </div>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>Learn what you love.</div>
        <div style={{ display: 'flex', fontSize: 32, marginTop: 36, color: '#cbd5e1' }}>
          Free peer-to-peer skill exchange. Swap an hour of guitar for an hour of Python.
        </div>
      </div>
    ),
    size,
  );
}
