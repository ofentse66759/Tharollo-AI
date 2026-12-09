import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const WEB = resolve(fileURLToPath(new URL('.', import.meta.url)));
const PORT = Math.max(1, Math.min(65535, Number(process.env.PORT || process.argv[2] || 4176)));
const HOST = process.env.HOST || '127.0.0.1';
const STORE = resolve(ROOT, 'backend', 'data', 'live', 'grievances.json');
const CATEGORIES = ['NSFAS funding','Tuition fees','Historical debt','Financial exclusion','Student accommodation','Registration','Academic concerns','Safety and gender-based violence','Infrastructure','Access to resources','Student services','Transformation','Workers and outsourcing','Other'];

function parseCsv(text) {
  const out = []; let row = []; let cell = ''; let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); out.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, '')); out.push(row); }
  if (!out.length) return [];
  const headers = (out.shift() || []).map((h, i) => i === 0 ? h.replace(/^\uFEFF/, '') : h);
  return out.filter(r => r.some(Boolean)).map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ''])));
}

async function csv(relativePath) {
  try { return parseCsv(await readFile(join(ROOT, 'backend', 'data', 'processed', relativePath), 'utf8')); }
  catch { return []; }
}

async function listUniversities() {
  try {
    const rows = parseCsv(await readFile(join(ROOT, 'FROM_NOISE_TO_NARRATIVE', 'data', 'processed', 'University_Reference.csv'), 'utf8'));
    return rows.map(r => ({ name: r.University_Name, province: r.Province, abbreviation: r.University_Abbreviation, url: r.Official_Website })).filter(r => r.name);
  } catch { return []; }
}

async function readCases() { try { return JSON.parse(await readFile(STORE, 'utf8')); } catch { return []; } }
async function saveCases(rows) { await mkdir(resolve(ROOT, 'backend', 'data', 'live'), { recursive: true }); await writeFile(STORE, JSON.stringify(rows, null, 2)); }
async function historicalGrievances() { try { return parseCsv(await readFile(join(ROOT,'backend','data','provided','eda_bundle','Cleaned_Master_Dataset.csv'),'utf8')).filter(r=>r.Table==='Grievances'); } catch { return []; } }
async function historicalAnalytics() {
  const base=join(ROOT,'backend','data','provided','eda_bundle');
  const [raw,rows]=await Promise.all(['Master_Dataset.csv','Cleaned_Master_Dataset.csv'].map(async f=>parseCsv(await readFile(join(base,f),'utf8'))));
  const byTable=name=>rows.filter(r=>r.Table===name), events=byTable('Protest_Events'), grievanceRows=byTable('Grievances'), damage=byTable('Property_Damage'), responsesAll=byTable('Stakeholder_Responses'), universities=byTable('Universities');
  const number=v=>v==null||v===''||v==='Unknown'?null:(Number.isFinite(Number(v))?Number(v):null), yes=v=>String(v).toLowerCase()==='true';
  const aliases={'University of Capetown':'University of Cape Town','University of Free State':'University of the Free State','Free State University':'University of the Free State','Vaal University':'Vaal University of Technology'};
  const canon=s=>aliases[s]||s, uniNames=new Set(universities.map(r=>canon(r.University))), uniMap=new Map(universities.map(r=>[canon(r.University),r]));
  const verifiedReports=events.filter(e=>e.Validation_Status!=='Unverified'), eligibleIds=new Set(verifiedReports.map(e=>e.Event_ID));
  const seenClusters=new Set(),protests=[];for(const e of verifiedReports){const c=e.Event_Cluster_ID;if(!c||seenClusters.has(c))continue;seenClusters.add(c);protests.push({...e,University:canon(e.University),year:number(e.Event_Year)})}
  const publicProtests=protests.filter(e=>uniNames.has(e.University)), targetProtests=publicProtests.filter(e=>e.year>=2010&&e.year<=2026);
  const group=(items,keyFn)=>{const m=new Map();for(const r of items){const k=keyFn(r)||'Unknown';m.set(k,(m.get(k)||0)+1)}return Object.fromEntries([...m].sort((a,b)=>String(a[0]).localeCompare(String(b[0]))))};
  const yearCounts=group(protests.filter(e=>e.year>=2008&&e.year<=2026),e=>e.year), grievanceSeen=new Set(), grievances=[];
  for(const g of grievanceRows){const cat=g.Grievance_Category,uni=canon(g.University),year=number(g.Event_Year),id=`${g.Event_ID}`;if(!eligibleIds.has(id)||!uniNames.has(uni)||year<2010||year>2026||cat==='Other')continue;const key=`${g.Event_Cluster_ID}|${cat}`;if(grievanceSeen.has(key))continue;grievanceSeen.add(key);grievances.push({...g,University:uni,year})}
  const periods=[['2010-14',2010,2014],['2015-16',2015,2016],['2017-19',2017,2019],['2020-22',2020,2022],['2023-26',2023,2026]],cats=[...new Set(grievances.map(g=>g.Grievance_Category))].sort();
  const grievanceShift=periods.map(([label,start,end])=>{const list=grievances.filter(g=>g.year>=start&&g.year<=end),n=new Set(list.map(g=>g.Event_Cluster_ID)).size,counts=group(list,g=>g.Grievance_Category);return {period:label,nClusters:n,categories:cats.map(category=>({category,count:counts[category]||0,percent:list.length?((counts[category]||0)/list.length*100):0}))}});
  const recurrenceMap=new Map();for(const g of grievances){const key=`${g.University}|${g.Grievance_Category}`;if(!recurrenceMap.has(key))recurrenceMap.set(key,new Set());recurrenceMap.get(key).add(g.year)}
  const recurrence=Object.fromEntries(cats.map(cat=>{const unis=[...recurrenceMap].filter(([k])=>k.endsWith(`|${cat}`));return[cat,{universities:unis.length,repeated:unis.filter(([,yrs])=>yrs.size>=2).length,percent:unis.length?unis.filter(([,yrs])=>yrs.size>=2).length/unis.length*100:0}]}));
  const uniCounts=group(publicProtests,e=>e.University),per10k=Object.entries(uniCounts).map(([university,count])=>{const enrol=number(uniMap.get(university)?.Student_Enrolment);return enrol?{university,count,enrolment:enrol,rate:count/enrol*10000}:null}).filter(Boolean).sort((a,b)=>b.rate-a.rate);
  const costNum=r=>number(r.Damage_Cost_ZAR_Reported), official2016=damage.filter(d=>d.Cost_Scope==='Official university total'&&number(String(d.Report_Date||'').slice(0,4))===2016&&costNum(d)!=null), damageByUni=Object.entries(official2016.reduce((m,d)=>{const k=canon(d.University);m[k]??={university:k,nominal:0,real2025:0,rows:0,sourceUrls:[]};m[k].nominal+=costNum(d);m[k].real2025+=number(d.Damage_Cost_ZAR_2025)||0;m[k].rows++;if(d.Source_URL)m[k].sourceUrls.push(...d.Source_URL.split(/\s*;\s*/));return m},{})).map(([,v])=>v).sort((a,b)=>b.real2025-a.real2025);
  const total2016=damageByUni.reduce((a,d)=>a+d.nominal,0),real2016=damageByUni.reduce((a,d)=>a+d.real2025,0),eventLosses=damage.filter(d=>d.Cost_Scope==='Protest event'&&d.Cost_Counts_For_Event==='True'&&!yes(d.Damage_Cost_Imputed)&&number(d.Damage_Cost_ZAR_Reported)!=null&&d.In_Scope_2010_2026==='True');
  const policeAssoc=Object.fromEntries(['Injuries_Reported','Arrests_Reported'].map(outcome=>{const known=publicProtests.filter(e=>['Yes','No'].includes(e[outcome])&&['Yes','No'].includes(e.Police_Involved));return[outcome,['No','Yes'].map(involvement=>{const g=known.filter(e=>e.Police_Involved===involvement);return{policeInvolved:involvement,n:g.length,yes:g.filter(e=>e[outcome]==='Yes').length,rate:g.length?g.filter(e=>e[outcome]==='Yes').length/g.length:0}})]}));
  const responseRows=responsesAll.filter(r=>eligibleIds.has(r.Event_ID)), knownOutcomes=responseRows.filter(r=>['Resolved','Unresolved','Ongoing'].includes(r.Resolution_Status)), interventionNames=[...new Set(knownOutcomes.map(r=>r.Intervention_Type))], resolutionByIntervention=interventionNames.map(intervention=>{const set=knownOutcomes.filter(r=>r.Intervention_Type===intervention),used=responseRows.filter(r=>r.Intervention_Type===intervention).length;return{intervention,n:set.length,resolved:set.filter(r=>r.Resolution_Status==='Resolved').length,rate:set.length?set.filter(r=>r.Resolution_Status==='Resolved').length/set.length:0,allResponses:used}}).filter(r=>r.n>=6).sort((a,b)=>a.rate-b.rate);
  const missingByTable={};for(const t of ['Protest_Events','Grievances','Property_Damage','Stakeholder_Responses']){const rs=byTable(t),fields=Object.keys(rs[0]||{});missingByTable[t]={rows:rs.length,fields:fields.map(field=>({field,missingOrUnknown:rs.filter(r=>!r[field]||r[field]==='Unknown').length}))}}
  const schema={rawColumns:Object.keys(raw[0]||{}),cleanedColumns:Object.keys(rows[0]||{}),tableCounts:group(rows,r=>r.Table),missingByTable};
  const sources={dataset:'backend/data/provided/eda_bundle/Cleaned_Master_Dataset.csv',eventUrls:[...new Set(events.map(e=>e.Source_URL).filter(Boolean))].slice(0,25),damageUrls:[...new Set(official2016.map(e=>e.Source_URL).filter(Boolean))],responseUrls:[...new Set(responseRows.map(e=>e.Source_URL).filter(Boolean))].slice(0,25)};
  const claims={storyFileVerifiedProtests:619,verifiedProtests:protests.length,storyFilePublicProtests:582,verifiedPublicProtests:publicProtests.length,cleaningLogRepresentativeRows:rows.filter(r=>r.Table==='Protest_Events'&&yes(r.Is_Protest_Representative)).length,cleaningLogRowsRemoved:3776-rows.length,year2015Claim:73,year2015Reproduced:number(yearCounts['2015'])||0,year2025Claim:51,year2025Reproduced:number(yearCounts['2025'])||0};
  const countsByYear=Object.entries(yearCounts).map(([year,count])=>({year:Number(year),count})).sort((a,b)=>a.year-b.year);
  const story=(id,title,question,finding,n,chart,limitation,implication)=>({id,title,question,finding,sampleSize:n,chart,source:sources.dataset,sourceUrls:id==='property_damage'?sources.damageUrls:id==='response_outcomes'?sources.responseUrls:sources.eventUrls,limitation,policyImplication:implication});
  return {provenance:'Recomputed at request time from the supplied Cleaned_Master_Dataset.csv; charts use reported values unless explicitly labeled otherwise.',coverage:{rawRows:raw.length,cleanedRows:rows.length,rawColumns:Object.keys(raw[0]||{}).length,cleanedColumns:Object.keys(rows[0]||{}).length,rowsRemoved:raw.length-rows.length,tableCounts:schema.tableCounts,eventReports:events.length,verifiedEventReports:verifiedReports.length,verifiedClusters:protests.length,publicUniversityClusters:publicProtests.length,publicTargetPeriodClusters:targetProtests.length,universities:universities.length,damageRows:damage.length,reportedDamageRows:damage.filter(d=>number(d.Damage_Cost_ZAR_Reported)!=null).length,imputedDamageRows:damage.filter(d=>yes(d.Damage_Cost_Imputed)).length},schema,claims,
    stories:[
      story('protest_waves','Protest waves','How did reported protest frequency change across years?','Distinct verified event clusters show sharp 2015–16 and recent peaks; notebook storyline figures are reconciled against the actual supplied CSV.',protests.length,{kind:'bars',items:countsByYear},'Coverage is source dependent and 2026 is partial; the EDA_STORIES claim and notebook chart differ from this CSV in some counts.','Use service-delivery and response readiness across institutions; do not infer future student behavior.'),
      story('grievance_shift','Grievance themes over time','How did cited grievance categories vary across time periods?','Fees & debt peak in 2015–16; funding/NSFAS and accommodation form substantial shares in later periods.',grievances.length,{kind:'heatmap',periods:grievanceShift},'Rows are coded grievance mentions linked to public protest clusters; categories can co-occur and do not estimate student prevalence.','Resource funding and accommodation response capacity while keeping period denominators visible.'),
      story('institution_rates','Institution comparisons per 10,000 students','How do reported protest counts compare when scaled by 2021 institutional headcount?','Per-10,000 rates vary substantially; UCT has a high source count and its own newsroom contributes to source bias.',publicProtests.length,{kind:'bars',items:per10k,unit:'protests per 10,000 students'},'The denominator is one university headcount year and not students participating; source coverage varies and period is 2008–2026.','Use fair denominators and coverage notes; do not label institutions or students as risk targets.'),
      story('property_damage','Reported 2015/16 damage costs','How concentrated were official institution-level 2016 reported costs?',`The supplied rows total R${(total2016/1e6).toFixed(1)}m nominal; top two are ${(damageByUni.slice(0,2).reduce((s,x)=>s+x.real2025,0)/real2016*100).toFixed(1)}% of the approximate CPI-adjusted institution totals.`,official2016.length,{kind:'bars',items:damageByUni,nominalTotal:total2016,real2025Total:real2016,top2Share:damageByUni.slice(0,2).reduce((s,x)=>s+x.real2025,0)/real2016,top3Share:damageByUni.slice(0,3).reduce((s,x)=>s+x.real2025,0)/real2016},'This is an institution-level official report scope, not event loss. CPI conversion is approximate; do not add overlapping event and sector totals.','Prioritize source validation, repair planning and risk mitigation using the source-defined cost scope.'),
      story('police_associations','Police involvement and reported consequences','Among cases with known values, how do injuries and arrests differ by reported police involvement?','Reported injuries and arrests are more frequent in the police-involved group in this descriptive dataset.',policeAssoc,{kind:'grouped-rates',items:policeAssoc},'Only known Yes/No values are included. The association does not imply that police presence caused these outcomes; reporting and event severity can differ.','Support de-escalation and careful incident documentation; never infer individual protest propensity.'),
      story('response_outcomes','Response types and documented resolution','How often were outcomes marked resolved across response types with at least six known outcomes?',`Negotiation has ${(100*(resolutionByIntervention.find(x=>x.intervention==='Negotiation')?.rate||0)).toFixed(0)}% resolved among ${resolutionByIntervention.find(x=>x.intervention==='Negotiation')?.n||0} outcomes recorded as known.`,knownOutcomes.length,{kind:'bars',items:resolutionByIntervention},'Outcome recording is incomplete and response groups are small. Descriptive association only; it cannot establish that a response type caused resolution.','Track commitments, response deadlines and student-confirmed outcomes rather than treating response type as causal.'),
    ],damageScope:{scopeCounts:group(damage,r=>r.Cost_Scope),eventLevelReportedCount:eventLosses.length,eventLevelReportedNominalZAR:eventLosses.reduce((s,r)=>s+(number(r.Damage_Cost_ZAR_Reported)||0),0),official2016NominalZAR:total2016,official2016Approx2025ZAR:real2016,sectorTotalsSeparated:true},responseSummary:{rows:responseRows.length,knownOutcomeRows:knownOutcomes.length,reportedOrCalculatedDelayRows:responsesAll.filter(r=>eligibleIds.has(r.Event_ID)&&['Reported','Calculated from dates'].includes(r.Response_Delay_Method)).length},sources,limitations:['Source coverage is incomplete and not a census of South African protest activity.','The EDA stories and image files contain stale counts that differ from the supplied CSV; see claim reconciliation.','Unknown values are excluded from known-case percentages and are not converted to zero.','Reported and imputed costs remain separate; incompatible cost scopes are never combined.','Enrolment is an institutional denominator, not a count of protest participants.','All intervention, police, injury, arrest and resolution comparisons are descriptive associations, not causal findings.'],generatedAt:new Date().toISOString()};
}
function classify(text) {
  const rules = [
    ['NSFAS funding', /nsfas|allowance|funding|bursar/i], ['Student accommodation', /accommodation|residence|housing|room|bed\b/i],
    ['Tuition fees', /tuition|fees|fee debt/i], ['Historical debt', /historical debt|old debt|legacy debt/i],
    ['Financial exclusion', /financial exclusion|excluded.*financial|blocked.*registration/i], ['Registration', /registration|register/i],
    ['Safety and gender-based violence', /gender-based|\bgbv\b|assault|harass|unsafe|safety/i],
    ['Infrastructure', /infrastructure|water|electricity|building|toilet|maintenance/i], ['Access to resources', /library|wifi|internet|computer|resources/i],
    ['Academic concerns', /academic|lecturer|exam|assessment|timetable/i], ['Student services', /student services|counselling|clinic|transport/i],
    ['Workers and outsourcing', /outsourc|worker|wage|staff strike/i], ['Transformation', /transform|discrimination|racis/i]
  ];
  const matched = rules.filter(([, re]) => re.test(text)).map(([name]) => name);
  return { categories: matched.length ? matched : ['Other'], confidence: matched.length ? (matched.length > 1 ? 0.71 : 0.78) : 0.35, method: 'Transparent keyword baseline; advisory and requires human review.' };
}
function routeFor(category) { return /NSFAS|fees|debt|Financial/.test(category) ? 'University financial aid; NSFAS if referred' : /accommodation/i.test(category) ? 'University accommodation department' : /Safety|gender-based/i.test(category) ? 'Confidential campus support service' : 'Relevant university department'; }
async function handleApi(req, res, url) {
  const send=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
  if(req.method==='GET' && url.pathname==='/api/grievances') return send(200,(await readCases()).filter(c=>!c.confidential));
  if(req.method==='POST' && url.pathname==='/api/classify') { let b=''; for await(const c of req)b+=c; try { const x=JSON.parse(b); return send(200,{...classify(String(x.text||'')), suggestedStakeholder:routeFor(classify(String(x.text||'')).categories[0])}); } catch { return send(400,{error:'Invalid JSON body'}); } }
  if(req.method==='POST' && url.pathname==='/api/grievances') {
    let b=''; for await(const c of req)b+=c;
    try {
      const x=JSON.parse(b); if(!x.university||!x.title||!x.description) return send(400,{error:'University, title and description are required.'});
      if(!(await listUniversities()).some(u=>u.name===x.university))return send(400,{error:'Choose a university from the research institution list.'});
      if(x.category&&!CATEGORIES.includes(x.category))return send(400,{error:'Choose a supported grievance category.'});
      if(typeof x.title!=='string'||x.title.trim().length>140||typeof x.description!=='string'||x.description.trim().length<20||x.description.trim().length>8000)return send(400,{error:'Title must be at most 140 characters and description must be 20–8000 characters.'});
      const prediction=classify(`${x.title} ${x.description}`), cases=await readCases(), history=await historicalGrievances();
      const similar=cases.filter(c=>c.university===x.university && (c.category===prediction.categories[0] || c.description.toLowerCase().split(/\W+/).some(w=>w.length>5&&x.description.toLowerCase().includes(w))));
      const terms=new Set(`${x.title} ${x.description}`.toLowerCase().split(/\W+/).filter(w=>w.length>4));
      const historical=history.map(h=>{const text=`${h.Grievance_Category||''} ${h.Grievance_Description||''} ${h.Student_Demands||''}`.toLowerCase(),hits=[...terms].filter(w=>text.includes(w)).length;return {...h,_score:hits+(String(h.Grievance_Category||'').toLowerCase().includes(prediction.categories[0].toLowerCase().split(' ')[0])?2:0)}}).filter(h=>h._score>0).sort((a,b)=>b._score-a._score).slice(0,3).map(h=>({category:h.Grievance_Category,university:h.University,year:h.Year,summary:h.Grievance_Description,source:h.Source,sourceUrl:h.Source_URL,verification:h.Verification_Status}));
      const category=x.category||prediction.categories[0],sensitive=/gender-based|\bgbv\b|assault|harass|sexual violence|safety/i.test(`${category} ${x.title} ${x.description}`),item={id:randomUUID(),reference:`IZW-${new Date().getFullYear()}-${randomUUID().slice(0,6).toUpperCase()}`,university:x.university,campus:x.campus||'',title:x.title.trim(),description:x.description.trim(),requestedResolution:x.requestedResolution||'',category,aiCategories:prediction.categories,aiConfidence:prediction.confidence,aiReviewRequired:prediction.confidence<0.6,stakeholder:sensitive?'Confidential campus support service':routeFor(category),confidential:Boolean(x.confidential)||sensitive,status:'Submitted',participants:1,createdAt:new Date().toISOString(),updates:[],similarCount:similar.length,historicalEvidence:historical};
      cases.unshift(item); await saveCases(cases); return send(201,item);
    } catch { return send(400,{error:'Invalid JSON body'}); }
  }
  const join=url.pathname.match(/^\/api\/grievances\/([\w-]+)\/join$/);
  if(req.method==='POST'&&join){const cases=await readCases(),item=cases.find(c=>c.id===join[1]);if(!item)return send(404,{error:'Grievance not found'});item.participants++;await saveCases(cases);return send(200,item);}
  const similar=url.pathname.match(/^\/api\/grievances\/([\w-]+)\/similar$/);
  if(req.method==='GET'&&similar){const item=(await readCases()).find(c=>c.id===similar[1]);if(!item)return send(404,{error:'Grievance not found'});return send(200,{liveMatches:item.similarCount||0,historicalEvidence:item.historicalEvidence||[]});}
  const update=url.pathname.match(/^\/api\/grievances\/([\w-]+)\/update$/);
  if(req.method==='POST'&&update){let b='';for await(const c of req)b+=c;try{const x=JSON.parse(b),cases=await readCases(),item=cases.find(c=>c.id===update[1]);if(!item)return send(404,{error:'Grievance not found'});if(!['Under Review','Assigned','In Progress','Awaiting Feedback','Resolved','Reopened'].includes(x.status))return send(400,{error:'Unsupported status'});item.status=x.status;item.updates.push({text:String(x.text||'Status updated'),author:String(x.author||'Demonstration stakeholder'),at:new Date().toISOString()});await saveCases(cases);return send(200,item)}catch{return send(400,{error:'Invalid JSON body'})}}
  const action=url.pathname.match(/^\/api\/grievances\/([\w-]+)\/(response|referral|tasks|resolution)$/);
  if(req.method==='POST'&&action){let b='';for await(const c of req)b+=c;try{const x=JSON.parse(b),cases=await readCases(),item=cases.find(c=>c.id===action[1]);if(!item)return send(404,{error:'Grievance not found'});const now=new Date().toISOString();if(action[2]==='response'){if(!String(x.text||'').trim())return send(400,{error:'Response text is required'});item.responses??=[];item.responses.push({text:String(x.text).slice(0,4000),author:String(x.author||'Demonstration stakeholder'),visibleToStudent:x.visibleToStudent!==false,at:now})}else if(action[2]==='referral'){if(!String(x.stakeholder||'').trim())return send(400,{error:'Stakeholder is required'});item.referrals??=[];item.referrals.push({stakeholder:String(x.stakeholder).slice(0,120),reason:String(x.reason||'').slice(0,500),at:now});item.status='Referred'}else if(action[2]==='tasks'){if(!String(x.title||'').trim())return send(400,{error:'Task title is required'});item.tasks??=[];item.tasks.push({id:randomUUID(),title:String(x.title).slice(0,240),owner:String(x.owner||item.stakeholder),dueAt:x.dueAt||null,completedAt:null,createdAt:now})}else{const satisfied=Boolean(x.satisfied);item.resolutionFeedback={satisfied,comment:String(x.comment||'').slice(0,1000),at:now};item.status=satisfied?'Resolved':'Reopened'}item.updates.push({text:`${action[2]} recorded`,author:String(x.author||'Demonstration stakeholder'),at:now});await saveCases(cases);return send(200,item)}catch{return send(400,{error:'Invalid JSON body'})}}
  return false;
}

async function payload() {
  const [universities, analysis, grievances, damage, integrated, candidates, dates, collections, cats] = await Promise.all([
    listUniversities(), csv('analytical/CampusVoice_University_Analysis.csv'), csv('analytical/CampusVoice_University_Grievances.csv'),
    csv('University_Damage_Comparison.csv'), csv('Integrated_Protest_Candidates.csv'), csv('Candidate_Event_Dates.csv'),
    csv('Integrated_Protest_Date_Candidates.csv'), csv('Dataset_Collection_Summary.csv'), csv('Research_Category_Summary.csv')
  ]);
  const byName = new Map(analysis.map(r => [r.University, r]));
  const grievanceByName = new Map(grievances.map(r => [r.University, r]));
  const damageByName = new Map(damage.map(r => [r.University, r]));
  const institutions = universities.map(u => {
    const a = byName.get(u.name) || {}; const g = grievanceByName.get(u.name) || {}; const d = damageByName.get(u.name) || {};
    return { ...u, mentions: Number(a.Total_Mentions || 0), acled: Number(a.ACLED_Mentions || 0), scad: Number(a.SCAD_Mentions || 0), articles: Number(a.Article_Mentions || 0), damageMentions: Number(d.Damage_Evidence_Mentions || a.Damage_Evidence_Mentions || 0), damageCost: Number(d.Damage_Cost_ZAR || a.Reported_Damage_Cost_2016_ZAR || 0) || null, damageStatus: d.Damage_Status || a.Reported_Damage_Status_2016 || 'No cost figure', enrolment2016: Number(a.Student_Enrolment_2016 || 0) || null, enrolment2021: Number(a.Student_Enrolment_2021 || 0) || null, financial: Number(g.Grievance_Mentions_Financial_Grievances || a.Grievance_Mentions_Financial_Grievances || 0), accommodation: Number(g.Grievance_Mentions_Accommodation || a.Grievance_Mentions_Accommodation || 0), academic: Number(g.Grievance_Mentions_Academic_Grievances || a.Grievance_Mentions_Academic_Grievances || 0), services: Number(g.Grievance_Mentions_Campus_Services || 0), transformation: Number(g.Grievance_Mentions_Transformation || 0) };
  });
  const events = integrated.map(r => ({ id: r.Record_ID, source: r.Data_Source, sourceRef: r.Source_Reference, date: r.Event_Date || '', year: r.Event_Year || '', university: r.Universities || '', grievances: r.Grievance_Categories || '', description: r.Event_Description || '', type: r.Event_Type || '', validation: r.Validation_Status || 'Pending Review', title: r.Title || '', damage: r.Property_Damage || r.Damage_Mentioned || '', damageCost: r.Damage_Cost_ZAR || '', response: r.Resolution_Status || '', disruption: r.Academic_Disruption_Days || '' }));
  const verified = events.filter(e => /verified|confirmed/i.test(e.validation));
  const named = events.filter(e => e.university && e.university !== '[]');
  const sources = collections.map(r => ({ name: r.Dataset, records: Number(r.Total_Records || 0) }));
  return { institutions, events, verifiedEvents: verified.length, namedCandidates: named.length, totalCandidates: events.length, themes: cats.slice(0, 10).map(r => ({ name: String(r.Research_Category || '').replaceAll('_', ' '), mentions: Number(r.Evidence_Mentions || 0) })), sources, candidateDates: dates.length, generatedAt: new Date().toISOString() };
}

const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  // The current prototype is browser-only. Retire older server-backed demo endpoints so new
  // submissions cannot accidentally be written to the workspace filesystem.
  if (url.pathname.startsWith('/api/grievances') || ['/api/classify','/api/live-analytics','/api/alerts','/api/whatsapp/simulator'].includes(url.pathname)) {
    res.writeHead(410, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    res.end(JSON.stringify({error:'The Tharollo AI demonstration stores synthetic cases only in this browser.'}));
    return;
  }
  if (url.pathname==='/api/live-analytics') { const cases=(await readCases()).filter(c=>!c.confidential),open=cases.filter(c=>!['Resolved','Closed'].includes(c.status)),tasks=cases.flatMap(c=>c.tasks||[]),now=Date.now(); return (res.writeHead(200,{'Content-Type':'application/json'}),res.end(JSON.stringify({total:cases.length,open:open.length,resolved:cases.length-open.length,participants:cases.reduce((n,c)=>n+c.participants,0),overdue:tasks.filter(t=>!t.completedAt&&t.dueAt&&Date.parse(t.dueAt)<now).length,categories:Object.fromEntries(CATEGORIES.map(k=>[k,cases.filter(c=>c.category===k).length]))}))); }
  if (url.pathname==='/api/alerts'&&req.method==='GET') {const cases=(await readCases()).filter(c=>!c.confidential),now=Date.now(),alerts=[];for(const c of cases){for(const t of c.tasks||[])if(!t.completedAt&&t.dueAt&&Date.parse(t.dueAt)<now)alerts.push({id:`task-${t.id}`,reason:`Overdue commitment: ${t.title}`,evidence:`Case ${c.reference} · due ${t.dueAt}`,stakeholder:t.owner||c.stakeholder,nextAction:'Review the task and record an updated completion plan.',generatedAt:new Date().toISOString(),reviewStatus:'Needs review'});if(c.participants>=5&&!['Resolved','Closed'].includes(c.status))alerts.push({id:`case-${c.id}`,reason:`Collective ${c.category} case remains unresolved`,evidence:`${c.participants} participants · ${c.status}`,stakeholder:c.stakeholder,nextAction:'Review the shared concern and publish an action plan.',generatedAt:new Date().toISOString(),reviewStatus:'Needs review'})}res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(alerts));}
  if(url.pathname==='/api/whatsapp/simulator'&&req.method==='POST'){let b='';for await(const c of req)b+=c;try{const x=JSON.parse(b);if(!x.consent)return (res.writeHead(400,{'Content-Type':'application/json'}),res.end(JSON.stringify({error:'Explicit consent is required in the simulator.'})));if(!x.messageId||!x.university||!x.text)return (res.writeHead(400,{'Content-Type':'application/json'}),res.end(JSON.stringify({error:'messageId, university and text are required.'})));const cases=await readCases(),prior=cases.find(c=>c.whatsappMessageId===x.messageId);if(prior){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({deduplicated:true,reference:prior.reference}))}const p=classify(x.text),item={id:randomUUID(),reference:`IZW-${new Date().getFullYear()}-${randomUUID().slice(0,6).toUpperCase()}`,university:String(x.university),campus:'',title:'WhatsApp demo report',description:String(x.text).slice(0,4000),requestedResolution:'',category:p.categories[0],aiCategories:p.categories,aiConfidence:p.confidence,aiReviewRequired:true,stakeholder:routeFor(p.categories[0]),confidential:true,status:'Submitted',participants:1,createdAt:new Date().toISOString(),updates:[],whatsappMessageId:String(x.messageId),consentAt:new Date().toISOString(),channel:'WhatsApp development simulator'};cases.unshift(item);await saveCases(cases);res.writeHead(201,{'Content-Type':'application/json'});return res.end(JSON.stringify({reference:item.reference,status:item.status,simulator:true}))}catch{return (res.writeHead(400,{'Content-Type':'application/json'}),res.end(JSON.stringify({error:'Invalid JSON body'})))}}
  if (url.pathname === '/api/dashboard') {
    try { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(await payload())); }
    catch (err) { res.writeHead(500, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: err.message })); }
    return;
  }
  if(url.pathname==='/api/historical-analytics'){try{res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(await historicalAnalytics()))}catch(err){res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:err.message}))}return}
  const pathname = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const file = resolve(WEB, '.' + pathname);
  if (!file.startsWith(WEB) || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end('Not found'); return; }
  res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  createReadStream(file).pipe(res);
});
server.listen(PORT, HOST, () => console.log(`Tharollo AI demo ready at http://localhost:${PORT}`));
