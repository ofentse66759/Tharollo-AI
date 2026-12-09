/* File: components/layout/role-shell.tsx | Provides the navigation and frame for role workspaces. */
'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeftRight, BarChart3, Bell, BookOpen, ClipboardList, Database, FilePlus2, Gauge, Handshake, House, LifeBuoy, Menu, Settings, ShieldCheck, Users, X } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { nav, roleLabels } from '@/data/reference';
import { useApp } from '@/hooks/use-app';
import type { Role } from '@/types';
const icons={dashboard:House,report:FilePlus2,community:Users,concerns:ClipboardList,notifications:Bell,support:LifeBuoy,grievances:ClipboardList,'assisted-reporting':FilePlus2,memorandum:BookOpen,collaboration:Handshake,interventions:ShieldCheck,analytics:BarChart3,'financial-impact':BarChart3,simulator:Gauge,referrals:ClipboardList,datasets:Database,research:BookOpen,'model-evaluation':BarChart3};
export function RoleShell({role,children}:{role:Role;children:ReactNode}){
  const {ready,user,notifications}=useApp();
  const router=useRouter();
  const path=usePathname();
  const [open,setOpen]=useState(false);
  useEffect(()=>{ if(ready&&user?.role!==role)router.replace('/login?role='+role+'&next='+encodeURIComponent(path)); },[ready,user,role,path,router]);
  if(!ready||user?.role!==role)return <main className="center-state" role="status">Opening Tharollo AI…</main>;
  const count=notifications.filter(n=>!n.readBy.includes(user.id)).length;
  return <div className="workspace">
    <a className="skip" href="#workspace-main">Skip to content</a>
    <aside className="rail">
      <div className="rail-top"><Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">T</span><span>Tharollo AI</span></Link>
        <button type="button" className="rail-toggle" aria-expanded={open} aria-controls="workspace-nav" onClick={()=>setOpen(!open)}>{open?<X size={20}/>:<Menu size={20}/>} <span>{open?'Close':'Menu'}</span></button>
      </div>
      <nav id="workspace-nav" aria-label="Workspace navigation" data-open={open}>
        <p className="rail-role">{roleLabels[role]}{user.organisation&&<small>{user.organisation}</small>}</p>
        {nav[role].map(([slug,label])=>{const href='/'+role+'/'+slug;const Icon=icons[slug as keyof typeof icons]??ClipboardList;const selected=path===href||path.startsWith(href+'/');return <Link href={href} key={href} aria-current={selected?'page':undefined} onClick={()=>setOpen(false)}><Icon size={17} aria-hidden="true"/>{label}{slug==='notifications'&&count>0&&<span className="rail-count">{count}</span>}</Link>;})}
        <div className="rail-extra"><Link href="/settings"><Settings size={17} aria-hidden="true"/>Settings</Link><Link href="/login"><ArrowLeftRight size={17} aria-hidden="true"/>Switch demo role</Link></div>
      </nav>
      <footer className="rail-footer">Developed by The AI Whisperers.</footer>
    </aside>
    <main id="workspace-main" className="workspace-main" tabIndex={-1}>
      <div className="workspace-top"><span>{roleLabels[role]}</span><Link href="/settings">Privacy and preferences</Link></div>
      <div className="notice">Prototype: frontend role restrictions are not production-grade security. Use synthetic information only.</div>
      {children}
    </main>
  </div>;
}
