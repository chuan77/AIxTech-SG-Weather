import { Suspense, useState, type ReactNode } from 'react';
import { useStore } from '../../state/store';
import { ChunkBoundary, retryableLazy } from '../ChunkBoundary';
import { needsReload } from '../chunkRetry';
import { LABELS } from './paddleCopy';

// The tide calculator (@neaps/tide-predictor), the bundled gauge constants (tideStations.json)
// and the view ship only in this chunk, fetched the first time Paddle Check opens (research R10,
// FR-021, SC-007). Nothing in the main bundle may import PaddleCheck or tidePredict directly.
const paddleView = retryableLazy(() =>
  import('./PaddleCheck').then((module) => ({ default: module.PaddleCheck })),
);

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

export function LazyPaddleCheck({ now }: { now: number }) {
  const { setView } = useStore();
  // The lazy component is kept in state, so it is stable for each attempt.
  const [attempt, setAttempt] = useState(() => ({ id: 0, View: paddleView.current() }));
  const { View: PaddleCheck } = attempt;
  const retry = () => setAttempt((current) => ({ id: current.id + 1, View: paddleView.retry() }));

  // attempt.id counts the retries pressed, so past the first a retry has already failed.
  const reload = needsReload(attempt.id, navigator.onLine);
  const failed = (
    <PaddlePlaceholder>
      <p role="alert" className="text-sm leading-snug text-white">
        {reload ? LABELS.reloadNeeded : LABELS.loadFailed}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={reload ? () => window.location.reload() : retry}
          className={BUTTON}
        >
          {reload ? LABELS.reload : LABELS.retry}
        </button>
        <button type="button" onClick={() => setView('weather')} className={BUTTON}>
          {LABELS.back}
        </button>
      </div>
    </PaddlePlaceholder>
  );

  return (
    // Keyed by attempt, so Try again starts a fresh boundary and a fresh import.
    <ChunkBoundary key={attempt.id} fallback={failed}>
      <Suspense fallback={<PaddlePlaceholder />}>
        <PaddleCheck now={now} />
      </Suspense>
    </ChunkBoundary>
  );
}
