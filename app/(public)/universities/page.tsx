import type { Metadata } from 'next';
import { CampusDirectory } from '@/components/features/campus-directory';
export function generateMetadata():Metadata { return {title:'University campus directory'}; }
export default function Page(){return <CampusDirectory/>;}
