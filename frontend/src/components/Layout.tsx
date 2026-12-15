import { useEffect, useLayoutEffect, useRef } from 'react';
import { Sidebar } from './Sidebar';
import { Hero } from './Hero';
import { ThemeSelector } from './ThemeSelector';
import { DeleteToast } from './DeleteToast';
import { PhoneDock } from './PhoneDock';
import { LazyPaddleCheck } from './paddle/LazyPaddleCheck';
import { LABELS } from './paddle/paddleCopy';
import { useSelectedLocation, useStore } from '../state/store';
import { applySky, skyState } from '../theme/sky';
import { useNow } from './map/useNow';

export function Layout() {
  const { view } = useStore();
  // The Singapore theme paints the selected location's sky; other themes ignore data-sky.
  const weather = useSelectedLocation()?.weather;
  // The page's one forecast clock. Its tick moves "now" and lets a reading turn stale while open.
  const now = useNow(60_000, weather?.observed_at);
  const sky = skyState(weather, now);
  useEffect(() => applySky(sky), [sky]);

  // Paddle Check (spec 021) takes the main panel's place. The element that opened it gets focus
  // back on the way out. Captured in a layout effect, before the view moves focus to its heading.
  const openerRef = useRef<Element | null>(null);
  const previousView = useRef(view);
  useLayoutEffect(() => {
    if (previousView.current === view) return;
    previousView.current = view;
    if (view === 'paddle') {
      openerRef.current = document.activeElement;
      return;
    }
    const opener = openerRef.current;
    openerRef.current = null;
    // Choosing a place (a card or the dock) already put focus somewhere real: leave it there.
    // Only when focus was lost with the view (Back to weather) does it go back.
    const active = document.activeElement;
    if (active && active !== document.body) return;
    if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    else document.getElementById('weather')?.focus();
  }, [view]);

  const paddleOpen = view === 'paddle';

  return (
    // Below md the document scrolls as one page; from md up the sidebar and main panel scroll independently.
    <div className="flex min-h-full w-full flex-col md:h-full md:flex-row">
      {/* Keyboard users skip the search, the form and every saved card. */}
      <a
        href={paddleOpen ? '#paddle' : '#weather'}
        className="app-popover sr-only rounded-full border border-white/15 text-sm font-medium text-white shadow-lg shadow-black/30 focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:px-4 focus:py-2"
      >
        {paddleOpen ? LABELS.skipLink : 'Skip to weather'}
      </a>
      <Sidebar />
      {paddleOpen ? <LazyPaddleCheck now={now} /> : <Hero now={now} />}
      <ThemeSelector placement="page-end" />
      <PhoneDock />
      <DeleteToast />
    </div>
  );
}
