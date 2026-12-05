// Original artwork for every shop item. Each object is drawn in a 100×100 box
// with the ground line at y≈96 (floor items) or hanging from y=0 (ceiling items).
// Walls and floors are pattern fills rendered for any rectangle.
import { useId, type ReactElement } from 'react';
import { CupMarkShapes } from './Brand';
import { EXTRA_ART, extraFloorPattern, extraWallPattern } from './items2';
import { PAID_ART, paidFloorPattern, paidWallPattern } from './items3';

const SH = <ellipse cx="50" cy="96" rx="34" ry="4" fill="#000" opacity="0.13" />;

/* ---------------------------------- tables --------------------------------- */
function TableOak() {
  return (
    <g>
      {SH}
      <rect x="44" y="40" width="12" height="52" rx="4" fill="#9A6A42" />
      <ellipse cx="50" cy="93" rx="22" ry="5" fill="#8A5A36" />
      <ellipse cx="50" cy="40" rx="44" ry="12" fill="#B57F4E" />
      <ellipse cx="50" cy="36" rx="44" ry="12" fill="#D9A36A" />
      <ellipse cx="42" cy="33" rx="22" ry="4" fill="#F0C08A" opacity="0.6" />
      {/* cup and croissant */}
      <path d="M60 22h14v6c0 5-3 7-7 7s-7-2-7-7z" fill="#fff" />
      <ellipse cx="67" cy="22" rx="7" ry="2" fill="#8A5A3B" />
      <path d="M24 32c4-8 18-8 22 0-6 3-16 3-22 0z" fill="#E8A74F" />
      <path d="M30 29l2 4M36 27v5M42 29l-2 4" stroke="#C47F2C" strokeWidth="1.5" />
    </g>
  );
}
function TableMarble() {
  return (
    <g>
      {SH}
      <path d="M48 42h4l3 46h-10z" fill="#2D2A26" />
      <path d="M34 94c6-6 26-6 32 0z" fill="#2D2A26" />
      <ellipse cx="50" cy="40" rx="40" ry="11" fill="#CFC8C4" />
      <ellipse cx="50" cy="36" rx="40" ry="11" fill="#F7F4F2" />
      <path d="M24 34c10-2 14 4 24 0s16-6 22 0" stroke="#D8CFCB" strokeWidth="1.6" fill="none" />
      <path d="M40 40c6-4 10-1 16-4" stroke="#E2DBD7" strokeWidth="1.2" fill="none" />
      <g transform="translate(54 6) scale(0.24)">
        <CupMarkShapes steam={false} />
      </g>
    </g>
  );
}
function TableBlue() {
  return (
    <g>
      {SH}
      <rect x="12" y="40" width="8" height="54" rx="4" fill="#0F6ED1" />
      <rect x="80" y="40" width="8" height="54" rx="4" fill="#0F6ED1" />
      <rect x="6" y="34" width="88" height="12" rx="6" fill="#0F6ED1" />
      <rect x="6" y="30" width="88" height="12" rx="6" fill="#1A8CFF" />
      <rect x="14" y="32" width="40" height="3" rx="1.5" fill="#fff" opacity="0.4" />
      <path d="M30 16h12v6c0 4-3 6-6 6s-6-2-6-6z" fill="#FFC83D" />
      <path d="M58 18c0-8 10-12 18-6 2 6-2 12-8 12-6 0-10-2-10-6z" fill="#FF9AA2" />
      <circle cx="66" cy="12" r="3" fill="#E04F5F" />
    </g>
  );
}

/* ---------------------------------- chairs --------------------------------- */
function ChairWood() {
  return (
    <g>
      {SH}
      <rect x="28" y="10" width="8" height="84" rx="3" fill="#8A5A36" />
      <rect x="28" y="12" width="44" height="8" rx="4" fill="#B57F4E" />
      <rect x="28" y="28" width="44" height="6" rx="3" fill="#B57F4E" />
      <rect x="66" y="56" width="7" height="38" rx="3" fill="#8A5A36" />
      <rect x="34" y="60" width="7" height="34" rx="3" fill="#9A6A42" />
      <rect x="24" y="52" width="54" height="10" rx="5" fill="#C98F58" />
      <rect x="24" y="50" width="54" height="6" rx="3" fill="#D9A36A" />
    </g>
  );
}
function ChairArmchair() {
  return (
    <g>
      {SH}
      <rect x="20" y="82" width="7" height="12" rx="3" fill="#8A5A36" />
      <rect x="73" y="82" width="7" height="12" rx="3" fill="#8A5A36" />
      <path d="M18 30c0-14 14-20 32-20s32 6 32 20v30H18z" fill="#F5B52A" />
      <path d="M26 28c4-8 14-11 24-11" stroke="#FFE08A" strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="20" y="56" width="60" height="28" rx="10" fill="#FFC83D" />
      <rect x="24" y="56" width="52" height="8" rx="4" fill="#FFD76A" />
      <rect x="6" y="46" width="20" height="40" rx="10" fill="#E8A91E" />
      <rect x="74" y="46" width="20" height="40" rx="10" fill="#E8A91E" />
      <rect x="8" y="46" width="16" height="10" rx="5" fill="#FFD76A" />
      <rect x="76" y="46" width="16" height="10" rx="5" fill="#FFD76A" />
    </g>
  );
}
function ChairVelvet() {
  return (
    <g>
      {SH}
      <path d="M30 70l-6 24M70 70l6 24" stroke="#C9A227" strokeWidth="4" strokeLinecap="round" />
      <path d="M26 20c0-10 10-14 24-14s24 4 24 14v40H26z" fill="#7A5AF8" />
      <path d="M34 16c4-5 10-6 16-6" stroke="#B6A3FF" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M38 22v30M50 20v32M62 22v30" stroke="#6244E0" strokeWidth="2" />
      <rect x="20" y="56" width="60" height="16" rx="8" fill="#6244E0" />
      <rect x="22" y="54" width="56" height="9" rx="4.5" fill="#8F74FF" />
    </g>
  );
}

/* ---------------------------------- plants --------------------------------- */
function Pot({ color = '#E07A52', rim = '#F09A70' }: { color?: string; rim?: string }) {
  return (
    <g>
      <path d="M32 66h36l-5 28H37z" fill={color} />
      <rect x="29" y="62" width="42" height="9" rx="4" fill={rim} />
    </g>
  );
}
function PlantSprout() {
  return (
    <g>
      {SH}
      <g className="sway" style={{ transformOrigin: '50px 64px' }}>
        <path d="M50 64V40" stroke="#3E8E41" strokeWidth="3" />
        <path d="M50 46c-18 2-24-12-20-20 12 0 20 8 20 20z" fill="#8ED081" />
        <path d="M50 40c16-2 22-16 16-24-12 2-18 10-16 24z" fill="#6DBF67" />
        <path d="M50 56c-10 0-16-6-16-12 8-2 14 4 16 12z" fill="#6DBF67" />
      </g>
      <Pot color="#F4EDE4" rim="#FFFFFF" />
      <path d="M40 78h20" stroke="#8ED081" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
function PlantHanging() {
  return (
    <g>
      <path d="M50 0v20M50 20l-16 22M50 20l16 22" stroke="#9A6A42" strokeWidth="2" />
      <path d="M32 42h36l-4 16H36z" fill="#F4EDE4" />
      <rect x="30" y="40" width="40" height="6" rx="3" fill="#fff" />
      <g className="sway" style={{ transformOrigin: '50px 46px' }}>
        {[22, 32, 44, 56, 68, 78].map((x, i) => (
          <g key={x}>
            <path d={`M${x + (x < 50 ? 10 : -10)} 46q${x < 50 ? -8 : 8} ${20 + i * 3} 0 ${34 + (i % 3) * 8}`} stroke="#3E8E41" strokeWidth="2" fill="none" />
            {[0, 1, 2].map((k) => (
              <ellipse key={k} cx={x + (k % 2 ? 4 : -4)} cy={56 + k * 11 + (i % 3) * 4} rx="6" ry="4" fill={k % 2 ? '#8ED081' : '#6DBF67'} />
            ))}
          </g>
        ))}
        <ellipse cx="40" cy="40" rx="10" ry="6" fill="#6DBF67" />
        <ellipse cx="60" cy="38" rx="10" ry="6" fill="#8ED081" />
      </g>
    </g>
  );
}
function PlantMonstera() {
  return (
    <g>
      {SH}
      <g className="sway" style={{ transformOrigin: '50px 66px' }}>
        <path d="M50 66L34 20M50 66l18-50M50 66l-28-24M50 66l30-20M50 66V8" stroke="#3E8E41" strokeWidth="2.5" />
        {[
          [30, 18, -30],
          [68, 14, 25],
          [18, 40, -60],
          [82, 44, 60],
          [50, 8, 0],
        ].map(([x, y, r]) => (
          <g key={`${x}-${y}`} transform={`rotate(${r} ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx="14" ry="11" fill="#4FA85A" />
            <path d={`M${x} ${y - 10}v20M${x - 10} ${y - 3}h7M${x + 3} ${y + 3}h8`} stroke="#3E8E41" strokeWidth="1.6" />
            <ellipse cx={x - 4} cy={y - 4} rx="5" ry="3" fill="#8ED081" opacity="0.6" />
          </g>
        ))}
      </g>
      <Pot color="#6F4E37" rim="#8A6448" />
    </g>
  );
}
function PlantCactus() {
  return (
    <g>
      {SH}
      {[
        [24, 54, 10, '#F7B2B7'],
        [50, 40, 14, '#FFC83D'],
        [76, 56, 10, '#A6D6FF'],
      ].map(([x, top, w, pot]) => (
        <g key={x as number}>
          <rect x={(x as number) - (w as number) / 2} y={top as number} width={w as number} height={80 - (top as number)} rx={(w as number) / 2} fill="#6DBF67" />
          <path d={`M${x} ${(top as number) + 4}v${70 - (top as number)}`} stroke="#4FA85A" strokeWidth="1.5" />
          <circle cx={x as number} cy={(top as number) + 1} r="3" fill="#FF8FA3" />
          <path d={`M${(x as number) - 11} 78h22l-3 16h-16z`} fill={pot as string} />
          <rect x={(x as number) - 12} y="76" width="24" height="5" rx="2.5" fill={pot as string} opacity="0.85" />
        </g>
      ))}
      <path d="M50 58h-12v-10" stroke="#6DBF67" strokeWidth="7" strokeLinecap="round" fill="none" />
    </g>
  );
}

/* --------------------------------- lighting -------------------------------- */
function LightBulb() {
  return (
    <g>
      <path d="M50 0v40" stroke="#2D2A26" strokeWidth="2" />
      <rect x="45" y="38" width="10" height="8" rx="2" fill="#6F4E37" />
      <circle cx="50" cy="56" r="20" fill="#FFE9A8" opacity="0.35" className="glow" />
      <circle cx="50" cy="54" r="10" fill="#FFF1C2" />
      <path d="M46 52q4 6 8 0" stroke="#E8A91E" strokeWidth="1.5" fill="none" />
    </g>
  );
}
function LightCoffee() {
  return (
    <g>
      <path d="M50 0v30" stroke="#2D2A26" strokeWidth="2" />
      <path d="M26 56c0-16 10-26 24-26s24 10 24 26z" fill="#6F4E37" />
      <path d="M32 50c2-10 8-16 16-16" stroke="#9A7258" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="44" y="26" width="12" height="8" rx="3" fill="#4A3426" />
      <ellipse cx="50" cy="58" rx="24" ry="4" fill="#4A3426" />
      <path d="M30 60L14 100h72L70 60z" fill="#FFE9A8" opacity="0.28" className="glow" />
      <circle cx="50" cy="60" r="6" fill="#FFF1C2" />
    </g>
  );
}
function LightString() {
  const xs = [6, 20, 34, 48, 62, 76, 90];
  const colors = ['#FFC83D', '#FF9AA2', '#8ED081', '#A6D6FF', '#FFC83D', '#C7B8FF', '#FF9AA2'];
  return (
    <g>
      <path d="M0 6Q25 30 50 14T100 8" stroke="#3D3550" strokeWidth="1.5" fill="none" />
      {xs.map((x, i) => {
        const y = x < 50 ? 6 + Math.sin((x / 50) * Math.PI) * 14 + 6 : 14 + Math.sin(((x - 50) / 50) * Math.PI) * -2 + 4;
        return (
          <g key={x} className={i % 2 ? 'twinkle' : 'twinkle-b'}>
            <circle cx={x} cy={y + 6} r="6" fill={colors[i]} opacity="0.35" />
            <ellipse cx={x} cy={y + 5} rx="3" ry="4" fill={colors[i]} />
          </g>
        );
      })}
    </g>
  );
}

/* --------------------------------- machines -------------------------------- */
function MachineDrip() {
  return (
    <g>
      {SH}
      <rect x="22" y="14" width="56" height="18" rx="6" fill="#3D3550" />
      <rect x="22" y="14" width="56" height="80" rx="8" fill="#4B4262" />
      <rect x="22" y="14" width="56" height="16" rx="6" fill="#5B5176" />
      <rect x="30" y="40" width="40" height="40" rx="4" fill="#2D2A26" />
      <path d="M36 54h28l-3 20H39z" fill="#E8F3FF" opacity="0.7" />
      <path d="M38 64h24l-1 9H39z" fill="#6F4E37" />
      <rect x="20" y="86" width="60" height="8" rx="3" fill="#3D3550" />
      <circle cx="68" cy="22" r="3" fill="#8ED081" />
    </g>
  );
}
function MachineEspresso() {
  return (
    <g>
      {SH}
      <rect x="10" y="20" width="80" height="74" rx="10" fill="#D8DDE6" />
      <rect x="10" y="20" width="80" height="20" rx="10" fill="#EEF1F6" />
      <rect x="14" y="44" width="72" height="8" fill="#1A8CFF" />
      <circle cx="30" cy="31" r="6" fill="#fff" stroke="#9AA3B2" strokeWidth="2" />
      <path d="M30 31l3-3" stroke="#2D2A26" strokeWidth="1.5" />
      <rect x="54" y="26" width="26" height="10" rx="3" fill="#2D2A26" />
      <text x="67" y="34" fontSize="7" textAnchor="middle" fill="#8ED081" fontFamily="monospace">25:00</text>
      <rect x="36" y="56" width="28" height="8" rx="3" fill="#6B7385" />
      <rect x="46" y="64" width="8" height="6" fill="#6B7385" />
      <path d="M41 74h18v8c0 4-4 6-9 6s-9-2-9-6z" fill="#fff" />
      <rect x="14" y="88" width="72" height="6" rx="3" fill="#9AA3B2" />
      <path d="M16 22c10-2 20-2 30 0" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}
function MachineCopper() {
  return (
    <g>
      {SH}
      <rect x="22" y="80" width="56" height="14" rx="4" fill="#6F4E37" />
      <path d="M30 80V40c0-18 40-18 40 0v40z" fill="#D9874A" />
      <path d="M36 76V42c0-10 10-14 14-14" stroke="#F4B07A" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="50" cy="26" rx="14" ry="5" fill="#B86A34" />
      <path d="M44 20c0-8 12-8 12 0" fill="#C9A227" />
      <circle cx="50" cy="12" r="5" fill="#C9A227" />
      <circle cx="50" cy="52" r="8" fill="#F7E6C8" stroke="#B86A34" strokeWidth="2" />
      <path d="M50 52l3-4" stroke="#2D2A26" strokeWidth="1.5" />
      <path d="M70 60h10v6h-6" stroke="#B86A34" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M72 70h12v6c0 4-3 6-6 6s-6-2-6-6z" fill="#fff" />
    </g>
  );
}

/* ---------------------------------- decor ---------------------------------- */
function DecorChalkboard() {
  return (
    <g>
      <rect x="10" y="8" width="80" height="84" rx="6" fill="#B57F4E" />
      <rect x="16" y="14" width="68" height="72" rx="3" fill="#33403A" />
      <g stroke="#F7F4F2" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.92">
        <path d="M36 50h22v8c0 7-5 10-11 10s-11-3-11-10z" />
        <path d="M58 52c6 0 6 8 0 8" />
        <path d="M42 44c-3-4 3-6 0-10M50 44c-3-4 3-6 0-10" />
        <path d="M26 24h18M26 30h12M58 24h16" />
        <path d="M28 76h44" strokeDasharray="4 4" />
      </g>
    </g>
  );
}
function DecorBookshelf() {
  const books = ['#1A8CFF', '#FFC83D', '#7A5AF8', '#FF9AA2', '#8ED081', '#6F4E37'];
  return (
    <g>
      <rect x="8" y="10" width="84" height="84" rx="4" fill="#8A5A36" />
      <rect x="14" y="16" width="72" height="34" fill="#5E3C24" />
      <rect x="14" y="56" width="72" height="32" fill="#5E3C24" />
      {books.map((c, i) => (
        <rect key={c} x={18 + i * 9} y={i % 2 ? 24 : 20} width="7" height={i % 2 ? 26 : 30} rx="1.5" fill={c} />
      ))}
      <rect x="74" y="28" width="7" height="22" rx="1.5" fill="#FFC83D" transform="rotate(14 77 39)" />
      <g transform="translate(20 58) scale(0.24)">
        <CupMarkShapes steam={false} />
      </g>
      <path d="M56 88c0-10 4-18 12-20 2 8-2 16-12 20z" fill="#6DBF67" />
      <path d="M64 88c0-12 8-18 16-16-2 8-6 14-16 16z" fill="#8ED081" />
      <rect x="54" y="80" width="18" height="8" rx="2" fill="#E07A52" />
    </g>
  );
}
function DecorPainting() {
  return (
    <g>
      <rect x="12" y="14" width="76" height="62" rx="4" fill="#FFC83D" />
      <rect x="18" y="20" width="64" height="50" fill="#FFF4E6" />
      <circle cx="68" cy="32" r="7" fill="#FF9AA2" />
      <path d="M18 70l20-24 14 14 10-8 20 18z" fill="#8ED081" />
      <ellipse cx="42" cy="44" rx="10" ry="14" transform="rotate(30 42 44)" fill="#7A4A2A" />
      <path d="M36 54c4-6 3-14 12-20" stroke="#4A2C18" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M42 14l8-10 8 10" stroke="#6F4E37" strokeWidth="1.5" fill="none" />
    </g>
  );
}
function DecorNeon() {
  return (
    <g>
      <rect x="8" y="14" width="84" height="70" rx="12" fill="#2D2A40" />
      <g className="neon" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M30 40h30v14c0 10-7 16-15 16s-15-6-15-16z" stroke="#FF6FB5" strokeWidth="3.5" />
        <path d="M60 44c10 0 10 14 0 14" stroke="#FF6FB5" strokeWidth="3.5" />
        <path d="M38 34c-4-5 4-8 0-14M48 34c-4-5 4-8 0-14" stroke="#5CE1FF" strokeWidth="3" />
        <path d="M70 24l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" stroke="#FFE066" strokeWidth="2" />
      </g>
    </g>
  );
}

type Draw = () => ReactElement;

export const OBJECT_ART: Record<string, Draw> = {
  'table-oak': TableOak,
  'table-marble': TableMarble,
  'table-blue': TableBlue,
  'chair-wood': ChairWood,
  'chair-armchair': ChairArmchair,
  'chair-velvet': ChairVelvet,
  'plant-sprout': PlantSprout,
  'plant-hanging': PlantHanging,
  'plant-monstera': PlantMonstera,
  'plant-cactus': PlantCactus,
  'light-bulb': LightBulb,
  'light-coffee': LightCoffee,
  'light-string': LightString,
  'machine-drip': MachineDrip,
  'machine-espresso': MachineEspresso,
  'machine-copper': MachineCopper,
  'decor-chalkboard': DecorChalkboard,
  'decor-bookshelf': DecorBookshelf,
  'decor-painting': DecorPainting,
  'decor-neon': DecorNeon,
  ...EXTRA_ART,
  ...PAID_ART,
};

/* ------------------------------ walls & floors ----------------------------- */
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function WallFill({ id, x, y, w, h }: Rect & { id: string }) {
  const uid = useId().replace(/:/g, '');
  const p = `${uid}wall`;
  const patterns: Record<string, ReactElement> = {
    'wall-cream': (
      <pattern id={p} width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="#FFEFD8" />
        <circle cx="6" cy="6" r="1.6" fill="#F6DDBA" />
        <circle cx="18" cy="18" r="1.6" fill="#F6DDBA" />
      </pattern>
    ),
    'wall-mint': (
      <pattern id={p} width="28" height="10" patternUnits="userSpaceOnUse">
        <rect width="28" height="10" fill="#E4F6E4" />
        <rect width="12" height="10" fill="#CDEDCF" />
      </pattern>
    ),
    'wall-brick': (
      <pattern id={p} width="40" height="20" patternUnits="userSpaceOnUse">
        <rect width="40" height="20" fill="#F7D6C9" />
        <rect x="1" y="1" width="18" height="8" rx="2" fill="#EDB4A0" />
        <rect x="21" y="1" width="18" height="8" rx="2" fill="#F0BCA9" />
        <rect x="-9" y="11" width="18" height="8" rx="2" fill="#F0BCA9" />
        <rect x="11" y="11" width="18" height="8" rx="2" fill="#EDB4A0" />
        <rect x="31" y="11" width="18" height="8" rx="2" fill="#EDB4A0" />
      </pattern>
    ),
    'wall-blue': (
      <pattern id={p} width="26" height="26" patternUnits="userSpaceOnUse">
        <rect width="26" height="26" fill="#DCEBFF" />
        <path d="M13 5l4 8-4 8-4-8z" fill="#C3DBFF" />
        <circle cx="0" cy="0" r="2" fill="#FFF" />
        <circle cx="26" cy="26" r="2" fill="#FFF" />
      </pattern>
    ),
  };
  return (
    <g>
      <defs>{patterns[id] ?? extraWallPattern(id, p) ?? paidWallPattern(id, p) ?? patterns['wall-cream']}</defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${p})`} />
      {/* wainscot */}
      <rect x={x} y={y + h * 0.72} width={w} height={h * 0.28} fill="#000" opacity="0.05" />
      <rect x={x} y={y + h * 0.72} width={w} height="3" fill="#fff" opacity="0.6" />
    </g>
  );
}

export function FloorFill({ id, x, y, w, h }: Rect & { id: string }) {
  const uid = useId().replace(/:/g, '');
  const p = `${uid}floor`;
  const patterns: Record<string, ReactElement> = {
    'floor-oak': (
      <pattern id={p} width="60" height="16" patternUnits="userSpaceOnUse">
        <rect width="60" height="16" fill="#DDA56C" />
        <rect y="0" width="60" height="1.5" fill="#C08850" />
        <rect x="38" y="0" width="1.5" height="16" fill="#C08850" />
        <rect x="6" y="5" width="20" height="1.2" rx="0.6" fill="#E9B984" />
      </pattern>
    ),
    'floor-checker': (
      <pattern id={p} width="32" height="32" patternUnits="userSpaceOnUse">
        <rect width="32" height="32" fill="#FFF7EC" />
        <rect width="16" height="16" fill="#D7C0A4" />
        <rect x="16" y="16" width="16" height="16" fill="#D7C0A4" />
      </pattern>
    ),
    'floor-terracotta': (
      <pattern id={p} width="30" height="30" patternUnits="userSpaceOnUse">
        <rect width="30" height="30" fill="#F2E4D6" />
        <rect x="1.5" y="1.5" width="27" height="27" rx="3" fill="#E3926A" />
        <rect x="4" y="4" width="10" height="2" rx="1" fill="#F0AB86" />
      </pattern>
    ),
  };
  return (
    <g>
      <defs>{patterns[id] ?? extraFloorPattern(id, p) ?? paidFloorPattern(id, p) ?? patterns['floor-oak']}</defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${p})`} />
      <rect x={x} y={y} width={w} height="6" fill="#000" opacity="0.08" />
    </g>
  );
}

/** Thumbnail art for any shop item (used on shop cards). */
export function ItemArt({ id, size = 72, className = '' }: { id: string; size?: number | string; className?: string }) {
  const Obj = OBJECT_ART[id];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} aria-hidden="true">
      {Obj ? (
        <Obj />
      ) : id.startsWith('wall-') ? (
        <g>
          <clipPath id={`clip-${id}`}>
            <rect x="10" y="10" width="80" height="80" rx="14" />
          </clipPath>
          <g clipPath={`url(#clip-${id})`}>
            <WallFill id={id} x={10} y={10} w={80} h={80} />
          </g>
          <rect x="10" y="10" width="80" height="80" rx="14" fill="none" stroke="#fff" strokeWidth="3" />
        </g>
      ) : (
        <g>
          <clipPath id={`clip-${id}`}>
            <path d="M24 20h52l16 70H8z" />
          </clipPath>
          <g clipPath={`url(#clip-${id})`}>
            <FloorFill id={id} x={0} y={14} w={100} h={80} />
          </g>
        </g>
      )}
    </svg>
  );
}
