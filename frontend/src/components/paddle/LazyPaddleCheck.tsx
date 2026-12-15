import { lazy, Suspense } from 'react';
import { LABELS } from './paddleCopy';

// The tide calculator (@neaps/tide-predictor), the bundled gauge constants (tideStations.json)
// and the view ship only in this chunk, fetched the first time Paddle Check opens (research R10,
// FR-021, SC-007). Nothing in the main bundle may import PaddleCheck or tidePredict directly.
const PaddleCheck = lazy(() =>
  import('./PaddleCheck').then((module) => ({ default: module.PaddleCheck })),
);

/** The view's shell while its chunk loads: same frame and heading, nothing focusable. */
function PaddlePlaceholder() {
  return (
    <main id="paddle" className="relative flex-1 md:overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 p-4 sm:p-6 lg:p-8">
        <div className="flex min-h-[24rem] flex-col gap-5 rounded-card border border-white/15 bg-white/[0.08] p-4 backdrop-blur-xl sm:p-5">
          <h1 className="text-2xl font-light leading-tight text-white">{LABELS.title}</h1>
        </div>
      </div>
    </main>
  );
}

export function LazyPaddleCheck({ now }: { now: number }) {
  return (
    <Suspense fallback={<PaddlePlaceholder />}>
      <PaddleCheck now={now} />
    </Suspense>
  );
}
