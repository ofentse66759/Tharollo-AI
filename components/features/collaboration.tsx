/* File: components/features/collaboration.tsx | Supports stakeholder coordination, meetings and SRC memorandums. */
'use client';
import { useState, type FormEvent } from 'react';
import { Action, Badge, Button, Card, Empty, Field, PageTitle } from '@/components/ui/core';
import { useApp } from '@/hooks/use-app';
import { services } from '@/services';
import { exportCsv } from '@/lib/csv';
import { dateInput, dateLabel, elapsedDays } from '@/lib/utils';
import { universityName } from '@/data/reference';
import { CaseQueue } from './operations';
import type { HistoricalCase, Intervention } from '@/types';
export function Collaboration(){
  const {user,meetings,meeting,noteMeeting}=useApp();
  const [notice,setNotice]=useState('');
  const [panel,setPanel]=useState<'cases'|'meetings'>('cases');
  function schedule(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!user)return;
    const form=event.currentTarget;const fields=new FormData(form);
    meeting({title:String(fields.get('title')).trim(),date:String(fields.get('date')),agenda:String(fields.get('agenda')).trim(),notes:'',role:user.role});
    form.reset();setNotice('Meeting scheduled in this demo.');
  }
  return <div className="stack">
    <div className="actions"><Button variant={panel==='cases'?'primary':'outline'} aria-pressed={panel==='cases'} onClick={()=>setPanel('cases')}>Case workspaces</Button><Button variant={panel==='meetings'?'primary':'outline'} aria-pressed={panel==='meetings'} onClick={()=>setPanel('meetings')}>Meetings and agendas</Button></div>
    {panel==='cases'?<CaseQueue collaboration/>:<><PageTitle title="Meetings and agendas" description="Schedule demo meetings and record decisions with the authorised team."/>
    {notice&&<p className="notice" role="status">{notice}</p>}
    <div className="section-grid"><Card className="stack"><h2>Schedule meeting</h2><form className="stack" onSubmit={schedule}><Field label="Meeting title"><input name="title" required maxLength={120}/></Field><Field label="Date"><input name="date" type="date" min={dateInput()} required/></Field><Field label="Agenda"><textarea name="agenda" required maxLength={1200}/></Field><Button>Schedule meeting</Button></form></Card>
    <section className="stack"><h2>Meeting records</h2>{meetings.length?meetings.map(item=><Card key={item.id} className="stack"><div className="row"><h3>{item.title}</h3><Badge tone="neutral">{dateLabel(item.date)}</Badge></div><p>{item.agenda}</p><form className="stack" onSubmit={e=>{e.preventDefault();noteMeeting(item.id,String(new FormData(e.currentTarget).get('notes')));setNotice('Meeting notes saved.');}}><Field label="Meeting notes"><textarea name="notes" defaultValue={item.notes} maxLength={1500}/></Field><Button variant="outline">Save notes</Button></form></Card>):<Empty>No meetings scheduled.</Empty>}</section></div></>}
  </div>;
}
export function Memorandum(){
  const {community}=useApp();const [selected,setSelected]=useState<string[]>([]);const [draft,setDraft]=useState('');const [approved,setApproved]=useState(false);const [preview,setPreview]=useState(false);
  function build(){
    const chosen=community.filter(c=>selected.includes(c.id));
    const text=['SRC memorandum · Draft','Synthetic demo data','','Purpose: Request a collaborative review of unresolved campus concerns.','',...chosen.flatMap(c=>[c.id+' · '+c.title,universityName(c.university)+' · '+c.campus,c.participants.length+1+' affected · '+elapsedDays(c.created)+' days since first report','Previous response: '+(c.updates.at(-1)?.text??'No response recorded'),'Outstanding commitments: '+(c.commitments.filter(i=>i.state==='Promised').map(i=>i.description+' (due '+dateLabel(i.due)+')').join('; ')||'None recorded'),'Discussion: Confirm responsibility and agree a response date.','Requested action: Review the concern with the relevant stakeholders and report back.',''])].join('\n');
    setDraft(text);setApproved(false);setPreview(false);
  }
  return <div className="stack"><PageTitle title="Digital memorandum" description="Consolidate community concerns into a draft for SRC review."/>
    <Card className="stack"><fieldset><legend className="label">Select collective concerns</legend>{community.map(c=><label className="checked mt-2" key={c.id}><input type="checkbox" checked={selected.includes(c.id)} onChange={e=>setSelected(e.target.checked?[...selected,c.id]:selected.filter(id=>id!==c.id))}/>{c.title} · {universityName(c.university)}</label>)}</fieldset><Button disabled={!selected.length} onClick={build}>Generate draft</Button></Card>
    {draft&&<Card className="stack"><h2>Review the draft</h2>{preview?<pre className="whitespace-pre-wrap font-sans">{draft}</pre>:<Field label="Editable memorandum"><textarea className="min-h-64" value={draft} onChange={e=>{setDraft(e.target.value);setApproved(false);}}/></Field>}
    <label className="checked"><input type="checkbox" checked={approved} onChange={e=>setApproved(e.target.checked)}/>I reviewed this fictional memorandum for accuracy and privacy.</label>
    <div className="actions"><Button variant="outline" onClick={()=>setPreview(!preview)}>{preview?'Edit draft':'Preview'}</Button><Button variant="outline" disabled={!approved} onClick={()=>exportCsv('src-memorandum',[['Reviewed memorandum'],[draft]])}>Export reviewed draft</Button><Button disabled={!approved} onClick={()=>window.print()}>Print reviewed draft</Button></div><p className="muted">Exports and printing remain local. Share only after SRC review through your institution’s approved process.</p></Card>}
  </div>;
}
export function Interventions(){
  const {cases,update}=useApp();const [caseId,setCaseId]=useState('');const [matches,setMatches]=useState<Array<{item:HistoricalCase;score:number}>>([]);const [searched,setSearched]=useState(false);const [message,setMessage]=useState('');const item=cases.find(c=>c.id===caseId);
  async function match(){
    if(!item)return;setMessage('Finding historical examples…');
    try {setMatches(await services.findEvidence(item.categories));setSearched(true);setMessage('');}
    catch(error){setMessage((error as Error).message);}
  }
  function review(event:FormEvent<HTMLFormElement>){
    event.preventDefault();if(!item)return;
    const fields=new FormData(event.currentTarget);
    const verdict=String(fields.get('decision')) as Intervention['verdict'];const text=String(fields.get('option')).trim();const rationale=String(fields.get('reason')).trim();
    const owner=String(fields.get('owner')).trim();const due=String(fields.get('due'));
    if(!text||!rationale||(verdict!=='Rejected'&&(!owner||!due))){setMessage('Add the review reason and, for an approved option, an owner and date.');return;}
    update(item.id,{intervention:{id:crypto.randomUUID(),text,rationale,verdict},text:'Intervention '+verdict.toLowerCase()+': '+text,status:verdict==='Rejected'?undefined:'Intervention Proposed',
      commitment:verdict==='Rejected'?undefined:{id:crypto.randomUUID(),description:text,owner,due,state:'Promised'},public:verdict!=='Rejected'});
    setMessage(verdict==='Rejected'?'Decision recorded.':'Review saved and a promised commitment added.');
  }
  return <div className="stack"><PageTitle title="Evidence-based interventions" description="Compare documented responses with a current fictional case. Human approval is required before a proposal becomes a commitment."/>
    <Card className="stack"><Field label="Select a concern"><select value={caseId} onChange={e=>{setCaseId(e.target.value);setMatches([]);setSearched(false);}}><option value="">Choose a concern</option>{cases.filter(c=>c.status!=='Resolved').map(c=><option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}</select></Field>{item&&<p>{universityName(item.university)} · {item.categories.join(', ')} · {item.assignment?.department??'Team not yet assigned'}</p>}<Button disabled={!item} onClick={match}>Find similar historical cases</Button>{message&&<p role="status" className="notice">{message}</p>}</Card>
    {searched&&(matches.length?matches.map(({item:history,score})=><Card className="stack" key={history.id}><div className="row"><h2>{history.university} · {history.year}</h2><Badge>{score}% topic overlap</Badge></div><Badge tone={history.source.provenance==='Verified historical evidence'?'green':'amber'}>{history.source.provenance}</Badge>
    <p>{history.summary}</p><p><b>Documented response:</b> {history.response}</p><p><b>Reported outcome:</b> {history.outcome}</p><p className="muted">{history.source.limitations}</p><a className="link" href={history.source.url}>{history.source.title}</a></Card>):<Empty>No comparable sourced case is available for these topics.</Empty>)}
    {item&&<Card className="stack"><h2>Review a proposed option</h2><p className="muted">Suggested starting point: verify the concern with the responsible department, agree a dated update, and ask students to review the outcome.</p>
    <form className="stack" onSubmit={review}><Field label="Proposed intervention"><textarea name="option" required/></Field><Field label="Decision"><select name="decision"><option>Accepted</option><option>Modified</option><option>Rejected</option></select></Field><Field label="Justification"><textarea name="reason" required/></Field><div className="form-grid"><Field label="Commitment owner (for approved options)"><input name="owner"/></Field><Field label="Target date (for approved options)"><input type="date" name="due"/></Field></div><Button>Record human review</Button></form>
    {item.interventions.map(decision=><p key={decision.id}><b>{decision.verdict}:</b> {decision.text} · {decision.rationale}</p>)}</Card>}
  </div>;
}
