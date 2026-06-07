import type { CSSProperties } from 'react';
import type { IconName } from '../types/index.ts';

interface IconProps {
  name: IconName;
  size?: number;
  stroke?: number;
  color?: string;
  style?: CSSProperties;
}

export function Icon({ name, size = 18, stroke = 1.5, color = 'currentColor', style }: IconProps) {
  const baseProps = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none' as const,
    stroke: color,
    strokeWidth: stroke,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    style: { display: 'block' as const, flexShrink: 0, ...style },
  };

  switch (name) {
    case 'search':
      return <svg {...baseProps}><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></svg>;
    case 'plus':
      return <svg {...baseProps}><path d="M12 5v14M5 12h14" /></svg>;
    case 'arrow-up':
      return <svg {...baseProps}><path d="M12 19V5M5 12l7-7 7 7" /></svg>;
    case 'arrow-right':
      return <svg {...baseProps}><path d="M5 12h14M13 5l7 7-7 7" /></svg>;
    case 'check':
      return <svg {...baseProps}><path d="M4 12l5 5L20 6" /></svg>;
    case 'lock':
      return <svg {...baseProps}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></svg>;
    case 'mail':
      return <svg {...baseProps}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>;
    case 'sparkle':
      return <svg {...baseProps}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" /></svg>;
    case 'upload':
      return <svg {...baseProps}><path d="M12 16V4M6 10l6-6 6 6" /><path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3" /></svg>;
    case 'file':
      return <svg {...baseProps}><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" /><path d="M14 3v5h5" /></svg>;
    case 'file-text':
      return <svg {...baseProps}><path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></svg>;
    case 'folder':
      return <svg {...baseProps}><path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" /></svg>;
    case 'scale':
      return <svg {...baseProps}><path d="M12 4v16M6 4h12M5 19h4M15 19h4" /><path d="M9 12L6 6 3 12a3 3 0 006 0zM21 12l-3-6-3 6a3 3 0 006 0z" /></svg>;
    case 'chart':
      return <svg {...baseProps}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
    case 'users':
      return <svg {...baseProps}><path d="M17 21v-2a4 4 0 00-4-4H7a4 4 0 00-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" /></svg>;
    case 'cpu':
      return <svg {...baseProps}><rect x="5" y="5" width="14" height="14" rx="2" /><rect x="9" y="9" width="6" height="6" /><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" /></svg>;
    case 'workflow':
      return <svg {...baseProps}><rect x="3" y="3" width="6" height="6" rx="1" /><rect x="15" y="15" width="6" height="6" rx="1" /><path d="M9 6h6a3 3 0 013 3v6" /></svg>;
    case 'megaphone':
      return <svg {...baseProps}><path d="M3 11v2a2 2 0 002 2h2l8 4V5L7 9H5a2 2 0 00-2 2zM21 8a4 4 0 010 8" /></svg>;
    case 'sun':
      return <svg {...baseProps}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" /></svg>;
    case 'moon':
      return <svg {...baseProps}><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>;
    case 'dots':
      return <svg {...baseProps}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>;
    case 'home':
      return <svg {...baseProps}><path d="M3 12l9-9 9 9M5 10v10a1 1 0 001 1h12a1 1 0 001-1V10" /></svg>;
    case 'clock':
      return <svg {...baseProps}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case 'settings':
      return <svg {...baseProps}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.6 1.6 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06A1.6 1.6 0 0015 19.4a1.6 1.6 0 00-1 1.46V21a2 2 0 11-4 0v-.1A1.6 1.6 0 009 19.4a1.6 1.6 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06A1.6 1.6 0 004.6 15a1.6 1.6 0 00-1.46-1H3a2 2 0 110-4h.1A1.6 1.6 0 004.6 9a1.6 1.6 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06A1.6 1.6 0 009 4.6a1.6 1.6 0 001-1.46V3a2 2 0 114 0v.1A1.6 1.6 0 0015 4.6a1.6 1.6 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06A1.6 1.6 0 0019.4 9a1.6 1.6 0 001.46 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z" /></svg>;
    case 'quote':
      return <svg {...baseProps}><path d="M7 11H4a1 1 0 01-1-1V7a3 3 0 013-3M17 11h-3a1 1 0 01-1-1V7a3 3 0 013-3M3 11v3a3 3 0 003 3h1M13 11v3a3 3 0 003 3h1" /></svg>;
    case 'trash':
      return <svg {...baseProps}><path d="M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6" /></svg>;
    case 'x':
      return <svg {...baseProps}><path d="M6 6L18 18M6 18L18 6" /></svg>;
    default:
      return null;
  }
}
