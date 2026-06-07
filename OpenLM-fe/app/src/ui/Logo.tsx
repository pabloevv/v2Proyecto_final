interface GlyphProps {
  size?: number;
  color?: string;
  accent?: string;
}

export function OpenLMGlyph({ size = 28, color = 'currentColor', accent = '#4F46E5' }: GlyphProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ display: 'block' }}>
      <rect x="3" y="5" width="12" height="22" rx="2" stroke={color} strokeWidth="1.8" />
      <rect x="17" y="5" width="12" height="22" rx="2" fill={accent} />
      <path d="M21 11h4M21 15h4M21 19h2" stroke="white" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M7 11h4M7 15h4M7 19h2" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

interface WordmarkProps extends GlyphProps {
  gap?: number;
}

export function OpenLMWordmark({ size = 32, color = 'currentColor', accent = '#4F46E5', gap = 12 }: WordmarkProps) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap, color }}>
      <OpenLMGlyph size={size} color={color} accent={accent} />
      <span style={{
        fontFamily: 'Geist, system-ui, sans-serif',
        fontWeight: 600,
        fontSize: size * 0.95,
        letterSpacing: '-0.025em',
        lineHeight: 1,
      }}>
        Open<span style={{ color: accent }}>LM</span>
      </span>
    </div>
  );
}
