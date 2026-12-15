import { Component, lazy, type ComponentType, type ReactNode } from 'react';

/**
 * Catches a lazily loaded part of the page whose code can't be fetched: no signal, or a page left
 * open across a deploy asking for the old build's chunk name (the server answers it with a 404).
 * Without a boundary React unmounts the whole app to a blank page. The parent shows `fallback`
 * (a message and a Try again button) and keys this boundary by attempt, so a retry starts clean.
 */
export class ChunkBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * React.lazy remembers a failed import for good, so a retry needs a new lazy component. This keeps
 * one shared per chunk (reopening after a successful load shows it at once) and replaces it on
 * retry. Call `current()` in a useState initialiser and `retry()` in an event handler.
 */
// The same bound as React.lazy's own type parameter.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function retryableLazy<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  let view = lazy(load);
  return {
    current: () => view,
    retry: () => {
      view = lazy(load);
      return view;
    },
  };
}
