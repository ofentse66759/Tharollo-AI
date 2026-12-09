/* File: app/not-found.tsx | Missing-page screen for this route group. */
import Link from 'next/link';
export default function NotFound(){return <main className="center-state stack"><h1>Page unavailable</h1><p>Choose a workspace to continue.</p><Link className="link" href="/login">Open demo login</Link></main>;}
