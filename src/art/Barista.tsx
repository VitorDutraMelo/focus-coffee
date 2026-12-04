// Original chibi barista characters. Drawn in a 100×150 box.
import type { SVGProps } from 'react';
import type { CharacterId } from '../domain/types';

interface Look {
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  hat: string;
  hatShade: string;
  shirt: string;
  apron: string;
  style: 'bun' | 'cap' | 'curly' | 'beanie';
}

export const LOOKS: Record<CharacterId, Look> = {
  mia: { skin: '#FFD9BE', skinShade: '#F5BFA0', hair: '#6B3F26', hairShade: '#4E2C1A', hat: '#FFC83D', hatShade: '#E8A91E', shirt: '#FFF4E6', apron: '#5A6B8C', style: 'bun' },
  leo: { skin: '#E8B48E', skinShade: '#D49A73', hair: '#2F2420', hairShade: '#1E1715', hat: '#1A8CFF', hatShade: '#0F6ED1', shirt: '#FFFFFF', apron: '#6F4E37', style: 'cap' },
  sol: { skin: '#9A6343', skinShade: '#7F4E33', hair: '#231915', hairShade: '#140E0B', hat: '#7A5AF8', hatShade: '#5E40D8', shirt: '#FFF4E6', apron: '#3E7D5A', style: 'curly' },
  kai: { skin: '#F7CFAE', skinShade: '#E8B691', hair: '#D9773A', hairShade: '#B65E28', hat: '#8ED081', hatShade: '#6CB35F', shirt: '#FFFFFF', apron: '#7A5AF8', style: 'beanie' },
};

function Head({ l, animated = false }: { l: Look; animated?: boolean }) {
  return (
    <g>
      {/* back hair */}
      {l.style === 'bun' && (
        <>
          <circle cx="50" cy="16" r="11" fill={l.hair} />
          <path d="M20 48c-4 18 2 30 10 34l4-30z" fill={l.hair} />
          <path d="M80 48c4 18-2 30-10 34l-4-30z" fill={l.hair} />
        </>
      )}
      {l.style === 'curly' && (
        <g fill={l.hair}>
          {[18, 26, 36, 50, 64, 74, 82].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 24 : 30} r="11" />
          ))}
          <circle cx="16" cy="46" r="10" />
          <circle cx="84" cy="46" r="10" />
        </g>
      )}
      {/* ears */}
      <ellipse cx="21" cy="50" rx="5" ry="7" fill={l.skinShade} />
      <ellipse cx="79" cy="50" rx="5" ry="7" fill={l.skinShade} />
      {/* face */}
      <ellipse cx="50" cy="48" rx="29" ry="27" fill={l.skin} />
      {/* fringe */}
      {l.style === 'bun' && <path d="M21 44c2-20 18-28 30-28s28 8 29 26c-10-8-20-10-28-6-10-6-22-4-31 8z" fill={l.hair} />}
      {l.style === 'cap' && <path d="M22 44c0-18 14-26 28-26s28 8 28 24c-8-6-14-6-22-4-8-4-24-2-34 6z" fill={l.hair} />}
      {l.style === 'curly' && <path d="M22 42c4-16 16-22 28-22s24 6 28 22c-8-6-18-8-28-6-10-2-20 0-28 6z" fill={l.hair} />}
      {l.style === 'beanie' && <path d="M22 46c0-6 2-10 6-14l8 6 6-6 8 6 8-6 6 6 8-6c4 4 6 8 6 14-10-6-22-6-28-4-8-2-18-2-28 4z" fill={l.hair} />}
      {/* hats */}
      {l.style === 'bun' && (
        <g>
          <ellipse cx="46" cy="22" rx="30" ry="11" transform="rotate(-8 46 22)" fill={l.hat} />
          <ellipse cx="44" cy="20" rx="24" ry="6" transform="rotate(-8 44 20)" fill="#FFE08A" opacity="0.6" />
          <circle cx="44" cy="11" r="3.5" fill={l.hatShade} />
          <path d="M28 25q18 6 36-2" stroke={l.hatShade} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {l.style === 'cap' && (
        <g>
          <path d="M20 34c0-16 14-24 30-24s30 8 30 24z" fill={l.hat} />
          <path d="M18 34h48c10 0 18 2 22 6-8 2-50 2-70 0z" fill={l.hatShade} />
          <path d="M30 18c6-4 14-6 22-5" stroke="#fff" strokeWidth="3" opacity="0.5" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="11" r="3" fill={l.hatShade} />
        </g>
      )}
      {l.style === 'curly' && (
        <path d="M20 36q30-14 60 0" stroke={l.hat} strokeWidth="7" fill="none" strokeLinecap="round" />
      )}
      {l.style === 'beanie' && (
        <g>
          <path d="M20 34c0-18 14-28 30-28s30 10 30 28z" fill={l.hat} />
          <rect x="18" y="28" width="64" height="10" rx="5" fill={l.hatShade} />
          <circle cx="50" cy="6" r="6" fill="#FFF4E6" />
          <path d="M32 14c4-3 9-5 14-5" stroke="#fff" strokeWidth="3" opacity="0.5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {/* face details: closed happy eyes, blush, smile */}
      <g fill="none" stroke="#2D2A26" strokeWidth="3" strokeLinecap="round" className={animated ? 'blink' : undefined}>
        <path d="M34 50q5-6 10 0" />
        <path d="M56 50q5-6 10 0" />
      </g>
      <ellipse cx="32" cy="59" rx="6" ry="3.5" fill="#FF9AA2" opacity="0.75" />
      <ellipse cx="68" cy="59" rx="6" ry="3.5" fill="#FF9AA2" opacity="0.75" />
      <path d="M43 60q7 8 14 0z" fill="#C0504D" />
      <path d="M45 62q5 3 10 0" fill="#FF8C8C" />
    </g>
  );
}

/** Laptop + typing hands, shown while a focus session is running. */
function Laptop({ l }: { l: Look }) {
  return (
    <g>
      <path d="M30 98h40l-4 22H34z" fill="#C9D3E0" />
      <path d="M33 101h34l-3 16H36z" fill="#2D3B55" />
      <path d="M38 104h14M38 108h20M38 112h10" stroke="#8ED0FF" strokeWidth="1.6" strokeLinecap="round" className="twinkle" />
      <circle cx="50" cy="109" r="2" fill="#FFC83D" opacity="0.6" />
      <rect x="24" y="119" width="52" height="5" rx="2.5" fill="#AEB9C8" />
      <g className="typing">
        <circle cx="38" cy="120" r="5" fill={l.skin} />
        <circle cx="62" cy="120" r="5" fill={l.skin} />
      </g>
    </g>
  );
}

export function CharacterShapes({ id, mode = 'still' }: { id: CharacterId; mode?: 'still' | 'idle' | 'working' }) {
  const l = LOOKS[id];
  const animated = mode !== 'still';
  return (
    <g>
      <ellipse cx="50" cy="146" rx="30" ry="5" fill="#000" opacity="0.14" />
      {/* legs */}
      <rect x="36" y="122" width="11" height="20" rx="5" fill="#3D3550" />
      <rect x="53" y="122" width="11" height="20" rx="5" fill="#3D3550" />
      <ellipse cx="41" cy="142" rx="8" ry="4.5" fill="#6F4E37" />
      <ellipse cx="59" cy="142" rx="8" ry="4.5" fill="#6F4E37" />
      {/* body */}
      <path d="M26 96c0-14 10-22 24-22s24 8 24 22v30H26z" fill={l.shirt} stroke="#D9C4AC" strokeWidth="2.5" />
      <rect x="33" y="90" width="34" height="38" rx="6" fill={l.apron} />
      <rect x="40" y="104" width="20" height="10" rx="3" fill="#fff" opacity="0.25" />
      {/* arms + cup */}
      <path d="M28 96c-6 8-4 18 8 20" stroke="#D9C4AC" strokeWidth="13" strokeLinecap="round" fill="none" />
      <path d="M72 96c6 8 4 18-8 20" stroke="#D9C4AC" strokeWidth="13" strokeLinecap="round" fill="none" />
      <path d="M28 96c-6 8-4 18 8 20" stroke={l.shirt} strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M72 96c6 8 4 18-8 20" stroke={l.shirt} strokeWidth="9" strokeLinecap="round" fill="none" />
      {mode === 'working' ? (
        <Laptop l={l} />
      ) : (
      <g className={mode === 'idle' ? 'sip' : undefined}>
        {mode === 'idle' && (
          <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.85">
            <path d="M46 98c-3-3 3-5 0-8" className="steam" />
            <path d="M54 98c-3-3 3-5 0-8" className="steam steam-b" />
          </g>
        )}
        <path d="M38 104h24v8c0 8-5 12-12 12s-12-4-12-12z" fill="#fff" stroke="#D9C4AC" strokeWidth="1.5" />
        <path d="M62 107c6 0 7 7 0 8" stroke="#fff" strokeWidth="3" fill="none" />
        <ellipse cx="50" cy="104" rx="12" ry="3.5" fill="#8A5A3B" />
        <path d="M50 106c-2-1-4-2-4-3.5s2-1.5 4 0c2-1.5 4-1.5 4 0s-2 2.5-4 3.5z" fill="#FBE3C9" />
        <circle cx="38" cy="114" r="5.5" fill={l.skin} />
        <circle cx="62" cy="114" r="5.5" fill={l.skin} />
      </g>
      )}
      <Head l={l} animated={animated} />
    </g>
  );
}

export function Barista({ id, ...rest }: SVGProps<SVGSVGElement> & { id: CharacterId }) {
  return (
    <svg viewBox="0 0 100 150" aria-hidden="true" {...rest}>
      <CharacterShapes id={id} />
    </svg>
  );
}

/** Head-and-shoulders avatar in a circle. */
export function Avatar({ id, size = 48, ring = true }: { id: CharacterId; size?: number; ring?: boolean }) {
  return (
    <span
      className={`inline-flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gradient-to-b from-[#FFF4E6] to-[#FFE3B8] ${ring ? 'ring-4 ring-surface shadow-soft' : ''}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="8 -2 84 84" width={size} height={size} aria-hidden="true">
        <g>
          <path d="M22 100c0-14 12-24 28-24s28 10 28 24z" fill={LOOKS[id].shirt} />
          <path d="M36 84l14 10 14-10v16H36z" fill={LOOKS[id].apron} />
          <Head l={LOOKS[id]} />
        </g>
      </svg>
    </span>
  );
}
