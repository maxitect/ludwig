"use client";

import { Component, type ReactNode } from "react";

type Props = {
  /** Asked when the solver throws: whether the copy may be to blame, rather than the player's own moves on it. */
  blamed(): boolean;
  onUnreadable(): void;
  children: ReactNode;
};

/** Holds a solver showing the device's copy: one it cannot draw, from an older shape or an edited puzzle, is handed back instead of breaking the page. */
export class CopyBoundary extends Component<Props, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidCatch() {
    this.props.onUnreadable();
  }
  render() {
    if (this.state.error === null) return this.props.children;
    // Code that did not load says nothing about the copy: handing it back would put an empty board over it.
    const notLoaded = this.state.error.name === "ChunkLoadError";
    if (notLoaded || !this.props.blamed()) throw this.state.error;
    return null;
  }
}
