/* File: app/(management)/management/grievances/page.tsx | Page for /management/grievances. */
import { CaseQueue } from '@/components/features/operations';
export function generateMetadata(){return {title:"Grievance queue"};}
export default function Page(){return <CaseQueue/>;}
