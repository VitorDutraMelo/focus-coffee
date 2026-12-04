// The café: a layered 2.5D composition. Each equipped item is drawn in its 100×100
// art box and placed at a predefined slot. No game engine required.
import { getItem } from '../domain/catalog';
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

function Placed({ id, place, mirror = false }: { id: string; place: Place; mirror?: boolean }) {
  const Art = OBJECT_ART[id];
  if (!Art) return null;
  const sx = place.s * (mirror ? -1 : 1);
  const tx = mirror ? place.x + 100 * place.s : place.x;
  return (
    <g transform={`translate(${tx} ${place.y}) scale(${sx} ${place.sy ?? place.s})`}>
      <Art />
    </g>
  );
}

function Window() {
  return (
    <g>
      <rect x="226" y="22" width="92" height="104" rx="44" fill="#9A6A42" />
      <rect x="232" y="28" width="80" height="94" rx="40" fill="#BFE3FF" />
      <path d="M232 92q20-14 40-4t40-6v40h-80z" fill="#C9EBCB" />
      <circle cx="292" cy="52" r="9" fill="#FFF1C2" />
      <ellipse cx="256" cy="54" rx="12" ry="5" fill="#fff" opacity="0.9" />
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
}

export function CafeScene({ equipped, characterId, preview, className = '', showCharacter = true, title }: CafeSceneProps) {
  const eq = { ...equipped };
  if (preview) {
    const item = getItem(preview);
    if (item) eq[item.category] = preview;
  }
  const place = (id: string, cat: ShopCategory) => ITEM_PLACE[id] ?? DEFAULT_PLACE[cat]!;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={title}>
      <WallFill id={eq.walls} x={0} y={0} w={W} h={WALL_H} />
      <FloorFill id={eq.floors} x={0} y={WALL_H} w={W} h={H - WALL_H} />
      <rect x="0" y={WALL_H - 4} width={W} height="6" fill="#B57F4E" />
      <Window />
      {eq.decor && <Placed id={eq.decor} place={place(eq.decor, 'decor')} />}
      <Counter />
      <Placed id={eq.machines} place={place(eq.machines, 'machines')} />
      {/* rug */}
      <ellipse cx="248" cy="238" rx="96" ry="16" fill="#FFC83D" opacity="0.35" />
      <ellipse cx="248" cy="238" rx="80" ry="11" fill="#FFF4E6" opacity="0.4" />
      {eq.plants && <Placed id={eq.plants} place={place(eq.plants, 'plants')} />}
      <Placed id={eq.chairs} place={{ x: 160, y: 168, s: 0.68 }} />
      <Placed id={eq.chairs} place={{ x: 290, y: 168, s: 0.68 }} mirror />
      <Placed id={eq.tables} place={place(eq.tables, 'tables')} />
      {showCharacter && (
        <g transform="translate(98 112) scale(0.8)" className="bob">
          <CharacterShapes id={characterId} />
        </g>
      )}
      <g transform="translate(8 212) scale(0.62)">
        <SleepingCatShapes />
      </g>
      <Placed id={eq.lighting} place={place(eq.lighting, 'lighting')} />
      {/* warm vignette */}
      <rect x="0" y="0" width={W} height={H} fill="#FFC83D" opacity="0.04" />
    </svg>
  );
}
