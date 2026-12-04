// Small illustrated tiles for the ambient sound library. Original artwork.
import type { AmbientId } from '../domain/types';

const TILE: Record<AmbientId, string> = {
  off: '#ECE6FF',
  cafe: '#FFE3B8',
  rain: '#D6EBFF',
  fireplace: '#FFE1CC',
  forest: '#E3F5DF',
  ocean: '#D3F1EE',
  lofi: '#ECE6FF',
  white: '#EEF0F4',
};

function Glyph({ id }: { id: AmbientId }) {
  switch (id) {
    case 'off':
      return (
        <g>
          <path d="M16 26h8l10-8v28l-10-8h-8z" fill="#7A5AF8" />
          <path d="M40 24l10 10M50 24L40 34" stroke="#7A5AF8" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'cafe':
      return (
        <g>
          <path d="M22 18c-3-3 3-5 0-8M30 18c-3-3 3-5 0-8" stroke="#C98F58" strokeWidth="2.6" fill="none" strokeLinecap="round" className="steam" />
          <path d="M42 28c8 0 9 9 1 10" fill="none" stroke="#fff" strokeWidth="4" />
          <path d="M14 22h30v12c0 9-7 14-15 14s-15-5-15-14z" fill="#fff" />
          <ellipse cx="29" cy="22" rx="15" ry="4" fill="#8A5A3B" />
          <ellipse cx="29" cy="52" rx="20" ry="4" fill="#E9DCCB" />
        </g>
      );
    case 'rain':
      return (
        <g>
          <path d="M16 34a9 9 0 0 1 4-17 12 12 0 0 1 23 2 8 8 0 0 1 1 15z" fill="#fff" />
          <path d="M18 34h26" stroke="#BFDCF7" strokeWidth="3" strokeLinecap="round" />
          {[20, 30, 40].map((x, i) => (
            <path key={x} d={`M${x} ${40 + (i % 2) * 4}l-2 6`} stroke="#1A8CFF" strokeWidth="3.4" strokeLinecap="round" className={i % 2 ? 'twinkle-b' : 'twinkle'} />
          ))}
        </g>
      );
    case 'fireplace':
      return (
        <g>
          <path d="M14 50h36" stroke="#8A5A36" strokeWidth="6" strokeLinecap="round" />
          <path d="M32 12c3 8 13 12 13 24a13 13 0 0 1-26 0c0-6 3-9 5-12 1 4 3 6 5 7-2-7-1-13 3-19z" fill="#FF7A2F" className="breathe" />
          <path d="M32 30c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-6 1-8z" fill="#FFC83D" />
        </g>
      );
    case 'forest':
      return (
        <g>
          <rect x="29" y="40" width="6" height="12" rx="2" fill="#8A5A36" />
          <path d="M32 10l14 18h-6l9 13H15l9-13h-6z" fill="#4FA85A" className="sway" />
          <path d="M32 10l7 9" stroke="#8ED081" strokeWidth="3" strokeLinecap="round" />
          <circle cx="47" cy="16" r="3" fill="#F25F5C" />
        </g>
      );
    case 'ocean':
      return (
        <g>
          <circle cx="44" cy="18" r="6" fill="#FFC83D" />
          <path d="M10 34q6-6 11 0t11 0 11 0 11 0v20H10z" fill="#1A8CFF" />
          <path d="M10 42q6-6 11 0t11 0 11 0 11 0" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'lofi':
      return (
        <g>
          <circle cx="32" cy="32" r="20" fill="#2D2A26" />
          <circle cx="32" cy="32" r="14" fill="none" stroke="#4A4550" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="7" fill="#7A5AF8" />
          <circle cx="32" cy="32" r="2" fill="#fff" />
          <path d="M44 8v14a4 4 0 1 1-3-4V12l8-2" fill="#FFC83D" stroke="#E8A91E" strokeWidth="1" />
        </g>
      );
    case 'white':
      return (
        <path d="M10 32h6l4-12 6 24 6-30 6 34 6-22 4 6h6" stroke="#6E7790" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      );
  }
}

export function SoundArt({ id, size = 48 }: { id: AmbientId; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <rect width="64" height="64" rx="18" fill={TILE[id]} />
      <Glyph id={id} />
    </svg>
  );
}
