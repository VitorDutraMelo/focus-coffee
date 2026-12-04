// Original Focus Coffee brand artwork (made for this project).
import { useId, type SVGProps } from 'react';

type P = SVGProps<SVGSVGElement> & { size?: number | string };

/** Smiling coffee cup with a latte-art heart: the brand mark. Drawn in a 120×120 box. */
export function CupMarkShapes({ steam = true }: { steam?: boolean }) {
  return (
    <g>
      {steam && (
        <g fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" opacity="0.95">
          <path d="M50 30c-6-6 6-10 0-17" className="steam steam-a" />
          <path d="M64 28c-6-6 6-10 0-17" className="steam steam-b" />
        </g>
      )}
      {/* saucer */}
      <ellipse cx="60" cy="100" rx="40" ry="8" fill="#E9DCCB" />
      {/* handle */}
      <path d="M88 58c14 0 18 8 16 16-2 9-10 13-20 12" fill="none" stroke="#F4EDE4" strokeWidth="9" strokeLinecap="round" />
      <path d="M88 58c14 0 18 8 16 16-2 9-10 13-20 12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
      {/* cup body */}
      <path d="M22 44h70v22c0 20-15 34-35 34S22 86 22 66z" fill="#fff" />
      <path d="M22 60c4 22 18 36 35 36 12 0 22-6 28-16-6 14-18 20-28 20-20 0-35-14-35-34z" fill="#EDE3D7" />
      {/* rim + coffee */}
      <ellipse cx="57" cy="44" rx="35" ry="10" fill="#F4EDE4" />
      <ellipse cx="57" cy="44" rx="30" ry="7" fill="#8A5A3B" />
      <path d="M57 49c-5-3-9-5-9-8 0-2 2-3 4-3 2 0 4 1 5 3 1-2 3-3 5-3 2 0 4 1 4 3 0 3-4 5-9 8z" fill="#FBE3C9" />
      {/* face */}
      <ellipse cx="44" cy="70" rx="4" ry="5" fill="#2D2A26" />
      <ellipse cx="68" cy="70" rx="4" ry="5" fill="#2D2A26" />
      <circle cx="45.4" cy="68.4" r="1.4" fill="#fff" />
      <circle cx="69.4" cy="68.4" r="1.4" fill="#fff" />
      <path d="M51 76q5 5 10 0" fill="none" stroke="#2D2A26" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="36" cy="79" rx="5" ry="3" fill="#FF9AA2" opacity="0.8" />
      <ellipse cx="76" cy="79" rx="5" ry="3" fill="#FF9AA2" opacity="0.8" />
    </g>
  );
}

/** The app icon: brand cup on a glossy blue rounded square. */
export function AppIcon({ size = 64, rounded = true, ...rest }: P & { rounded?: boolean }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label="Focus Coffee" {...rest}>
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3DA2FF" />
          <stop offset="1" stopColor="#1272E0" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx={rounded ? 28 : 0} fill={`url(#${id}bg)`} />
      <g transform="translate(4 6) scale(0.93)">
        <CupMarkShapes />
      </g>
    </svg>
  );
}

export function CupMark({ size = 40, ...rest }: P) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} aria-hidden="true" {...rest}>
      <CupMarkShapes steam={false} />
    </svg>
  );
}

export function Coin({ size = 22, ...rest }: P) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" {...rest}>
      <circle cx="20" cy="21.5" r="17" fill="#D9921A" />
      <circle cx="20" cy="19.5" r="17" fill="#FFC83D" />
      <circle cx="20" cy="19.5" r="12.5" fill="#FFB020" />
      <circle cx="20" cy="19.5" r="12.5" fill="none" stroke="#FFE08A" strokeWidth="1.5" />
      <path d="M20 12l2.2 4.6 5 .6-3.7 3.4 1 5-4.5-2.5-4.5 2.5 1-5-3.7-3.4 5-.6z" fill="#FFE9A8" />
      <path d="M9 13a13 13 0 0 1 8-6" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" fill="none" opacity="0.8" />
    </svg>
  );
}

export function Bean({ size = 24, ...rest }: P) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" {...rest}>
      <ellipse cx="20" cy="20" rx="12" ry="16" transform="rotate(35 20 20)" fill="#7A4A2A" />
      <ellipse cx="18" cy="17" rx="6" ry="9" transform="rotate(35 20 20)" fill="#9A6440" opacity="0.6" />
      <path d="M13 29c4-5 3-12 14-18" stroke="#4A2C18" strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** "Focus Coffee" wordmark in the brand's rounded type. */
export function Wordmark({ className = '', stacked = false }: { className?: string; stacked?: boolean }) {
  return (
    <span className={`font-display font-bold leading-none tracking-tight ${stacked ? 'inline-flex flex-col' : 'inline-flex items-center gap-1'} ${className}`}>
      <span className="text-brown">Focus</span>
      <span className="relative text-blue">
        Coffee
        <Bean size="0.55em" className="absolute -right-[0.45em] -top-[0.15em]" />
      </span>
    </span>
  );
}
