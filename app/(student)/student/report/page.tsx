/* File: app/(student)/student/report/page.tsx | Page for /student/report. */
import { Suspense } from 'react';
import { Report } from '@/components/features/student';
export function generateMetadata(){return {title:"Report a concern"};}
export default function Page(){return <Suspense fallback={<p role="status">Opening the reporting assistant…</p>}><Report/></Suspense>;}
