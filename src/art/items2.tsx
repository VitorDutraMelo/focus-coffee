// V1.1 catalogue expansion: original artwork for the new shop items.
// Same conventions as items.tsx: 100×100 box, ground line at y≈96 (floor items),
// ceiling items hang from y=0. Rugs are drawn top-down as a circle (squashed in the scene);
// shelves are a wall board at y≈80 spanning the full width.
import type { ReactElement } from 'react';

type Draw = () => ReactElement;
export const SH = <ellipse cx="50" cy="96" rx="34" ry="4" fill="#000" opacity="0.13" />;

/* --------------------------------- tables ---------------------------------- */
const TablePink: Draw = () => (
  <g>
    {SH}
    <path d="M46 44h8l4 44H42z" fill="#E98AA0" />
    <ellipse cx="50" cy="92" rx="18" ry="5" fill="#D9768E" />
    <ellipse cx="50" cy="42" rx="38" ry="10" fill="#E98AA0" />
    <ellipse cx="50" cy="38" rx="38" ry="10" fill="#FFC2CF" />
    <ellipse cx="40" cy="36" rx="16" ry="3" fill="#fff" opacity="0.5" />
    <path d="M58 22h12v6c0 4-3 6-6 6s-6-2-6-6z" fill="#fff" />
    <ellipse cx="64" cy="22" rx="6" ry="1.8" fill="#C98F58" />
    <circle cx="36" cy="30" r="5" fill="#8ED081" />
    <circle cx="36" cy="30" r="2" fill="#FFC83D" />
  </g>
);
const TableWalnut: Draw = () => (
  <g>
    {SH}
    <rect x="10" y="40" width="7" height="54" rx="3" fill="#4E2F1E" />
    <rect x="83" y="40" width="7" height="54" rx="3" fill="#4E2F1E" />
    <rect x="4" y="36" width="92" height="10" rx="4" fill="#5C3824" />
    <rect x="4" y="32" width="92" height="9" rx="4" fill="#7A4A2E" />
    <path d="M12 35h40" stroke="#9A6A42" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M66 14h10l2 18H64z" fill="#7FB8E6" opacity="0.8" />
    <path d="M71 14c-4-8 4-12 2-14M71 14c4-6 10-6 12-4" stroke="#4FA85A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    <circle cx="83" cy="10" r="3" fill="#FF9AA2" />
    <rect x="22" y="24" width="22" height="8" rx="2" fill="#F4EDE4" />
    <rect x="24" y="20" width="18" height="5" rx="2" fill="#7A5AF8" />
  </g>
);

/* --------------------------------- chairs ---------------------------------- */
const ChairStool: Draw = () => (
  <g>
    {SH}
    <path d="M38 40l-8 54M62 40l8 54M50 42v52" stroke="#3D3550" strokeWidth="4" strokeLinecap="round" />
    <ellipse cx="50" cy="72" rx="16" ry="3" fill="none" stroke="#3D3550" strokeWidth="3" />
    <ellipse cx="50" cy="38" rx="22" ry="7" fill="#C94F4C" />
    <ellipse cx="50" cy="35" rx="22" ry="7" fill="#F25F5C" />
    <ellipse cx="44" cy="33" rx="10" ry="2" fill="#fff" opacity="0.35" />
  </g>
);
const ChairRattan: Draw = () => (
  <g>
    {SH}
    <path d="M30 92l4-30M70 92l-4-30" stroke="#B57F4E" strokeWidth="4" strokeLinecap="round" />
    <path d="M18 46c0-26 14-38 32-38s32 12 32 38c0 10-14 16-32 16S18 56 18 46z" fill="#E2B07A" />
    {[30, 40, 50, 60, 70].map((x) => (
      <path key={x} d={`M${x} 14q-4 22 0 44`} stroke="#C98F58" strokeWidth="1.6" fill="none" />
    ))}
    <path d="M22 30q28 8 56 0M20 44q30 8 60 0" stroke="#C98F58" strokeWidth="1.6" fill="none" />
    <ellipse cx="50" cy="60" rx="28" ry="8" fill="#FFF4E6" />
    <ellipse cx="50" cy="57" rx="24" ry="6" fill="#8ED081" />
  </g>
);

/* ---------------------------------- sofas ---------------------------------- */
export function Sofa({ body, shade, light, tufted = false, leg = '#6F4E37' }: { body: string; shade: string; light: string; tufted?: boolean; leg?: string }) {
  return (
    <g>
      {SH}
      <rect x="12" y="84" width="6" height="11" rx="2" fill={leg} />
      <rect x="82" y="84" width="6" height="11" rx="2" fill={leg} />
      <rect x="10" y="30" width="80" height="40" rx="14" fill={shade} />
      <rect x="12" y="32" width="76" height="34" rx="12" fill={body} />
      {tufted &&
        [26, 42, 58, 74].map((x) => (
          <g key={x}>
            <circle cx={x} cy="42" r="1.8" fill={shade} />
            <circle cx={x - 8} cy="54" r="1.8" fill={shade} />
          </g>
        ))}
      <rect x="14" y="60" width="72" height="24" rx="10" fill={shade} />
      <rect x="16" y="58" width="33" height="20" rx="8" fill={body} />
      <rect x="51" y="58" width="33" height="20" rx="8" fill={body} />
      <rect x="4" y="50" width="16" height="36" rx="8" fill={shade} />
      <rect x="80" y="50" width="16" height="36" rx="8" fill={shade} />
      <rect x="6" y="48" width="12" height="8" rx="4" fill={light} />
      <rect x="82" y="48" width="12" height="8" rx="4" fill={light} />
      <rect x="20" y="60" width="18" height="3" rx="1.5" fill={light} opacity="0.7" />
    </g>
  );
}
const SofaBlue: Draw = () => (
  <g>
    <Sofa body="#5AB0FF" shade="#2A86E0" light="#A6D6FF" />
    <rect x="62" y="44" width="16" height="14" rx="4" fill="#FFC83D" transform="rotate(-10 70 51)" />
  </g>
);
const SofaChesterfield: Draw = () => <Sofa body="#A8603A" shade="#7E4426" light="#D08A5E" tufted leg="#3D2A1E" />;
const SofaPink: Draw = () => (
  <g>
    <Sofa body="#FFB3C4" shade="#E98AA0" light="#FFDCE4" leg="#E8A91E" />
    <circle cx="30" cy="50" r="7" fill="#FFF4E6" />
  </g>
);
const SofaGreen: Draw = () => (
  <g>
    <Sofa body="#5FA77A" shade="#3E7D5A" light="#9ED3B0" tufted leg="#B8860B" />
    <rect x="22" y="44" width="16" height="14" rx="4" fill="#FFE08A" transform="rotate(8 30 51)" />
  </g>
);

/* --------------------------------- plants ---------------------------------- */
export function Planter({ color, rim }: { color: string; rim: string }) {
  return (
    <g>
      {SH}
      <path d="M32 70h36l-5 26H37z" fill={color} />
      <rect x="29" y="66" width="42" height="8" rx="3" fill={rim} />
    </g>
  );
}
const PlantFern: Draw = () => (
  <g>
    <Planter color="#7A5AF8" rim="#9B82FF" />
    <g className="sway" style={{ transformOrigin: '50px 66px' }}>
      {[-60, -30, 0, 30, 60].map((a) => (
        <g key={a} transform={`rotate(${a} 50 66)`}>
          <path d="M50 66V22" stroke="#3E8E41" strokeWidth="2" />
          {[28, 36, 44, 52, 60].map((y) => (
            <g key={y}>
              <ellipse cx="44" cy={y} rx="6" ry="2.4" fill="#6DBF67" transform={`rotate(-25 44 ${y})`} />
              <ellipse cx="56" cy={y} rx="6" ry="2.4" fill="#8ED081" transform={`rotate(25 56 ${y})`} />
            </g>
          ))}
        </g>
      ))}
    </g>
  </g>
);
const PlantOlive: Draw = () => (
  <g>
    <Planter color="#F4EDE4" rim="#FFFFFF" />
    <path d="M50 68V30M50 46l-12-10M50 40l12-12" stroke="#8A5A36" strokeWidth="3" strokeLinecap="round" />
    <g className="sway" style={{ transformOrigin: '50px 60px' }}>
      {[
        [36, 30], [46, 18], [58, 22], [66, 32], [40, 42], [60, 44], [52, 30], [30, 38], [70, 24],
      ].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="7" ry="3" fill={i % 2 ? '#9DB57A' : '#7F9C5E'} transform={`rotate(${i * 37} ${x} ${y})`} />
      ))}
      <circle cx="44" cy="28" r="2" fill="#4A3A5C" />
      <circle cx="62" cy="36" r="2" fill="#4A3A5C" />
    </g>
  </g>
);
const PlantSunflower: Draw = () => (
  <g>
    <Planter color="#4FA85A" rim="#6DBF67" />
    <g className="sway" style={{ transformOrigin: '50px 68px' }}>
      <path d="M50 68V26" stroke="#3E8E41" strokeWidth="3" />
      <ellipse cx="40" cy="52" rx="9" ry="4" fill="#6DBF67" transform="rotate(-30 40 52)" />
      <ellipse cx="60" cy="44" rx="9" ry="4" fill="#8ED081" transform="rotate(30 60 44)" />
      {Array.from({ length: 12 }).map((_, i) => (
        <ellipse key={i} cx="50" cy="12" rx="3.6" ry="8" fill="#FFC83D" transform={`rotate(${i * 30} 50 22)`} />
      ))}
      <circle cx="50" cy="22" r="7" fill="#8A5A36" />
      <circle cx="48" cy="20" r="2" fill="#B57F4E" />
    </g>
  </g>
);

/* -------------------------------- lighting --------------------------------- */
const LightPendants: Draw = () => (
  <g>
    {[22, 50, 78].map((x, i) => (
      <g key={x}>
        <path d={`M${x} 0v${24 + (i % 2) * 10}`} stroke="#2D2A26" strokeWidth="1.5" />
        <path d={`M${x - 10} ${38 + (i % 2) * 10}c0-8 4-12 10-12s10 4 10 12z`} fill={['#1A8CFF', '#FFC83D', '#7A5AF8'][i]} />
        <circle cx={x} cy={40 + (i % 2) * 10} r="4" fill="#FFF1C2" />
        <path d={`M${x - 8} ${42 + (i % 2) * 10}l-8 30h32l-8-30z`} fill="#FFE9A8" opacity="0.22" className="glow" />
      </g>
    ))}
  </g>
);
const LightLantern: Draw = () => (
  <g>
    <path d="M50 0v22" stroke="#2D2A26" strokeWidth="1.5" />
    <circle cx="50" cy="46" r="34" fill="#FFE9A8" opacity="0.25" className="glow" />
    <ellipse cx="50" cy="46" rx="22" ry="24" fill="#FFF4E6" />
    {[30, 38, 46, 54, 62].map((y) => (
      <path key={y} d={`M${50 - Math.sqrt(Math.max(0, 22 * 22 * (1 - ((y - 46) / 24) ** 2)))} ${y}h${2 * Math.sqrt(Math.max(0, 22 * 22 * (1 - ((y - 46) / 24) ** 2)))}`} stroke="#F2D2A9" strokeWidth="1.4" />
    ))}
    <rect x="44" y="20" width="12" height="4" rx="2" fill="#C98F58" />
    <rect x="44" y="68" width="12" height="4" rx="2" fill="#C98F58" />
  </g>
);
const LightBrass: Draw = () => (
  <g>
    <path d="M50 0v28" stroke="#8A6A2A" strokeWidth="2" />
    <path d="M24 56c0-18 12-28 26-28s26 10 26 28z" fill="#D4A53C" />
    <path d="M30 50c2-10 8-16 16-16" stroke="#F3D27A" strokeWidth="3" strokeLinecap="round" fill="none" />
    <ellipse cx="50" cy="56" rx="26" ry="4" fill="#A87C24" />
    <path d="M28 58L12 100h76L72 58z" fill="#FFE9A8" opacity="0.26" className="glow" />
    <circle cx="50" cy="58" r="6" fill="#FFF1C2" />
  </g>
);

/* -------------------------------- machines --------------------------------- */
const MachinePourover: Draw = () => (
  <g>
    {SH}
    <rect x="18" y="86" width="64" height="8" rx="3" fill="#8A5A36" />
    <path d="M40 30h30l-6 18H46z" fill="#F4EDE4" stroke="#D9C4AC" strokeWidth="1.5" />
    <path d="M46 48h18v4H46z" fill="#D9C4AC" />
    <path d="M42 56h26c0 0 4 30-13 30s-13-30-13-30z" fill="#BFE3FF" opacity="0.7" />
    <path d="M44 72h22c-1 8-5 14-11 14s-10-6-11-14z" fill="#7A4A2A" />
    <path d="M24 34c0-6 6-8 12-6l-2 10" stroke="#B0B7C3" strokeWidth="3" fill="none" strokeLinecap="round" />
    <path d="M14 46h16l-2 40H16z" fill="#B0B7C3" />
    <path d="M55 30c-3-3 3-5 0-8" stroke="#fff" strokeWidth="2" fill="none" className="steam" />
  </g>
);
const MachineRetro: Draw = () => (
  <g>
    {SH}
    <rect x="14" y="30" width="72" height="58" rx="16" fill="#7FD1B9" />
    <rect x="20" y="36" width="60" height="18" rx="8" fill="#A9E4D3" />
    <circle cx="34" cy="45" r="5" fill="#fff" stroke="#3E8E78" strokeWidth="2" />
    <path d="M34 45l2-3" stroke="#2D2A26" strokeWidth="1.5" />
    <circle cx="66" cy="45" r="4" fill="#F25F5C" />
    <rect x="30" y="58" width="40" height="6" rx="3" fill="#3E8E78" />
    <rect x="44" y="64" width="12" height="8" fill="#B0B7C3" />
    <path d="M40 76h20v6c0 4-4 6-10 6s-10-2-10-6z" fill="#fff" />
    <rect x="10" y="86" width="80" height="8" rx="3" fill="#3E8E78" />
    <rect x="20" y="22" width="60" height="10" rx="5" fill="#A9E4D3" />
  </g>
);

/* ---------------------------------- decor ---------------------------------- */
const DecorClock: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="38" fill="#6F4E37" />
    <circle cx="50" cy="50" r="32" fill="#FFF4E6" />
    {Array.from({ length: 12 }).map((_, i) => (
      <rect key={i} x="49" y="21" width="2" height={i % 3 ? 4 : 7} rx="1" fill="#6F4E37" transform={`rotate(${i * 30} 50 50)`} />
    ))}
    <path d="M50 50V30M50 50l12 8" stroke="#2D2A26" strokeWidth="3" strokeLinecap="round" />
    <circle cx="50" cy="50" r="3" fill="#F25F5C" />
  </g>
);
const DecorMirror: Draw = () => (
  <g>
    <ellipse cx="50" cy="50" rx="32" ry="40" fill="#D4A53C" />
    <ellipse cx="50" cy="50" rx="27" ry="35" fill="#CFE6F5" />
    <path d="M36 30l16-10M38 44l24-16" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
    <path d="M22 70c-8-10-4-22 6-24 0 10-2 18-6 24zM78 26c8 6 8 18-2 22 0-8-2-16 2-22z" fill="#6DBF67" />
  </g>
);

/* ----------------------------------- rugs ---------------------------------- */
const RugClassic: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="48" fill="#FFC83D" opacity="0.4" />
    <circle cx="50" cy="50" r="40" fill="#FFF4E6" opacity="0.45" />
  </g>
);
const RugStripes: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="48" fill="#1A8CFF" />
    <circle cx="50" cy="50" r="40" fill="#FFF4E6" />
    <circle cx="50" cy="50" r="31" fill="#1A8CFF" />
    <circle cx="50" cy="50" r="22" fill="#FFF4E6" />
    <circle cx="50" cy="50" r="12" fill="#FFC83D" />
  </g>
);
const RugPersian: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="48" fill="#8E2F3C" />
    <circle cx="50" cy="50" r="42" fill="#C9505E" />
    <circle cx="50" cy="50" r="40" fill="none" stroke="#FFC83D" strokeWidth="2" strokeDasharray="4 3" />
    {Array.from({ length: 8 }).map((_, i) => (
      <path key={i} d="M50 22l6 10-6 10-6-10z" fill="#FFE08A" transform={`rotate(${i * 45} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="9" fill="#2D4F8A" />
  </g>
);
const RugCloud: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="48" fill="#ECE6FF" />
    {[[30, 46, 14], [50, 40, 18], [70, 48, 14], [50, 58, 16]].map(([x, y, r], i) => (
      <circle key={i} cx={x} cy={y} r={r} fill="#fff" />
    ))}
    <circle cx="50" cy="50" r="48" fill="none" stroke="#C7B8FF" strokeWidth="4" />
  </g>
);
const RugLeaf: Draw = () => (
  <g>
    <circle cx="50" cy="50" r="48" fill="#4FA85A" />
    <circle cx="50" cy="50" r="42" fill="#E3F5DF" />
    {Array.from({ length: 6 }).map((_, i) => (
      <ellipse key={i} cx="50" cy="26" rx="7" ry="14" fill="#8ED081" transform={`rotate(${i * 60} 50 50)`} />
    ))}
    <circle cx="50" cy="50" r="6" fill="#4FA85A" />
  </g>
);

/* ---------------------------------- frames --------------------------------- */
export function Frame({ children, wood = '#B57F4E', bg = '#FFF4E6' }: { children: ReactElement; wood?: string; bg?: string }) {
  return (
    <g>
      <rect x="8" y="8" width="84" height="84" rx="6" fill={wood} />
      <rect x="16" y="16" width="68" height="68" rx="3" fill={bg} />
      {children}
      <rect x="8" y="8" width="84" height="84" rx="6" fill="none" stroke="#000" strokeOpacity="0.12" strokeWidth="2" />
    </g>
  );
}
const FrameLandscape: Draw = () => (
  <Frame bg="#BFE3FF">
    <g>
      <circle cx="66" cy="34" r="8" fill="#FFE08A" />
      <path d="M16 70l18-22 14 14 12-10 24 20v12H16z" fill="#6DBF67" />
      <path d="M16 76q34-10 68 0v8H16z" fill="#4FA85A" />
    </g>
  </Frame>
);
const FrameAbstract: Draw = () => (
  <Frame wood="#2D2A26" bg="#FFF8EE">
    <g>
      <circle cx="40" cy="42" r="16" fill="#FFC83D" />
      <rect x="46" y="46" width="28" height="28" rx="4" fill="#1A8CFF" opacity="0.85" />
      <path d="M22 76q14-20 28 0" stroke="#F25F5C" strokeWidth="5" fill="none" strokeLinecap="round" />
    </g>
  </Frame>
);
const FramePoster: Draw = () => (
  <Frame wood="#7A5AF8" bg="#FFE3B8">
    <g>
      <path d="M38 36h24v14c0 9-5 14-12 14s-12-5-12-14z" fill="#fff" />
      <ellipse cx="50" cy="36" rx="12" ry="3.5" fill="#8A5A3B" />
      <path d="M62 40c7 0 7 9 0 9" stroke="#fff" strokeWidth="3" fill="none" />
      <rect x="28" y="70" width="44" height="6" rx="3" fill="#6F4E37" />
      <path d="M44 28c-2-3 2-5 0-8M52 28c-2-3 2-5 0-8" stroke="#C98F58" strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  </Frame>
);
const FrameCat: Draw = () => (
  <Frame wood="#E8A91E" bg="#FFE1CC">
    <g>
      <path d="M32 46l-4-16 14 8zM68 46l4-16-14 8z" fill="#F2A04E" />
      <ellipse cx="50" cy="56" rx="22" ry="18" fill="#FFFDF8" />
      <path d="M30 52c2-10 10-14 18-14-2 6-2 10 0 14-8-2-14-2-18 0z" fill="#F2A04E" />
      <path d="M38 56q4 4 8 0M54 56q4 4 8 0" stroke="#2D2A26" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M48 62l2 2 2-2z" fill="#E98A8A" />
    </g>
  </Frame>
);

/* --------------------------------- shelves --------------------------------- */
function Board() {
  return <rect x="0" y="80" width="100" height="6" rx="3" fill="#9A6A42" />;
}
const ShelfJars: Draw = () => (
  <g>
    <Board />
    {[7, 25, 43].map((x, i) => (
      <g key={x}>
        <rect x={x} y={62} width="13" height="18" rx="4" fill="#E8F3FF" opacity="0.85" />
        <rect x={x} y={70} width="13" height="10" rx="3" fill={['#7A4A2A', '#C98F58', '#5A3A22'][i]} />
        <rect x={x - 1} y={59} width="15" height="5" rx="2" fill="#6F4E37" />
      </g>
    ))}
    <g transform="translate(64 54)">
      <path d="M2 8h20l-2 18H4z" fill="#F4EDE4" />
      <path d="M12 8c-8-14 14-14 4-2" fill="#6DBF67" />
      <path d="M10 8C2 0 0 10 8 10" fill="#8ED081" />
    </g>
  </g>
);
const ShelfBooks: Draw = () => (
  <g>
    <Board />
    {[
      ['#1A8CFF', 8, 26], ['#F25F5C', 7, 22], ['#FFC83D', 9, 28], ['#7A5AF8', 6, 24], ['#4FA85A', 8, 27], ['#C98F58', 7, 21],
    ].map(([c, w, h], i, arr) => {
      const x = 6 + arr.slice(0, i).reduce((s, a) => s + (a[1] as number) + 1.5, 0);
      return <rect key={i} x={x} y={80 - (h as number)} width={w as number} height={h as number} rx="1.5" fill={c as string} />;
    })}
    <rect x="64" y="58" width="22" height="22" rx="3" fill="#FFC2CF" transform="rotate(-12 75 69)" />
    <circle cx="90" cy="74" r="6" fill="#8ED081" />
  </g>
);
const ShelfMugs: Draw = () => (
  <g>
    <Board />
    {['#FFC83D', '#1A8CFF', '#F25F5C', '#8ED081', '#7A5AF8'].map((c, i) => (
      <g key={c} transform={`translate(${4 + i * 19} 62)`}>
        <path d="M12 4c5 0 5 8 0 8" stroke={c} strokeWidth="2.5" fill="none" />
        <path d="M0 2h13v10c0 4-3 6-6.5 6S0 16 0 12z" fill={c} />
        <rect x="2" y="5" width="3" height="8" rx="1.5" fill="#fff" opacity="0.4" />
      </g>
    ))}
  </g>
);
const ShelfPlants: Draw = () => (
  <g>
    <Board />
    {[10, 44, 78].map((x, i) => (
      <g key={x} className={i % 2 ? 'sway-rev' : 'sway'} style={{ transformOrigin: `${x}px 70px` }}>
        <path d={`M${x - 8} 66h16l-2 14h-12z`} fill={['#E07A52', '#F4EDE4', '#7A5AF8'][i]} />
        <path d={`M${x} 66c-10 6-12 20-10 30M${x} 66c8 4 10 16 8 26`} stroke="#4FA85A" strokeWidth="2" fill="none" />
        {[0, 1, 2, 3].map((k) => (
          <ellipse key={k} cx={x - 6 + (k % 2) * 13} cy={74 + k * 6} rx="3.4" ry="2" fill="#6DBF67" />
        ))}
        <ellipse cx={x} cy="62" rx="9" ry="5" fill="#8ED081" />
      </g>
    ))}
  </g>
);

/* ------------------------------- accessories ------------------------------- */
const AccCakestand: Draw = () => (
  <g>
    {SH}
    <path d="M44 96h12l-2-20h-8z" fill="#E8DFF5" />
    <ellipse cx="50" cy="76" rx="34" ry="6" fill="#F4EDE4" />
    <path d="M22 72c0-14 12-22 28-22s28 8 28 22z" fill="#FFC2CF" />
    <path d="M22 62q28 8 56 0" stroke="#fff" strokeWidth="4" fill="none" />
    <circle cx="50" cy="44" r="6" fill="#F25F5C" />
    <path d="M50 38c0-4 4-6 6-6" stroke="#4FA85A" strokeWidth="2" fill="none" />
  </g>
);
const AccRecords: Draw = () => (
  <g>
    {SH}
    <rect x="10" y="62" width="80" height="32" rx="6" fill="#8A5A36" />
    <rect x="14" y="58" width="72" height="8" rx="3" fill="#B57F4E" />
    <ellipse cx="44" cy="58" rx="26" ry="7" fill="#2D2A26" />
    <ellipse cx="44" cy="58" rx="7" ry="2" fill="#F25F5C" />
    <path d="M78 50l-14 10" stroke="#B0B7C3" strokeWidth="3" strokeLinecap="round" />
    <circle cx="78" cy="50" r="4" fill="#B0B7C3" />
    <g className="float">
      <path d="M70 24v14a4 4 0 1 1-3-4V26l9-3v12a4 4 0 1 1-3-4" fill="#7A5AF8" />
    </g>
  </g>
);
const AccCandles: Draw = () => (
  <g>
    {SH}
    {[[30, 50, '#FFF4E6'], [50, 36, '#FFE3B8'], [70, 56, '#FFF4E6']].map(([x, top, c], i) => (
      <g key={i}>
        <rect x={(x as number) - 7} y={top as number} width="14" height={96 - (top as number)} rx="4" fill={c as string} />
        <path d={`M${x} ${(top as number) - 2}v-4`} stroke="#2D2A26" strokeWidth="1.5" />
        <path d={`M${x} ${(top as number) - 18}c4 6 4 10 0 12-4-2-4-6 0-12z`} fill="#FFC83D" className={i % 2 ? 'twinkle' : 'twinkle-b'} />
        <circle cx={x as number} cy={(top as number) - 10} r="10" fill="#FFE9A8" opacity="0.25" className="glow" />
      </g>
    ))}
  </g>
);
const AccTeapot: Draw = () => (
  <g>
    {SH}
    <path d="M24 56c-14-4-16 12-4 18" stroke="#1A8CFF" strokeWidth="5" fill="none" strokeLinecap="round" />
    <path d="M72 62l16-14" stroke="#1A8CFF" strokeWidth="7" strokeLinecap="round" />
    <path d="M24 60c0-14 12-22 26-22s26 8 26 22c0 20-12 34-26 34S24 80 24 60z" fill="#5AB0FF" />
    <path d="M30 62q20 8 40 0" stroke="#fff" strokeWidth="3" fill="none" />
    <ellipse cx="50" cy="38" rx="14" ry="4" fill="#2A86E0" />
    <circle cx="50" cy="32" r="4" fill="#FFC83D" />
    <path d="M86 40c-3-3 3-5 0-8" stroke="#fff" strokeWidth="2.4" fill="none" className="steam" />
  </g>
);
const AccHourglass: Draw = () => (
  <g>
    {SH}
    <rect x="26" y="16" width="48" height="8" rx="3" fill="#8A5A36" />
    <rect x="26" y="86" width="48" height="8" rx="3" fill="#8A5A36" />
    <path d="M32 24h36c0 18-14 22-14 31s14 13 14 31H32c0-18 14-22 14-31s-14-13-14-31z" fill="#E8F3FF" opacity="0.85" stroke="#C9D3E0" strokeWidth="1.5" />
    <path d="M38 30h24c-2 10-10 14-12 20-2-6-10-10-12-20z" fill="#FFC83D" />
    <path d="M36 84c4-10 10-12 14-12s10 2 14 12z" fill="#FFC83D" />
    <path d="M50 52v20" stroke="#FFC83D" strokeWidth="1.5" strokeDasharray="2 2" className="twinkle" />
  </g>
);

export const EXTRA_ART: Record<string, Draw> = {
  'table-pink': TablePink,
  'table-walnut': TableWalnut,
  'chair-stool': ChairStool,
  'chair-rattan': ChairRattan,
  'sofa-blue': SofaBlue,
  'sofa-chesterfield': SofaChesterfield,
  'sofa-pink': SofaPink,
  'sofa-green': SofaGreen,
  'plant-fern': PlantFern,
  'plant-olive': PlantOlive,
  'plant-sunflower': PlantSunflower,
  'light-pendants': LightPendants,
  'light-lantern': LightLantern,
  'light-brass': LightBrass,
  'machine-pourover': MachinePourover,
  'machine-retro': MachineRetro,
  'decor-clock': DecorClock,
  'decor-mirror': DecorMirror,
  'rug-classic': RugClassic,
  'rug-stripes': RugStripes,
  'rug-persian': RugPersian,
  'rug-cloud': RugCloud,
  'rug-leaf': RugLeaf,
  'frame-landscape': FrameLandscape,
  'frame-abstract': FrameAbstract,
  'frame-poster': FramePoster,
  'frame-cat': FrameCat,
  'shelf-jars': ShelfJars,
  'shelf-books': ShelfBooks,
  'shelf-mugs': ShelfMugs,
  'shelf-plants': ShelfPlants,
  'acc-cakestand': AccCakestand,
  'acc-records': AccRecords,
  'acc-candles': AccCandles,
  'acc-teapot': AccTeapot,
  'acc-hourglass': AccHourglass,
};

/** Extra wall patterns (pattern id `p`). */
export function extraWallPattern(id: string, p: string): ReactElement | null {
  switch (id) {
    case 'wall-lavender':
      return (
        <pattern id={p} width="24" height="10" patternUnits="userSpaceOnUse">
          <rect width="24" height="10" fill="#EEE8FF" />
          <rect width="8" height="10" fill="#DCD2FF" />
        </pattern>
      );
    case 'wall-wood':
      return (
        <pattern id={p} width="22" height="40" patternUnits="userSpaceOnUse">
          <rect width="22" height="40" fill="#C98F58" />
          <rect width="1.5" height="40" fill="#A8703E" />
          <path d="M8 6q3 8 0 16" stroke="#B57F4E" strokeWidth="1" fill="none" />
        </pattern>
      );
    case 'wall-starry':
      return (
        <pattern id={p} width="40" height="40" patternUnits="userSpaceOnUse">
          <rect width="40" height="40" fill="#2A3A72" />
          <circle cx="8" cy="10" r="1.4" fill="#FFE08A" />
          <circle cx="28" cy="24" r="1" fill="#fff" />
          <path d="M30 6l1.2 2.8L34 10l-2.8 1.2L30 14l-1.2-2.8L26 10l2.8-1.2z" fill="#FFE08A" />
          <circle cx="14" cy="32" r="1.2" fill="#C7B8FF" />
        </pattern>
      );
  }
  return null;
}

/** Extra floor patterns (pattern id `p`). */
export function extraFloorPattern(id: string, p: string): ReactElement | null {
  switch (id) {
    case 'floor-herringbone':
      return (
        <pattern id={p} width="24" height="24" patternUnits="userSpaceOnUse">
          <rect width="24" height="24" fill="#C98F58" />
          <path d="M0 12l12-12h6L6 12zM12 24L24 12v6l-6 6zM6 12l12 12h-6L0 18z" fill="#DDA56C" />
          <path d="M18 0l6 6v6L12 0z" fill="#B57F4E" />
        </pattern>
      );
    case 'floor-bluetile':
      return (
        <pattern id={p} width="28" height="28" patternUnits="userSpaceOnUse">
          <rect width="28" height="28" fill="#F7FBFF" />
          <rect x="1" y="1" width="26" height="26" rx="2" fill="#DCEBFF" />
          <path d="M14 4l10 10-10 10L4 14z" fill="#8CC6FF" />
          <circle cx="14" cy="14" r="3" fill="#1A8CFF" />
        </pattern>
      );
    case 'floor-stone':
      return (
        <pattern id={p} width="48" height="24" patternUnits="userSpaceOnUse">
          <rect width="48" height="24" fill="#B9B4AE" />
          <rect x="1" y="1" width="22" height="10" rx="3" fill="#D9D4CE" />
          <rect x="25" y="1" width="22" height="10" rx="3" fill="#CFC9C2" />
          <rect x="-11" y="13" width="22" height="10" rx="3" fill="#CFC9C2" />
          <rect x="13" y="13" width="22" height="10" rx="3" fill="#D9D4CE" />
          <rect x="37" y="13" width="22" height="10" rx="3" fill="#D9D4CE" />
        </pattern>
      );
  }
  return null;
}
