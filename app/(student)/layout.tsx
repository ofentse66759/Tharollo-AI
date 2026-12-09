/* File: app/(student)/layout.tsx | Shared layout for /. */
import { RoleShell } from '@/components/layout/role-shell';
export default function Layout({children}:{children:React.ReactNode}){return <RoleShell role="student">{children}</RoleShell>;}
