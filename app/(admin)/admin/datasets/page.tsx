/* File: app/(admin)/admin/datasets/page.tsx | Page for /admin/datasets. */
import { Datasets } from '@/components/features/research';
export function generateMetadata(){return {title:"Datasets"};}
export default function Page(){return <Datasets/>;}
