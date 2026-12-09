/* File: app/(src)/src/assisted-reporting/page.tsx | Page for /src/assisted-reporting. */
import { Suspense } from 'react';
import { Report } from '@/components/features/student';
export function generateMetadata(){return {title:"Assisted reporting"};}
export default function Page(){return <Suspense fallback={<p role="status">Opening the reporting assistant…</p>}><Report assisted/></Suspense>;}
