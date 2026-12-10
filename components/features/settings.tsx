/* File: components/features/settings.tsx | Displays privacy and notification preferences. */
'use client';
import { useRouter } from 'next/navigation';
import { Action, Button, Card, Field, PageTitle } from '@/components/ui/core';
import { useApp } from '@/hooks/use-app';
import { roleLabels } from '@/data/reference';
export function Settings(){
 const {ready,user,settings,preferences,signOut}=useApp();const router=useRouter();
 if(!ready)return <div className="center-state" role="status">Loading preferences…</div>;
 return <div className="center-state stack"><PageTitle title="Privacy and preferences" description="Manage notifications, reading size and how your information is handled."/>
 {user?<><Card className="stack"><h2>{roleLabels[user.role]}</h2><label className="checked"><input type="checkbox" checked={preferences.notifications} onChange={e=>settings({notifications:e.target.checked})}/>Receive new in-app notifications</label><label className="checked"><input type="checkbox" checked={preferences.largeText} onChange={e=>settings({largeText:e.target.checked})}/>Use larger reading text</label>
 {user.role==='sasria'&&<Field label="Response SLA in days"><input type="number" value={preferences.sla} min={1} max={60} onChange={e=>{const n=Number(e.target.value);if(n>=1&&n<=60)settings({sla:n});}}/></Field>}</Card>
 <Card className="stack"><h2>Your privacy</h2><p>Your concerns, consent choices and preferences are saved on this device. Attachment bytes are never stored. Production access control, retention and secure storage require a backend.</p><div className="actions"><Action href={'/'+user.role+'/dashboard'} variant="outline">Back to workspace</Action><Button variant="quiet" onClick={()=>{signOut();router.push('/login');}}>Sign out</Button></div></Card></>:<Action href="/login">Log in</Action>}</div>;
}
