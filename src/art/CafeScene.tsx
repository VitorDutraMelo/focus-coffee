// The café: a layered 2.5D composition. Each equipped item is drawn in its 100×100
// art box and placed at a predefined slot. No game engine required.
import { useId, useState } from 'react';
import { getItem } from '../domain/catalog';
import type { DayPhase } from '../lib/dayPhase';
import type { CharacterId, ShopCategory } from '../domain/types';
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
      {/* shelf with jars */}
      <rect x="10" y="44" width="110" height="6" rx="3" fill="#9A6A42" />
      {[18, 38, 58].map((x, i) => (
        <g key={x}>
          <rect x={x} y={26} width="14" height="18" rx="4" fill="#E8F3FF" opacity="0.85" />
          <rect x={x} y={34} width="14" height="10" rx="3" fill={['#7A4A2A', '#C98F58', '#5A3A22'][i]} />
          <rect x={x - 1} y={23} width="16" height="5" rx="2" fill="#6F4E37" />
        </g>
      ))}
      <g transform="translate(80 18)">
        <path d="M2 8h20l-2 18H4z" fill="#F4EDE4" />
        <path d="M12 8c-8-14 14-14 4-2" fill="#6DBF67" />
        <path d="M10 8C2 0 0 10 8 10" fill="#8ED081" />
      </g>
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
  equipped: Record<ShopCategory, string>;
  characterId: CharacterId;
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

export function CafeScene({ equipped, characterId, preview, className = '', showCharacter = true, title, phase = 'afternoon', activity = 'idle' }: CafeSceneProps) {
  const gid = useId().replace(/:/g, '');
  const eq = { ...equipped };
  if (preview) {
    const item = getItem(preview);
    if (item) eq[item.category] = preview;
  }
  const place = (id: string, cat: ShopCategory) => ITEM_PLACE[id] ?? DEFAULT_PLACE[cat]!;
  const lively = activity !== 'still';

  // Remember what was equipped so a newly equipped item can play its entrance animation.
  const key = Object.values(eq).join('|');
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
      <WallFill id={eq.walls} x={0} y={0} w={W} h={WALL_H} />
      <FloorFill id={eq.floors} x={0} y={WALL_H} w={W} h={H - WALL_H} />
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
      {eq.decor && <Placed id={eq.decor} place={place(eq.decor, 'decor')} pop={pop(eq.decor)} />}
      <Counter />
      <Placed id={eq.machines} place={place(eq.machines, 'machines')} pop={pop(eq.machines)} />
      {/* rug */}
      <ellipse cx="248" cy="238" rx="96" ry="16" fill="#FFC83D" opacity="0.35" />
      <ellipse cx="248" cy="238" rx="80" ry="11" fill="#FFF4E6" opacity="0.4" />
      {eq.plants && <Placed id={eq.plants} place={place(eq.plants, 'plants')} pop={pop(eq.plants)} />}
      <Placed id={eq.chairs} place={{ x: 160, y: 168, s: 0.68 }} pop={pop(eq.chairs)} />
      <Placed id={eq.chairs} place={{ x: 290, y: 168, s: 0.68 }} mirror pop={pop(eq.chairs)} />
      <Placed id={eq.tables} place={place(eq.tables, 'tables')} pop={pop(eq.tables)} />
      {showCharacter && (
        <g transform="translate(98 112) scale(0.8)" className={lively ? 'bob' : undefined}>
          <CharacterShapes id={characterId} mode={activity} />
        </g>
      )}
      <g transform="translate(8 212) scale(0.62)">
        <SleepingCatShapes lively={lively} />
        {lively && (
          <g fill="#6F4E37" fontFamily="Fredoka, sans-serif" fontWeight="700" className="zzz cat-sleep" opacity="0.8">
            <text x="58" y="20" fontSize="14">z</text>
            <text x="68" y="10" fontSize="10">z</text>
          </g>
        )}
      </g>
      <Placed id={eq.lighting} place={place(eq.lighting, 'lighting')} pop={pop(eq.lighting)} />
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
