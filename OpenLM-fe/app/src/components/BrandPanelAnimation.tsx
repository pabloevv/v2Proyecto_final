import { useEffect, useState } from 'react';

const DOC_CARDS = [
  { x: '14%', y: 380, r: -8, label: 'remote-work-policy.pdf', d: 0 },
  { x: '32%', y: 580, r: 6, label: 'compliance-q4.pdf', d: 0.3 },
  { x: '8%', y: 660, r: -4, label: 'handbook-2026.pdf', d: 0.6 },
  { x: '40%', y: 320, r: 10, label: 'contracts.pdf', d: 0.9 },
];

export function BrandPanelAnimation() {
  const [t, setT] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      setT((performance.now() - start) / 1000);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <>
      <div style={{
        position: 'absolute', left: '20%', top: '30%',
        width: 600, height: 600, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(129,140,248,0.35) 0%, transparent 65%)',
        filter: 'blur(40px)',
        transform: `translate(${Math.sin(t * 0.3) * 40}px, ${Math.cos(t * 0.2) * 30}px)`,
      }} />
      <div style={{
        position: 'absolute', right: '10%', bottom: '20%',
        width: 480, height: 480, borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(192,132,252,0.25) 0%, transparent 65%)',
        filter: 'blur(50px)',
        transform: `translate(${Math.cos(t * 0.4) * 30}px, ${Math.sin(t * 0.3) * 40}px)`,
      }} />
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, opacity: 0.18 }}>
        <defs>
          <pattern id="lgrid2" width="64" height="64" patternUnits="userSpaceOnUse">
            <path d="M64 0 L0 0 0 64" fill="none" stroke="#fff" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#lgrid2)" />
      </svg>
      {DOC_CARDS.map((doc, i) => (
        <div key={i} style={{
          position: 'absolute', left: doc.x, top: doc.y + Math.sin(t * 0.5 + doc.d * 4) * 8,
          width: 180, height: 230,
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.12)',
          borderRadius: 12, padding: 14,
          backdropFilter: 'blur(8px)',
          transform: `rotate(${doc.r}deg)`,
          boxShadow: '0 20px 60px rgba(0,0,0,0.4)',
        }}>
          <div style={{ width: 22, height: 22, borderRadius: 5, background: 'rgba(129,140,248,0.4)', marginBottom: 10 }} />
          {[0.95, 0.85, 0.7, 0.9, 0.6].map((w, j) => (
            <div key={j} style={{
              height: 4, background: 'rgba(255,255,255,0.18)', borderRadius: 2,
              marginBottom: 6, width: `${w * 100}%`,
            }} />
          ))}
          <div style={{
            position: 'absolute', bottom: 12, left: 14, right: 14,
            fontFamily: 'Geist Mono, monospace', fontSize: 9,
            color: 'rgba(255,255,255,0.5)',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>{doc.label}</div>
        </div>
      ))}
    </>
  );
}
