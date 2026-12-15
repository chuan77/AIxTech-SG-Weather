import { Component, lazy, Suspense, useState, type ReactNode } from 'react';
import { useStore } from '../../state/store';
import { LABELS } from './paddleCopy';

type PaddleCheckView = typeof import('./PaddleCheck').PaddleCheck;

// The tide calculator (@neaps/tide-predictor), the bundled gauge constants (tideStations.json)
// and the view ship only in this chunk, fetched the first time Paddle Check opens (research R10,
// FR-021, SC-007). Nothing in the main bundle may import PaddleCheck or tidePredict directly.
// React.lazy remembers a failed import for good, so Try again replaces the shared lazy component.
// Shared, so reopening the view after a successful load shows it at once.
function lazyView() {
  return lazy<PaddleCheckView>(() =>
    import('./PaddleCheck').then((module) => ({ default: module.PaddleCheck })),
  );
}
let sharedView = lazyView();

/** The view's shell: same frame and heading. Empty while the chunk loads. */
function PaddlePlaceholder({ children }: { children?: ReactNode }) {
  return (
    <main id="paddle" className="relative flex-1 md:overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 p-4 sm:p-6 lg:p-8">
        <div className="flex min-h-[24rem] flex-col gap-5 rounded-card border border-white/15 bg-white/[0.08] p-4 backdrop-blur-xl sm:p-5">
          <h1 className="text-2xl font-light leading-tight text-white">{LABELS.title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

const BUTTON =
  'min-h-11 shrink-0 rounded-full border border-white/15 bg-white/[0.07] px-3 text-sm font-medium text-white/90 hover:bg-white/[0.12] md:pointer-fine:min-h-9';

interface BoundaryProps {
  onRetry: () => void;
  onBack: () => void;
  children: ReactNode;
}

/**
 * Without this, a chunk that can't be fetched (no signal at the launch point, or a page left open
 * across a deploy, whose old chunk name no longer exists) unmounts the whole app to a blank page.
 */
class LoadBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <PaddlePlaceholder>
        <p role="alert" className="text-sm leading-snug text-white">
          {LABELS.loadFailed}
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={this.props.onRetry} className={BUTTON}>
            {LABELS.retry}
          </button>
          <button type="button" onClick={this.props.onBack} className={BUTTON}>
            {LABELS.back}
          </button>
        </div>
      </PaddlePlaceholder>
    );
  }
}

export function LazyPaddleCheck({ now }: { now: number }) {
  const { setView } = useStore();
  // The lazy component is made outside render and kept in state, so it is stable per attempt.
  const [attempt, setAttempt] = useState(() => ({ id: 0, View: sharedView }));
  const { View: PaddleCheck } = attempt;
  return (
    // Keyed by attempt, so Try again starts a fresh boundary and a fresh import.
    <LoadBoundary
      key={attempt.id}
      onRetry={() => {
        sharedView = lazyView();
        setAttempt((current) => ({ id: current.id + 1, View: sharedView }));
      }}
      onBack={() => setView('weather')}
    >
      <Suspense fallback={<PaddlePlaceholder />}>
        <PaddleCheck now={now} />
      </Suspense>
    </LoadBoundary>
  );
}
