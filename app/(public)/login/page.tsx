import { Login } from '@/components/features/login';
export function generateMetadata(){return {title:'Demo login'};}
export default async function Page({searchParams}:{searchParams:Promise<{role?:string;next?:string}>}){const query=await searchParams;return <Login requested={query.role} destination={query.next}/>;}
