// Barista and mascot customisation options. Colours are data (hex) so the art layer
// and validation share one source of truth. Some options unlock with café stages.
import type { AvatarStyle, CatCoat, CharacterId, Expression, FaceAccessory, HairStyle, HatStyle, PetStyle } from './types';

export const SKINS: Record<string, [string, string]> = {
  porcelain: ['#FFE3CF', '#F5C9AE'],
  peach: ['#FFD9BE', '#F5BFA0'],
  sand: ['#F7CFAE', '#E8B691'],
  honey: ['#E8B48E', '#D49A73'],
  caramel: ['#C68A5F', '#AD744C'],
  cocoa: ['#9A6343', '#7F4E33'],
  espresso: ['#6E432C', '#573321'],
};

export const HAIR_COLORS: Record<string, [string, string]> = {
  chestnut: ['#6B3F26', '#4E2C1A'],
  black: ['#2F2420', '#1E1715'],
  ink: ['#231915', '#140E0B'],
  ginger: ['#D9773A', '#B65E28'],
  blonde: ['#E8C36A', '#C9A24A'],
  silver: ['#C9C6CF', '#A6A2AE'],
  lilac: ['#B39DFF', '#8F76E8'],
  mint: ['#7FD1B9', '#5BB49B'],
};

/** Hats, clothes and aprons share this palette. */
export const CLOTH: Record<string, [string, string]> = {
  yellow: ['#FFC83D', '#E8A91E'],
  blue: ['#1A8CFF', '#0F6ED1'],
  purple: ['#7A5AF8', '#5E40D8'],
  green: ['#8ED081', '#6CB35F'],
  coral: ['#F25F5C', '#C94643'],
  cream: ['#FFF4E6', '#E9DCCB'],
  white: ['#FFFFFF', '#E6E1DA'],
  slate: ['#5A6B8C', '#46546F'],
  brown: ['#6F4E37', '#573D2B'],
  forest: ['#3E7D5A', '#2F6045'],
  pink: ['#FFB3C4', '#E98AA0'],
};

export const HAIR_STYLES: HairStyle[] = ['bun', 'short', 'curly', 'fluffy', 'long', 'pony'];
export const HATS: HatStyle[] = ['none', 'beret', 'cap', 'headband', 'beanie', 'bow', 'crown'];
export const ACCESSORIES: FaceAccessory[] = ['none', 'glasses', 'roundGlasses', 'freckles', 'earrings', 'headphones'];
export const EXPRESSIONS: Expression[] = ['happy', 'smile', 'wink', 'sleepy'];

/** Options that open up as the café evolves (all others are available from the start). */
export const STAGE_LOCKS: Record<string, number> = {
  'hat:crown': 5,
  'hat:bow': 2,
  'accessory:headphones': 3,
  'hair:lilac': 4,
  'hair:mint': 4,
  'bed:basket': 2,
  'bed:box': 3,
  'petAccessory:scarf': 3,
  'toy:fish': 4,
};

export function optionLocked(kind: string, value: string, stage: number): number | null {
  const need = STAGE_LOCKS[`${kind}:${value}`];
  return need && stage < need ? need : null;
}

/** The four original baristas, expressed as styles (renders exactly like V1.0). */
export const PRESET_STYLES: Record<CharacterId, AvatarStyle> = {
  mia: { skin: 'peach', hair: 'chestnut', hairStyle: 'bun', hat: 'beret', hatColor: 'yellow', outfit: 'cream', apron: 'slate', accessory: 'none', expression: 'happy' },
  leo: { skin: 'honey', hair: 'black', hairStyle: 'short', hat: 'cap', hatColor: 'blue', outfit: 'white', apron: 'brown', accessory: 'none', expression: 'happy' },
  sol: { skin: 'cocoa', hair: 'ink', hairStyle: 'curly', hat: 'headband', hatColor: 'purple', outfit: 'cream', apron: 'forest', accessory: 'none', expression: 'happy' },
  kai: { skin: 'sand', hair: 'ginger', hairStyle: 'fluffy', hat: 'beanie', hatColor: 'green', outfit: 'white', apron: 'purple', accessory: 'none', expression: 'happy' },
};

export function styleOf(characterId: CharacterId, style: AvatarStyle | null): AvatarStyle {
  return style ?? PRESET_STYLES[characterId];
}

export function isValidStyle(s: AvatarStyle): boolean {
  return (
    !!SKINS[s.skin] &&
    !!HAIR_COLORS[s.hair] &&
    HAIR_STYLES.includes(s.hairStyle) &&
    HATS.includes(s.hat) &&
    !!CLOTH[s.hatColor] &&
    !!CLOTH[s.outfit] &&
    !!CLOTH[s.apron] &&
    ACCESSORIES.includes(s.accessory) &&
    EXPRESSIONS.includes(s.expression)
  );
}

export const COATS: Record<CatCoat, { base: string; shade: string; patchA: string; patchB: string }> = {
  calico: { base: '#FFFDF8', shade: '#F1E6D8', patchA: '#F2A04E', patchB: '#6F4E37' },
  ginger: { base: '#FBC98E', shade: '#EDB373', patchA: '#E8913A', patchB: '#D9773A' },
  black: { base: '#3C3742', shade: '#2E2A33', patchA: '#2A2530', patchB: '#2A2530' },
  grey: { base: '#C4C7D0', shade: '#AEB2BD', patchA: '#8E93A0', patchB: '#777C8A' },
  cream: { base: '#FFF3E0', shade: '#F3E2C6', patchA: '#F3D7B0', patchB: '#E8C79A' },
  tuxedo: { base: '#FFFDF8', shade: '#F1E6D8', patchA: '#2F2A33', patchB: '#2F2A33' },
};
export const PET_BEDS: PetStyle['bed'][] = ['none', 'cushion', 'basket', 'box'];
export const PET_ACCESSORIES: PetStyle['accessory'][] = ['none', 'bow', 'bell', 'scarf'];
export const PET_TOYS: PetStyle['toy'][] = ['none', 'yarn', 'mouse', 'fish'];

export function defaultPet(): PetStyle {
  return { coat: 'calico', bed: 'none', accessory: 'none', toy: 'none' };
}

export function isValidPet(p: PetStyle): boolean {
  return !!COATS[p.coat] && PET_BEDS.includes(p.bed) && PET_ACCESSORIES.includes(p.accessory) && PET_TOYS.includes(p.toy);
}
