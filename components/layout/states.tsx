/* File: components/layout/states.tsx | Loading, error and missing-page content shared by every route group. */
'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/core';

// These render inside a layout that already provides <main>, header and footer, so they use plain containers.
export function LoadingState({ label = 'Loading workspace…' }: { label?: string }) {
  return <div className="center-state" role="status">{label}</div>;
}

export function ErrorState({ reset }: { reset: () => void }) {
  return (
    <div className="center-state stack">
      <h1>The page could not load</h1>
      <p>Try opening the workspace again.</p>
      <div className="actions"><Button onClick={reset}>Try again</Button><Link className="link" href="/">Return home</Link></div>
    </div>
  );
}

export function NotFoundState() {
  return (
    <div className="center-state stack">
      <h1>Page unavailable</h1>
      <p>Choose a workspace to continue.</p>
      <Link className="link" href="/login">Log in</Link>
    </div>
  );
}
