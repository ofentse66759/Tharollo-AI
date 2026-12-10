/* File: components/layout/app-provider.tsx | Manages app state and role-scoped views.
 * With NEXT_PUBLIC_API_BASE_URL set, cases are shared through the API (remote-store.ts), which enforces who sees
 * what. Without it, a self-contained demo keeps everything in this browser (useLocalStore below). */
'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { seedDemo } from '@/data/demo';
import { organisations, requiresConfidential, roleLabels } from '@/data/reference';
import { services } from '@/services';
import { deadlineNotices } from '@/lib/notifications';
import { hasBackendConnection } from '@/lib/runtime';
import { useRemoteStore } from './remote-store';
import type { CaseAssignment, Commitment, DemoState, Grievance, Intervention, Meeting, Preferences, Priority, ReportInput, Role, Status, User } from '@/types';
const key='tharollo-next-demo-v1';
type Stored={ state: DemoState; user: User|null; draft: Partial<ReportInput> };
export type Mutation=Partial<{ status:Status; text:string; public:boolean; assignment:CaseAssignment; commitment:Commitment; referral:{organisation:string;responsibility:string}; intervention:Intervention; priority:{value:Priority;reason:string}; acknowledgeReferral:boolean }>;
const id=()=>crypto.randomUUID();
const limits={title:100,description:2000,note:500,text:2000};
const clip=(value:string|undefined,max:number)=>(value??'').trim().slice(0,max);
const isRole=(value:unknown):value is Role=>typeof value==='string'&&Object.prototype.hasOwnProperty.call(roleLabels,value);
/** localStorage is user-editable: only restore data with the expected shape, otherwise start from the seed. */
function isStored(value:unknown):value is Stored{
  if(!value||typeof value!=='object')return false;
  const {state,user,draft}=value as Partial<Stored>;
  if(!state||typeof state!=='object'||!Array.isArray(state.cases)||!Array.isArray(state.notifications)||!Array.isArray(state.meetings)||!Array.isArray(state.nudges)||!state.preferences||typeof state.preferences!=='object')return false;
  if(!state.cases.every(item=>item&&typeof item==='object'&&typeof item.id==='string'&&Array.isArray(item.updates)&&Array.isArray(item.participants)&&Array.isArray(item.categories)&&Array.isArray(item.referrals)&&Array.isArray(item.commitments)))return false;
  if(user!==null&&(typeof user!=='object'||typeof user.id!=='string'||!isRole(user.role)))return false;
  return draft===undefined||(typeof draft==='object'&&draft!==null);
}
function permitted(item:Grievance,user:User|null) {
  if(!user)return false;
  switch(user.role){
    case 'student': return item.reporter===user.id || (!item.confidential && item.participants.includes(user.id));
    case 'src': return !item.confidential && item.collective;
    case 'management': return true;
    case 'stakeholder': return !item.confidential && item.referrals.some(referral=>referral.organisation===user.organisation);
    default: return false;
  }
}
function communityView(item:Grievance,user:User|null):Grievance {
  return {...item,reporter:item.reporter===user?.id?item.reporter:'',privateNotes:{},attachment:undefined,updates:item.updates.filter(update=>update.public),participants:item.participants.map((participant,index)=>participant===user?.id?participant:'anonymous-'+index)};
}
function redact(item:Grievance,user:User|null):Grievance {
  if(user?.role==='management')return item;
  const publicItem=communityView(item,user);
  return {...publicItem,reporter:item.reporter===user?.id?item.reporter:'',privateNotes:user&&item.privateNotes[user.id]?{[user.id]:item.privateNotes[user.id]}:{},attachment:user?.id===item.reporter?item.attachment:undefined};
}
export interface Store {
  ready:boolean; user:User|null; cases:Grievance[]; community:Grievance[]; aggregate:Grievance[];
  confirmedMonthly:number; meetings:Meeting[]; nudges:string[]; preferences:Preferences; notifications:DemoState['notifications'];
  /** True when cases are shared through the API rather than kept in this browser. */
  shared:boolean; syncError:string; clearSyncError:()=>void;
  draft:Partial<ReportInput>; saveDraft:(value:Partial<ReportInput>)=>void; signIn:(role:Role,org?:string,code?:string)=>Promise<void>; signOut:()=>void;
  report:(input:ReportInput)=>Promise<string>; join:(caseId:string,note?:string)=>void; withdraw:(caseId:string)=>void;
  update:(caseId:string,changes:Mutation)=>void; markRead:(notificationId?:string)=>void; meeting:(value:Omit<Meeting,'id'>)=>void;
  noteMeeting:(meetingId:string,notes:string)=>void; nudge:(label:string)=>void; settings:(value:Partial<Preferences>)=>void;
}
const AppContext=createContext<Store|null>(null);
const initial=():Stored=>({state:seedDemo(),user:null,draft:{}});
function useLocalStore():Store{
  const [stored,setStored]=useState<Stored>(initial);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    try{ const data=localStorage.getItem(key);
      if(data){
        const restored:unknown=JSON.parse(data);
        if(!isStored(restored)){localStorage.removeItem(key);throw Error('Discarding unreadable saved data.');}
        restored.draft??={};
        if(restored.user)restored.user={...restored.user,name:restored.user.role==='student'?'Student':roleLabels[restored.user.role]};
        restored.state.cases=restored.state.cases.map(item=>item.id==='TH-1042'&&item.reporter==='demo-student'?{...item,reporter:'sample-student'}:item);
        setStored(restored);
      } }catch{}
    setReady(true);
  },[]);
  useEffect(()=>{ if(ready){try{localStorage.setItem(key,JSON.stringify(stored));}catch{}} },[stored,ready]);
  const {user,state,draft}=stored;
  const cases=useMemo(()=>state.cases.filter(item=>permitted(item,user)).map(item=>redact(item,user)),[state.cases,user]);
  const community=useMemo(()=>user?.role==='student'||user?.role==='src'?state.cases.filter(item=>item.collective&&!item.confidential).map(item=>communityView(item,user)):[],[state.cases,user]);
  const aggregate=useMemo(()=>user?.role==='sasria'||user?.role==='admin'?state.cases.filter(item=>!item.confidential).map(item=>({ ...item,id:'',title:'',description:'',reporter:'',participants:[],privateNotes:{},attachment:undefined,updates:[],referrals:[],assignment:item.assignment?{...item.assignment,owner:''}:undefined,commitments:item.commitments.map(c=>({...c,id:'',owner:'',description:'',evidence:undefined})),interventions:[] })):[],[state.cases,user]);
  const mutate=(fn:(value:DemoState)=>DemoState)=>setStored(current=>({...current,state:fn(current.state)}));
  function addNotice(next:DemoState,item:Grievance,role:Role,title:string,text:string){
    if(!next.preferences.notifications)return next;
    return {...next,notifications:[{id:id(),at:new Date().toISOString(),caseId:item.id,title,text,to:role,readBy:[]},...next.notifications]};
  }
  const scopedNotices=state.notifications.filter(n=>user && n.to===user.role && (!n.organisation||n.organisation===user.organisation) && (!n.caseId||cases.some(c=>c.id===n.caseId)));
  const pending=state.preferences.notifications?deadlineNotices(cases,user).filter(n=>!scopedNotices.some(saved=>saved.id===n.id)):[];
  const value:Store={
    shared:false,syncError:'',clearSyncError:()=>{},
    ready,user,cases,community,aggregate,confirmedMonthly:state.cases.filter(c=>c.confirmedAt?.startsWith(new Date().toISOString().slice(0,7))).length,
    meetings:user&&['src','management','stakeholder'].includes(user.role)?state.meetings.filter(m=>user.role!=='stakeholder'||(m.role==='stakeholder'&&m.organisation===user.organisation)):[],nudges:state.nudges,preferences:state.preferences,draft:user?.role==='student'?draft:{},
    notifications:[...scopedNotices.filter(n=>!n.id.startsWith('deadline:')||deadlineNotices(cases,user).some(current=>current.id===n.id)),...pending],
    saveDraft:next=>{if(user?.role==='student')setStored(current=>({...current,draft:next}));},
    async signIn(role,org){if(!isRole(role)||(role==='stakeholder'&&!organisations.includes(org??'')))throw Error('Choose a valid role.');const selected=await services.signIn(role,org);setStored(current=>({...current,user:selected}));},
    signOut:()=>setStored(current=>({...current,user:null})),
    async report(raw){
      const input:ReportInput={...raw,title:clip(raw.title,limits.title),description:clip(raw.description,limits.description),attachment:raw.attachment?clip(raw.attachment,200):undefined};
      if(!user||!['student','src'].includes(user.role)||!input.consent||!input.categories.length)throw Error('Review the categories and consent before submitting.');
      if(input.description.trim().length<12||!input.title.trim()||!input.university)throw Error('Select a university and describe the concern.');
      const inferred=await services.classify(input.description);
      const confidential=input.confidential||requiresConfidential(input.categories)||requiresConfidential(inferred.categories);
      const caseId=await services.createReference(input);
      const item:Grievance={...input,id:caseId,reporter:'demo-student',created:new Date().toISOString(),status:'Submitted',confidential,collective:!confidential&&input.collective,participants:[],privateNotes:{},updates:[{id:id(),at:new Date().toISOString(),author:roleLabels[user.role],text:'Report received and classification reviewed by the reporter.',public:true,status:'Submitted'}],referrals:[],commitments:[],interventions:[]};
      mutate(next=>addNotice({...next,cases:[item,...next.cases]},item,'student','Concern submitted','Your concern is on record. You can follow updates using '+item.id+'.'));
      if(user.role==='student')setStored(current=>({...current,draft:{}}));
      return caseId;
    },
    join(caseId,note){
      if(user?.role!=='student')return;
      mutate(next=>({...next,cases:next.cases.map(item=>item.id===caseId&&item.collective&&!item.confidential&&!item.participants.includes(user.id)&&item.reporter!==user.id?{...item,participants:[...item.participants,user.id],privateNotes:clip(note,limits.note)?{...item.privateNotes,[user.id]:clip(note,limits.note)}:item.privateNotes}:item)}));
    },
    withdraw(caseId){
      if(user?.role!=='student')return;
      mutate(next=>({...next,cases:next.cases.map(item=>{
        if(item.id!==caseId||!item.participants.includes(user.id))return item;
        const privateNotes={...item.privateNotes};delete privateNotes[user.id];
        return {...item,participants:item.participants.filter(person=>person!==user.id),privateNotes};
      })}));
    },
    update(caseId,changes){
      if(!user)return;
      mutate(next=>{
        const original=next.cases.find(item=>item.id===caseId);
        if(!original||!permitted(original,user))return next;
        const role=user.role;
        if(role==='student' && (original.status!=='Resolution Proposed'||!['Resolved','Reopened'].includes(changes.status??'')))return next;
        if(role!=='student' && changes.status==='Resolved')return next;
        if(role!=='management' && (changes.assignment||changes.referral||changes.priority||changes.intervention))return next;
        if(role==='stakeholder' && changes.status)return next;
        if(role==='src' && changes.status && changes.status!=='Escalated')return next;
        if(original.status==='Resolved' && changes.status && changes.status!=='Resolved')return next;
        const status=changes.status??original.status;
        const text=clip(changes.text,limits.text)||(changes.commitment?'Commitment recorded: '+changes.commitment.description:changes.assignment?'Assigned to '+changes.assignment.owner+'.':changes.referral?'External assistance requested from '+changes.referral.organisation+'.':changes.acknowledgeReferral?'Referral acknowledged.':status);
        const now=new Date().toISOString();
        const item:Grievance={...original,status,assignment:changes.assignment??original.assignment,priorityOverride:changes.priority??original.priorityOverride,
          acknowledgementAt:status==='Acknowledged'?(original.acknowledgementAt??now):original.acknowledgementAt,
          confirmedAt:status==='Resolved'?(original.confirmedAt??now):original.confirmedAt,
          commitments:changes.commitment?[...original.commitments.filter(c=>c.id!==changes.commitment?.id),changes.commitment]:original.commitments,
          referrals:changes.referral&&!original.confidential?[...original.referrals.filter(r=>r.organisation!==changes.referral?.organisation),{...changes.referral,acknowledged:false}]:changes.acknowledgeReferral?original.referrals.map(referral=>referral.organisation===user.organisation?{...referral,acknowledged:true}:referral):original.referrals,
          interventions:changes.intervention?[...original.interventions,changes.intervention]:original.interventions,
          updates:[...original.updates,{id:id(),at:now,author:user.organisation??roleLabels[role],text,public:role==='student'||changes.public===true,status}],
        };
        const result={...next,cases:next.cases.map(c=>c.id===caseId?item:c)};
        if(role==='student')return addNotice(result,item,'management',status,text);
        const notified=changes.public?addNotice(result,item,'student',status,text):result;
        return changes.referral?addNotice(notified,item,'stakeholder','New referral','An institution requested assistance from '+changes.referral.organisation+'.'):notified;
      });
    },
    markRead:noteId=>{if(user)mutate(next=>({...next,notifications:[...next.notifications,...pending.filter(n=>(!noteId||n.id===noteId)&&!next.notifications.some(current=>current.id===n.id))].map(n=>(!noteId||n.id===noteId)&&n.to===user.role&&(!n.caseId||cases.some(c=>c.id===n.caseId))?{...n,readBy:[...new Set([...n.readBy,user.id])]}:n)}));},
    meeting:meeting=>{
      if(!user||!['src','management','stakeholder'].includes(user.role))return;
      mutate(next=>{
        const recipients:Role[]=user.role==='stakeholder'?['stakeholder']:['src','management'];
        return {...next,meetings:[...next.meetings,{...meeting,id:id(),organisation:user.organisation}],notifications:next.preferences.notifications?[...recipients.map(to=>({id:id(),title:'Meeting invitation',text:meeting.title+' · '+meeting.date,at:new Date().toISOString(),to,organisation:user.organisation,readBy:[]})),...next.notifications]:next.notifications};
      });
    },
    noteMeeting:(meetingId,notes)=>{if(user&&['src','management','stakeholder'].includes(user.role))mutate(next=>({...next,meetings:next.meetings.map(m=>m.id===meetingId&&(user.role!=='stakeholder'||(m.role==='stakeholder'&&m.organisation===user.organisation))?{...m,notes}:m)}));},
    nudge:label=>{if(user?.role==='sasria')mutate(next=>({...next,nudges:[...new Set([...next.nudges,label])],notifications:[{id:id(),title:'Collaborator nudge',text:'Review the aggregate response delay: '+label,at:new Date().toISOString(),to:'management',readBy:[]},...next.notifications]}));},
    settings:value=>{if(user)mutate(next=>({...next,preferences:{...next.preferences,...value}}));},
  };
  return value;
}
/** Chosen once at build time, so the same hook runs on every render. */
const useStore:()=>Store=hasBackendConnection?useRemoteStore:useLocalStore;
export function AppProvider({children}:{children:ReactNode}){
  const value=useStore();
  return <AppContext.Provider value={value}><div data-large-text={value.ready&&value.preferences.largeText||undefined}>
    {children}
    {value.syncError&&<div className="sync-error" role="alert"><span>{value.syncError}</span><button type="button" onClick={value.clearSyncError} aria-label="Dismiss message">×</button></div>}
  </div></AppContext.Provider>;
}
export function useApp(){const value=useContext(AppContext);if(!value)throw Error('Missing AppProvider');return value;}
