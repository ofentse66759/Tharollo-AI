/* File: app/(stakeholder)/error.tsx | Error screen for this route group (rendered inside the group's layout). */
'use client';
import { ErrorState } from '@/components/layout/states';
export default function GroupError({reset}:{error:Error;reset:()=>void}){return <ErrorState reset={reset}/>;}
