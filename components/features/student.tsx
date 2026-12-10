/* File: components/features/student.tsx | Handles reporting, case tracking, notifications and support. */
'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowRight, Bell, FilePlus2, LifeBuoy, LockKeyhole, MessageSquareText, Users } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Action, Badge, Button, Card, Empty, Field, Metrics, PageTitle } from '@/components/ui/core';
import { campusNames, categories, requiresConfidential, universities, universityName } from '@/data/reference';
import { useApp } from '@/hooks/use-app';
import { hasBackendConnection } from '@/lib/runtime';
import { dateLabel } from '@/lib/utils';
import { services } from '@/services';
import { VoiceDictation } from './voice-dictation';
import type { Classification, Grievance, ReportInput } from '@/types';
export const Tone=({status}:{status:Grievance['status']})=><Badge tone={status==='Resolved'?'green':['Escalated','Reopened','Resolution Proposed','Awaiting Stakeholder Response'].includes(status)?'amber':'blue'}>{status}</Badge>;
export function Timeline({item}:{item:Grievance}){
  return <Card><h2 className="section-title">Timeline</h2>{item.updates.length?<ol className="timeline">{[...item.updates].reverse().map(entry=><li key={entry.id}><time>{dateLabel(entry.at)} · {entry.author}</time><b>{entry.status}</b><p>{entry.text}</p></li>)}</ol>:<Empty>No updates yet.</Empty>}</Card>;
}
export function Commitments({item}:{item:Grievance}){
  return <Card><h2 className="section-title">Commitments</h2>{item.commitments.length?<div className="card-list">{item.commitments.map(commitment=><article key={commitment.id}><div className="row"><h3>{commitment.description}</h3><Badge tone={commitment.state==='Verified'?'green':'neutral'}>{commitment.state}</Badge></div><p className="muted">{commitment.owner} · due {dateLabel(commitment.due)}</p>{commitment.evidence&&<p>{commitment.evidence}</p>}</article>)}</div>:<Empty>No commitments recorded yet.</Empty>}</Card>;
}
export function StudentDashboard(){
  const {cases,notifications,user}=useApp();
  const awaiting=cases.filter(c=>c.status==='Resolution Proposed');
  const active=cases.filter(c=>c.status!=='Resolved');
  const featured=awaiting[0]??active[0];
  const quick=[['/student/community','Community concerns',Users],['/student/notifications','Notifications',Bell],['/student/support','Support and rights',LifeBuoy],['/student/report?mode=confidential','Confidential assistance',LockKeyhole]] as const;
  return <div className="stack">
    <PageTitle title={'Welcome, '+(user?.name??'student')} description="Report a concern, see who is helping, and follow what happens next."><Action href="/student/report"><FilePlus2 size={16}/> Report a concern</Action><Action href="/student/concerns" variant="outline">My concerns</Action></PageTitle>
    <Metrics items={[['Active concerns',active.length],['Awaiting a response',active.filter(c=>['Submitted','Awaiting Stakeholder Response'].includes(c.status)).length],['Confirmed resolved',cases.length-active.length],['New updates',notifications.filter(n=>!n.readBy.includes(user?.id??'')).length]]}/>
    <div className="section-grid">
      <Card className="case-summary stack"><div><h2>{awaiting.length?'Your feedback is needed':'Follow your concern'}</h2>{featured?<><p className="muted">{featured.id} · {universityName(featured.university)}</p><h3 className="mt-2">{featured.title}</h3><p>{featured.assignment?.owner??'Being assigned'} · Next update {dateLabel(featured.assignment?.due)}</p></>:<p className="muted">After you report, find the responsible team and the response here.</p>}</div>{featured?<Action href={'/student/concerns/'+featured.id} variant="outline">Open concern <ArrowRight size={16}/></Action>:<Action href="/student/report">Start a report</Action>}</Card>
      <Card><h2 className="section-title">Go to</h2><div className="quick-links">{quick.map(([href,label,Icon])=><Link key={href} href={href}><Icon size={17} aria-hidden="true"/>{label}<ArrowRight size={15} aria-hidden="true"/></Link>)}</div></Card>
    </div>
  </div>;
}
export function CommunityCard({item}:{item:Grievance}){
  const {user,join,withdraw}=useApp();
  const joined=Boolean(user&&item.participants.includes(user.id));
  const [note,setNote]=useState('');const [open,setOpen]=useState(false);
  const update=item.updates.at(-1);
  return <Card className="stack">
    <div className="row"><h2>{item.title}</h2><Tone status={item.status}/></div>
    <p className="muted">{universityName(item.university)} · {item.campus} · First reported {dateLabel(item.created)}</p>
    <div className="actions">{item.categories.map(category=><Badge key={category}>{category}</Badge>)}</div>
    <p>{item.description}</p>
    <div className="subtle"><p><b>{item.participants.length+1}</b> affected · {item.assignment?.owner??'Being assigned'}</p>{update&&<p>Latest update: {update.text}</p>}</div>
    {user?.role==='student'&&(item.reporter===user.id?<Badge tone="neutral">You reported this concern</Badge>:joined?<div className="actions"><Badge tone="green">You joined this concern</Badge><Button variant="outline" onClick={()=>withdraw(item.id)}>Withdraw participation</Button></div>:open?<div className="stack"><Field label="Extra information for management (optional)"><textarea value={note} maxLength={500} onChange={e=>setNote(e.target.value)} placeholder="Fictional details only"/></Field><div className="actions"><Button onClick={()=>{join(item.id,note);setOpen(false);}}>Confirm participation</Button><Button variant="quiet" onClick={()=>setOpen(false)}>Cancel</Button></div></div>:<Button variant="outline" onClick={()=>setOpen(true)}>I’m also affected</Button>)}
  </Card>;
}
export function Community(){
  const {community}=useApp();
  const [campus,setCampus]=useState('');
  const [query,setQuery]=useState('');
  const matches=community.filter(c=>(!campus||c.university===campus)&&[c.title,c.description,c.categories.join(' ')].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <div className="stack"><PageTitle title="Community concerns" description="Join a similar concern without sharing your identity in the community listing."/><Card className="filters"><Field label="University"><select value={campus} onChange={e=>setCampus(e.target.value)}><option value="">All universities</option>{universities.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></Field><Field label="Search concerns"><input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></Field></Card>{matches.length?matches.map(item=><CommunityCard key={item.id} item={item}/>):<Empty>No community concerns match.</Empty>}</div>;
}
export function Report({assisted=false}:{assisted?:boolean}){
  const {draft,saveDraft,report,community,shared}=useApp();
  const router=useRouter(); const params=useSearchParams();
  const [input,setInput]=useState<ReportInput>(()=>({title:'',description:'',university:'smu',campus:'Ga-Rankuwa',categories:[],confidential:false,collective:false,channel:assisted?'Walk-in':'Web',consent:false,...draft,...(params.get('mode')==='confidential'?{confidential:true}:{})}));
  const [result,setResult]=useState<Classification|null>(null);
  const [classificationText,setClassificationText]=useState('');
  const [busy,setBusy]=useState(false);const [notice,setNotice]=useState('');
  const [reference,setReference]=useState('');
  const [guidance,setGuidance]=useState(false);
  const patch=(value:Partial<ReportInput>)=>setInput(current=>({...current,...value}));
  async function classify(){
    setBusy(true);setNotice('');
    try{const response=await services.classify(input.description);setClassificationText(input.description);setResult(response);patch({categories:response.categories});}
    catch(e){setNotice((e as Error).message);}
    finally{setBusy(false);}
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setNotice('');
    try{const id=await report(input);setReference(id);if(!assisted)router.push('/student/concerns/'+id);}
    catch(e){setNotice((e as Error).message);}
    finally{setBusy(false);}
  }
  const protectedCase=input.confidential||requiresConfidential(input.categories);
  const similar=!protectedCase&&result?community.filter(c=>c.university===input.university&&c.categories.some(category=>input.categories.includes(category))):[];
  if(reference)return <Card className="stack"><h2>Concern recorded</h2><p>Your reference is <b>{reference}</b>.</p>{assisted&&<Button onClick={()=>{setReference('');setResult(null);patch({title:'',description:'',categories:[],consent:false});}}>Record another concern</Button>}</Card>;
  return <div className="stack chat">
    <PageTitle title={assisted?'Assisted reporting':'Report a concern'} description={assisted?'Record a fictional concern with the student’s consent.':'Describe the concern in your own words and review the suggested topics.'}/>
    <Card className="stack">
      <Badge tone="neutral">{hasBackendConnection?'Experimental model suggestions · human review required · built-in fallback':'Browser demo classifier · no model API connected'}</Badge>
      <div className="chat-message"><MessageSquareText size={16} className="inline mr-2"/>Hello! I’m Tharollo. How can I help you today?</div>
      {protectedCase
        ? <p className="muted">Type your description for confidential reporting.</p>
        : <VoiceDictation disabled={busy} onTranscript={text=>{setResult(null);setInput(current=>({
          ...current,description:[current.description.trim(),text].filter(Boolean).join(' ').slice(0,2000),
        }));}}/>}
      <Field label="Describe what happened"><textarea value={input.description} onChange={e=>patch({description:e.target.value})} placeholder="For example, my NSFAS allowance hasn’t been paid and I can’t afford accommodation." maxLength={2000}/></Field>
      <div className="actions"><Button type="button" disabled={busy||input.description.trim().length<12} onClick={classify}>Suggest topics</Button>
      {!assisted&&<Button type="button" variant="outline" onClick={()=>{saveDraft(input);setNotice('Draft saved in this browser.');}}>Save draft</Button>}
      <Button type="button" variant="quiet" onClick={()=>setGuidance(!guidance)}>{guidance?'Hide guidance':'Get guidance without reporting'}</Button></div>
      {guidance&&<div className="notice">You can contact your university’s student support office, Financial Aid, or SRC directly. <Link className="link" href="/#help">See support options</Link>.</div>}
      {!assisted&&<details><summary>Simulated WhatsApp reporting channel (planned)</summary><p className="muted">Preview how a WhatsApp-style report will work. No message leaves this device.</p><Button type="button" variant="outline" onClick={()=>{patch({channel:'Simulated WhatsApp'});setNotice('Simulated WhatsApp selected. Enter a fictional message above.');}}>Use simulated WhatsApp</Button></details>}
      {notice&&<p role="status" className="notice">{notice}</p>}
      {result&&<><div className="chat-message student">{classificationText}</div><div className="chat-message"><p>{result.pathway}</p><p>{result.question}</p>{result.model_note&&<p className="muted">{result.model_note}</p>}</div></>}
    </Card>
    {similar.length>0&&<section className="stack"><h2>Is this like yours?</h2>{similar.map(item=><CommunityCard key={item.id} item={item}/>)}</section>}
    {(result||assisted)&&<form onSubmit={submit}><Card className="stack">
      <div><h2>Review before submitting</h2>{result&&<p className="muted">Likely stakeholders: {result.stakeholders.join(', ')}</p>}</div>
      <div className="form-grid">
      <Field label="Short title"><input required maxLength={100} value={input.title} onChange={e=>patch({title:e.target.value})}/></Field>
      <Field label="University"><select value={input.university} onChange={e=>patch({university:e.target.value,campus:''})}>{universities.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></Field>
      <Field label="Campus"><select required value={input.campus} onChange={e=>patch({campus:e.target.value})}><option value="">Choose a campus</option>{campusNames(input.university,[input.campus, "Online or distance learning", "Other campus or study site"]).map(name=><option key={name}>{name}</option>)}</select></Field>
      <p className="form-wide"><Link className="link" href="/universities" target="_blank" rel="noopener noreferrer">Look up your university or campus (opens a new tab)</Link></p>
      {assisted&&<Field label="Reporting channel"><select value={input.channel} onChange={e=>patch({channel:e.target.value})}>{['Walk-in','Meeting','Phone call','Paper form','Community engagement'].map(value=><option key={value}>{value}</option>)}</select></Field>}</div>
      <fieldset><legend className="label">Confirm or correct suggested topics</legend><div className="check-grid">{categories.map(category=><label className="checked" key={category}><input type="checkbox" checked={input.categories.includes(category)} onChange={e=>patch({categories:e.target.checked?[...input.categories,category]:input.categories.filter(c=>c!==category)})}/>{category}</label>)}</div></fieldset>
      <Field label="Optional attachment"><input type="file" accept=".pdf,.txt,.jpg,.png" onChange={e=>patch({attachment:e.target.files?.[0]?.name})}/></Field>
      <label className="checked"><input type="checkbox" checked={protectedCase} disabled={requiresConfidential(input.categories)} onChange={e=>patch({confidential:e.target.checked})}/>Keep confidential</label>
      {protectedCase?<div className="notice">Visible only to you and the responsible university management team. For real urgent support, contact campus security or local emergency services. <Link className="link" href="/#help">Human assistance</Link></div>:<label className="checked"><input type="checkbox" checked={input.collective} onChange={e=>patch({collective:e.target.checked})}/>Create an anonymised community concern others can join</label>}
      <label className="checked"><input type="checkbox" required checked={input.consent} onChange={e=>patch({consent:e.target.checked})}/>{assisted?'The student consented to this assisted fictional report.':(shared?'I consent to Tharollo storing this fictional report and sharing it with the responsible teams.':'I consent to saving this fictional report in this browser.')}</label>
      <Button type="submit" disabled={busy||!input.categories.length}>Submit concern</Button>
    </Card></form>}
  </div>;
}
export function MyConcerns(){
  const {cases}=useApp();const [query,setQuery]=useState('');
  const matches=cases.filter(c=>(c.id+' '+c.title+' '+c.status).toLowerCase().includes(query.toLowerCase()));
  return <div className="stack"><PageTitle title="My concerns" description="Check your case reference, response and next update."><Action href="/student/report">Report a concern</Action></PageTitle>
    <Field label="Search by reference, title or status"><input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></Field>
    {matches.length?matches.map(item=><Card className="case-summary" key={item.id}><div className="row"><Link className="link" href={'/student/concerns/'+item.id}>{item.title}</Link><Tone status={item.status}/></div><p className="muted">{item.id} · {item.assignment?.owner??'Being assigned'} · Next update {dateLabel(item.assignment?.due)}</p></Card>):<Empty>No concerns found.</Empty>}</div>;
}
export function StudentDetail({id}:{id:string}){
  const {cases,update}=useApp();const item=cases.find(c=>c.id===id);
  if(!item)return <Empty>This concern is unavailable in your workspace. <Link className="link" href="/student/concerns">Back to my concerns</Link></Empty>;
  return <div className="stack"><Link className="link" href="/student/concerns">← My concerns</Link><PageTitle title={item.title} description={item.id+' · '+universityName(item.university)}><Tone status={item.status}/></PageTitle>
    <Card className="stack"><p>{item.description}</p><p><b>Responsible team:</b> {item.assignment?.owner??'Being assigned'} · <b>Expected response:</b> {dateLabel(item.assignment?.due)}</p>{item.confidential&&<Badge tone="neutral">Confidential</Badge>}{item.attachment&&<p>Attachment: {item.attachment}</p>}</Card>
    {item.status==='Resolution Proposed'&&<Card className="stack"><h2>Did the response resolve your concern?</h2><div className="actions"><Button onClick={()=>update(id,{status:'Resolved',text:'The student confirmed this resolution.'})}>Yes, it’s resolved</Button><Button variant="outline" onClick={()=>update(id,{status:'Reopened',text:'The student requested further assistance.'})}>I still need help</Button></div></Card>}
    <div className="section-grid"><Timeline item={item}/><Commitments item={item}/></div>
  </div>;
}
export function Notifications(){
  const {notifications,markRead,user}=useApp();
  return <div className="stack"><PageTitle title="Notifications" description="Acknowledgements, formal responses and progress on your concerns.">{notifications.some(note=>!note.readBy.includes(user?.id??''))&&<Button variant="outline" onClick={()=>markRead()}>Mark all as read</Button>}</PageTitle>
    {notifications.length?notifications.map(note=><Card className="stack" key={note.id}><div className="row"><h2>{note.title}</h2>{note.readBy.includes(user?.id??'')?<Badge tone="neutral">Read</Badge>:<Button variant="quiet" onClick={()=>markRead(note.id)}>Mark as read</Button>}</div><p>{note.text}</p>{note.caseId&&<Link href={'/student/concerns/'+note.caseId} className="link">Open concern</Link>}</Card>):<Empty>No notifications yet.</Empty>}
    </div>;
}
export function Support(){
  return <div className="stack"><PageTitle title="Support and student rights" description="Find a human support pathway, including confidential assistance."/>
    <div className="section-grid"><Card className="stack"><h2>Confidential assistance</h2><p>For safety, harassment, discrimination or wellbeing concerns, contact your campus specialist support team. Confidential reports are excluded from community listings and collaborator analytics.</p><Action href="/student/report?mode=confidential">Start a confidential report</Action></Card>
    <Card className="stack"><h2>Talk to someone</h2><p>Contact your university’s student support office, SRC, Financial Aid, or Ombud through its official directory. For an immediate threat or medical emergency, use local emergency services or campus security.</p><Link className="link" href="/universities">Find your university or campus</Link></Card></div>
    <Card><h2>Peaceful protest and student voice</h2><p>You can raise a concern, ask for human review and confirm whether the response helped. Tharollo AI never scores students or treats peaceful protest as a threat.</p></Card></div>;
}
