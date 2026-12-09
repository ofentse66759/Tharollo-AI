/* File: app/(public)/login/page.tsx | Page for /login. */
import { loginLabel } from '@/lib/runtime';
import { Login } from '@/components/features/login';
export function generateMetadata(){return {title:loginLabel};}
export default async function Page({searchParams}:{searchParams:Promise<{role?:string;next?:string}>}){const query=await searchParams;return <Login key={query.role} requested={query.role} destination={query.next}/>;}
