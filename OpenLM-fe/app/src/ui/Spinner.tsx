interface SpinnerProps {
  size?: number;
  color?: string;
}

export function MiniSpinner({ size = 14, color = '#fff' }: SpinnerProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ animation: 'spin 800ms linear infinite' }}>
      <circle cx="12" cy="12" r="9" stroke={color} strokeWidth="3" strokeOpacity="0.25" fill="none" />
      <path d="M21 12a9 9 0 00-9-9" stroke={color} strokeWidth="3" strokeLinecap="round" fill="none" />
    </svg>
  );
}
