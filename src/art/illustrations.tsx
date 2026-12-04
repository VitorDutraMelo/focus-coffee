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
};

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
