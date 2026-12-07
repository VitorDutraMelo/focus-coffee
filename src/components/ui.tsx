import { markQueuedOnScreen, trackUserModal, usePopupVisible } from '../lib/popups';
import { AnimatePresence, motion } from 'framer-motion';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Coin } from '../art/Brand';
import { IconClose } from '../art/icons';
import { useI18n } from '../i18n';
import { pushBackHandler } from '../lib/backStack';

type Variant = 'yellow' | 'blue' | 'white' | 'ghost' | 'danger' | 'purple';

const VARIANTS: Record<Variant, string> = {
  yellow:
    'bg-gradient-to-b from-[#FFD45E] to-[#FFC02A] text-onyellow shadow-[var(--shadow-button)] active:translate-y-[3px] active:shadow-[0_2px_0_0_#e8a91e]',
  blue: 'bg-gradient-to-b from-[#3DA2FF] to-[#1A8CFF] text-white shadow-[var(--shadow-button-blue)] active:translate-y-[2px] active:shadow-[0_2px_0_0_#0f6ed1]',
  purple: 'bg-purple text-white shadow-[0_4px_0_0_#5e40d8] active:translate-y-[2px] active:shadow-[0_2px_0_0_#5e40d8]',
  white: 'bg-surface text-ink shadow-soft active:translate-y-[1px]',
  ghost: 'bg-transparent text-muted hover:bg-tint/5',
  danger: 'bg-coral text-white shadow-[0_4px_0_0_#c94643] active:translate-y-[2px] active:shadow-[0_2px_0_0_#c94643]',
};

export function Button({
  variant = 'yellow',
  size = 'md',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizes = {
    sm: 'h-9 px-4 text-sm rounded-full',
    md: 'h-12 px-6 text-base rounded-full',
    lg: 'h-14 px-8 text-lg rounded-full',
    xl: 'h-16 px-10 text-2xl rounded-full',
  };
  return (
    <button
      type="button"
      className={`inline-flex select-none items-center justify-center gap-2 font-display font-semibold transition-all duration-100 disabled:opacity-50 disabled:active:translate-y-0 ${sizes[size]} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`rounded-3xl bg-surface shadow-card ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function CoinPill({ amount, className = '', onPlus }: { amount: number; className?: string; onPlus?: () => void }) {
  const { formatNumber } = useI18n();
  const prev = useRef(amount);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (amount !== prev.current) {
      prev.current = amount;
      setBump((b) => b + 1);
    }
  }, [amount]);
  return (
    <motion.span
      key={bump}
      initial={bump ? { scale: 1.15 } : false}
      animate={{ scale: 1 }}
      className={`inline-flex h-10 items-center gap-1.5 rounded-full bg-surface pl-1.5 pr-1.5 font-display text-lg font-bold text-ink shadow-soft ${className}`}
    >
      <Coin size={28} />
      <span className="tabular px-0.5">{formatNumber(amount)}</span>
      {onPlus && (
        <button type="button" onClick={onPlus} className="grid size-7 place-items-center rounded-full bg-purple text-white" aria-label="+">
          <span className="text-lg leading-none">+</span>
        </button>
      )}
    </motion.span>
  );
}

export function ProgressBar({ value, color = 'bg-purple', className = '', track = 'bg-tint/10' }: { value: number; color?: string; className?: string; track?: string }) {
  return (
    <div className={`h-2.5 overflow-hidden rounded-full ${track} ${className}`}>
      <motion.div
        className={`h-full rounded-full ${color}`}
        initial={false}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ type: 'spring', stiffness: 120, damping: 20 }}
      />
    </div>
  );
}

export function Chip({
  active,
  onClick,
  children,
  className = '',
  activeClass = 'bg-blue text-white shadow-[0_3px_0_0_#0f6ed1]',
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  activeClass?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-4 font-display text-[15px] font-medium transition-colors ${
        active ? activeClass : 'bg-surface text-ink shadow-soft hover:bg-cream'
      } ${className}`}
    >
      {children}
    </button>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? 'bg-green-dark' : 'bg-tint/15'}`}
    >
      <motion.span
        className="absolute top-1 size-6 rounded-full bg-surface shadow"
        initial={false}
        animate={{ left: checked ? 28 : 4 }}
        transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      />
    </button>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  dismissable = true,
  queued = false,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  dismissable?: boolean;
  /** Shown by the pop-up queue (PopupHost). Any other open dialog makes queued pop-ups wait. */
  queued?: boolean;
}) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open || queued) return;
    return trackUserModal();
  }, [open, queued]);
  // Queued pop-ups report when they have fully left the screen, so the next one waits.
  const onScreen = useRef(false);
  useEffect(() => {
    if (open && queued && !onScreen.current) {
      onScreen.current = true;
      markQueuedOnScreen(1);
    }
  }, [open, queued]);
  useEffect(
    () => () => {
      if (onScreen.current) markQueuedOnScreen(-1);
    },
    [],
  );
  const exited = () => {
    if (!onScreen.current) return;
    onScreen.current = false;
    markQueuedOnScreen(-1);
  };
  // Back button: close this dialog (or, for a required dialog, just stay on it).
  useEffect(() => {
    if (!open) return;
    return pushBackHandler(dismissable ? onClose : () => undefined);
  }, [open, dismissable, onClose]);
  useEffect(() => {
    if (!open || !dismissable) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dismissable, onClose]);
  return (
    <AnimatePresence onExitComplete={exited}>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-night/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={dismissable ? onClose : undefined}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-[32px] bg-cream p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-card sm:max-h-[calc(100dvh-3rem)] sm:max-w-md sm:rounded-[32px] sm:pb-6"
            initial={{ y: 60, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
          >
            {(title || dismissable) && (
              <div className="mb-4 flex items-center justify-between gap-4">
                {title && <h2 className="font-display text-2xl font-semibold text-ink">{title}</h2>}
                {dismissable && (
                  <button type="button" onClick={onClose} className="ml-auto grid size-10 place-items-center rounded-full bg-surface text-muted shadow-soft" aria-label={t('common.close')}>
                    <IconClose size={20} />
                  </button>
                )}
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  danger,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  message?: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      {message && <p className="mb-6 whitespace-pre-line text-muted">{message}</p>}
      <div className="flex gap-3">
        <Button variant="white" className="flex-1" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button variant={danger ? 'danger' : 'yellow'} className="flex-1" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

/* --------------------------------- toasts --------------------------------- */
interface Toast {
  id: number;
  text: string;
  icon?: ReactNode;
  tone?: 'default' | 'error';
}
const ToastContext = createContext<(text: string, opts?: { icon?: ReactNode; tone?: 'default' | 'error' }) => void>(() => undefined);

/** Discreet messages, one at a time (FIFO, identical messages are not repeated). They wait
 *  while a queued pop-up is on screen so the two never compete. */
export const TOAST_MS = 2800;
export function ToastProvider({ children }: { children: ReactNode }) {
  const [queue, setQueue] = useState<Toast[]>([]);
  const popupVisible = usePopupVisible();
  const push = useCallback((text: string, opts?: { icon?: ReactNode; tone?: 'default' | 'error' }) => {
    const id = Date.now() + Math.random();
    setQueue((q) => (q.some((x) => x.text === text) ? q : [...q, { id, text, ...opts }].slice(-4)));
  }, []);
  const head = popupVisible ? undefined : queue[0];
  useEffect(() => {
    if (!head) return;
    const timer = window.setTimeout(() => setQueue((q) => q.filter((x) => x.id !== head.id)), TOAST_MS);
    return () => window.clearTimeout(timer);
  }, [head]);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 p-4 pt-[calc(env(safe-area-inset-top)+12px)]" aria-live="polite">
        <AnimatePresence mode="wait">
          {head && (
            <motion.div
              key={head.id}
              role={head.tone === 'error' ? 'alert' : 'status'}
              initial={{ y: -30, opacity: 0, scale: 0.95 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0 }}
              className={`flex max-w-sm items-center gap-2 rounded-full px-5 py-3 font-display font-medium shadow-card ${
                head.tone === 'error' ? 'bg-coral text-white' : 'bg-surface text-ink'
              }`}
            >
              {head.icon}
              {head.text}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

export function CoinAmount({ n, size = 18, className = '' }: { n: number; size?: number; className?: string }) {
  const { formatNumber } = useI18n();
  return (
    <span className={`inline-flex items-center gap-1 font-display font-bold tabular ${className}`}>
      <Coin size={size} />
      {formatNumber(n)}
    </span>
  );
}

/** Title row for secondary screens, with a back button. */
export function PageHeader({ title, icon, onBack, backLabel, right }: { title: string; icon?: ReactNode; onBack: () => void; backLabel: string; right?: ReactNode }) {
  return (
    <header className="flex items-center gap-2 pt-5">
      <button type="button" onClick={onBack} aria-label={backLabel} className="grid size-11 shrink-0 place-items-center rounded-full bg-surface shadow-soft">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <h1 className="flex min-w-0 flex-1 items-center gap-2 font-display text-3xl font-bold">
        {icon}
        <span className="truncate">{title}</span>
      </h1>
      {right}
    </header>
  );
}

/** Circular progress (0–1). */
export function ProgressRing({ value, size = 120, stroke = 12, color = '#4FB548', track = 'rgb(127 127 127 / 0.15)', children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** A switch with its visible label (the whole row is tappable through the label). */
export function ToggleRow({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-3">
      <span className="font-display font-medium leading-tight" onClick={() => onChange(!checked)}>
        {label}
      </span>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}
