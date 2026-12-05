// Colourful 3D-ish illustrations for task categories, shortcuts and achievements.
import type { AchievementId, TaskCategory } from '../domain/types';
import { CupMarkShapes } from './Brand';

export function Briefcase({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="0 0 80 64" width={size} height={(size * 64) / 80} aria-hidden="true">
      <path d="M30 12c0-4 2-6 6-6h8c4 0 6 2 6 6v4h-5v-4h-10v4h-5z" fill="#8A5A36" />
      <rect x="6" y="16" width="68" height="42" rx="9" fill="#B9773D" />
      <rect x="6" y="16" width="68" height="22" rx="9" fill="#D48C4A" />
      <rect x="6" y="34" width="68" height="4" fill="#A3652F" />
      <rect x="34" y="31" width="12" height="10" rx="3" fill="#FFC83D" />
      <path d="M12 22c6-2 12-2 18-2" stroke="#F0B47A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
export function Book({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="0 0 80 64" width={size} height={(size * 64) / 80} aria-hidden="true">
      <path d="M6 18c12-6 24-6 34 2v38c-10-8-22-8-34-2z" fill="#fff" />
      <path d="M74 18c-12-6-24-6-34 2v38c10-8 22-8 34-2z" fill="#F7F1FF" />
      <path d="M4 20v40c12-6 24-6 36 2 12-8 24-8 36-2V20" stroke="#7A5AF8" strokeWidth="4" fill="none" strokeLinejoin="round" />
      <path d="M14 28c6-2 12-2 18 0M14 36c6-2 12-2 18 0M48 28c6-2 12-2 18 0M48 36c6-2 12-2 18 0" stroke="#C7B8FF" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M58 14v14l4-3 4 3V14z" fill="#FF9AA2" />
    </svg>
  );
}
export function Dumbbell({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="0 0 80 64" width={size} height={(size * 64) / 80} aria-hidden="true">
      <rect x="22" y="28" width="36" height="8" rx="4" fill="#9AA3B2" />
      <rect x="10" y="16" width="14" height="32" rx="6" fill="#5B6CE0" />
      <rect x="56" y="16" width="14" height="32" rx="6" fill="#5B6CE0" />
      <rect x="2" y="22" width="10" height="20" rx="4" fill="#4656C8" />
      <rect x="68" y="22" width="10" height="20" rx="4" fill="#4656C8" />
      <path d="M14 20v10M60 20v10" stroke="#9AA8FF" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function CategoryArt({ category, size = 64 }: { category: TaskCategory; size?: number }) {
  if (category === 'work') return <Briefcase size={size} />;
  if (category === 'study') return <Book size={size} />;
  return <Dumbbell size={size} />;
}

/** Small round category glyph for chips. */
export function CategoryDot({ category, size = 14 }: { category: TaskCategory; size?: number }) {
  const color = { work: '#1A8CFF', study: '#7A5AF8', personal: '#4FB548' }[category];
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
      {category === 'work' && <path d="M3 6h10v7H3zM6 6V4h4v2" fill={color} stroke={color} strokeWidth="1.2" strokeLinejoin="round" />}
      {category === 'study' && <path d="M2 4c2-1 4-1 6 1 2-2 4-2 6-1v9c-2-1-4-1-6 1-2-2-4-2-6-1z" fill={color} />}
      {category === 'personal' && <path d="M8 13.5S2 10 2 6.2A3 3 0 0 1 8 5a3 3 0 0 1 6 1.2C14 10 8 13.5 8 13.5z" fill={color} />}
    </svg>
  );
}

export function ShopBag({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <path d="M4 13h24v13a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" fill="#FFF4E6" />
      <rect x="11" y="19" width="10" height="10" rx="1.5" fill="#1A8CFF" />
      <path d="M3 13l2.5-8h21l2.5 8z" fill="#F25F5C" />
      <path d="M9 5l-1.5 8M16 5v8M23 5l1.5 8" stroke="#fff" strokeWidth="3" />
    </svg>
  );
}

export function TaskBoxArt({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect x="3" y="5" width="26" height="24" rx="6" fill="#7A5AF8" />
      <rect x="3" y="3" width="26" height="24" rx="6" fill="#9B82FF" />
      <path d="M10 15l4 4 8-8" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const BADGE: Record<AchievementId, { ring: string; fill: string }> = {
  firstCoffee: { ring: '#C98F58', fill: '#FFE3B8' },
  productiveDay: { ring: '#1A8CFF', fill: '#D6EBFF' },
  taskMaster: { ring: '#7A5AF8', fill: '#E7E0FF' },
  cozyUpgrade: { ring: '#E8A91E', fill: '#FFF1C2' },
  onFire: { ring: '#FF7A2F', fill: '#FFE1CC' },
  coffeeLover: { ring: '#F25F7A', fill: '#FFDDE4' },
  deepFocus: { ring: '#3E8E8E', fill: '#D3F1EE' },
  coffeeMaster: { ring: '#B8860B', fill: '#FFE89A' },
  marathon: { ring: '#E0533F', fill: '#FFDCD4' },
  fiftyHours: { ring: '#2E6FD8', fill: '#D9E6FF' },
  goalGetter: { ring: '#4FB548', fill: '#DDF5D8' },
  goalStreak: { ring: '#2F9E6A', fill: '#D2F2E3' },
  weeklyWin: { ring: '#1A8CFF', fill: '#E0F0FF' },
  twoWeeks: { ring: '#FF8A3D', fill: '#FFE6D2' },
  monthStreak: { ring: '#D9462F', fill: '#FFD9CF' },
  cozyCorner: { ring: '#C98F58', fill: '#FCE9D4' },
  coffeeHouse: { ring: '#8A5A36', fill: '#F1DFCB' },
  premiumCafe: { ring: '#6244E0', fill: '#E4DEFF' },
  dreamCoffee: { ring: '#D4A017', fill: '#FFF0B8' },
  collector: { ring: '#3E8E8E', fill: '#D6F0EE' },
  designer: { ring: '#E05A9A', fill: '#FFDDEC' },
  stylist: { ring: '#B35FD6', fill: '#F3E0FB' },
  catLover: { ring: '#F2A04E', fill: '#FFEBD4' },
  firstMission: { ring: '#5B6CE0', fill: '#E0E4FF' },
  missionPro: { ring: '#3A4BC2', fill: '#D7DCFF' },
  taskLegend: { ring: '#5E40D8', fill: '#E3DCFF' },
  earlyBird: { ring: '#F2B01E', fill: '#FFF3C8' },
  nightOwl: { ring: '#2A3A78', fill: '#D6DCF5' },
  bigSpender: { ring: '#C98A12', fill: '#FFEBB0' },
};

const Star = ({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) => (
  <path
    d={`M${x} ${y - r}l${r * 0.29} ${r * 0.6} ${r * 0.66} ${r * 0.09}-${r * 0.48} ${r * 0.46} ${r * 0.12} ${r * 0.65}-${r * 0.59}-${r * 0.31}-${r * 0.59} ${r * 0.31} ${r * 0.12}-${r * 0.65}-${r * 0.48}-${r * 0.46} ${r * 0.66}-${r * 0.09}z`}
    fill={fill}
  />
);

const Flame = ({ x, y, k = 1, num }: { x: number; y: number; k?: number; num?: string }) => (
  <g>
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d="M12 2.5c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.8 1.4-4.2 2.4-5.4.2 1.6 1 2.6 2 3-.6-3.4-.4-6 1.1-8.6z" fill="#FF7A2F" />
      <path d="M12 11c.8 2 3 2.8 3 5.4a3 3 0 0 1-6 0c0-1.5.8-2.5 1.6-3.2.1.8.5 1.3 1 1.5-.2-1.4 0-2.6.4-3.7z" fill="#FFC83D" />
    </g>
    {num && (
      <text x="50" y="80" textAnchor="middle" fontSize="15" fontWeight="800" fill="#2D2A26" fontFamily="Fredoka, sans-serif">
        {num}
      </text>
    )}
  </g>
);

const House = ({ roof, body, floors = 1 }: { roof: string; body: string; floors?: number }) => (
  <g>
    <rect x="30" y={72 - floors * 14} width="40" height={floors * 14} rx="3" fill={body} />
    <path d={`M24 ${74 - floors * 14}l26-18 26 18z`} fill={roof} />
    <rect x="45" y="58" width="10" height="14" rx="2" fill="#6F4E37" />
    {floors > 1 && <rect x="35" y="48" width="9" height="8" rx="2" fill="#8ED0FF" />}
    {floors > 1 && <rect x="56" y="48" width="9" height="8" rx="2" fill="#8ED0FF" />}
  </g>
);

const Target = ({ ring }: { ring: string }) => (
  <g>
    <circle cx="50" cy="50" r="22" fill="#fff" />
    <circle cx="50" cy="50" r="15" fill={ring} />
    <circle cx="50" cy="50" r="8" fill="#fff" />
    <circle cx="50" cy="50" r="3.5" fill={ring} />
  </g>
);

function BadgeGlyph({ id }: { id: AchievementId }) {
  switch (id) {
    case 'firstCoffee':
      return (
        <g transform="translate(18 16) scale(0.53)">
          <CupMarkShapes />
        </g>
      );
    case 'productiveDay':
      return (
        <g>
          <circle cx="50" cy="48" r="16" fill="#FFC83D" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="48" y="20" width="4" height="9" rx="2" fill="#FFC83D" transform={`rotate(${a} 50 48)`} />
          ))}
          <text x="50" y="54" textAnchor="middle" fontSize="17" fontWeight="800" fill="#fff" fontFamily="Fredoka, sans-serif">3</text>
        </g>
      );
    case 'taskMaster':
      return (
        <g>
          <rect x="30" y="26" width="40" height="44" rx="8" fill="#7A5AF8" />
          <rect x="40" y="22" width="20" height="9" rx="4" fill="#5E40D8" />
          <path d="M38 50l8 8 16-17" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'cozyUpgrade':
      return (
        <g transform="translate(22 22) scale(0.56)">
          <path d="M18 30c0-14 14-20 32-20s32 6 32 20v30H18z" fill="#F5B52A" />
          <rect x="20" y="56" width="60" height="28" rx="10" fill="#FFC83D" />
          <rect x="6" y="46" width="20" height="40" rx="10" fill="#E8A91E" />
          <rect x="74" y="46" width="20" height="40" rx="10" fill="#E8A91E" />
        </g>
      );
    case 'onFire':
      return (
        <g transform="translate(26 22) scale(2)">
          <path d="M12 2.5c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.8 1.4-4.2 2.4-5.4.2 1.6 1 2.6 2 3-.6-3.4-.4-6 1.1-8.6z" fill="#FF7A2F" />
          <path d="M12 11c.8 2 3 2.8 3 5.4a3 3 0 0 1-6 0c0-1.5.8-2.5 1.6-3.2.1.8.5 1.3 1 1.5-.2-1.4 0-2.6.4-3.7z" fill="#FFC83D" />
        </g>
      );
    case 'coffeeLover':
      return (
        <g>
          <path d="M50 72S26 58 26 40a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 18-24 32-24 32z" fill="#F25F7A" />
          <ellipse cx="40" cy="38" rx="5" ry="3" fill="#fff" opacity="0.6" />
        </g>
      );
    case 'deepFocus':
      return (
        <g>
          <circle cx="50" cy="50" r="22" fill="#fff" stroke="#3E8E8E" strokeWidth="5" />
          <path d="M50 36v15l10 6" stroke="#2D2A26" strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <circle cx="50" cy="51" r="3" fill="#2D2A26" />
        </g>
      );
    case 'coffeeMaster':
      return (
        <g>
          <path d="M28 36l10 10 12-18 12 18 10-10-4 30H32z" fill="#FFC83D" stroke="#B8860B" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="50" cy="28" r="4" fill="#F25F7A" />
          <rect x="32" y="64" width="36" height="7" rx="3" fill="#E8A91E" />
        </g>
      );
    case 'marathon':
      return (
        <g>
          <path d="M28 64c4-10 14-12 22-8l14-10 6 6-12 12c-2 6-8 10-16 10H30z" fill="#E0533F" />
          <path d="M30 72h30" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
          <path d="M44 58h10M46 64h10" stroke="#FFDCD4" strokeWidth="2.4" strokeLinecap="round" />
          <text x="62" y="40" textAnchor="middle" fontSize="15" fontWeight="800" fill="#2D2A26" fontFamily="Fredoka, sans-serif">90</text>
        </g>
      );
    case 'fiftyHours':
      return (
        <g>
          <path d="M36 26h28M36 74h28" stroke="#2E6FD8" strokeWidth="5" strokeLinecap="round" />
          <path d="M39 28c0 14 22 14 22 22s-22 8-22 22h22c0-14-22-14-22-22s22-8 22-22z" fill="#fff" stroke="#2E6FD8" strokeWidth="3" strokeLinejoin="round" />
          <path d="M44 68h12l-6-8z" fill="#FFC83D" />
          <path d="M45 34h10l-5 6z" fill="#FFC83D" />
        </g>
      );
    case 'goalGetter':
      return <Target ring="#4FB548" />;
    case 'goalStreak':
      return (
        <g>
          <Target ring="#2F9E6A" />
          <path d="M40 50l7 7 14-14" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case 'weeklyWin':
      return (
        <g>
          <rect x="28" y="30" width="44" height="40" rx="7" fill="#fff" stroke="#1A8CFF" strokeWidth="3" />
          <rect x="28" y="30" width="44" height="11" rx="5" fill="#1A8CFF" />
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <circle key={i} cx={34 + (i % 4) * 10.5} cy={i < 4 ? 50 : 61} r="3.2" fill={i < 6 ? '#4FB548' : '#FFC83D'} />
          ))}
        </g>
      );
    case 'twoWeeks':
      return <Flame x={30} y={18} k={1.7} num="14" />;
    case 'monthStreak':
      return (
        <g>
          <Flame x={20} y={22} k={1.3} />
          <Flame x={46} y={18} k={1.6} />
          <text x="50" y="82" textAnchor="middle" fontSize="15" fontWeight="800" fill="#2D2A26" fontFamily="Fredoka, sans-serif">30</text>
        </g>
      );
    case 'cozyCorner':
      return (
        <g>
          <House roof="#C98F58" body="#FFF4E6" />
          <path d="M28 40l6 6 6-6 6 6 6-6 6 6 6-6 6 6" stroke="#F25F7A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case 'coffeeHouse':
      return <House roof="#8A5A36" body="#FFE3B8" floors={2} />;
    case 'premiumCafe':
      return (
        <g>
          <House roof="#6244E0" body="#FFF4E6" floors={2} />
          <path d="M24 46h52" stroke="#E8B92E" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'dreamCoffee':
      return (
        <g>
          <path d="M30 30c-8 0-12 12-4 16 0 0 0 0 0 0M70 30c8 0 12 12 4 16" fill="#fff" />
          <ellipse cx="38" cy="66" rx="14" ry="8" fill="#fff" />
          <ellipse cx="62" cy="66" rx="14" ry="8" fill="#fff" />
          <g transform="translate(28 22) scale(0.36)">
            <CupMarkShapes />
          </g>
          <Star x={28} y={32} r={7} fill="#FFC83D" />
          <Star x={74} y={30} r={5} fill="#FFC83D" />
        </g>
      );
    case 'collector':
      return (
        <g>
          <rect x="24" y="34" width="22" height="18" rx="4" fill="#3E8E8E" />
          <rect x="54" y="34" width="22" height="18" rx="4" fill="#FFC83D" />
          <rect x="24" y="56" width="22" height="18" rx="4" fill="#F25F7A" />
          <rect x="54" y="56" width="22" height="18" rx="4" fill="#7A5AF8" />
        </g>
      );
    case 'designer':
      return (
        <g>
          <path d="M30 70l30-30 8 8-30 30H30z" fill="#E05A9A" />
          <path d="M60 40l6-6a6 6 0 0 1 8 8l-6 6z" fill="#6F4E37" />
          <circle cx="36" cy="34" r="6" fill="#FFC83D" />
          <circle cx="48" cy="28" r="5" fill="#1A8CFF" />
          <circle cx="28" cy="46" r="5" fill="#8ED081" />
        </g>
      );
    case 'stylist':
      return (
        <g>
          <path d="M30 40l10-12h20l10 12-8 6v26H38V46z" fill="#B35FD6" />
          <path d="M40 28q10 10 20 0" fill="#F3E0FB" />
          <Star x={50} y={56} r={8} fill="#FFC83D" />
        </g>
      );
    case 'catLover':
      return (
        <g>
          <path d="M30 40l2-16 12 10zM70 40l-2-16-12 10z" fill="#F2A04E" />
          <ellipse cx="50" cy="52" rx="22" ry="18" fill="#FFFDF8" />
          <path d="M36 52q4-4 8 0M56 52q4-4 8 0" stroke="#2D2A26" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M48 58l2 2 2-2z" fill="#E98A8A" />
          <path d="M50 76S40 70 40 64a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-10 12-10 12z" fill="#F25F7A" />
        </g>
      );
    case 'firstMission':
      return (
        <g>
          <path d="M34 26v52" stroke="#6F4E37" strokeWidth="4" strokeLinecap="round" />
          <path d="M36 28h32l-8 10 8 10H36z" fill="#5B6CE0" />
          <Star x={50} y={38} r={5} fill="#FFC83D" />
        </g>
      );
    case 'missionPro':
      return (
        <g>
          <path d="M28 28v50M48 24v54" stroke="#6F4E37" strokeWidth="3.4" strokeLinecap="round" />
          <path d="M30 30h20l-5 7 5 7H30z" fill="#3A4BC2" />
          <path d="M50 26h22l-6 8 6 8H50z" fill="#FFC83D" />
          <text x="62" y="70" textAnchor="middle" fontSize="16" fontWeight="800" fill="#2D2A26" fontFamily="Fredoka, sans-serif">25</text>
        </g>
      );
    case 'taskLegend':
      return (
        <g>
          <rect x="30" y="26" width="40" height="44" rx="8" fill="#5E40D8" />
          <path d="M38 40l5 5 9-9M38 56l5 5 9-9" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <Star x={66} y={28} r={10} fill="#FFC83D" />
        </g>
      );
    case 'earlyBird':
      return (
        <g>
          <path d="M22 66a28 28 0 0 1 56 0z" fill="#FFC83D" />
          {[-60, -30, 0, 30, 60].map((a) => (
            <rect key={a} x="48.5" y="26" width="3" height="8" rx="1.5" fill="#F2B01E" transform={`rotate(${a} 50 66)`} />
          ))}
          <path d="M20 68h60" stroke="#F2B01E" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'nightOwl':
      return (
        <g>
          <circle cx="44" cy="46" r="18" fill="#FFF4D6" />
          <circle cx="52" cy="40" r="16" fill="#D6DCF5" />
          <Star x={66} y={58} r={6} fill="#FFC83D" />
          <Star x={70} y={34} r={4} fill="#FFC83D" />
          <Star x={34} y={68} r={4} fill="#FFC83D" />
        </g>
      );
    case 'bigSpender':
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <ellipse cx="50" cy={68 - i * 9} rx="18" ry="6" fill="#C98A12" />
              <ellipse cx="50" cy={66 - i * 9} rx="18" ry="6" fill="#FFC83D" />
            </g>
          ))}
          <Star x={50} y={48} r={5} fill="#FFE9A8" />
          <path d="M66 30l4 8M74 40l-6 0" stroke="#FFC83D" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
  }
}

export function AchievementBadge({ id, unlocked, size = 64 }: { id: AchievementId; unlocked: boolean; size?: number }) {
  const c = BADGE[id];
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={unlocked ? undefined : { filter: 'grayscale(1)', opacity: 0.45 }}>
      <path d="M30 78l-8 18 14-4 6 10 8-20zM70 78l8 18-14-4-6 10-8-20z" fill={c.ring} opacity="0.85" />
      <circle cx="50" cy="50" r="42" fill={c.ring} />
      <circle cx="50" cy="50" r="35" fill={c.fill} />
      <path d="M24 34a30 30 0 0 1 16-14" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.7" fill="none" />
      <BadgeGlyph id={id} />
    </svg>
  );
}

export function TargetArt({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <circle cx="15" cy="17" r="12" fill="#F25F5C" />
      <circle cx="15" cy="17" r="8.5" fill="#fff" />
      <circle cx="15" cy="17" r="5" fill="#F25F5C" />
      <path d="M15 17L27 5" stroke="#6F4E37" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M24 4l4 0-1 4z" fill="#FFC83D" />
    </svg>
  );
}

export function MissionArt({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <rect x="5" y="4" width="22" height="26" rx="5" fill="#E9DCCB" />
      <rect x="5" y="3" width="22" height="25" rx="5" fill="#FFF4E6" />
      <rect x="11" y="1" width="10" height="5" rx="2.5" fill="#6F4E37" />
      <path d="M10 13l2.5 2.5 4.5-5" stroke="#4FA85A" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 21h12" stroke="#C9B8A4" strokeWidth="2.6" strokeLinecap="round" />
      <circle cx="25" cy="25" r="6" fill="#FFC83D" />
      <path d="M25 21.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#fff" />
    </svg>
  );
}

export function PaletteArt({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
      <path d="M16 3C8.8 3 3 8.4 3 15.2 3 22 8.6 29 15 29c2 0 2.6-1.4 2-3-.7-1.8.5-3.2 2.4-3.2H23c3.4 0 6-2.6 6-6C29 9 23.2 3 16 3z" fill="#FFE3B8" />
      <circle cx="9" cy="15" r="2.6" fill="#F25F5C" />
      <circle cx="12" cy="9" r="2.6" fill="#1A8CFF" />
      <circle cx="19" cy="8" r="2.6" fill="#8ED081" />
      <circle cx="24" cy="13" r="2.6" fill="#7A5AF8" />
    </svg>
  );
}

export const MUG_COLORS: Record<string, [string, string]> = {
  'mug-sunrise': ['#FF9F7A', '#FFD9A0'],
  'mug-ocean': ['#1A8CFF', '#8ED0FF'],
  'mug-forest': ['#3E7D5A', '#8ED081'],
  'mug-berry': ['#C2185B', '#FF9AB8'],
  'mug-night': ['#2A3A78', '#FFE066'],
  'mug-honey': ['#E8A91E', '#FFE08A'],
  'mug-mint': ['#5BB49B', '#D2F2E3'],
  'mug-galaxy': ['#5E40D8', '#FFB3C4'],
  'mug-rose': ['#E98AA0', '#FFF4E6'],
  'mug-cocoa': ['#6F4E37', '#E2B07A'],
  'mug-sky': ['#8ED0FF', '#FFFFFF'],
  'mug-gold': ['#D4A017', '#FFF0B8'],
};

/** Collectible mug (claimed through weekly missions). */
export function MugArt({ id, size = 48, owned = true }: { id: string; size?: number; owned?: boolean }) {
  const [body, accent] = MUG_COLORS[id] ?? ['#C9B8A4', '#FFF4E6'];
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" style={owned ? undefined : { filter: 'grayscale(1)', opacity: 0.35 }}>
      <ellipse cx="22" cy="43" rx="16" ry="3" fill="#000" opacity="0.12" />
      <path d="M34 18c8 0 9 12 0 12" stroke={body} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      <path d="M8 12h28v20c0 6-4 10-10 10h-8c-6 0-10-4-10-10z" fill={body} />
      <ellipse cx="22" cy="12" rx="14" ry="3.5" fill={accent} />
      <path d="M12 22h20M14 28h16" stroke={accent} strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
      <path d="M12 16v14" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

/** Golden crown used for Premium (original art). */
export function CrownArt({ size = 40 }: { size?: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <ellipse cx="24" cy="42" rx="16" ry="3" fill="#000" opacity="0.12" />
      <path d="M8 34 5 14l10 8 9-13 9 13 10-8-3 20z" fill="#FFC83D" stroke="#E8A91E" strokeWidth="2" strokeLinejoin="round" />
      <rect x="8" y="33" width="32" height="6" rx="2" fill="#E8A91E" />
      <circle cx="24" cy="24" r="3.4" fill="#7A5AF8" />
      <circle cx="14" cy="27" r="2.4" fill="#F25F5C" />
      <circle cx="34" cy="27" r="2.4" fill="#4FA85A" />
      <circle cx="5" cy="14" r="2.4" fill="#FFE08A" />
      <circle cx="24" cy="9" r="2.4" fill="#FFE08A" />
      <circle cx="43" cy="14" r="2.4" fill="#FFE08A" />
      <path d="M12 31q12-3 24 0" stroke="#FFF4C2" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}
