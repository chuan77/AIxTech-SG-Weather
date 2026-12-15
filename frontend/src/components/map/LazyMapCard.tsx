import { Suspense, useEffect, useRef, useState } from 'react';
import { useStore } from '../../state/store';
import { ChunkBoundary, retryableLazy } from '../ChunkBoundary';
import { needsReload } from '../chunkRetry';
import { MapIcon } from '../icons';
import { TileShell } from '../Tiles';

// Leaflet, react-leaflet and their CSS ship in this chunk, fetched only when the map nears view.
const mapCard = retryableLazy(() =>
  import('./MapCard').then((module) => ({ default: module.MapCard })),
);

const LOAD_FAILED = 'The map couldn’t load. Check your connection and try again.';
const RETRY = 'Try again';
const RELOAD_NEEDED = 'The map couldn’t load. Reload the page to get the latest version.';
const RELOAD = 'Reload page';

/** Start loading this far before the card scrolls into view, so it is usually ready on arrival. */
const PRELOAD_MARGIN = '600px';

/**
 * The map card's shell, same size and heading as the real one, so nothing shifts when it loads.
 * Not focusable and says nothing extra: the real card replaces it within a moment of approach.
 */
function MapPlaceholder() {
  return (
    <TileShell icon={<MapIcon />} title="Map" level={2}>
      <div className="h-56 rounded-xl bg-white/[0.06] sm:h-72 lg:h-80" />
    </TileShell>
  );
}

/** The card when its code can't be fetched: the rest of the page stays as it is. */
function MapLoadFailed({ onRetry, retries }: { onRetry: () => void; retries: number }) {
  // A retry that failed while online means a stale page (a deploy removed the chunk): reload.
  const reload = needsReload(retries, navigator.onLine);
  return (
    <TileShell icon={<MapIcon />} title="Map" level={2}>
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="text-sm leading-snug text-white">
          {reload ? RELOAD_NEEDED : LOAD_FAILED}
        </p>
        <button
          type="button"
          onClick={reload ? () => window.location.reload() : onRetry}
          className="min-h-11 rounded-full border border-white/15 bg-white/[0.07] px-3 text-sm font-medium text-white/90 hover:bg-white/[0.12] md:pointer-fine:min-h-9"
        >
          {reload ? RELOAD : RETRY}
        </button>
      </div>
    </TileShell>
  );
}

/**
 * The map sits below the outdoor readings, so a phone glance never needs it. Its code (most of
 * Leaflet) is split out and loaded only when the card comes within {@link PRELOAD_MARGIN} of the
 * viewport, or straight away where IntersectionObserver is missing.
 */
export function LazyMapCard() {
  const { locations } = useStore();
  const anchorRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(() => typeof IntersectionObserver === 'undefined');
  // The lazy component is kept in state, so it is stable for each attempt.
  const [attempt, setAttempt] = useState(() => ({ id: 0, View: mapCard.current() }));
  const { View: MapCard } = attempt;
  const retry = () => setAttempt((current) => ({ id: current.id + 1, View: mapCard.retry() }));

  useEffect(() => {
    if (near) return;
    const anchor = anchorRef.current;
    if (!anchor) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: PRELOAD_MARGIN },
    );
    observer.observe(anchor);
    return () => observer.disconnect();
  }, [near]);

  // Same rule as MapCard: no saved places, no map.
  if (locations.length === 0) return null;

  return (
    <div ref={anchorRef}>
      {near ? (
        // Keyed by attempt, so Try again starts a fresh boundary and a fresh import.
        <ChunkBoundary
          key={attempt.id}
          fallback={<MapLoadFailed onRetry={retry} retries={attempt.id} />}
        >
          <Suspense fallback={<MapPlaceholder />}>
            <MapCard />
          </Suspense>
        </ChunkBoundary>
      ) : (
        <MapPlaceholder />
      )}
    </div>
  );
}
