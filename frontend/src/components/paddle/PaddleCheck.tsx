import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { useStore } from '../../state/store';
import type { Location } from '../../types';
import { DropletIcon, ThunderIcon, WindIcon } from '../icons';
import { PADDLE_ROUTES, routeById, type PaddleRoute } from './paddleRoutes';
import { effectiveRouteId, validateShallowLevel, validateWindLimit } from './paddleSettings';
import { NEAPS_URL, predictRoute } from './tidePredict';
import { tideState } from './tideState';
import { findLinkedPlace, hazardFlags, type HazardFlag } from './hazardFlags';
import {
  CREDIT_PARTS,
  DIRECTION_WORDS,
  DISCLAIMER,
  LABELS,
  LIMIT_LABELS,
  adjustmentNote,
  distantNotice,
  estimate,
  flagText,
  gaugeLine,
  nextTurn,
  noPlacesHint,
  nowAt,
  summaryLine,
  upcomingRow,
  type CreditLink,
} from './paddleCopy';

const SECTION_HEADING = 'text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted';

const FLAG_ICONS: Record<HazardFlag['kind'], typeof WindIcon> = {
  shallow: DropletIcon,
  wind: WindIcon,
  thundery: ThunderIcon,
};

const FIELD =
  'min-h-11 w-full rounded-lg border border-white/15 bg-white/[0.08] px-3 py-2 text-sm text-white md:pointer-fine:min-h-9';

function placeName(location: Location): string {
  return (
    location.weather?.area || `${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}`
  );
}

/**
 * The visitor's limits for this route (FR-008, FR-012). Each field is checked when the visitor
 * leaves it, presses Enter or presses Save limits; a refused value shows a message and the stored
 * one stays.
 * Keyed by route by its parent, so the drafts start from that route's stored values.
 */
function LimitsForm({ route }: { route: PaddleRoute }) {
  const { locations, paddle } = useStore();
  const { settings } = paddle;
  const storedLevel = settings.shallowLevelM[route.id];
  const linked = findLinkedPlace(locations, settings, route.id);
  // Open on a route with nothing set yet; after that the visitor decides. Read once, so setting
  // a limit doesn't fold the form away mid-edit.
  const [openAtStart] = useState(() => storedLevel === undefined && linked === null);
  const [wind, setWind] = useState(String(settings.windLimitKnots));
  const [shallow, setShallow] = useState(storedLevel === undefined ? '' : String(storedLevel));
  const [windError, setWindError] = useState<string | null>(null);
  const [shallowError, setShallowError] = useState<string | null>(null);
  const id = useId();
  const windId = 'paddle-wind';
  const shallowId = 'paddle-shallow';
  const placeId = 'paddle-place';

  const commitWind = (input: HTMLInputElement) => {
    const result = input.validity.badInput
      ? validateWindLimit('not a number')
      : validateWindLimit(input.value);
    if (!result.ok) return setWindError(result.message);
    setWindError(null);
    setWind(String(result.value));
    paddle.setWindLimit(result.value);
  };

  const commitShallow = (input: HTMLInputElement) => {
    const result = input.validity.badInput
      ? validateShallowLevel('not a number')
      : validateShallowLevel(input.value);
    if (!result.ok) return setShallowError(result.message);
    setShallowError(null);
    setShallow(result.value === null ? '' : String(result.value));
    paddle.setShallowLevel(route.id, result.value);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    commitWind(form.elements.namedItem(windId) as HTMLInputElement);
    commitShallow(form.elements.namedItem(shallowId) as HTMLInputElement);
  };

  return (
    <details className="paddle-limits group" open={openAtStart}>
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-white md:pointer-fine:min-h-0">
        {LIMIT_LABELS.summary}
      </summary>
      <form onSubmit={submit} noValidate className="mt-3 flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor={windId} className="text-sm text-white">
            {LIMIT_LABELS.wind}
          </label>
          <input
            id={windId}
            name={windId}
            type="number"
            inputMode="decimal"
            step="0.5"
            min="1"
            max="60"
            value={wind}
            onChange={(event) => setWind(event.target.value)}
            onBlur={(event) => commitWind(event.currentTarget)}
            aria-invalid={windError !== null}
            aria-describedby={windError ? `${windId}-error` : undefined}
            className={FIELD}
          />
          {windError && (
            <p id={`${windId}-error`} className="text-sm text-red-100">
              {windError}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor={shallowId} className="text-sm text-white">
            {LIMIT_LABELS.shallow}
          </label>
          <input
            id={shallowId}
            name={shallowId}
            type="number"
            inputMode="decimal"
            step="0.05"
            min="-1"
            max="4"
            value={shallow}
            onChange={(event) => setShallow(event.target.value)}
            onBlur={(event) => commitShallow(event.currentTarget)}
            aria-invalid={shallowError !== null}
            aria-describedby={shallowError ? `${shallowId}-error` : `${id}-shallow-hint`}
            className={FIELD}
          />
          {shallowError ? (
            <p id={`${shallowId}-error`} className="text-sm text-red-100">
              {shallowError}
            </p>
          ) : (
            <p id={`${id}-shallow-hint`} className="text-xs text-ink-muted">
              {LIMIT_LABELS.shallowHint}
            </p>
          )}
        </div>
        {locations.length === 0 ? (
          // No saved places yet (or not loaded): nothing to choose, so say how to get one.
          <div className="flex flex-col gap-1">
            <p className="text-sm text-white">{LIMIT_LABELS.place}</p>
            <p className="text-sm text-ink-muted">{noPlacesHint(route.launchLabel)}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor={placeId} className="text-sm text-white">
              {LIMIT_LABELS.place}
            </label>
            <select
              id={placeId}
              value={linked ? String(linked.id) : ''}
              onChange={(event) =>
                paddle.setLinkedPlace(
                  route.id,
                  event.target.value ? Number(event.target.value) : null,
                )
              }
              className={FIELD}
            >
              {/* A linked place that was deleted reads as None. */}
              <option value="">{LIMIT_LABELS.none}</option>
              {locations.map((location) => (
                <option key={location.id} value={location.id}>
                  {placeName(location)}
                </option>
              ))}
            </select>
          </div>
        )}
        {/* Also what makes Enter (a phone's Go key) submit: a form with two number fields and
            no submit button has no implicit submission. */}
        <button
          type="submit"
          className="min-h-11 self-start rounded-full border border-white/15 bg-white/[0.07] px-4 text-sm font-medium text-white/90 hover:bg-white/[0.12] md:pointer-fine:min-h-9"
        >
          {LIMIT_LABELS.save}
        </button>
      </form>
    </details>
  );
}

/**
 * Paddle Check (spec 021): the tide now and next for one of three kayak routes, calculated in
 * the browser. Framing first (disclaimer and credit), then the route, the gauge it uses, the tide
 * now and the next turns. Every string comes from paddleCopy.ts; the logic lives in the pure
 * modules beside this file. Never shows current strength, direction, slack water or chop (FR-007).
 */
export function PaddleCheck({ now }: { now: number }) {
  const { setView, paddle, locations } = useStore();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const nowHeadingId = useId();
  const flagsHeadingId = useId();
  const upcomingHeadingId = useId();

  const routeId = effectiveRouteId(paddle.settings);
  const linkedPlace = findLinkedPlace(locations, paddle.settings, routeId);
  // Recalculated on a route change, a settings change and the page's one-minute tick: a few
  // milliseconds, no request.
  const { route, prediction, state, flags } = useMemo(() => {
    const route = routeById(routeId);
    const at = new Date(now);
    const prediction = predictRoute(route, at);
    return {
      route,
      prediction,
      state: tideState(prediction, at),
      flags: hazardFlags({ route, settings: paddle.settings, prediction, now: at, linkedPlace }),
    };
  }, [routeId, now, paddle.settings, linkedPlace]);
  const { gauge } = prediction;
  const adjustment = adjustmentNote(route.adjustments);
  const summary = summaryLine(flags);
  const creditUrls: Record<CreditLink, string> = {
    source: gauge.sourceUrl,
    licence: gauge.licenceUrl,
    library: NEAPS_URL,
  };

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main id="paddle" tabIndex={-1} className="relative flex-1 outline-none md:overflow-y-auto">
      <div className="mx-auto flex max-w-3xl flex-col gap-3 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col gap-5 rounded-card border border-white/15 bg-white/[0.08] p-4 backdrop-blur-xl sm:p-5">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <h1
                ref={headingRef}
                tabIndex={-1}
                className="text-2xl font-light leading-tight text-white outline-none"
              >
                {LABELS.title}
              </h1>
              <button
                type="button"
                onClick={() => setView('weather')}
                className="min-h-11 shrink-0 rounded-full border border-white/15 bg-white/[0.07] px-3 text-sm font-medium text-white/90 hover:bg-white/[0.12] md:pointer-fine:min-h-9"
              >
                {LABELS.back}
              </button>
            </div>
            <p className="text-sm leading-snug text-white">{DISCLAIMER}</p>
            <p className="text-xs leading-snug text-ink-muted">
              {CREDIT_PARTS.map((part) =>
                part.link ? (
                  <a
                    key={part.text}
                    href={creditUrls[part.link]}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-white underline underline-offset-2"
                  >
                    {part.text}
                  </a>
                ) : (
                  <span key={part.text}>{part.text}</span>
                ),
              )}
            </p>
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className={`mb-2 ${SECTION_HEADING}`}>{LABELS.routePicker}</legend>
            {PADDLE_ROUTES.map((option) => (
              <label
                key={option.id}
                className="flex min-h-11 cursor-pointer items-center gap-3 rounded-card border border-white/15 px-3 py-2 text-sm text-white has-[:checked]:border-white/40 has-[:checked]:bg-white/[0.16]"
              >
                <input
                  type="radio"
                  name="paddle-route"
                  value={option.id}
                  checked={option.id === routeId}
                  onChange={() => paddle.setLastRoute(option.id)}
                  className="h-4 w-4 shrink-0 accent-current"
                />
                <span>{option.name}</span>
              </label>
            ))}
          </fieldset>

          <div className="flex flex-col gap-2">
            <p className="text-sm leading-snug text-ink-muted">
              {gaugeLine({
                gauge: gauge.name,
                distanceKm: gauge.distanceKm,
                launchLabel: route.launchLabel,
                recordFrom: gauge.recordFrom,
                recordTo: gauge.recordTo,
              })}
            </p>
            {adjustment && <p className="text-sm leading-snug text-ink-muted">{adjustment}</p>}
            {/* Information, not a raised hazard: ink, not the error colour (FR-016). */}
            {gauge.distant && (
              <p role="note" className="text-sm leading-snug text-white">
                {distantNotice(gauge.distanceKm, route.launchLabel)}
              </p>
            )}
          </div>

          <section aria-labelledby={nowHeadingId} className="flex flex-col gap-1">
            <h2 id={nowHeadingId} className={SECTION_HEADING}>
              {LABELS.now}
            </h2>
            <p className="text-sm text-ink-muted">
              <time dateTime={new Date(now).toISOString()}>{nowAt(new Date(now))}</time>
            </p>
            <p className="text-3xl font-light leading-tight text-white">
              {DIRECTION_WORDS[state.direction]}
            </p>
            {state.next && (
              <p className="text-base text-white">
                <time dateTime={state.next.at.toISOString()}>
                  {nextTurn(state.next, state.minutesToNext)}
                </time>
              </p>
            )}
            <p className="text-sm text-ink-muted">{estimate(state.estimateM)}</p>
          </section>

          <section aria-labelledby={flagsHeadingId} className="flex flex-col gap-2">
            <h2 id={flagsHeadingId} className={SECTION_HEADING}>
              {LIMIT_LABELS.flagsHeading}
            </h2>
            <ul className="paddle-flags flex flex-col gap-2">
              {flags.map((flag) => {
                const Icon = FLAG_ICONS[flag.kind];
                return (
                  <li
                    key={flag.kind}
                    data-kind={flag.kind}
                    data-state={flag.state}
                    className={`flex items-start gap-2 text-sm leading-snug ${
                      flag.state === 'raised' ? 'font-medium text-red-100' : 'text-ink-muted'
                    }`}
                  >
                    <Icon className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{flagText(flag)}</span>
                  </li>
                );
              })}
            </ul>
            {summary && <p className="text-sm text-ink-muted">{summary}</p>}
          </section>

          <section aria-labelledby={upcomingHeadingId} className="flex flex-col gap-2">
            <h2 id={upcomingHeadingId} className={SECTION_HEADING}>
              {LABELS.upcoming}
            </h2>
            <ol className="flex flex-col divide-y divide-white/10 text-sm tabular-nums">
              {state.upcoming.map((event) => {
                const row = upcomingRow(event);
                return (
                  <li
                    key={event.at.getTime()}
                    className="grid grid-cols-[3rem_1fr_auto] items-baseline gap-3 py-2 text-white"
                  >
                    <span>{row.type}</span>
                    <time dateTime={event.at.toISOString()}>{row.when}</time>
                    <span className="text-right">{row.height}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          <LimitsForm key={route.id} route={route} />
        </div>
      </div>
    </main>
  );
}
