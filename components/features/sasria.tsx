/* File: components/features/sasria.tsx | Displays aggregate collaborator insights and the cost simulator. */
'use client';
import { useState } from 'react';
import { useApp } from '@/hooks/use-app';
import { losses, universityName } from '@/data/reference';
import { Action, Badge, Button, Card, Empty, Field, Metrics, PageTitle } from '@/components/ui/core';
import { Bars } from '@/components/charts/case-charts';
import { elapsedDays, zar } from '@/lib/utils';
export function SasriaDashboard(){
  const {aggregate,preferences,settings,nudge,nudges}=useApp();
  const [institution,setInstitution]=useState('');
  const scoped=aggregate.filter(c=>!institution||c.university===institution);
  const groups=new Map<string,{name:string;days:number;count:number}>();
  for(const item of scoped){
    if(item.acknowledgementAt||item.status==='Resolved'||elapsedDays(item.created)<preferences.sla)continue;
    const label=universityName(item.university)+' · '+item.categories[0];
    const existing=groups.get(label);
    groups.set(label,{name:label,days:Math.max(existing?.days??0,elapsedDays(item.created)-preferences.sla),count:(existing?.count??0)+1});
  }
  const totals=new Map<string,number>();
  for(const item of scoped)totals.set(item.categories[0],(totals.get(item.categories[0])??0)+1);
  return <div className="stack"><PageTitle title="Collaborator overview" description="Aggregate service-response signals for collaborative prevention and timely support."><Badge tone="neutral">Synthetic demo data</Badge></PageTitle>
    <Card className="form-grid"><Field label="Filter by institution"><select value={institution} onChange={e=>setInstitution(e.target.value)}><option value="">All institutions</option>{[...new Set(aggregate.map(c=>c.university))].map(id=><option key={id} value={id}>{universityName(id)}</option>)}</select></Field><Field label="Response SLA in days"><input type="number" min={1} max={60} value={preferences.sla} onChange={e=>{const value=Number(e.target.value);if(value>=1&&value<=60)settings({sla:value});}}/></Field></Card>
    <Metrics items={[['Non-confidential concerns',scoped.length],['Delayed response groups',groups.size],['Student-confirmed resolutions',scoped.filter(c=>c.status==='Resolved').length]]}/>
    <div className="section-grid"><Card className="stack"><h2>Response delay alerts</h2>{groups.size?[...groups.values()].map(group=><article className="subtle stack" key={group.name}><h3>{group.name}</h3><p>{group.count} delayed {group.count===1?'response':'responses'} · up to {group.days} days over SLA.</p><p>Offer help coordinating a response and ask the institution to confirm its update date.</p><Button variant="outline" disabled={nudges.includes(group.name)} onClick={()=>nudge(group.name)}>{nudges.includes(group.name)?'Nudge recorded':'Send nudge'}</Button></article>):<Empty>No aggregate alerts meet the selected SLA.</Empty>}</Card>
    <Bars title="Aggregate grievance themes" data={[...totals].map(([name,value])=>({name,value}))}/></div>
    <Card className="stack"><h2>Collaborative prevention</h2><p>Use historical financial impact to discuss service continuity, protect access to facilities and support timely institutional responses.</p><div className="actions"><Action href="/sasria/financial-impact" variant="outline">Review historical losses</Action><Action href="/sasria/simulator">Open simulator</Action></div></Card>
  </div>;
}
export function FinancialImpact(){
  const [filters,setFilters]=useState({province:'',university:'',period:'',type:'',category:'',verification:''});
  const all=losses.reduce((sum,loss)=>sum+(loss.amount??0),0);
  const leading=losses.slice(0,3).reduce((sum,loss)=>sum+(loss.amount??0),0);
  const rows=losses.filter(loss=>(!filters.province||loss.province===filters.province)&&(!filters.university||loss.university===filters.university)&&(!filters.period||String(loss.year)===filters.period)&&(!filters.type||loss.type===filters.type)&&(!filters.category||loss.category===filters.category)&&(!filters.verification||loss.source.provenance===filters.verification));
  const choices=[['university','Institution',losses.map(loss=>loss.university)],['province','Province',losses.map(loss=>loss.province)],['period','Reporting period',['2016']],['type','Cost type',['Reported nominal cost']],['category','Damage category',['Property damage']],['verification','Verification status',['Verified historical evidence']]] as const;
  return <div className="stack"><PageTitle title="Historical financial impact" description="April 2016 reported property damage. This snapshot is incomplete and does not measure current risk."><Badge tone="green">Verified historical evidence</Badge></PageTitle>
    <Metrics items={[['Reported total',zar.format(all)],['Institutions with quantified damage',losses.length],['NWU, UKZN and UWC share',(leading/all*100).toFixed(2)+'%']]}/>
    <Card className="filters">{choices.map(([key,label,values])=><Field key={key} label={label}><select value={filters[key]} onChange={e=>setFilters({...filters,[key]:e.target.value})}><option value="">All</option>{[...new Set(values)].map(value=><option key={value}>{value}</option>)}</select></Field>)}</Card>
    <Bars title="Reported amounts by institution (R million)" data={rows.filter(loss=>loss.amount!==null).map(loss=>({name:loss.university,value:Math.round((loss.amount??0)/10000)/100}))}/>
    <Card className="stack"><h2>Source and coverage</h2><a className="link" href={losses[0].source.url}>{losses[0].source.title}</a><p>{losses[0].source.limitations} Frequency and asset exposure are unavailable from this snapshot.</p></Card>
  </div>;
}
export function Simulator(){
  const [inputs,setInputs]=useState({repair:180000,days:3,daily:12000,students:450});
  const total=inputs.repair+inputs.days*inputs.daily;
  const fields=[['repair','Repair costs (R)'],['days','Disruption days'],['daily','Additional daily operating costs (R)'],['students','Students affected']] as const;
  return <div className="stack"><PageTitle title="Financial impact simulator" description="Illustrative scenario, not a prediction or insurance quotation."/>
    <Card className="form-grid">{fields.map(([key,label])=><Field label={label} key={key}><input type="number" min={0} max={1000000000} step={key==='days'||key==='students'?1:0.01} value={inputs[key]} onChange={e=>setInputs({...inputs,[key]:Math.min(1000000000,Math.max(0,Number(e.target.value)))})}/></Field>)}</Card>
    <Metrics items={[['Estimated total cost',zar.format(total)],['Student-days affected',(inputs.students*inputs.days).toLocaleString('en-ZA')],['Additional operating costs',zar.format(inputs.days*inputs.daily)]]}/>
    <Bars title="Illustrative costs (ZAR)" data={[{name:'Repair',value:inputs.repair},{name:'Operating',value:inputs.days*inputs.daily}]}/></div>;
}
