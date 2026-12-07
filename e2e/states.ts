// Seed states for the responsive audit: realistic, with the longest names the app accepts.
import { reduce, createInitialState } from '../src/domain/game';
import { CURRENT_SCHEMA_VERSION } from '../src/storage/migrations';
import type { GameState, ThemePref } from '../src/domain/types';

export type Locale = 'pt-BR' | 'en-GB';
const MIN = 60_000;
const DAY = 86_400_000;

function iso(t: number) {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function richState(locale: Locale, theme: ThemePref, now = Date.now()): GameState {
  let s = createInitialState(locale, now - 20 * DAY);
  const r = (a: Parameters<typeof reduce>[1]) => {
    s = reduce(s, a).state;
  };
  // Longest allowed names (30 / 40 characters) to catch clipped text.
  r({ type: 'onboard', name: locale === 'pt-BR' ? 'Maria Fernanda Albuquerque Sa' : 'Alexandra Montgomery-Whitfield', cafeName: locale === 'pt-BR' ? 'Cafeteria Aconchegante do Grão Dourado' : 'The Cosy Golden Bean Coffee House & Co', characterId: 'mia', locale, now: now - 20 * DAY });
  for (let d = 14; d >= 1; d--) {
    const start = now - d * DAY - 3 * 3_600_000;
    r({ type: 'startTimer', id: `s${d}`, kind: 'focus', minutes: d % 3 === 0 ? 50 : 25, taskId: null, now: start });
    r({ type: 'tick', now: start + (d % 3 === 0 ? 50 : 25) * MIN });
    r({ type: 'dismissReward' });
  }
  const tasks: [string, 'work' | 'study' | 'personal', 'low' | 'medium' | 'high', number | null, string | null][] =
    locale === 'pt-BR'
      ? [
          ['Finalizar a proposta completa do projeto de pesquisa para enviar à orientadora antes da reunião de sexta-feira', 'work', 'high', 1, '14:30'],
          ['Revisar anotações para a prova', 'study', 'medium', 3, null],
          ['Treino de 30 minutos', 'personal', 'low', null, null],
          ['Responder e-mails', 'work', 'medium', 0, '09:00'],
        ]
      : [
          ['Finish the complete research project proposal to send to the supervisor before the Friday meeting', 'work', 'high', 1, '14:30'],
          ['Review notes for the exam', 'study', 'medium', 3, null],
          ['30-minute workout', 'personal', 'low', null, null],
          ['Reply to e-mails', 'work', 'medium', 0, '09:00'],
        ];
  tasks.forEach(([title, category, priority, inDays, time], i) =>
    r({ type: 'addTask', id: `t${i}`, input: { title, category, priority, dueDate: inDays === null ? null : iso(now + inDays * DAY), dueTime: time }, now: now - DAY }),
  );
  s = { ...s, settings: { ...s.settings, theme, sound: false, notifications: false }, pendingReward: null, pendingAchievements: [], pendingCelebrations: [], wallet: { ...s.wallet, balance: 98_765 } };
  return s;
}

export function envelope(state: GameState) {
  return { schemaVersion: CURRENT_SCHEMA_VERSION, revision: 1, savedAt: Date.now(), state };
}
