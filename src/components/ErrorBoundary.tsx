import { Component, type ReactNode } from 'react';

/**
 * Last line of defence: if rendering crashes, show a calm screen instead of a blank page.
 * Saved progress is never touched here — IndexedDB is left exactly as it was.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    const pt = (navigator.language || '').toLowerCase().startsWith('pt');
    return (
      <div className="grid min-h-dvh place-items-center bg-cream p-6 text-center text-ink">
        <div className="max-w-sm">
          <h1 className="font-display text-2xl font-bold">{pt ? 'Ops! Algo deu errado.' : 'Oops! Something went wrong.'}</h1>
          <p className="mt-2 text-muted">
            {pt ? 'Seu progresso continua salvo neste aparelho. Recarregue para continuar.' : 'Your progress is still saved on this device. Reload to carry on.'}
          </p>
          <button type="button" onClick={() => location.reload()} className="mt-5 h-12 rounded-full bg-yellow px-6 font-display font-semibold text-onyellow">
            {pt ? 'Recarregar' : 'Reload'}
          </button>
        </div>
      </div>
    );
  }
}
