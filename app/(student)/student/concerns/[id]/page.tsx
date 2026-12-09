/* File: app/(student)/student/concerns/[id]/page.tsx | Page for /student/concerns/[id]. */
import { StudentDetail } from '@/components/features/student';
export function generateMetadata(){return {title:'Concern details'};}
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <StudentDetail id={id}/>;}
