/* File: app/error.tsx | Error screen for this route group. */
'use client';
import Link from 'next/link';
import { Button } from '@/components/ui/core';
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <main className="center-state stack"><h1>The page could not load</h1><p>Try opening the workspace again.</p><Button onClick={reset}>Try again</Button><Link className="link" href="/">Return home</Link></main>;}
