/* File: components/features/login.tsx | Handles role selection and opens the selected workspace. */
'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Building2, Handshake, Network, ShieldCheck, Users } from 'lucide-react';
import { organisations, roleLabels } from '@/data/reference';
import { useApp } from '@/hooks/use-app';
import { Button, Card, Field } from '@/components/ui/core';
import type { Role } from '@/types';
const roles=Object.keys(roleLabels) as Role[];
const icons={student:BookOpen,src:Users,management:Building2,sasria:Handshake,stakeholder:Network,admin:ShieldCheck};
export function Login({requested,destination}:{requested?:string;destination?:string}){
  const {signIn,shared}=useApp(); const router=useRouter();
  const [role,setRole]=useState<Role>(roles.includes(requested as Role)?requested as Role:'student');
  const [org,setOrg]=useState(organisations[0]);
  const [code,setCode]=useState('');
  const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const needsCode=shared&&role!=='student';
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError('');
    try{await signIn(role,role==='stakeholder'?org:undefined,needsCode?code:undefined);setCode('');router.replace(destination?.startsWith('/'+role+'/')&&!destination.includes('\\')?destination:'/'+role+'/dashboard');}
    catch(e){setError((e as Error).message);setBusy(false);}
  }
  return <div className="login-wrap">
    <div className="login-intro"><h1>Open a workspace</h1><p>{shared
      ?'Students can report without an account: this device keeps your reports private to you. University teams and collaborators sign in with their access code.'
      :'Explore Tharollo AI as a student, university team or collaborator. Case updates are shared within this browser.'}</p></div>
    <form onSubmit={submit}><Card className="stack"><fieldset><legend className="label">Choose your role</legend><div className="role-picker">
      {roles.map(value=>{const Icon=icons[value];return <label className="role-choice" key={value}><input type="radio" name="role" checked={role===value} onChange={()=>setRole(value)}/><Icon size={19} aria-hidden="true"/><span>{roleLabels[value]}</span></label>;})}
    </div></fieldset>
    {role==='stakeholder'&&<Field label="Organisation"><select value={org} onChange={e=>setOrg(e.target.value)}>{organisations.map(name=><option key={name}>{name}</option>)}</select></Field>}
    {needsCode&&<Field label="Access code"><input type="password" autoComplete="current-password" required maxLength={200} value={code} onChange={e=>setCode(e.target.value)}/></Field>}
    <div className="notice">{shared
      ?'Prototype: reports are stored on the Tharollo server and shared only with the teams allowed to see them. Use fictional details only.'
      :'Prototype: frontend role restrictions are not production-grade security.'}</div>
    <p className="muted" aria-live="polite">Current role: {roleLabels[role]}</p>
    {error&&<p role="alert" className="error">{error}</p>}
    <Button type="submit" disabled={busy}>Continue to workspace <ArrowRight size={17} aria-hidden="true"/></Button>
    </Card></form>
  </div>;
}
