import { ImageResponse } from 'next/og'

export const alt = 'CueKit — YouTube Packaging Studio for AI Film & Music'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const INK = '#09090B'
const AMBER = '#F59E0B'
const PAPER = '#FAFAFA'
const MUTED = '#A1A1AA'

function BrandMark() {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: 64,
        height: 64,
        borderRadius: 16,
        background: AMBER,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: 9,
          top: 13,
          bottom: 13,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        {[0, 1, 2, 3].map((i) => (
          <div key={i} style={{ width: 5, height: 5, borderRadius: 999, background: INK, opacity: 0.72 }} />
        ))}
      </div>
      <div
        style={{
          marginLeft: 10,
          fontSize: 34,
          fontWeight: 800,
          lineHeight: 1,
          color: INK,
          fontFamily: 'monospace',
        }}
      >
        Q
      </div>
    </div>
  )
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: 72,
          background: INK,
          color: PAPER,
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 420,
            background: 'linear-gradient(160deg, rgba(245,158,11,0.16) 0%, rgba(9,9,11,0) 62%)',
          }}
        />

        {/* Brand row */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <BrandMark />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>CueKit</div>
            <div style={{ fontSize: 14, letterSpacing: 3.2, color: MUTED, marginTop: 4 }}>
              YOUTUBE PACKAGING STUDIO
            </div>
          </div>
          <div
            style={{
              marginLeft: 'auto',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '10px 18px',
              borderRadius: 999,
              border: '1px solid rgba(250,250,250,0.14)',
              background: 'rgba(250,250,250,0.04)',
              fontSize: 15,
              letterSpacing: 2,
              color: MUTED,
            }}
          >
            <div style={{ width: 8, height: 8, borderRadius: 999, background: '#22C55E' }} />
            AI FILM &amp; MUSIC
          </div>
        </div>

        {/* Headline + subtitle */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexDirection: 'column', fontSize: 88, fontWeight: 800, lineHeight: 1.04, letterSpacing: -3 }}>
            <div style={{ display: 'flex', color: PAPER }}>You made the film.</div>
            <div style={{ display: 'flex', color: PAPER }}>
              Now make them&nbsp;<span style={{ color: AMBER }}>click.</span>
            </div>
          </div>
          <div style={{ marginTop: 26, maxWidth: 900, fontSize: 26, lineHeight: 1.4, color: MUTED }}>
            Five title angles, a publish-ready description, curated hashtags, and a live YouTube preview — in seconds.
          </div>
        </div>

        {/* Feature chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {['5 title angles', 'Desktop · Mobile · Shorts preview', 'Thumbnail exporter', 'Ship Check'].map((label) => (
            <div
              key={label}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '11px 16px',
                borderRadius: 12,
                border: '1px solid rgba(250,250,250,0.12)',
                background: 'rgba(250,250,250,0.04)',
                fontSize: 18,
                whiteSpace: 'nowrap',
                color: PAPER,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  )
}
