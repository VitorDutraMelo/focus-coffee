import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { IconCalendar, IconCheck, IconEdit, IconFlag, IconPlay, IconPlus, IconTrash } from '../art/icons';
import { CategoryArt, CategoryDot } from '../art/illustrations';
import { Button, Chip, ConfirmModal, Modal, useToast } from '../components/ui';
import type { TaskInput } from '../domain/game';
import { dayKey } from '../domain/stats';
import type { Task, TaskCategory, TaskPriority } from '../domain/types';
import { useI18n } from '../i18n';
import { newId } from '../lib/id';
import { navigate } from '../lib/router';
import { useGame } from '../store/GameProvider';

const CATS: TaskCategory[] = ['work', 'study', 'personal'];
const PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

export const CATEGORY_STYLE: Record<TaskCategory, { card: string; chip: string; chipActive: string; text: string }> = {
  work: { card: 'bg-gradient-to-br from-[#DDEEFF] to-[#C5E1FF] dark:from-[#1d3654] dark:to-[#17304f]', chip: 'bg-white/80 dark:bg-white/10 text-blue dark:text-[#8cc4ff]', chipActive: 'bg-blue text-white shadow-[0_3px_0_0_#0f6ed1]', text: 'text-blue' },
  study: { card: 'bg-gradient-to-br from-[#EEE8FF] to-[#DCD1FF] dark:from-[#352b55] dark:to-[#2b2347]', chip: 'bg-white/80 dark:bg-white/10 text-purple dark:text-[#c3b5ff]', chipActive: 'bg-purple text-white shadow-[0_3px_0_0_#5e40d8]', text: 'text-purple' },
  personal: { card: 'bg-gradient-to-br from-[#E6F7E2] to-[#CDEEC6] dark:from-[#1f3d29] dark:to-[#193322]', chip: 'bg-white/80 dark:bg-white/10 text-[#3e8e41] dark:text-[#8fd39a]', chipActive: 'bg-green-dark text-white shadow-[0_3px_0_0_#3e8e41]', text: 'text-green-dark' },
};

const PRIORITY_COLOR: Record<TaskPriority, string> = { low: 'text-[#3e8e41] dark:text-[#8fd39a]', medium: 'text-[#a8740a] dark:text-yellow', high: 'text-coral dark:text-[#ff9a97]' };

type StatusFilter = 'pending' | 'done' | 'all';

export function Tasks() {
  const { state, act, now } = useGame();
  const { t, formatDate } = useI18n();
  const toast = useToast();
  const [cat, setCat] = useState<TaskCategory | 'all'>('all');
  const [status, setStatus] = useState<StatusFilter>('pending');
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const today = dayKey(now);

  const priorityRank = { high: 0, medium: 1, low: 2 };
  const list = state.tasks
    .filter((x) => (cat === 'all' ? true : x.category === cat))
    .filter((x) => (status === 'all' ? true : status === 'done' ? x.done : !x.done))
    .sort((a, b) => {
      if (a.done !== b.done) return a.done ? 1 : -1;
      if (a.done && b.done) return (b.completedAt ?? 0) - (a.completedAt ?? 0);
      return priorityRank[a.priority] - priorityRank[b.priority] || (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999');
    });

  const save = (input: TaskInput) => {
    const err =
      editing === 'new' ? act({ type: 'addTask', id: newId('t'), input }) : editing ? act({ type: 'updateTask', id: editing.id, input }) : undefined;
    if (err) return toast(t('tasks.titleRequired'), { tone: 'error' });
    setEditing(null);
  };

  return (
    <div className="pt-safe pb-nav lg:pb-10">
      <div className="mx-auto max-w-4xl px-4">
        <header className="flex items-center justify-between gap-3 pt-5">
          <h1 className="flex min-w-0 items-center gap-2 font-display text-[1.625rem] font-bold min-[360px]:text-3xl">
            <span className="grid size-10 place-items-center rounded-xl bg-blue-light text-blue">
              <IconCheck size={24} />
            </span>
            {t('tasks.title')}
          </h1>
          <Button variant="blue" size="sm" className="h-11 shrink-0 whitespace-nowrap px-4 text-base min-[360px]:px-5" onClick={() => setEditing('new')}>
            <IconPlus size={20} />
            {t('tasks.add')}
          </Button>
        </header>

        <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-2">
          <Chip active={cat === 'all'} onClick={() => setCat('all')}>
            {t('tasks.all')}
          </Chip>
          {CATS.map((c) => (
            <Chip key={c} active={cat === c} onClick={() => setCat(c)} activeClass={CATEGORY_STYLE[c].chipActive}>
              <CategoryDot category={c} size={16} />
              {t(`tasks.categories.${c}`)}
            </Chip>
          ))}
        </div>
        <div className="mt-2 inline-flex rounded-full bg-surface p-1 shadow-soft" role="group" aria-label={t('tasks.status')}>
          {(['pending', 'done', 'all'] as StatusFilter[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={`h-9 rounded-full px-4 font-display text-sm font-medium transition ${status === s ? 'bg-ink text-surface' : 'text-muted'}`}
            >
              {t(s === 'all' ? 'tasks.all' : s === 'done' ? 'tasks.done' : 'tasks.pending')}
            </button>
          ))}
        </div>

        <ul className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {list.map((task) => {
              const style = CATEGORY_STYLE[task.category];
              const overdue = !task.done && task.dueDate && task.dueDate < today;
              return (
                <motion.li
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={`relative overflow-hidden rounded-3xl p-4 shadow-soft ${task.done ? 'bg-tint/[0.04]' : style.card}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.done}
                      aria-label={task.title}
                      onClick={() => act({ type: 'toggleTask', id: task.id })}
                      className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border-[3px] transition ${
                        task.done ? 'border-green-dark bg-green-dark text-white' : `border-current bg-surface ${style.text}`
                      }`}
                    >
                      {task.done && <IconCheck size={18} />}
                    </button>
                    <div className="min-w-0 flex-1 pr-11 sm:pr-16">
                      <p className={`font-display text-lg font-semibold leading-snug ${task.done ? 'text-muted line-through' : ''}`}>{task.title}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display font-medium ${style.chip}`}>
                          <CategoryDot category={task.category} size={12} />
                          {t(`tasks.categories.${task.category}`)}
                        </span>
                        <span className={`inline-flex items-center gap-1 rounded-full bg-white/80 dark:bg-white/10 px-2.5 py-1 font-display font-medium ${PRIORITY_COLOR[task.priority]}`}>
                          <IconFlag size={12} />
                          {t(`tasks.priorities.${task.priority}`)}
                        </span>
                        {task.dueDate && (
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-display font-medium ${overdue ? 'bg-coral text-white' : 'bg-white/80 dark:bg-white/10 text-muted'}`}>
                            <IconCalendar size={12} />
                            {overdue ? t('tasks.overdue') : t('tasks.due', { date: task.dueTime ? t('tasks.dueAt', { date: formatDate(task.dueDate), time: task.dueTime }) : formatDate(task.dueDate) })}
                          </span>
                        )}
                        {task.focusMinutes > 0 && (
                          <span className="inline-flex items-center rounded-full bg-yellow/80 px-2.5 py-1 font-display font-medium text-onyellow">
                            {t('tasks.focusedMin', { n: task.focusMinutes })}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className={`pointer-events-none absolute right-3 top-3 w-10 sm:w-[58px] [&_svg]:h-auto [&_svg]:w-full ${task.done ? 'opacity-40 grayscale' : ''}`}>
                    <CategoryArt category={task.category} size={58} />
                  </div>
                  <div className="mt-3 flex items-center justify-end gap-1.5">
                    <IconAction label={t('common.edit')} onClick={() => setEditing(task)}>
                      <IconEdit size={18} />
                    </IconAction>
                    <IconAction label={t('common.delete')} onClick={() => setDeleting(task)}>
                      <IconTrash size={18} />
                    </IconAction>
                    {!task.done && (
                      <button
                        type="button"
                        onClick={() => navigate('focus', { task: task.id })}
                        className="ml-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-yellow px-4 font-display text-sm font-semibold text-onyellow shadow-[0_3px_0_0_#e8a91e]"
                      >
                        <IconPlay size={14} />
                        {t('tasks.focusOn')}
                      </button>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>

        {list.length === 0 && (
          <div className="mt-6 flex flex-col items-center rounded-3xl bg-surface p-8 text-center shadow-soft">
            <div className="flex gap-2">
              {CATS.map((c) => (
                <CategoryArt key={c} category={c} size={52} />
              ))}
            </div>
            <p className="mt-4 font-display text-xl font-semibold">{t('tasks.empty')}</p>
            <p className="mt-1 text-muted">{t('tasks.emptyHint')}</p>
            <Button variant="blue" className="mt-5" onClick={() => setEditing('new')}>
              <IconPlus size={20} />
              {t('tasks.add')}
            </Button>
          </div>
        )}
        <p className="mt-6 text-center text-sm text-muted">{t('tasks.coinsNote')}</p>
      </div>

      <TaskEditor key={editing === 'new' ? 'new' : editing?.id ?? 'none'} task={editing} onClose={() => setEditing(null)} onSave={save} defaultCategory={cat === 'all' ? 'work' : cat} />
      <ConfirmModal
        open={!!deleting}
        title={t('common.delete')}
        message={deleting ? t('tasks.deleteConfirm', { title: deleting.title }) : ''}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        danger
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) act({ type: 'deleteTask', id: deleting.id });
          setDeleting(null);
        }}
      />
    </div>
  );
}

function IconAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="grid size-9 place-items-center rounded-full bg-white/80 dark:bg-white/10 text-muted transition hover:text-ink">
      {children}
    </button>
  );
}

function TaskEditor({
  task,
  onClose,
  onSave,
  defaultCategory,
}: {
  task: Task | 'new' | null;
  onClose: () => void;
  onSave: (input: TaskInput) => void;
  defaultCategory: TaskCategory;
}) {
  const { t } = useI18n();
  const existing = task && task !== 'new' ? task : null;
  const [title, setTitle] = useState(existing?.title ?? '');
  const [category, setCategory] = useState<TaskCategory>(existing?.category ?? defaultCategory);
  const [priority, setPriority] = useState<TaskPriority>(existing?.priority ?? 'medium');
  const [dueDate, setDueDate] = useState(existing?.dueDate ?? '');
  const [dueTime, setDueTime] = useState(existing?.dueTime ?? '');

  return (
    <Modal open={!!task} onClose={onClose} title={existing ? t('tasks.editTitle') : t('tasks.newTitle')}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ title, category, priority, dueDate: dueDate || null, dueTime: (dueDate && dueTime) || null });
        }}
        className="grid grid-cols-1 gap-4"
      >
        <label className="grid grid-cols-1 gap-1.5">
          <span className="font-display text-sm font-medium text-muted">{t('tasks.titleLabel')}</span>
          <input
            autoFocus
            value={title}
            maxLength={120}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('tasks.titlePlaceholder')}
            className="h-14 rounded-2xl border-2 border-surface bg-surface px-4 font-display text-lg shadow-soft outline-none focus:border-blue"
          />
        </label>
        <fieldset className="grid grid-cols-1 gap-1.5">
          <legend className="mb-1.5 font-display text-sm font-medium text-muted">{t('tasks.category')}</legend>
          <div className="flex flex-wrap gap-2">
            {CATS.map((c) => (
              <Chip key={c} active={category === c} onClick={() => setCategory(c)} activeClass={CATEGORY_STYLE[c].chipActive}>
                <CategoryDot category={c} size={16} />
                {t(`tasks.categories.${c}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
        <fieldset className="grid grid-cols-1 gap-1.5">
          <legend className="mb-1.5 font-display text-sm font-medium text-muted">{t('tasks.priority')}</legend>
          <div className="flex flex-wrap gap-2">
            {PRIORITIES.map((p) => (
              <Chip key={p} active={priority === p} onClick={() => setPriority(p)} activeClass="bg-ink text-surface">
                <IconFlag size={16} className={priority === p ? '' : PRIORITY_COLOR[p]} />
                {t(`tasks.priorities.${p}`)}
              </Chip>
            ))}
          </div>
        </fieldset>
        <label className="grid grid-cols-1 gap-1.5">
          <span className="font-display text-sm font-medium text-muted">{t('tasks.dueDate')}</span>
          <div className="flex gap-2">
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="h-12 min-w-0 flex-1 rounded-2xl border-2 border-surface bg-surface px-4 font-display shadow-soft outline-none focus:border-blue"
            />
            {dueDate && (
              <Button
                variant="white"
                size="sm"
                className="h-12"
                onClick={() => {
                  setDueDate('');
                  setDueTime('');
                }}
              >
                {t('tasks.noDue')}
              </Button>
            )}
          </div>
        </label>
        {dueDate && (
          <label className="grid grid-cols-1 gap-1.5">
            <span className="font-display text-sm font-medium text-muted">{t('tasks.dueTime')}</span>
            <div className="flex gap-2">
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="h-12 min-w-0 flex-1 rounded-2xl border-2 border-surface bg-surface px-4 font-display shadow-soft outline-none focus:border-blue"
              />
              {dueTime && (
                <Button variant="white" size="sm" className="h-12" onClick={() => setDueTime('')}>
                  {t('tasks.noTime')}
                </Button>
              )}
            </div>
            <span className="text-xs text-muted">{t('tasks.dueTimeHint')}</span>
          </label>
        )}
        <div className="mt-2 flex gap-3">
          <Button variant="white" className="flex-1" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="blue" className="flex-1">
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
