// The café: a layered 2.5D composition. Each equipped item is drawn in its 100×100
// art box and placed at a predefined slot. No game engine required.
import { useId, useState } from 'react';
import { getItem } from '../domain/catalog';
import type { DayPhase } from '../lib/dayPhase';
import type { AvatarStyle, CharacterId, Equipped, PetStyle, ShopCategory } from '../domain/types';
import { CharacterShapes } from './Barista';
import { SleepingCatShapes } from './Cat';
import { FloorFill, OBJECT_ART, WallFill } from './items';

const W = 360;
const H = 260;
const WALL_H = 172;

/** Slot transforms (translate x y, scale s, optional mirror). */
interface Place {
  x: number;
  y: number;
  s: number;
  sy?: number;
}

const DEFAULT_PLACE: Partial<Record<ShopCategory, Place>> = {
  machines: { x: 26, y: 96, s: 0.58 },
  decor: { x: 132, y: 26, s: 0.62 },
  lighting: { x: 166, y: 0, s: 0.62 },
  plants: { x: 296, y: 142, s: 0.72 },
  tables: { x: 196, y: 150, s: 0.92 },
  shelves: { x: 10, y: -44, s: 1.1 },
  sofas: { x: 146, y: 118, s: 0.72 },
  rugs: { x: 148, y: 220, s: 2, sy: 0.36 },
  frames: { x: 322, y: 34, s: 0.36 },
  accessories: { x: 238, y: 94, s: 0.29 },
};

const ITEM_PLACE: Record<string, Place> = {
  'plant-hanging': { x: 296, y: 0, s: 0.66 },
  'light-string': { x: 0, y: 0, s: 3.6, sy: 1.6 },
};

function Placed({ id, place, mirror = false, pop = false }: { id: string; place: Place; mirror?: boolean; pop?: boolean }) {
  const Art = OBJECT_ART[id];
  if (!Art) return null;
  const sx = place.s * (mirror ? -1 : 1);
  const tx = mirror ? place.x + 100 * place.s : place.x;
  return (
    <g transform={`translate(${tx} ${place.y}) scale(${sx} ${place.sy ?? place.s})`}>
      {/* keyed so the "just equipped" animation replays for each new item */}
      <g key={id} className={pop ? 'equip-pop' : undefined}>
        <Art />
        {pop && (
          <g fill="#FFE066">
            {[
              [10, 20],
              [86, 14],
              [92, 70],
              [6, 74],
            ].map(([x, y], i) => (
              <path key={i} d={`M${x} ${y - 8}l2.4 5.6L${x + 8} ${y}l-5.6 2.4L${x} ${y + 8}l-2.4-5.6L${x - 8} ${y}l5.6-2.4z`} className="burst-star" style={{ animationDelay: `${0.15 + i * 0.08}s` }} />
            ))}
          </g>
        )}
      </g>
    </g>
  );
}

const SKY: Record<DayPhase, { top: string; bottom: string; hill: string; sun: string; sunX: number; sunY: number }> = {
  morning: { top: '#A9D8FF', bottom: '#E4F4FF', hill: '#C9EBCB', sun: '#FFE9A8', sunX: 252, sunY: 66 },
  afternoon: { top: '#9FD3FF', bottom: '#CFEBFF', hill: '#C9EBCB', sun: '#FFF1C2', sunX: 292, sunY: 52 },
  evening: { top: '#FF9F7A', bottom: '#FFD9A0', hill: '#B7B98F', sun: '#FF7A4F', sunX: 296, sunY: 90 },
  night: { top: '#17214D', bottom: '#33427E', hill: '#2C4A40', sun: '#FFF4D6', sunX: 288, sunY: 50 },
};

function Window({ phase }: { phase: DayPhase }) {
  const gid = useId().replace(/:/g, '');
  const sky = SKY[phase];
  const night = phase === 'night';
  return (
    <g>
      <defs>
        <linearGradient id={`${gid}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky.top} />
          <stop offset="1" stopColor={sky.bottom} />
        </linearGradient>
        <clipPath id={`${gid}clip`}>
          <rect x="232" y="28" width="80" height="94" rx="40" />
        </clipPath>
      </defs>
      <rect x="226" y="22" width="92" height="104" rx="44" fill="#9A6A42" />
      <g clipPath={`url(#${gid}clip)`}>
        <rect x="232" y="28" width="80" height="94" fill={`url(#${gid}sky)`} />
        {night ? (
          <g>
            {[
              [246, 44],
              [262, 62],
              [300, 74],
              [244, 78],
              [272, 40],
            ].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={i % 2 ? 1.2 : 1.6} fill="#FFF4D6" className={i % 2 ? 'twinkle' : 'twinkle-b'} />
            ))}
            <circle cx={sky.sunX} cy={sky.sunY} r="9" fill={sky.sun} />
            <circle cx={sky.sunX + 4} cy={sky.sunY - 3} r="8" fill={sky.top} />
          </g>
        ) : (
          <g>
            <circle cx={sky.sunX} cy={sky.sunY} r={phase === 'evening' ? 12 : 9} fill={sky.sun} />
            <g className="float">
              <ellipse cx="256" cy="54" rx="12" ry="5" fill="#fff" opacity={phase === 'evening' ? 0.6 : 0.9} />
            </g>
          </g>
        )}
        <path d="M232 92q20-14 40-4t40-6v40h-80z" fill={sky.hill} />
      </g>
      <path d="M272 28v94M232 76h80" stroke="#9A6A42" strokeWidth="4" />
      <rect x="224" y="122" width="96" height="8" rx="4" fill="#B57F4E" />
      {/* awning */}
      <g>
        {Array.from({ length: 6 }).map((_, i) => (
          <path key={i} d={`M${220 + i * 17.3} 14h17.3v10c0 5-4 8-8.6 8s-8.7-3-8.7-8z`} fill={i % 2 ? '#fff' : '#7A5AF8'} />
        ))}
        <rect x="218" y="8" width="108" height="8" rx="4" fill="#6244E0" />
      </g>
    </g>
  );
}

function Counter() {
  return (
    <g>
      {/* counter */}
      <rect x="0" y="150" width="142" height="12" rx="4" fill="#C98F58" />
      <rect x="0" y="148" width="142" height="8" rx="4" fill="#E2B07A" />
      <rect x="4" y="160" width="134" height="58" fill="#9A6A42" />
      {[10, 54, 98].map((x) => (
        <rect key={x} x={x} y={168} width="36" height="40" rx="4" fill="#8A5A36" />
      ))}
      {[28, 72, 116].map((x) => (
        <circle key={x} cx={x} cy={188} r="2.5" fill="#FFC83D" />
      ))}
      {/* a fresh cup on the counter */}
      <g transform="translate(60 132)">
        <g fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity="0.9">
          <path d="M5 2c-2-2 2-3 0-6" className="steam" />
          <path d="M10 2c-2-2 2-3 0-6" className="steam steam-b" />
        </g>
        <path d="M0 6h15v6c0 4-3 6-7.5 6S0 16 0 12z" fill="#fff" />
        <path d="M15 8c4 0 4 5 0 5" stroke="#fff" strokeWidth="1.8" fill="none" />
        <ellipse cx="7.5" cy="6" rx="7.5" ry="2" fill="#8A5A3B" />
      </g>
      {/* pastry dome */}
      <g transform="translate(92 122)">
        <path d="M2 26c0-16 10-24 20-24s20 8 20 24z" fill="#E8F3FF" opacity="0.7" />
        <path d="M8 24c4-8 24-8 28 0z" fill="#E8A74F" />
        <rect x="0" y="24" width="44" height="4" rx="2" fill="#B57F4E" />
        <circle cx="22" cy="2" r="2.5" fill="#B57F4E" />
      </g>
    </g>
  );
}

export interface CafeSceneProps {
  equipped: Equipped;
  characterId: CharacterId;
  /** Custom barista look (null = the preset character). */
  look?: AvatarStyle | null;
  pet?: PetStyle;
  /** Café evolution stage 1–5: adds decorations, never removes items. */
  stage?: number;
  /** Override one item (shop preview). */
  preview?: string | null;
  className?: string;
  showCharacter?: boolean;
  title?: string;
  /** Local time of day for lighting. Defaults to afternoon (neutral light). */
  phase?: DayPhase;
  /** 'working' while a focus session runs; 'idle' sips coffee; 'still' = no animation. */
  activity?: 'still' | 'idle' | 'working';
}

const OVERLAY: Record<DayPhase, { color: string; opacity: number }> = {
  morning: { color: '#FFE2A0', opacity: 0.08 },
  afternoon: { color: '#FFC83D', opacity: 0.04 },
  evening: { color: '#FF7F45', opacity: 0.13 },
  night: { color: '#121A45', opacity: 0.44 },
};

/** Decorations earned by café evolution stages (purely visual). */
function StageExtras({ stage, lively }: { stage: number; lively: boolean }) {
  return (
    <g>
      {stage >= 2 && (
        <g>
          <path d="M0 6q55 16 110 2t110 2" stroke="#9A6A42" strokeWidth="1.4" fill="none" />
          {Array.from({ length: 11 }).map((_, i) => {
            const x = 6 + i * 20;
            const y = 8 + Math.sin((i / 10) * Math.PI) * 6;
            return <path key={i} d={`M${x} ${y}h12l-6 10z`} fill={['#FFC83D', '#1A8CFF', '#F25F7A', '#8ED081'][i % 4]} />;
          })}
        </g>
      )}
      {stage >= 3 && (
        <g transform="translate(6 132)">
          {[0, 12].map((x, i) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="M1 8h10l-1.5 8h-7z" fill={i ? '#7A5AF8' : '#1A8CFF'} />
              <path d="M0 8c0-5 3-8 6-8s6 3 6 8z" fill={i ? '#FFB3C4' : '#FFF4E6'} />
              <circle cx="6" cy="1" r="1.6" fill="#F25F5C" />
            </g>
          ))}
        </g>
      )}
      {stage >= 4 && (
        <g>
          <rect x="0" y="147" width="142" height="2.5" rx="1.2" fill="#E8B92E" />
          <rect x="0" y={WALL_H - 5} width={W} height="2" fill="#E8B92E" opacity="0.9" />
        </g>
      )}
      {stage >= 5 && (
        <g>
          <path d="M0 30q60 18 120 0t120 0t120 0" stroke="#6F4E37" strokeWidth="1" fill="none" opacity="0.6" />
          {Array.from({ length: 18 }).map((_, i) => {
            const x = 10 + i * 20;
            const t = ((x % 120) / 120) * Math.PI;
            const y = 30 + Math.sin(t) * 9;
            return <circle key={i} cx={x} cy={y + 3} r="2.4" fill={['#FFE066', '#FFB3C4', '#8ED0FF'][i % 3]} className={lively ? (i % 2 ? 'twinkle' : 'twinkle-b') : undefined} />;
          })}
        </g>
      )}
    </g>
  );
}

export function CafeScene({ equipped, characterId, look, pet, stage = 1, preview, className = '', showCharacter = true, title, phase = 'afternoon', activity = 'idle' }: CafeSceneProps) {
  const gid = useId().replace(/:/g, '');
  const eq: Partial<Record<ShopCategory, string>> = { ...equipped };
  if (preview) {
    const item = getItem(preview);
    if (item) eq[item.category] = preview;
  }
  const place = (id: string, cat: ShopCategory) => ITEM_PLACE[id] ?? DEFAULT_PLACE[cat]!;
  const lively = activity !== 'still';

  // Remember what was equipped so a newly equipped item can play its entrance animation.
  const key = Object.values(eq).join('|');
  const slot = (cat: ShopCategory, mirror = false, at?: Place) => {
    const id = eq[cat];
    return id ? <Placed id={id} place={at ?? place(id, cat)} mirror={mirror} pop={pop(id)} /> : null;
  };
  const [seen, setSeen] = useState({ key, eq, popped: [] as string[] });
  if (seen.key !== key) {
    const popped = Object.values(eq).filter((id) => !Object.values(seen.eq).includes(id));
    setSeen({ key, eq, popped });
  }
  const pop = (id: string) => lively && seen.popped.includes(id);
  const light = OVERLAY[phase];
  const night = phase === 'night';
  const evening = phase === 'evening';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={title}>
      <WallFill id={eq.walls!} x={0} y={0} w={W} h={WALL_H} />
      <FloorFill id={eq.floors!} x={0} y={WALL_H} w={W} h={H - WALL_H} />
      <rect x="0" y={WALL_H - 4} width={W} height="6" fill="#B57F4E" />
      <Window phase={phase} />
      {/* daylight falling through the window */}
      {!night && (
        <g>
          <path d={phase === 'morning' ? 'M236 122h72l-30 128H160z' : 'M236 122h72l70 128H290z'} fill={evening ? '#FFB37A' : '#FFFFFF'} opacity={evening ? 0.12 : 0.1} />
          {lively &&
            [
              [262, 160, 0],
              [284, 190, 2.1],
              [250, 210, 4.2],
              [300, 150, 5.4],
            ].map(([x, y, d], i) => <circle key={i} cx={x} cy={y} r="1.3" fill="#fff" className="mote" style={{ animationDelay: `${d}s` }} />)}
        </g>
      )}
      <StageExtras stage={stage} lively={lively} />
      {slot('decor')}
      {slot('frames')}
      {slot('shelves')}
      <Counter />
      {slot('machines')}
      {slot('accessories')}
      {eq.rugs ? (
        slot('rugs')
      ) : (
        <g>
          <ellipse cx="248" cy="238" rx="96" ry="16" fill="#FFC83D" opacity="0.35" />
          <ellipse cx="248" cy="238" rx="80" ry="11" fill="#FFF4E6" opacity="0.4" />
        </g>
      )}
      {slot('sofas')}
      {slot('plants')}
      {slot('chairs', false, { x: 160, y: 168, s: 0.68 })}
      {slot('chairs', true, { x: 290, y: 168, s: 0.68 })}
      {slot('tables')}
      {showCharacter && (
        <g transform="translate(98 112) scale(0.8)" className={lively ? 'bob' : undefined}>
          <CharacterShapes id={characterId} style={look} mode={activity} />
        </g>
      )}
      <g transform="translate(8 212) scale(0.62)">
        <SleepingCatShapes lively={lively} pet={pet} />
        {lively && (
          <g fill="#6F4E37" fontFamily="Fredoka, sans-serif" fontWeight="700" className="zzz cat-sleep" opacity="0.8">
            <text x="58" y="20" fontSize="14">z</text>
            <text x="68" y="10" fontSize="10">z</text>
          </g>
        )}
      </g>
      {slot('lighting')}
      {/* time-of-day light */}
      <rect x="0" y="0" width={W} height={H} fill={light.color} opacity={light.opacity} style={night ? { mixBlendMode: 'multiply' } : undefined} />
      {(night || evening) && (
        <g style={{ mixBlendMode: 'screen' }}>
          <defs>
            <radialGradient id={`${gid}glow`}>
              <stop offset="0" stopColor="#FFD58A" stopOpacity="0.85" />
              <stop offset="1" stopColor="#FFD58A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="197" cy="70" rx={night ? 110 : 80} ry={night ? 95 : 70} fill={`url(#${gid}glow)`} opacity={night ? 0.55 : 0.3} className={lively ? 'glow-soft' : undefined} />
          <ellipse cx="80" cy="150" rx="80" ry="60" fill={`url(#${gid}glow)`} opacity={night ? 0.35 : 0.18} />
          {eq.lighting === 'light-string' && <rect x="0" y="0" width={W} height="60" fill={`url(#${gid}glow)`} opacity="0.35" />}
        </g>
      )}
    </svg>
  );
}
