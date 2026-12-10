/* File: components/features/research.tsx | Displays research, dataset and evaluation screens. */
'use client';
import { useEffect, useState } from 'react';
import { Action, Badge, Button, Card, Empty, Field, Metrics, PageTitle } from '@/components/ui/core';
import { Bars, Donut } from '@/components/charts/case-charts';
import { evidence, losses, universities } from '@/data/reference';
import { useApp } from '@/hooks/use-app';
import { exportCsv, parseCsv } from '@/lib/csv';
import { hasBackendConnection } from '@/lib/runtime';
import { services } from '@/services';
import type { ModelEvaluationReport, ResponseHistory } from '@/types';
type Remote<T>={state:'off'}|{state:'loading'}|{state:'ready';data:T}|{state:'error';message:string};
/** Loads read-only data from the model service once; 'off' when no service is configured. */
function useRemote<T>(load:()=>Promise<T|null>):Remote<T>{
  const [value,setValue]=useState<Remote<T>>(hasBackendConnection?{state:'loading'}:{state:'off'});
  useEffect(()=>{
    if(!hasBackendConnection)return;
    let live=true;
    load().then(data=>{if(live)setValue(data?{state:'ready',data}:{state:'off'});}).catch((error:Error)=>{if(live)setValue({state:'error',message:error.message});});
    return()=>{live=false;};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- load is a stable service method
  },[]);
  return value;
}
const pct=(value:number)=>value.toFixed(1)+'%';
const names=['Universities','Protest Events','Grievances','Property Damage','Stakeholder Responses','Source Evidence'] as const;
type Section=typeof names[number];
const definitions:Record<Section,string>={
  Universities:'University, province and campus reference information.',
  'Protest Events':'Sourced historical events or research leads, with approximate coverage.',
  Grievances:'Topics from sourced research examples. Live student reports are excluded.',
  'Property Damage':'Historical reported nominal amounts. Unknown values are retained as unknown.',
  'Stakeholder Responses':'Documented stakeholder actions and reported outcomes.',
  'Source Evidence':'Links, provenance, and limitations for the curated research examples.',
};
const initial:Record<Section,string[][]>={
  Universities:[['ID','University','University region','Campus or teaching site','Source URL','Verification status'],...universities.flatMap(u=>u.campuses.map(campus=>[u.id,u.name,u.province,campus,u.campusSource,'Verified institutional reference']))],
  'Protest Events':[['ID','Institution','Year','Summary','Source URL','Verification status'],...evidence.map(c=>[c.id,c.university,String(c.year),c.summary,c.source.url,c.source.provenance])],
  Grievances:[['ID','Institution','Topics','Source URL','Verification status'],...evidence.map(c=>[c.id,c.university,c.categories.join('; '),c.source.url,c.source.provenance])],
  'Property Damage':[['Institution','Year','Reported ZAR','Source URL','Verification status'],...losses.map(c=>[c.university,String(c.year),c.amount===null?'Unknown':String(c.amount),c.source.url,c.source.provenance])],
  'Stakeholder Responses':[['ID','Institution','Response','Outcome','Source URL','Verification status'],...evidence.map(c=>[c.id,c.university,c.response,c.outcome,c.source.url,c.source.provenance])],
  'Source Evidence':[['Title','Source URL','Limitations','Verification status'],...evidence.map(c=>[c.source.title,c.source.url,c.source.limitations,c.source.provenance])],
};
export function AdminDashboard(){
  const {confirmedMonthly,aggregate}=useApp();const themes=new Map<string,number>();
  aggregate.forEach(c=>themes.set(c.categories[0],(themes.get(c.categories[0])??0)+1));
  return <div className="stack"><PageTitle title="Platform and research overview" description="Tharollo AI connects students, SRC and university management, and Sasria as a collaborator. Workspaces update from the same fictional case records."/>
    <Metrics items={[['Student-confirmed resolutions this month',confirmedMonthly],['Public universities in scope',universities.length],['Visible non-confidential cases',aggregate.length],['Research datasets',names.length]]}/>
    <div className="section-grid"><Card className="stack"><h2>What the prototype does</h2><p>It records concerns, suggests topics, helps stakeholders coordinate a response and lets students confirm the outcome. It starts with a shared record and does not claim to resolve every issue.</p><div className="actions"><Action href="/admin/datasets">Browse datasets</Action><Action href="/admin/research" variant="outline">Research questions</Action></div></Card><Donut title="Synthetic concerns by topic" data={[...themes].map(([name,value])=>({name,value}))}/></div>
  </div>;
}
export function Datasets(){
  const [selected,setSelected]=useState<Section>('Universities');const [query,setQuery]=useState('');const [status,setStatus]=useState('');const [notice,setNotice]=useState('');
  const [tables,setTables]=useState(initial);
  useEffect(()=>{try{const stored=localStorage.getItem('tharollo-research-import-v1');if(stored)setTables({...initial,...JSON.parse(stored)});}catch{}},[]);
  const [headers,...rows]=tables[selected];
  const provenanceColumn=headers.findIndex(label=>/verification|provenance/i.test(label));
  const matches=rows.filter(row=>row.join(' ').toLowerCase().includes(query.toLowerCase())&&(!status||row[provenanceColumn]===status));
  const missing=rows.reduce((sum,row)=>sum+headers.filter((_,i)=>!row[i]||row[i]==='Unknown').length,0);
  const duplicates=rows.length-new Set(rows.map(row=>JSON.stringify(row))).size;
  async function importTable(file?:File){
    if(!file)return;
    try{
      if(file.size>2_000_000)throw Error('Choose a fictional CSV smaller than 2 MB.');
      const [columns,...rows]=parseCsv(await file.text());
      if(!columns?.length||!rows.length||rows.some(row=>row.length!==columns.length))throw Error('The CSV must have a header and equally sized rows.');
      const position=columns.findIndex(column=>/verification|provenance/i.test(column));
      const header=position===-1?[...columns,'Verification status']:columns;
      const next={...tables,[selected]:[header,...rows.map(row=>position===-1?[...row,'Unverified/incomplete research record']:row.map((cell,index)=>index===position?'Unverified/incomplete research record':cell))]};
      setTables(next);localStorage.setItem('tharollo-research-import-v1',JSON.stringify(next));setNotice('Imported into this browser as unverified research records.');
    }catch(error){setNotice((error as Error).message);}
  }
  return <div className="stack"><PageTitle title="Research datasets" description="Review source links, coverage, verification and data quality. Import only fictional or public research records."/>
    <Card className="filters"><Field label="Dataset"><select value={selected} onChange={e=>{setSelected(e.target.value as Section);setStatus('');setQuery('');}}>{names.map(name=><option key={name}>{name}</option>)}</select></Field>
    <Field label="Search records"><input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></Field><Field label="Verification status"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All</option>{[...new Set(rows.map(row=>row[provenanceColumn]).filter(Boolean))].map(value=><option key={value}>{value}</option>)}</select></Field>
    <Field label="Import CSV"><input type="file" accept=".csv,text/csv" onChange={e=>void importTable(e.target.files?.[0])}/></Field></Card>
    {notice&&<p className="notice" role="status">{notice}</p>}
    <Metrics items={[['Matching records',matches.length],['Missing or unknown cells',missing],['Duplicate rows',duplicates]]}/>
    <Card className="stack"><div className="row"><h2>{selected}</h2><Button variant="outline" onClick={()=>exportCsv(selected.toLowerCase().replaceAll(' ','-'),[headers,...matches])}>Export CSV</Button></div><details><summary>Data dictionary and coverage</summary><p>{definitions[selected]}</p><p>Fields: {headers.join(', ')}. Research coverage is incomplete.</p></details>
    {matches.length?<div className="table-wrap" tabIndex={0} aria-label="Research records"><table className="data-table"><thead><tr>{headers.map((value,index)=><th key={index} scope="col">{value}</th>)}</tr></thead><tbody>{matches.slice(0,250).map((row,index)=><tr key={index}>{headers.map((column,i)=><td key={i}>{/source url/i.test(column)&&/^https?:\/\//i.test(row[i])?<a className="link" href={row[i]}>Source</a>:row[i]||'Unknown'}</td>)}</tr>)}</tbody></table></div>:<Empty>No research rows match.</Empty>}
    {matches.length>250&&<p className="muted">Showing the first 250 results. CSV export contains all matching rows.</p>}</Card>
  </div>;
}
const questions=[
  'What are the underlying student grievances, factors associated with protest escalation, and limitations of existing grievance resolution mechanisms in South African universities?',
  'What patterns and relationships exist between student grievances, institutional responses, protest escalation, and the associated financial, academic and social consequences?',
  'How can NLP and data analytics be integrated into an AI-driven framework to support student grievance classification, early intervention and collaborative resolution?',
  'How effective is the proposed framework in accurately classifying student grievances, supporting timely institutional responses and facilitating collaborative grievance resolution?',
];
function ResponseTimeCard({history}:{history:Remote<ResponseHistory>}){
  const title='Stakeholder response time and intervention coverage';
  if(history.state==='loading')return <Card className="stack"><h2>{title}</h2><p className="muted" role="status">Loading historical response records…</p></Card>;
  if(history.state==='error')return <Card className="stack"><h2>{title}</h2><p className="notice" role="status">{history.message} Historical response data is unavailable.</p></Card>;
  if(history.state==='off'||!history.data.observations)return <Card className="stack"><h2>{title}</h2><Empty>Comparable verified records are insufficient for this metric.</Empty></Card>;
  const {data}=history;
  return <Card className="stack"><h2>{title}</h2><Badge tone="amber">Verified historical evidence, incomplete coverage</Badge>
    <p><strong>{data.observations}</strong> quote-verified stakeholder responses with an explicitly reported delay. Median reported delay: <strong>{data.median_reported_response_days??'Unknown'} days</strong>. Most reported responses were same-day statements, so the median understates how long resolution took.</p>
    {data.limitations&&<p className="muted">{data.limitations}</p>}</Card>;
}
export function Research(){
  const history=useRemote(services.responseHistory);
  return <div className="stack"><PageTitle title="Research analytics" description="Target coverage is 2010–2026 across 26 South African public universities. The current corpus is incomplete."/>
    <Card className="stack"><h2>Data understanding</h2><Badge tone="amber">Unverified/incomplete research record</Badge><p>Source families include ACLED, SCAD, DHET, HEMIS, NSFAS, Sasria, academic research, news and university statements.</p><p>Preliminary inventory includes 3 academic documents (161 pages), 1,133 SCAD South African records, 17 candidate higher-education events needing verification, 7 contemporary observations across 5 institutions, 26 enrolment records and 11 selected DHET damage observations. This inventory does not represent national incidence.</p></Card>
    <Bars title="April 2016 reported loss by institution (R million)" data={losses.map(loss=>({name:loss.university,value:Math.round((loss.amount??0)/10000)/100}))}/>
    {history.state==='ready'&&history.data.by_year.length>0&&<Bars title="Quote-verified stakeholder responses with a reported delay, by year" data={history.data.by_year.map(row=>({name:String(row.year),value:row.observations}))}/>}
    <div className="section-grid"><ResponseTimeCard history={history}/>{['Grievance frequency and recurrence','Historical protest patterns','Institutional comparisons and damage per 1,000 enrolled students','Research resolution rates','Academic disruption'].map(title=><Card className="stack" key={title}><h2>{title}</h2><Empty>Comparable verified records are insufficient for this metric.</Empty></Card>)}</div>
    <Card className="stack"><h2>Research questions</h2><ol className="list-decimal pl-6 space-y-2">{questions.map(q=><li key={q}>{q}</li>)}</ol></Card></div>;
}
function EvaluationResults({report}:{report:ModelEvaluationReport}){
  const selected=report.comparison.find(row=>report.selected_model.endsWith(row.model))??report.comparison[0];
  const columns:Array<[string,keyof typeof selected]>=[['Accuracy','accuracy'],['Macro precision','macro_precision'],['Macro recall','macro_recall'],['Macro F1','macro_f1'],['Training F1','training_f1']];
  return <>
    <Card className="stack"><Badge tone="green">Implemented, advisory only</Badge><h2>{report.selected_model}</h2><p>Encoder: <code>{report.encoder}</code>. {report.method}</p><p className="muted">{report.limitations}</p></Card>
    <Metrics items={[['Macro F1 (cross-validated)',pct(selected.macro_f1)],['Accuracy',pct(selected.accuracy)],['Macro recall',pct(selected.macro_recall)],['Train–test F1 gap',selected.f1_gap.toFixed(1)+' pp']]}/>
    <Card><h2>Model comparison</h2><div className="table-wrap" tabIndex={0} aria-label="Model comparison"><table className="data-table"><thead><tr><th scope="col">Model</th>{columns.map(([label])=><th key={label} scope="col">{label}</th>)}<th scope="col">F1 gap (pp)</th></tr></thead>
      <tbody>{report.comparison.map(row=><tr key={row.model}><td>{row.model}{row===selected?' (selected)':''}</td>{columns.map(([label,key])=><td key={label}>{pct(row[key] as number)}</td>)}<td>{row.f1_gap.toFixed(1)}</td></tr>)}</tbody></table></div></Card>
    {report.folds.length>0&&<Bars title={'Macro F1 by outer fold: '+selected.model+' (%)'} data={report.folds.map(row=>({name:'Fold '+row.fold,value:Math.round(row.macro_f1*10)/10}))}/>}
  </>;
}
export function ModelEvaluation(){
  const steps=['Data acquisition','Preprocessing','Named entity recognition','Multi-label classification','TF-IDF baseline','Semantic similarity','Historical case retrieval','Feature engineering','Held-out evaluation'];
  const report=useRemote(services.modelEvaluation);
  if(report.state==='ready')return <div className="stack"><PageTitle title="NLP and model evaluation" description="The reporting assistant suggests topics with this model. Students review and can correct every suggestion."/><EvaluationResults report={report.data}/></div>;
  return <div className="stack"><PageTitle title="NLP and model evaluation" description="Research-only pipeline. The reporting assistant currently uses rule-based topic matching."/>
    {report.state==='loading'&&<p className="muted" role="status">Loading model evaluation…</p>}
    {report.state==='error'&&<p className="notice" role="status">{report.message} Showing the planned pipeline instead.</p>}<Card className="stack"><Badge tone="neutral">Planned functionality</Badge><h2>Planned pipeline</h2><ol className="list-decimal pl-6 space-y-1">{steps.map(step=><li key={step}>{step}</li>)}</ol><p>The SASRIA supplementary dataset remains offline for model work and testing. Imported research records do not populate student workflows.</p></Card>
    <Card><h2>Evaluation metrics</h2><div className="table-wrap"><table className="data-table"><thead><tr><th scope="col">Metric</th><th scope="col">Status</th></tr></thead><tbody>{['Accuracy','Precision','Recall','Macro F1','Confusion matrix','Retrieval precision','Retrieval recall'].map(metric=><tr key={metric}><td>{metric}</td><td>Not yet evaluated</td></tr>)}</tbody></table></div></Card></div>;
}
