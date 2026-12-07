import { useState, type ReactNode } from 'react';
import { Barista } from '../art/Barista';
import { SleepingCat } from '../art/Cat';
import { IconCheck, IconLock } from '../art/icons';
import { PaletteArt } from '../art/illustrations';
import { Button, Card, Chip, PageHeader, useToast } from '../components/ui';
import { ACCESSORIES, CLOTH, COATS, EXPRESSIONS, HAIR_COLORS, HAIR_STYLES, HATS, optionLocked, PET_ACCESSORIES, PET_BEDS, PET_TOYS, SKINS, styleOf } from '../domain/customize';
import { cafeStage } from '../domain/evolution';
import type { AvatarStyle, CharacterId, PetStyle } from '../domain/types';
import { useI18n } from '../i18n';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

const CHARACTERS: CharacterId[] = ['mia', 'leo', 'sol', 'kai'];

export function Customize() {
  const { state, act } = useGame();
  const { t } = useI18n();
  const toast = useToast();
  const stage = cafeStage(state);
  const [tab, setTab] = useState<'barista' | 'mascot'>('barista');
  const [look, setLook] = useState<AvatarStyle>(styleOf(state.profile.characterId, state.profile.style));
  const [pet, setPet] = useState<PetStyle>(state.profile.pet);
  const locked = (kind: string, v: string) => optionLocked(kind, v, stage);
  const saved = () => toast(t('customize.saved'), { icon: <IconCheck size={18} className="text-green-dark" /> });

  const upd = (patch: Partial<AvatarStyle>) => setLook({ ...look, ...patch });
  const updPet = (patch: Partial<PetStyle>) => setPet({ ...pet, ...patch });

  const chips = <T extends string>(kind: string, values: readonly T[], current: T, label: (v: T) => string, on: (v: T) => void) => (
    <div className="flex flex-wrap gap-2">
      {values.map((v) => {
        const need = locked(kind, v);
        return (
          <Chip key={v} active={current === v} onClick={() => (need ? toast(t('customize.lockedStage', { n: need }), { icon: <IconLock size={18} /> }) : on(v))} className={need ? 'opacity-60' : ''}>
            {need && <IconLock size={14} />}
            {label(v)}
          </Chip>
        );
      })}
    </div>
  );

  const swatches = (kind: string, palette: Record<string, [string, string]>, current: string, on: (v: string) => void, label: string) => (
    <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={label}>
      {Object.entries(palette).map(([key, [c, shade]]) => {
        const need = locked(kind, key);
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={current === key}
            aria-label={need ? `${key} — ${t('customize.lockedStage', { n: need })}` : key}
            onClick={() => (need ? toast(t('customize.lockedStage', { n: need }), { icon: <IconLock size={18} /> }) : on(key))}
            className={`relative grid size-10 place-items-center rounded-full border-2 transition ${current === key ? 'border-blue ring-2 ring-blue' : 'border-surface shadow-soft'}`}
            style={{ background: `linear-gradient(135deg, ${c} 55%, ${shade} 55%)` }}
          >
            {need && <IconLock size={14} className="text-ink" />}
          </button>
        );
      })}
    </div>
  );

  const coatPalette = Object.fromEntries(Object.entries(COATS).map(([k, v]) => [k, [v.base, v.patchA] as [string, string]]));

  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-4xl px-4">
        <PageHeader title={t('customize.title')} icon={<PaletteArt size={34} />} onBack={() => navigate('profile')} backLabel={t('common.back')} />
        <div role="tablist" className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-tint/5 p-1">
          {(['barista', 'mascot'] as const).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`h-10 rounded-full font-display text-sm font-semibold ${tab === k ? 'bg-surface shadow-soft' : 'text-muted'}`}>
              {t(`customize.${k}`)}
            </button>
          ))}
        </div>

        {tab === 'barista' ? (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
            <Card className="grid place-items-center bg-gradient-to-b from-cream to-cream-dark p-5 lg:sticky lg:top-5 lg:self-start">
              <Barista id={state.profile.characterId} look={look} className="h-56 w-auto" />
              <div className="mt-4 grid grid-cols-1 w-full gap-2">
                <Button
                  onClick={() => {
                    if (!act({ type: 'setStyle', style: look })) saved();
                  }}
                >
                  {t('customize.save')}
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => {
                    act({ type: 'setStyle', style: null });
                    setLook(styleOf(state.profile.characterId, null));
                  }}
                >
                  {t('customize.reset')}
                </Button>
              </div>
            </Card>
            <Card className="grid grid-cols-1 gap-5 p-5">
              <Group title={t('customize.presets')}>
                <div className="flex flex-wrap gap-2">
                  {CHARACTERS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        act({ type: 'updateProfile', characterId: c });
                        setLook(styleOf(c, null));
                      }}
                      className={`flex flex-col items-center rounded-2xl p-2 ${state.profile.characterId === c && !state.profile.style ? 'bg-blue-light ring-2 ring-blue' : 'bg-cream'}`}
                    >
                      <Barista id={c} className="h-16 w-auto" />
                      <span className="text-xs font-semibold">{t(`characters.${c}`)}</span>
                    </button>
                  ))}
                </div>
              </Group>
              <Group title={t('customize.skin')}>{swatches('skin', SKINS, look.skin, (v) => upd({ skin: v }), t('customize.skin'))}</Group>
              <Group title={t('customize.hair')}>{chips('hairStyle', HAIR_STYLES, look.hairStyle, (v) => t(`customize.hairStyles.${v}`), (v) => upd({ hairStyle: v }))}</Group>
              <Group title={t('customize.hairColor')}>{swatches('hair', HAIR_COLORS, look.hair, (v) => upd({ hair: v }), t('customize.hairColor'))}</Group>
              <Group title={t('customize.hat')}>{chips('hat', HATS, look.hat, (v) => t(`customize.hats.${v}`), (v) => upd({ hat: v }))}</Group>
              <Group title={t('customize.hatColor')}>{swatches('hatColor', CLOTH, look.hatColor, (v) => upd({ hatColor: v }), t('customize.hatColor'))}</Group>
              <Group title={t('customize.outfit')}>{swatches('outfit', CLOTH, look.outfit, (v) => upd({ outfit: v }), t('customize.outfit'))}</Group>
              <Group title={t('customize.apron')}>{swatches('apron', CLOTH, look.apron, (v) => upd({ apron: v }), t('customize.apron'))}</Group>
              <Group title={t('customize.accessory')}>{chips('accessory', ACCESSORIES, look.accessory, (v) => t(`customize.accessories.${v}`), (v) => upd({ accessory: v }))}</Group>
              <Group title={t('customize.expression')}>{chips('expression', EXPRESSIONS, look.expression, (v) => t(`customize.expressions.${v}`), (v) => upd({ expression: v }))}</Group>
            </Card>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
            <Card className="grid place-items-center bg-gradient-to-b from-cream to-cream-dark p-5 lg:sticky lg:top-5 lg:self-start">
              <SleepingCat pet={pet} className="w-56" />
              <Button
                className="mt-4 w-full"
                onClick={() => {
                  if (!act({ type: 'setPet', pet })) saved();
                }}
              >
                {t('customize.save')}
              </Button>
            </Card>
            <Card className="grid grid-cols-1 gap-5 p-5">
              <Group title={t('customize.coat')}>{swatches('coat', coatPalette, pet.coat, (v) => updPet({ coat: v as PetStyle['coat'] }), t('customize.coat'))}</Group>
              <Group title={t('customize.bed')}>{chips('bed', PET_BEDS, pet.bed, (v) => t(`customize.beds.${v}`), (v) => updPet({ bed: v }))}</Group>
              <Group title={t('customize.petAccessory')}>{chips('petAccessory', PET_ACCESSORIES, pet.accessory, (v) => t(`customize.petAccessories.${v}`), (v) => updPet({ accessory: v }))}</Group>
              <Group title={t('customize.toy')}>{chips('toy', PET_TOYS, pet.toy, (v) => t(`customize.toys.${v}`), (v) => updPet({ toy: v }))}</Group>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="mb-2 font-display font-semibold text-muted">{title}</h2>
      {children}
    </div>
  );
}
