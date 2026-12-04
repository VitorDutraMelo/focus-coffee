// Original chibi barista characters. Drawn in a 100×150 box.
import type { SVGProps } from 'react';
import { CLOTH, HAIR_COLORS, PRESET_STYLES, SKINS } from '../domain/customize';
import type { AvatarStyle, CharacterId } from '../domain/types';

export interface Look {
  skin: string;
  skinShade: string;
  hair: string;
  hairShade: string;
  hat: string;
  hatShade: string;
  shirt: string;
  apron: string;
  hairStyle: AvatarStyle['hairStyle'];
  hatStyle: AvatarStyle['hat'];
  accessory: AvatarStyle['accessory'];
  expression: AvatarStyle['expression'];
}

export function lookOf(st: AvatarStyle): Look {
  const [skin, skinShade] = SKINS[st.skin] ?? SKINS.peach;
  const [hair, hairShade] = HAIR_COLORS[st.hair] ?? HAIR_COLORS.chestnut;
  const [hat, hatShade] = CLOTH[st.hatColor] ?? CLOTH.yellow;
  return {
    skin,
    skinShade,
    hair,
    hairShade,
    hat,
    hatShade,
    shirt: (CLOTH[st.outfit] ?? CLOTH.white)[0],
    apron: (CLOTH[st.apron] ?? CLOTH.slate)[0],
    hairStyle: st.hairStyle,
    hatStyle: st.hat,
    accessory: st.accessory,
    expression: st.expression,
  };
}

/** The four original baristas (identical to V1.0). */
export const LOOKS: Record<CharacterId, Look> = {
  mia: lookOf(PRESET_STYLES.mia),
  leo: lookOf(PRESET_STYLES.leo),
  sol: lookOf(PRESET_STYLES.sol),
  kai: lookOf(PRESET_STYLES.kai),
};

function BackHair({ l }: { l: Look }) {
  switch (l.hairStyle) {
    case 'bun':
      return (
        <>
          <circle cx="50" cy="16" r="11" fill={l.hair} />
          <path d="M20 48c-4 18 2 30 10 34l4-30z" fill={l.hair} />
          <path d="M80 48c4 18-2 30-10 34l-4-30z" fill={l.hair} />
        </>
      );
    case 'curly':
      return (
        <g fill={l.hair}>
          {[18, 26, 36, 50, 64, 74, 82].map((x, i) => (
            <circle key={x} cx={x} cy={i % 2 ? 24 : 30} r="11" />
          ))}
          <circle cx="16" cy="46" r="10" />
          <circle cx="84" cy="46" r="10" />
        </g>
      );
    case 'long':
      return <path d="M20 40c-6 24-4 44 4 52h52c8-8 10-28 4-52z" fill={l.hair} />;
    case 'pony':
      return (
        <g>
          <path d="M76 30c16 2 20 20 14 40-2 6-8 8-10 2 4-14 2-28-8-34z" fill={l.hair} />
          <circle cx="76" cy="30" r="5" fill={l.hatShade} />
        </g>
      );
    default:
      return null;
  }
}

function Fringe({ l }: { l: Look }) {
  switch (l.hairStyle) {
    case 'bun':
    case 'long':
      return <path d="M21 44c2-20 18-28 30-28s28 8 29 26c-10-8-20-10-28-6-10-6-22-4-31 8z" fill={l.hair} />;
    case 'short':
    case 'pony':
      return <path d="M22 44c0-18 14-26 28-26s28 8 28 24c-8-6-14-6-22-4-8-4-24-2-34 6z" fill={l.hair} />;
    case 'curly':
      return <path d="M22 42c4-16 16-22 28-22s24 6 28 22c-8-6-18-8-28-6-10-2-20 0-28 6z" fill={l.hair} />;
    case 'fluffy':
      return <path d="M22 46c0-6 2-10 6-14l8 6 6-6 8 6 8-6 6 6 8-6c4 4 6 8 6 14-10-6-22-6-28-4-8-2-18-2-28 4z" fill={l.hair} />;
  }
}

function Hat({ l }: { l: Look }) {
  switch (l.hatStyle) {
    case 'beret':
      return (
        <g>
          <ellipse cx="46" cy="22" rx="30" ry="11" transform="rotate(-8 46 22)" fill={l.hat} />
          <ellipse cx="44" cy="20" rx="24" ry="6" transform="rotate(-8 44 20)" fill="#FFE08A" opacity="0.6" />
          <circle cx="44" cy="11" r="3.5" fill={l.hatShade} />
          <path d="M28 25q18 6 36-2" stroke={l.hatShade} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M20 34c0-16 14-24 30-24s30 8 30 24z" fill={l.hat} />
          <path d="M18 34h48c10 0 18 2 22 6-8 2-50 2-70 0z" fill={l.hatShade} />
          <path d="M30 18c6-4 14-6 22-5" stroke="#fff" strokeWidth="3" opacity="0.5" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="11" r="3" fill={l.hatShade} />
        </g>
      );
    case 'headband':
      return <path d="M20 36q30-14 60 0" stroke={l.hat} strokeWidth="7" fill="none" strokeLinecap="round" />;
    case 'beanie':
      return (
        <g>
          <path d="M20 34c0-18 14-28 30-28s30 10 30 28z" fill={l.hat} />
          <rect x="18" y="28" width="64" height="10" rx="5" fill={l.hatShade} />
          <circle cx="50" cy="6" r="6" fill="#FFF4E6" />
          <path d="M32 14c4-3 9-5 14-5" stroke="#fff" strokeWidth="3" opacity="0.5" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'bow':
      return (
        <g transform="translate(66 20) rotate(18)">
          <path d="M0 0l-12-8v16zM0 0l12-8v16z" fill={l.hat} />
          <circle r="4" fill={l.hatShade} />
        </g>
      );
    case 'crown':
      return (
        <g>
          <path d="M32 24l4-14 7 8 7-12 7 12 7-8 4 14z" fill="#FFC83D" stroke="#B8860B" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="50" cy="18" r="2.4" fill="#F25F7A" />
        </g>
      );
    default:
      return null;
  }
}

function Eyes({ l, animated }: { l: Look; animated: boolean }) {
  const cls = animated ? 'blink' : undefined;
  if (l.expression === 'smile')
    return (
      <g className={cls}>
        <ellipse cx="39" cy="49" rx="3.4" ry="4.4" fill="#2D2A26" />
        <ellipse cx="61" cy="49" rx="3.4" ry="4.4" fill="#2D2A26" />
        <circle cx="40.2" cy="47.6" r="1.2" fill="#fff" />
        <circle cx="62.2" cy="47.6" r="1.2" fill="#fff" />
      </g>
    );
  if (l.expression === 'wink')
    return (
      <g fill="none" stroke="#2D2A26" strokeWidth="3" strokeLinecap="round">
        <path d="M34 50q5-6 10 0" />
        <path d="M56 49h10" />
      </g>
    );
  if (l.expression === 'sleepy')
    return (
      <g fill="none" stroke="#2D2A26" strokeWidth="3" strokeLinecap="round">
        <path d="M34 49q5 4 10 0" />
        <path d="M56 49q5 4 10 0" />
      </g>
    );
  return (
    <g fill="none" stroke="#2D2A26" strokeWidth="3" strokeLinecap="round" className={cls}>
      <path d="M34 50q5-6 10 0" />
      <path d="M56 50q5-6 10 0" />
    </g>
  );
}

function Accessory({ l }: { l: Look }) {
  switch (l.accessory) {
    case 'glasses':
      return (
        <g fill="none" stroke="#2D2A26" strokeWidth="2.2">
          <rect x="30" y="43" width="16" height="12" rx="3" fill="#fff" fillOpacity="0.25" />
          <rect x="54" y="43" width="16" height="12" rx="3" fill="#fff" fillOpacity="0.25" />
          <path d="M46 48h8M30 47l-8-2M70 47l8-2" />
        </g>
      );
    case 'roundGlasses':
      return (
        <g fill="none" stroke="#B8860B" strokeWidth="2.2">
          <circle cx="39" cy="49" r="8" fill="#fff" fillOpacity="0.2" />
          <circle cx="61" cy="49" r="8" fill="#fff" fillOpacity="0.2" />
          <path d="M47 48q3-2 6 0M31 47l-9-2M69 47l9-2" />
        </g>
      );
    case 'freckles':
      return (
        <g fill={l.skinShade} opacity="0.9">
          {[
            [28, 56],
            [32, 54],
            [30, 60],
            [72, 56],
            [68, 54],
            [70, 60],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.3" />
          ))}
        </g>
      );
    case 'earrings':
      return (
        <g fill="#FFC83D" stroke="#B8860B" strokeWidth="1">
          <circle cx="20" cy="59" r="3" />
          <circle cx="80" cy="59" r="3" />
        </g>
      );
    case 'headphones':
      return (
        <g>
          <path d="M18 50c0-26 14-38 32-38s32 12 32 38" fill="none" stroke="#3D3550" strokeWidth="5" strokeLinecap="round" />
          <rect x="11" y="42" width="12" height="20" rx="6" fill={l.hat} />
          <rect x="77" y="42" width="12" height="20" rx="6" fill={l.hat} />
        </g>
      );
    default:
      return null;
  }
}

function Head({ l, animated = false }: { l: Look; animated?: boolean }) {
  return (
    <g>
      <BackHair l={l} />
      {/* ears */}
      <ellipse cx="21" cy="50" rx="5" ry="7" fill={l.skinShade} />
      <ellipse cx="79" cy="50" rx="5" ry="7" fill={l.skinShade} />
      {/* face */}
      <ellipse cx="50" cy="48" rx="29" ry="27" fill={l.skin} />
      <Fringe l={l} />
      <Hat l={l} />
      <Eyes l={l} animated={animated} />
      <ellipse cx="32" cy="59" rx="6" ry="3.5" fill="#FF9AA2" opacity="0.75" />
      <ellipse cx="68" cy="59" rx="6" ry="3.5" fill="#FF9AA2" opacity="0.75" />
      {l.expression === 'sleepy' ? (
        <ellipse cx="50" cy="62" rx="3" ry="2.4" fill="#C0504D" />
      ) : (
        <>
          <path d="M43 60q7 8 14 0z" fill="#C0504D" />
          <path d="M45 62q5 3 10 0" fill="#FF8C8C" />
        </>
      )}
      <Accessory l={l} />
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

export function CharacterShapes({ id, style, mode = 'still' }: { id: CharacterId; style?: AvatarStyle | null; mode?: 'still' | 'idle' | 'working' }) {
  const l = style ? lookOf(style) : LOOKS[id];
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

export function Barista({ id, look, ...rest }: SVGProps<SVGSVGElement> & { id: CharacterId; look?: AvatarStyle | null }) {
  return (
    <svg viewBox="0 0 100 150" aria-hidden="true" {...rest}>
      <CharacterShapes id={id} style={look} />
    </svg>
  );
}

/** Head-and-shoulders avatar in a circle. */
export function Avatar({ id, look, size = 48, ring = true }: { id: CharacterId; look?: AvatarStyle | null; size?: number; ring?: boolean }) {
  const l = look ? lookOf(look) : LOOKS[id];
  return (
    <span
      className={`inline-flex shrink-0 items-end justify-center overflow-hidden rounded-full bg-gradient-to-b from-[#FFF4E6] to-[#FFE3B8] ${ring ? 'ring-4 ring-surface shadow-soft' : ''}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="8 -2 84 84" width={size} height={size} aria-hidden="true">
        <g>
          <path d="M22 100c0-14 12-24 28-24s28 10 28 24z" fill={l.shirt} />
          <path d="M36 84l14 10 14-10v16H36z" fill={l.apron} />
          <Head l={l} />
        </g>
      </svg>
    </span>
  );
}
