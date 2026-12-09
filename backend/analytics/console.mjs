import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { suggestCategory } from '../../frontend/src/classifier.js';
import { parseCsv } from '../analytics/eda.mjs';

const institutions = ['Mahlathi University','Imbali University','Karoo Coast University','Moya University','Sisonke University','Veld Coast University','Ndlovu University','Khanyisa University','Amabele University','Thukela University'];
const categories = ['Funding and financial aid','Fees and financial exclusion','Accommodation','Registration','Academic concerns','Campus services and infrastructure','Safety and wellbeing','Food support','Other'];
const statuses = ['Received','Classified','Assigned','In Action','Resolved','Confirmed'];
const dataPath = process.env.THAROLLO_CONSOLE_DATA || fileURLToPath(new URL('../data/live/console.json',import.meta.url));
const evidencePath = fileURLToPath(new URL('../data/source_bundle/eda/Cleaned_Master_Dataset.csv',import.meta.url));
const cookieName = 'tharollo_console';
const sessions = new Map();
let failedAttempts = 0;
let nextAttempt = 0;
let records;
let writing = Promise.resolve();
const stamp = () => new Date().toISOString();
const hash = (value) => createHash('sha256').update(value).digest();
const equals = (left,right) => timingSafeEqual(hash(left),hash(right));
const token = () => randomBytes(32).toString('base64url');
const safeText = (value,max) => typeof value==='string' ? value.trim().slice(0,max) : '';
const safety = /\b(?:gbv|gender.based violence|sexual assault|harassment|assault|stalking)\b/i;
const classify = (text) => safety.test(text) ? 'Safety and wellbeing'
  : /\b(?:hunger|food insecurity|meal voucher|food pantry)\b/i.test(text) ? 'Food support'
  : suggestCategory(text);

function respond(res,status,body,headers={}) {
  res.writeHead(status,{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store',
    'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',...headers,
  });
  res.end(JSON.stringify(body));
}
function fail(message,status=400) {
  throw Object.assign(new Error(message),{status});
}
async function json(req) {
  if (req.headers['content-type']?.split(';')[0]!=='application/json') fail('JSON content is required.',415);
  if (req.headers['sec-fetch-site']==='cross-site') fail('Cross-site requests are disabled.',403);
  if (req.headers.origin && new URL(req.headers.origin).host!==req.headers.host) fail('Origin mismatch.',403);
  const chunks=[];
  let size=0;
  for await(const chunk of req) {
    size+=chunk.length;
    if(size>16384) fail('Request is too large.',413);
    chunks.push(chunk);
  }
  try {
    const value=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(!value || typeof value!=='object' || Array.isArray(value)) fail('Invalid JSON.');
    return value;
  } catch {
    fail('Invalid JSON.');
  }
}
function session(req) {
  const id=req.headers.cookie?.split(';').map(value=>value.trim()).find(value=>value.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  return sessions.get(id)>Date.now() ? id : undefined;
}
function requireAdmin(req) {
  if(!session(req)) fail('Administrator sign-in is required.',401);
}
function seed() {
  const samples=[
    ['Delayed NSFAS allowance',0,0,'Assigned',3,'Student Funding'],
    ['Residence hot water outage',1,2,'In Action',6,'Campus Facilities'],
    ['Exam timetable overlap',2,4,'Classified',2,''],
    ['Registration portal access',3,3,'Resolved',8,'Registrar'],
    ['Library study space hours',4,5,'Confirmed',10,'Library Services'],
    ['Meal voucher availability',5,7,'In Action',5,'Student Support'],
    ['Outstanding fee statement',6,1,'Classified',1,''],
    ['Tutorial support request',7,4,'Received',1,''],
    ['Transport schedule query',8,5,'In Action',7,'Campus Transport'],
    ['Campus service enquiry',9,8,'Confirmed',11,'Student Services'],
    ['Confidential safety support',0,6,'Assigned',2,'Student Wellbeing'],
  ];
  return samples.map(([title,school,category,status,age,owner],index)=>{
    const createdAt=new Date(Date.now()-age*86400000).toISOString();
    const deadline=owner && !['Resolved','Confirmed'].includes(status)
      ? new Date(Date.now()+(index%3===1?-2:3)*86400000).toISOString().slice(0,10) : '';
    return {id:randomUUID(),reference:'TH-'+String(index+101),title,description:'Fictional demonstration case.',
      institution:institutions[school],category:categories[category],status,owner,deadline,createdAt,confidential:category===6,
      updates:[{at:createdAt,status:'Received',text:'Fictional concern received.'},...(status==='Received'?[]:[{at:createdAt,status,text:'Sample workflow update.'}])]};
  });
}
async function cases() {
  records ??= readFile(dataPath,'utf8').then(JSON.parse).catch(error=>{
    if(error.code==='ENOENT') return seed();
    records=undefined;
    throw error;
  });
  return records;
}
function change(mutator) {
  const result=writing.then(async()=>{
    const next=structuredClone(await cases());
    const output=mutator(next);
    await mkdir(dirname(dataPath),{recursive:true});
    const temporary=dataPath+'.tmp';
    await writeFile(temporary,JSON.stringify(next),{mode:0o600});
    await rename(temporary,dataPath);
    records=Promise.resolve(next);
    return output;
  });
  writing=result.catch(()=>{});
  return result;
}
const visible = (item) => {
  const {receiptHash,...safe}=item;
  return safe;
};
const completed = (item) => ['Resolved','Confirmed'].includes(item.status);
const isOverdue = (item) => !completed(item) && item.deadline && item.deadline<stamp().slice(0,10);
const receiptCase = (items,receipt) => items.find(item=>item.receiptHash && equals(item.receiptHash,hash(receipt).toString('hex')));
const stageUpdate = (item,status,text) => {
  item.status=status;
  item.updates.push({at:stamp(),status,text});
};
function submit(items,input) {
  const title=safeText(input.title,120);
  const description=safeText(input.description,3000);
  if(!title || description.length<12 || !institutions.includes(input.institution)) fail('Choose an institution and add a title and description.');
  const suggested=classify(title+' '+description);
  const selected=categories.includes(input.category) ? input.category : suggested;
  const confidential=input.confidential===true || suggested==='Safety and wellbeing' || selected==='Safety and wellbeing';
  const receipt=token();
  const id=randomUUID();
  const createdAt=stamp();
  const item={id,reference:'TH-'+id.slice(0,8).toUpperCase(),title,description,institution:input.institution,
    category:selected,status:'Classified',owner:'',deadline:'',createdAt,confidential,
    receiptHash:hash(receipt).toString('hex'),updates:[{at:createdAt,status:'Received',text:'Concern received.'}]};
  stageUpdate(item,'Classified','Issue type recorded.');
  items.unshift(item);
  return {reference:item.reference,receipt,confidential};
}
function modify(items,id,input) {
  const item=items.find(candidate=>candidate.id===id);
  if(!item) fail('Case not found.',404);
  const owner=safeText(input.owner,100);
  const deadline=safeText(input.deadline,10);
  const text=safeText(input.text,2000);
  const desired=input.status || item.status;
  if(!statuses.includes(desired) || (desired==='Confirmed' && item.status!=='Confirmed')) fail('Only a student can confirm a resolution.');
  if(item.status==='Confirmed' && desired!==item.status) fail('A confirmed case cannot be changed to another status.',409);
  if(['Assigned','In Action','Resolved'].includes(desired) && (!owner || !deadline)) fail('An owner and deadline are required.');
  if(deadline && (!/^\d{4}-\d{2}-\d{2}$/.test(deadline) || Number.isNaN(Date.parse(deadline)) || new Date(deadline).toISOString().slice(0,10)!==deadline)) fail('Enter a valid deadline.');
  const currentIndex=statuses.indexOf(item.status);
  const step=statuses.indexOf(desired)-currentIndex;
  if(step>1 || step<0) fail('Advance the case one step at a time.',409);
  const changed=owner!==item.owner || deadline!==item.deadline || desired!==item.status;
  item.owner=owner;
  item.deadline=deadline;
  if(changed || text) stageUpdate(item,desired,text||'Ownership, deadline or status updated.');
  return visible(item);
}
function insights(items) {
  const publicCases=items.filter(item=>!item.confidential);
  const flags=institutions.flatMap(institution=>{
    const active=publicCases.filter(item=>item.institution===institution && !completed(item));
    // Suppress the group itself when it does not meet the minimum.
    if(active.length<5)return [];
    const overdue=active.filter(isOverdue).length;
    return overdue>=5 ? [{institution,signal:'Several overdue commitments',count:overdue}] : [];
  });
  const weeks=new Map();
  for(const item of publicCases.filter(isOverdue)){
    const day=new Date(item.deadline);
    day.setUTCDate(day.getUTCDate()-((day.getUTCDay()+6)%7));
    const key=day.toISOString().slice(0,10);
    weeks.set(key,(weeks.get(key)||0)+1);
  }
  return {minimum:5,flags,timeline:[...weeks].filter(([,count])=>count>=5).sort((a,b)=>a[0].localeCompare(b[0])).map(([week,count])=>({week,count}))};
}
async function evidence() {
  try {
    const records=parseCsv(await readFile(evidencePath,'utf8'));
    const counts=new Map();
    const seen=new Set();
    for(const row of records) {
      const year=Number(row.Event_Year);
      const cluster=row.Event_Cluster_ID;
      if(row.Table!=='Protest_Events' || row.Validation_Status==='Unverified' || !cluster || seen.has(cluster) || year<2010 || year>2026 || !Number.isInteger(year)) continue;
      seen.add(cluster);
      counts.set(year,(counts.get(year)||0)+1);
    }
    return {years:[...counts].sort((a,b)=>a[0]-b[0]),source:'Independent cleaned historical master dataset · distinct recorded event clusters; unverified rows excluded.'};
  } catch(error) {
    if(error.code!=='ENOENT')throw error;
    return {years:[],source:'Historical research files are unavailable on this machine.'};
  }
}

export async function consoleApi(req,res,path) {
  if(!path.startsWith('/api/console/'))return false;
  const endpoint=path.slice('/api/console/'.length);
  try {
    if(req.method==='GET' && endpoint==='config'){
      respond(res,200,{institutions,categories,statuses,admin:Boolean(session(req)),adminConfigured:Boolean(process.env.THAROLLO_ADMIN_PASSWORD)});
    } else if(req.method==='POST' && endpoint==='login'){
      const {password}=await json(req);
      const expected=process.env.THAROLLO_ADMIN_PASSWORD;
      if(!expected) fail('The console administrator password is not configured.',503);
      if(Date.now()<nextAttempt) fail('Too many attempts. Try again shortly.',429);
      if(typeof password!=='string' || !equals(password,expected)){
        if(++failedAttempts>=5){nextAttempt=Date.now()+60000;failedAttempts=0;}
        fail('Incorrect administrator password.',401);
      }
      failedAttempts=0;
      for(const [id,expiry] of sessions)if(expiry<=Date.now())sessions.delete(id);
      const existing=session(req);
      if(existing)sessions.delete(existing);
      const id=token();
      sessions.set(id,Date.now()+8*3600000);
      respond(res,200,{admin:true},{'Set-Cookie':cookieName+'='+id+'; Path=/api/console; HttpOnly; SameSite=Strict; Max-Age=28800'+(req.socket.encrypted?'; Secure':'')});
    } else if(req.method==='POST' && endpoint==='logout'){
      await json(req);
      sessions.delete(session(req));
      respond(res,200,{admin:false},{'Set-Cookie':cookieName+'=; Path=/api/console; HttpOnly; SameSite=Strict; Max-Age=0'});
    } else if(req.method==='GET' && endpoint==='cases'){
      requireAdmin(req);
      respond(res,200,(await cases()).map(visible));
    } else if(req.method==='PATCH' && /^cases\/[\w-]+$/.test(endpoint)){
      requireAdmin(req);
      const input=await json(req);
      respond(res,200,await change(items=>modify(items,endpoint.slice(6),input)));
    } else if(req.method==='POST' && endpoint==='classify'){
      const input=await json(req);
      respond(res,200,{category:classify(safeText(input.text,3200))});
    } else if(req.method==='POST' && endpoint==='report'){
      const input=await json(req);
      respond(res,201,await change(items=>submit(items,input)));
    } else if(req.method==='POST' && endpoint==='track'){
      const {receipt}=await json(req);
      const item=typeof receipt==='string' && receipt.length===43 ? receiptCase(await cases(),receipt) : undefined;
      if(!item || item.confidential) fail('No shareable case found for this receipt.',404);
      const {reference,title,status,owner,deadline,updates}=item;
      respond(res,200,{reference,title,status,owner,deadline,updates});
    } else if(req.method==='POST' && endpoint==='confirm'){
      const {receipt}=await json(req);
      if(typeof receipt!=='string' || receipt.length!==43) fail('Invalid receipt.');
      respond(res,200,await change(items=>{
        const item=receiptCase(items,receipt);
        if(!item || !['Resolved','Confirmed'].includes(item.status)) fail('No proposed resolution is available for this receipt.',404);
        if(item.status!=='Confirmed') stageUpdate(item,'Confirmed','Student confirmed the resolution.');
        return {confirmed:true};
      }));
    } else if(req.method==='GET' && endpoint==='insights'){
      respond(res,200,insights(await cases()));
    } else if(req.method==='GET' && endpoint==='evidence'){
      respond(res,200,await evidence());
    } else {
      respond(res,404,{error:'Console endpoint not found.'});
    }
  } catch(error) {
    if(!error.status)console.error(error);
    if(!res.headersSent)respond(res,error.status||500,{error:error.status?error.message:'The console could not complete this request.'});
  }
  return true;
}
