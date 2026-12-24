// Surface error boundary: a panel crash shows a named error card with
// Retry + Back — never a silent blank page, and the bench/code outside
// the boundary keep working. Original KRIYAAVID code. Std 3–12.

import { Component, type ReactNode } from "react";

interface Props {
  surface: string;
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
}

interface State { error: Error | null; attempt: number }

export class ErrorBoundary extends Component<Props, State> {
  override state: State = { error: null, attempt: 0 };

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error };
  }

  override componentDidCatch(error: Error) {
    // Named in the card below; kept out of the console-error budget by
    // reporting through the UI instead of rethrowing.
    void error;
  }

  override render() {
    const { error, attempt } = this.state;
    if (!error) return <div key={attempt} className="contents">{this.props.children}</div>;
    return (
      <section
        role="alert"
        aria-label={`${this.props.surface} could not load`}
        className="mx-auto my-4 w-full max-w-xl rounded-2xl border-2 border-[var(--burgundy)] bg-[var(--surface)] p-4 text-[var(--text)]"
      >
        <h2 className="text-lg font-extrabold text-[var(--burgundy)]">
          ⚠ {this.props.surface} could not load
        </h2>
        <p className="mt-1 text-sm">
          Something went wrong inside {this.props.surface}. Your bench and code are
          safe — nothing was lost. Tap Retry, or go back and try again.
        </p>
        <details className="mt-2 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center font-bold">
            Teacher detail
          </summary>
          <p className="break-words font-mono text-xs">{error.message}</p>
        </details>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="inline-flex min-h-12 items-center rounded-full bg-black px-5 py-2 text-base font-extrabold text-white"
            aria-label={`Retry loading ${this.props.surface}`}
            onClick={() => this.setState((s) => ({ error: null, attempt: s.attempt + 1 }))}
          >
            ↻ Retry {this.props.surface}
          </button>
          {this.props.onBack && (
            <button
              type="button"
              className="inline-flex min-h-12 items-center rounded-full border-2 border-[var(--navy)] bg-[var(--surface)] px-5 py-2 text-base font-bold text-[var(--navy)]"
              aria-label={this.props.backLabel ?? "Back to bench"}
              onClick={this.props.onBack}
            >
              ← {this.props.backLabel ?? "Back to bench"}
            </button>
          )}
        </div>
      </section>
    );
  }
}
