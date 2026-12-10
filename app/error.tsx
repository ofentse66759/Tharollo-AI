/* File: app/error.tsx | Root error screen, framed with the public header and footer. */
'use client';
import { SiteFrame } from '@/components/layout/site-frame';
import { ErrorState } from '@/components/layout/states';
export default function ErrorPage({reset}:{error:Error;reset:()=>void}){return <SiteFrame><ErrorState reset={reset}/></SiteFrame>;}
