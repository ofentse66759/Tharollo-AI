/* File: app/(src)/layout.tsx | Shared layout for /. */
import { RoleShell } from '@/components/layout/role-shell';
export default function Layout({children}:{children:React.ReactNode}){return <RoleShell role="src">{children}</RoleShell>;}
