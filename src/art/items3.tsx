// V1.2 paid content: original artwork for the 4 theme packs (Japanese, London, Christmas,
// Luxury) and the Premium-only Starlight collection.
// Same conventions as items.tsx / items2.tsx (100×100 box, ground line at y≈96).
import type { ReactElement } from 'react';
import { Frame, Planter, SH, Sofa } from './items2';

type Draw = () => ReactElement;

/* ------------------------------- Sakura pack ------------------------------- */
const Blossom = ({ x, y, r = 4, c = '#FFB7CE' }: { x: number; y: number; r?: number; c?: string }) => (
  <g>
    {[0, 72, 144, 216, 288].map((a) => (
      <ellipse key={a} cx={x} cy={y - r * 0.9} rx={r * 0.6} ry={r} fill={c} transform={`rotate(${a} ${x} ${y})`} />
    ))}
    <circle cx={x} cy={y} r={r * 0.35} fill="#FFE08A" />
  </g>
);
const TableSakura: Draw = () => (
  <g>
    {SH}
    <path d="M44 46h12l3 44H41z" fill="#3D2A1E" />
    <ellipse cx="50" cy="92" rx="16" ry="4" fill="#2D1F16" />
    <ellipse cx="50" cy="44" rx="40" ry="10" fill="#C2185B" opacity="0.35" />
    <ellipse cx="50" cy="40" rx="40" ry="10" fill="#FFF0F5" />
    <ellipse cx="50" cy="40" rx="34" ry="7" fill="#FFD3E2" />
    <path d="M56 26h12v8c0 3-3 5-6 5s-6-2-6-5z" fill="#fff" />
    <path d="M68 28q5 1 4 5" stroke="#fff" strokeWidth="2" fill="none" />
    <Blossom x={34} y={36} r={4} />
    <Blossom x={44} y={42} r={3} c="#FF9AB8" />
  </g>
);
const PlantSakura: Draw = () => (
  <g>
    <Planter color="#2D2A26" rim="#4A4440" />
    <path d="M50 68c0-14-6-22-14-30M50 56c4-10 12-16 20-20M48 46c-2-8 0-14 4-20" stroke="#6F4E37" strokeWidth="4" strokeLinecap="round" fill="none" />
    <g className="sway" style={{ transformOrigin: '50px 66px' }}>
      <circle cx="34" cy="34" r="14" fill="#FFC4D6" />
      <circle cx="66" cy="32" r="15" fill="#FFB3C9" />
      <circle cx="50" cy="20" r="15" fill="#FFD3E2" />
      {[
        [30, 30],
        [40, 38],
        [62, 28],
        [70, 38],
        [48, 14],
        [56, 22],
      ].map(([x, y]) => (
        <Blossom key={`${x}-${y}`} x={x} y={y} r={3} c="#FF8FB1" />
      ))}
    </g>
  </g>
);
const LightSakura: Draw = () => (
  <g>
    <path d="M0 6q50 14 100 0" stroke="#3D2A1E" strokeWidth="1.5" fill="none" />
    {[18, 50, 82].map((x, i) => (
      <g key={x} className="sway" style={{ transformOrigin: `${x}px 10px` }}>
        <path d={`M${x} ${9 + (i === 1 ? 3 : 0)}v8`} stroke="#3D2A1E" strokeWidth="1.2" />
        <circle cx={x} cy={i === 1 ? 34 : 30} r="18" fill="#FFD3E2" opacity="0.3" className="glow" />
        <ellipse cx={x} cy={i === 1 ? 34 : 30} rx="11" ry="13" fill={i === 1 ? '#FF8FB1' : '#FFC4D6'} />
        <path d={`M${x - 11} ${i === 1 ? 34 : 30}h22`} stroke="#fff" strokeWidth="1" opacity="0.6" />
        <rect x={x - 5} y={i === 1 ? 19 : 15} width="10" height="3" rx="1.5" fill="#3D2A1E" />
        <rect x={x - 5} y={i === 1 ? 46 : 42} width="10" height="3" rx="1.5" fill="#3D2A1E" />
      </g>
    ))}
  </g>
);
const RugSakura: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="48" fill="#FF8FB1" />
    <circle cx="50" cy="50" r="42" fill="#FFF0F5" />
    {Array.from({ length: 8 }).map((_, i) => (
      <Blossom key={i} x={50 + 30 * Math.cos((i * Math.PI) / 4)} y={50 + 30 * Math.sin((i * Math.PI) / 4)} r={6} />
    ))}
    <Blossom x={50} y={50} r={10} c="#FF8FB1" />
  </g>
);

/* ----------------------------- Cosy winter pack ---------------------------- */
const DecorFireplace: Draw = () => (
  <g>
    <rect x="10" y="22" width="80" height="12" rx="3" fill="#8A5A36" />
    <rect x="14" y="34" width="72" height="60" rx="4" fill="#C9653A" />
    {[44, 56, 68, 80].map((y) => (
      <path key={y} d={`M14 ${y}h72`} stroke="#A84E2A" strokeWidth="1.5" />
    ))}
    <path d="M30 94V60q20-16 40 0v34z" fill="#2D2A26" />
    <g className="flicker">
      <path d="M40 92c-4-8 2-12 4-20 3 6 8 8 6 14 4-2 6-8 4-14 6 6 8 14 4 20z" fill="#FF8A3D" />
      <path d="M45 92c-2-5 2-8 3-12 2 4 5 5 4 9 2-1 3-4 2-7 3 4 4 8 2 10z" fill="#FFC83D" />
    </g>
    <rect x="34" y="90" width="32" height="4" rx="2" fill="#6F4E37" />
    <path d="M20 22v-6h6v6M74 22V12h6v10" fill="#E8F3FF" />
    <circle cx="23" cy="13" r="3" fill="#FFE08A" className="glow" />
    <circle cx="77" cy="9" r="3" fill="#FFE08A" className="glow" />
    <path d="M40 22l4-8 4 8M52 22l4-8 4 8" fill="#F25F5C" />
  </g>
);
const PlantPine: Draw = () => (
  <g>
    <Planter color="#B23A3A" rim="#D9534F" />
    <g className="sway" style={{ transformOrigin: '50px 66px' }}>
      <path d="M50 8L24 44h10L18 66h64L66 44h10z" fill="#2E7D4F" />
      <path d="M50 8L36 28h28z" fill="#3E9B63" />
      <path d="M26 58q24 8 48-4M32 40q18 6 36-2" stroke="#FFE08A" strokeWidth="1.5" fill="none" />
      {[
        [38, 52, '#F25F5C'],
        [62, 50, '#5AB0FF'],
        [46, 36, '#FFC83D'],
        [56, 60, '#FFC83D'],
        [30, 62, '#5AB0FF'],
      ].map(([x, y, c]) => (
        <circle key={`${x}-${y}`} cx={x as number} cy={y as number} r="2.6" fill={c as string} className="twinkle" />
      ))}
      <path d="M50 2l2.4 5 5.4.6-4 3.6 1.2 5.3L50 13.8 45 16.5l1.2-5.3-4-3.6 5.4-.6z" fill="#FFC83D" />
    </g>
  </g>
);
const LightIcicle: Draw = () => (
  <g>
    <path d="M0 8q50 10 100 0" stroke="#4A6A8A" strokeWidth="1.5" fill="none" />
    {Array.from({ length: 9 }).map((_, i) => {
      const x = 6 + i * 11;
      const y = 8 + 4 * Math.sin((i / 8) * Math.PI);
      const h = 10 + ((i * 7) % 3) * 6;
      return (
        <g key={i}>
          <path d={`M${x - 3} ${y}h6l-3 ${h}z`} fill="#E8F6FF" stroke="#BFE3FF" strokeWidth="0.8" />
          <circle cx={x} cy={y + 2} r="2" fill="#BFE3FF" className="twinkle" />
        </g>
      );
    })}
  </g>
);
const SofaPlaid: Draw = () => (
  <g>
    <Sofa body="#C0392B" shade="#922B21" light="#E57368" leg="#3D2A1E" />
    <g opacity="0.45">
      {[24, 40, 56, 72].map((x) => (
        <path key={x} d={`M${x} 34v44`} stroke="#2D2A26" strokeWidth="2" />
      ))}
      <path d="M12 46h76M16 68h68" stroke="#2D2A26" strokeWidth="2" />
    </g>
    <path d="M58 40h22v26l-11-5-11 5z" fill="#F4EDE4" />
    <path d="M58 46h22M58 54h22" stroke="#C0392B" strokeWidth="1.5" />
  </g>
);

/* ----------------------------- Starlight pack ------------------------------ */
const LightPlanets: Draw = () => (
  <g>
    {[
      { x: 22, len: 18, r: 9, c: '#FFB86B', ring: false },
      { x: 50, len: 30, r: 13, c: '#B9A2FF', ring: true },
      { x: 78, len: 14, r: 7, c: '#7FD1C7', ring: false },
    ].map((p) => (
      <g key={p.x} className="sway" style={{ transformOrigin: `${p.x}px 0px` }}>
        <path d={`M${p.x} 0v${p.len}`} stroke="#4A4A6A" strokeWidth="1" />
        <circle cx={p.x} cy={p.len + p.r} r={p.r + 8} fill={p.c} opacity="0.2" className="glow" />
        <circle cx={p.x} cy={p.len + p.r} r={p.r} fill={p.c} />
        <ellipse cx={p.x - p.r * 0.3} cy={p.len + p.r * 0.6} rx={p.r * 0.4} ry={p.r * 0.2} fill="#fff" opacity="0.5" />
        {p.ring && <ellipse cx={p.x} cy={p.len + p.r} rx={p.r + 9} ry="4" fill="none" stroke="#FFE08A" strokeWidth="2.5" />}
      </g>
    ))}
  </g>
);
const AccTelescope: Draw = () => (
  <g>
    {SH}
    <path d="M50 58L34 94M50 58l16 36M50 58v36" stroke="#6F4E37" strokeWidth="3" strokeLinecap="round" />
    <g transform="rotate(-28 50 52)">
      <rect x="16" y="44" width="60" height="16" rx="6" fill="#3E4A8A" />
      <rect x="70" y="40" width="14" height="24" rx="4" fill="#2A3470" />
      <rect x="10" y="47" width="8" height="10" rx="2" fill="#C9A227" />
      <rect x="36" y="44" width="4" height="16" fill="#C9A227" />
    </g>
    <path d="M78 10l1.6 3.6 3.9.4-2.9 2.6.8 3.8L78 18.5l-3.4 1.9.8-3.8-2.9-2.6 3.9-.4z" fill="#FFE08A" className="twinkle" />
    <circle cx="90" cy="26" r="1.6" fill="#FFE08A" className="twinkle" />
  </g>
);
const FrameConstellation: Draw = () => (
  <Frame wood="#2A3470" bg="#1D2557">
    <g>
      <path d="M26 66l14-18 16 6 12-20 10 8" stroke="#9FB4FF" strokeWidth="1.2" fill="none" />
      {[
        [26, 66],
        [40, 48],
        [56, 54],
        [68, 34],
        [78, 42],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.6" fill="#FFE08A" className="twinkle" />
      ))}
      <circle cx="30" cy="28" r="7" fill="#F4EDE4" />
      <circle cx="33" cy="26" r="6" fill="#1D2557" />
      <circle cx="62" cy="72" r="1" fill="#fff" />
      <circle cx="74" cy="64" r="1" fill="#fff" />
    </g>
  </Frame>
);

/* ---------------------------------- Premium -------------------------------- */
const MachineGold: Draw = () => (
  <g>
    {SH}
    <rect x="10" y="20" width="80" height="74" rx="10" fill="#C9A227" />
    <rect x="10" y="20" width="80" height="20" rx="10" fill="#F2D06B" />
    <rect x="14" y="44" width="72" height="8" fill="#2D2A26" />
    <path d="M18 48h64" stroke="#F2D06B" strokeWidth="1" strokeDasharray="3 3" />
    <circle cx="30" cy="31" r="6" fill="#FFF8E1" stroke="#8A6A2A" strokeWidth="2" />
    <path d="M30 31l3-3" stroke="#2D2A26" strokeWidth="1.5" />
    <rect x="54" y="26" width="26" height="10" rx="3" fill="#2D2A26" />
    <text x="67" y="34" fontSize="7" textAnchor="middle" fill="#FFE08A" fontFamily="monospace">50:00</text>
    <rect x="36" y="56" width="28" height="8" rx="3" fill="#8A6A2A" />
    <rect x="46" y="64" width="8" height="6" fill="#8A6A2A" />
    <path d="M41 74h18v8c0 4-4 6-9 6s-9-2-9-6z" fill="#fff" />
    <rect x="14" y="88" width="72" height="6" rx="3" fill="#8A6A2A" />
    <path d="M16 22c10-2 20-2 30 0" stroke="#FFF8E1" strokeWidth="3" strokeLinecap="round" />
    <path d="M82 14l1.4 3.2 3.4.4-2.5 2.3.7 3.4L82 21.6l-3 1.7.7-3.4-2.5-2.3 3.4-.4z" fill="#FFE08A" className="twinkle" />
  </g>
);
const ChairRoyal: Draw = () => (
  <g>
    {SH}
    <rect x="20" y="82" width="7" height="12" rx="3" fill="#8A6A2A" />
    <rect x="73" y="82" width="7" height="12" rx="3" fill="#8A6A2A" />
    <path d="M18 34c0-18 14-26 32-26s32 8 32 26v26H18z" fill="#C9A227" />
    <path d="M24 34c0-12 12-20 26-20s26 8 26 20v24H24z" fill="#6A1B9A" />
    <path d="M38 8l4-6 8 6 8-6 4 6" stroke="#C9A227" strokeWidth="3" fill="none" strokeLinejoin="round" />
    {[32, 50, 68].map((x) => (
      <circle key={x} cx={x} cy="36" r="2" fill="#C9A227" />
    ))}
    <rect x="20" y="56" width="60" height="28" rx="10" fill="#8E24AA" />
    <rect x="24" y="56" width="52" height="8" rx="4" fill="#AB47BC" />
    <rect x="6" y="46" width="20" height="40" rx="10" fill="#C9A227" />
    <rect x="74" y="46" width="20" height="40" rx="10" fill="#C9A227" />
    <rect x="8" y="46" width="16" height="10" rx="5" fill="#F2D06B" />
    <rect x="76" y="46" width="16" height="10" rx="5" fill="#F2D06B" />
  </g>
);
const TableCrystal: Draw = () => (
  <g>
    {SH}
    <path d="M46 44h8l4 44H42z" fill="#BFE3FF" opacity="0.8" />
    <ellipse cx="50" cy="92" rx="18" ry="5" fill="#C9A227" />
    <ellipse cx="50" cy="42" rx="40" ry="10" fill="#9FD3FF" opacity="0.7" />
    <ellipse cx="50" cy="38" rx="40" ry="10" fill="#E8F6FF" opacity="0.9" stroke="#C9A227" strokeWidth="2" />
    <path d="M22 36l10-4M60 34l14 2" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
    <path d="M44 20l6-8 6 8-6 12z" fill="#B9A2FF" />
    <path d="M44 20h12" stroke="#fff" strokeWidth="1" />
    <path d="M64 30l1.2 2.6 2.8.3-2.1 1.9.6 2.8L64 36.2l-2.5 1.4.6-2.8-2.1-1.9 2.8-.3z" fill="#FFE08A" className="twinkle" />
  </g>
);
const AccGoldCat: Draw = () => (
  <g>
    {SH}
    <rect x="28" y="84" width="44" height="10" rx="3" fill="#6F4E37" />
    <path d="M36 84c-4-12-2-26 6-32-6-6-6-16-2-22l6 8h8l6-8c4 6 4 16-2 22 8 6 10 20 6 32z" fill="#E0B43A" />
    <path d="M62 80c10 0 14-8 10-14" stroke="#E0B43A" strokeWidth="5" strokeLinecap="round" fill="none" />
    <path d="M42 40q2 2 4 0M54 40q2 2 4 0" stroke="#8A6A2A" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    <path d="M48 46q2 2 4 0" stroke="#8A6A2A" strokeWidth="1.4" fill="none" />
    <path d="M40 30l4 6M60 30l-4 6" stroke="#F2D06B" strokeWidth="1.5" />
    <path d="M40 60c2-6 6-8 10-8" stroke="#F8E08A" strokeWidth="3" strokeLinecap="round" fill="none" />
    <path d="M76 18l1.4 3.2 3.4.4-2.5 2.3.7 3.4L76 25.6l-3 1.7.7-3.4-2.5-2.3 3.4-.4z" fill="#FFE08A" className="twinkle" />
  </g>
);

/* ------------------------------ London Coffee ------------------------------ */
const LightGaslamp: Draw = () => (
  <g className="sway" style={{ transformOrigin: '50px 0px' }}>
    <path d="M50 0v14" stroke="#2D2A26" strokeWidth="2" />
    <circle cx="50" cy="38" r="26" fill="#FFD27A" opacity="0.22" className="glow" />
    <path d="M38 18h24l-4 6H42z" fill="#2D3A2E" />
    <path d="M41 24h18l-2 26H43z" fill="#FFE7A8" />
    <path d="M41 24h18l-2 26H43z" fill="none" stroke="#2D3A2E" strokeWidth="2.5" />
    <path d="M50 24v26" stroke="#2D3A2E" strokeWidth="1.5" />
    <ellipse cx="50" cy="40" rx="3" ry="5" fill="#FFB347" className="flicker" />
    <path d="M40 50h20l-3 5H43z" fill="#2D3A2E" />
    <path d="M46 14h8v4h-8z" fill="#2D3A2E" />
  </g>
);
const AccTeaset: Draw = () => (
  <g>
    {SH}
    <ellipse cx="50" cy="90" rx="38" ry="6" fill="#B8BCC4" />
    <ellipse cx="50" cy="88" rx="36" ry="5" fill="#E3E6EA" />
    <path d="M30 86c-8 0-12-22 0-26h22c12 4 8 26 0 26z" fill="#F4F6FA" />
    <path d="M30 60h22" stroke="#2F5DA8" strokeWidth="3" />
    <path d="M26 74c4 2 26 2 30 0" stroke="#2F5DA8" strokeWidth="2" fill="none" />
    <circle cx="36" cy="70" r="2" fill="#2F5DA8" />
    <circle cx="46" cy="70" r="2" fill="#2F5DA8" />
    <path d="M52 66c8-2 12 6 4 12" stroke="#F4F6FA" strokeWidth="4" fill="none" strokeLinecap="round" />
    <path d="M30 66c-8-6-14-2-14 2" stroke="#F4F6FA" strokeWidth="4" fill="none" strokeLinecap="round" />
    <ellipse cx="41" cy="58" rx="8" ry="3" fill="#E3E6EA" />
    <circle cx="41" cy="54" r="3" fill="#2F5DA8" />
    <path d="M66 74h16v6c0 4-4 6-8 6s-8-2-8-6z" fill="#F4F6FA" />
    <path d="M66 77h16" stroke="#2F5DA8" strokeWidth="2" />
    <ellipse cx="74" cy="74" rx="8" ry="2" fill="#B87A4B" />
    <path d="M70 66q2-4 0-8M77 66q2-4 0-8" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.8" className="steam" />
  </g>
);
const FrameClocktower: Draw = () => (
  <Frame wood="#5A3A22" bg="#B9CDE0">
    <g>
      <circle cx="68" cy="30" r="6" fill="#F4EDE4" opacity="0.8" />
      <path d="M16 72h68v12H16z" fill="#7C93AD" />
      <path d="M40 72V40h12v32z" fill="#C9A86A" />
      <path d="M38 40l8-14 8 14z" fill="#3D4A5A" />
      <path d="M46 26v-6" stroke="#3D4A5A" strokeWidth="1.5" />
      <circle cx="46" cy="47" r="4.5" fill="#FFF8E1" stroke="#3D4A5A" strokeWidth="1" />
      <path d="M46 47v-3M46 47h2" stroke="#3D4A5A" strokeWidth="0.9" />
      <path d="M43 56h6M43 62h6M43 68h6" stroke="#8C6E3E" strokeWidth="1" />
      <path d="M16 72q12-10 24 0M52 72q16-12 32 0" stroke="#5A6B80" strokeWidth="2" fill="none" />
      <path d="M58 72V56h6v16zM70 72V60h5v12z" fill="#A98B5A" />
      <path d="M22 80h10M60 78h14" stroke="#B9CDE0" strokeWidth="1" opacity="0.7" />
    </g>
  </Frame>
);
const DecorUmbrellas: Draw = () => (
  <g>
    {SH}
    <path d="M36 14q6-8 12 0" stroke="#2D2A26" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M48 14l-2 50" stroke="#2D2A26" strokeWidth="2.5" />
    <path d="M56 22q6-8 12 0" stroke="#7A2E2E" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M68 22l-6 40" stroke="#7A2E2E" strokeWidth="2.5" />
    <path d="M40 30q-10 14 0 32l8-2c-6-8-6-20 0-30z" fill="#1F3B5C" />
    <path d="M60 36q12 10 6 26l-6-1c4-8 2-17-4-23z" fill="#C0392B" />
    <path d="M30 60h40l-4 34H34z" fill="#3B5E4A" />
    <path d="M30 60h40v6H30z" fill="#2E4A3A" />
    <path d="M34 74h32M35 84h30" stroke="#C9A227" strokeWidth="2" />
  </g>
);

export const PAID_ART: Record<string, Draw> = {
  'table-sakura': TableSakura,
  'plant-sakura': PlantSakura,
  'light-sakura': LightSakura,
  'rug-sakura': RugSakura,
  'decor-fireplace': DecorFireplace,
  'plant-pine': PlantPine,
  'light-icicle': LightIcicle,
  'sofa-plaid': SofaPlaid,
  'light-planets': LightPlanets,
  'acc-telescope': AccTelescope,
  'frame-constellation': FrameConstellation,
  'machine-gold': MachineGold,
  'chair-royal': ChairRoyal,
  'table-crystal': TableCrystal,
  'acc-goldcat': AccGoldCat,
  'light-gaslamp': LightGaslamp,
  'acc-teaset': AccTeaset,
  'frame-clocktower': FrameClocktower,
  'decor-umbrellas': DecorUmbrellas,
};

export function paidWallPattern(id: string, p: string): ReactElement | null {
  switch (id) {
    case 'wall-sakura':
      return (
        <pattern id={p} width="36" height="36" patternUnits="userSpaceOnUse">
          <rect width="36" height="36" fill="#FFF0F5" />
          <circle cx="9" cy="9" r="3.5" fill="#FFC4D6" />
          <circle cx="9" cy="9" r="1.2" fill="#FFE08A" />
          <circle cx="27" cy="25" r="3" fill="#FFB3C9" />
          <circle cx="27" cy="25" r="1" fill="#FFE08A" />
          <ellipse cx="24" cy="8" rx="1.6" ry="2.6" fill="#FFD3E2" transform="rotate(30 24 8)" />
        </pattern>
      );
    case 'wall-winter':
      return (
        <pattern id={p} width="32" height="32" patternUnits="userSpaceOnUse">
          <rect width="32" height="32" fill="#DCEBFA" />
          <rect width="32" height="16" fill="#E8F2FC" />
          <g stroke="#fff" strokeWidth="1.2" strokeLinecap="round">
            <path d="M8 4v8M4 8h8M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6" />
            <path d="M24 20v8M20 24h8M21.2 21.2l5.6 5.6M26.8 21.2l-5.6 5.6" />
          </g>
        </pattern>
      );
    case 'wall-london':
      return (
        <pattern id={p} width="24" height="12" patternUnits="userSpaceOnUse">
          <rect width="24" height="12" fill="#E7DCCB" />
          <rect x="0.6" y="0.6" width="10.8" height="4.8" rx="0.6" fill="#B5553C" />
          <rect x="12.6" y="0.6" width="10.8" height="4.8" rx="0.6" fill="#A44A33" />
          <rect x="-5.4" y="6.6" width="10.8" height="4.8" rx="0.6" fill="#A44A33" />
          <rect x="6.6" y="6.6" width="10.8" height="4.8" rx="0.6" fill="#BF6146" />
          <rect x="18.6" y="6.6" width="10.8" height="4.8" rx="0.6" fill="#A44A33" />
        </pattern>
      );
    case 'wall-galaxy':
      return (
        <pattern id={p} width="48" height="48" patternUnits="userSpaceOnUse">
          <rect width="48" height="48" fill="#1D2557" />
          <circle cx="12" cy="12" r="10" fill="#7A5AF8" opacity="0.25" />
          <circle cx="36" cy="34" r="12" fill="#FF8FB1" opacity="0.15" />
          <circle cx="6" cy="30" r="1.2" fill="#fff" />
          <circle cx="40" cy="8" r="1" fill="#FFE08A" />
          <circle cx="22" cy="40" r="1.4" fill="#C7B8FF" />
          <path d="M30 18l1 2.2 2.4.3-1.8 1.6.5 2.4L30 23.3l-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#FFE08A" />
        </pattern>
      );
  }
  return null;
}

export function paidFloorPattern(id: string, p: string): ReactElement | null {
  switch (id) {
    case 'floor-moon':
      return (
        <pattern id={p} width="40" height="24" patternUnits="userSpaceOnUse">
          <rect width="40" height="24" fill="#9A9BB5" />
          <circle cx="10" cy="8" r="5" fill="#86879F" />
          <circle cx="30" cy="16" r="6" fill="#B3B4CC" />
          <circle cx="30" cy="16" r="3.5" fill="#86879F" />
          <circle cx="20" cy="4" r="1.5" fill="#86879F" />
        </pattern>
      );
    case 'floor-goldmarble':
      return (
        <pattern id={p} width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#F7F3EC" />
          <rect x="20" width="20" height="20" fill="#EDE6DA" />
          <rect y="20" width="20" height="20" fill="#EDE6DA" />
          <path d="M0 20h40M20 0v40" stroke="#C9A227" strokeWidth="1.2" />
          <path d="M4 6q6 4 10 10M26 26q5 3 8 10" stroke="#D8CFC2" strokeWidth="0.8" fill="none" />
        </pattern>
      );
  }
  return null;
}
