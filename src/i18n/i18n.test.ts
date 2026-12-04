import { DICTIONARIES, translate } from '.';
import { CATALOG } from '../domain/catalog';
import { ACHIEVEMENTS } from '../domain/achievements';

function keys(o: unknown, prefix = ''): string[] {
  return Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => (typeof v === 'string' ? [`${prefix}${k}`] : keys(v, `${prefix}${k}.`)));
}

describe('i18n', () => {
  it('pt-BR and en-GB have exactly the same keys, none empty', () => {
    const en = keys(DICTIONARIES['en-GB']).sort();
    const pt = keys(DICTIONARIES['pt-BR']).sort();
    expect(pt).toEqual(en);
    for (const k of en) {
      expect(translate('en-GB', k as never)).not.toBe('');
      expect(translate('pt-BR', k as never)).not.toBe('');
    }
  });

  it('names every shop item and achievement in both languages', () => {
    for (const l of ['en-GB', 'pt-BR'] as const) {
      for (const i of CATALOG) expect(translate(l, `items.${i.id}` as never)).not.toBe(`items.${i.id}`);
      for (const a of ACHIEVEMENTS) expect(translate(l, `achievements.${a.id}.name` as never)).not.toContain('achievements.');
    }
  });

  it('interpolates parameters', () => {
    expect(translate('en-GB', 'focus.reward', { n: 15 })).toBe('+15 coins');
    expect(translate('pt-BR', 'focus.reward', { n: 15 })).toBe('+15 moedas');
  });
});
