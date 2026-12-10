/* File: services/index.ts | Provides sign-in, topic classification and service operations. */
import { apiBaseUrl as base } from '@/lib/runtime';
import type { AssistantReply, AssistantTurn, Classification, HistoricalCase, ModelEvaluationReport, ModelScores, ReportInput, ResponseHistory, Role, User } from '@/types';
import { categories, confidentialCategories, evidence, roleLabels } from '@/data/reference';
type Match = { item: HistoricalCase; score: number };
export interface TharolloService {
  signIn(role: Role, organisation?: string): Promise<User>;
  classify(text: string): Promise<Classification>;
  findEvidence(categories: string[]): Promise<Match[]>;
  createReference(input: ReportInput): Promise<string>;
  /** Published model cross-validation results; null when no model service is configured. */
  modelEvaluation(): Promise<ModelEvaluationReport | null>;
  /** Aggregate historical response times; null when no model service is configured. */
  responseHistory(): Promise<ResponseHistory | null>;
  /** Whether the website assistant is configured on the service. */
  assistantEnabled(): Promise<boolean>;
  askAssistant(question: string, role: Role | null, history: AssistantTurn[]): Promise<AssistantReply>;
}
const terms: [number,RegExp][]=[
  [11,/\bgbv\b|harass|sexual assault|gender.based violence/i],[10,/unsafe|safety|stalk/i],[9,/discrimination|racism/i],[7,/mental health|anxiety|depress|counsel/i],
  [8,/disabil|accessib|wheelchair/i],[1,/debt|fee balance|financial exclusion/i],[0,/nsfas|allowance|funding|bursary|stipend/i],[2,/accommodation|residence|housing|rent|room/i],
  [3,/register|registration|enrol/i],[4,/academic|exam|marks|lecture/i],[5,/hunger|food|meal/i],[6,/welfare|emergency help|cannot afford/i],[12,/administrat|document|communication/i],
];
const mock: TharolloService={
  async signIn(role,organisation){return {id:'demo-'+role,name:role==='student'?'Student':roleLabels[role],role,organisation};},
  async classify(text){
    const detected=terms.filter(([,pattern])=>pattern.test(text)).map(([index])=>categories[index]);
    if (detected.includes(categories[0]) && detected.includes(categories[2]) && !detected.includes(categories[6])) detected.push(categories[6]);
    const restricted=detected.some(category=>confidentialCategories.includes(category));
    const funding=detected.includes(categories[0]);
    return {categories:detected.length?detected:[categories[13]],stakeholders:restricted?['Specialist Student Support',...(funding?['University Financial Aid','NSFAS']:[])]:funding?['University Financial Aid','NSFAS']:['Relevant university team'],
      pathway:restricted?(funding?'Review funding verification, housing assistance and private welfare support.':'Review the private specialist support options before submitting.'):funding?'Ask university Financial Aid to verify funding and coordinate any housing assistance.':'Ask the appropriate team to acknowledge your request and set a response date.',
      question:'What has already been tried, and what outcome would help you most?'};
  },
  async findEvidence(selected){return evidence.map(item=>({item,score:Math.round(100*item.categories.filter(category=>selected.includes(category)).length/Math.max(item.categories.length,selected.length,1))})).filter(match=>match.score>0).sort((a,b)=>b.score-a.score);},
  async createReference(){return 'TH-'+crypto.randomUUID().slice(0,8).toUpperCase();},
  async modelEvaluation(){return null;},
  async responseHistory(){return null;},
  async assistantEnabled(){return false;},
  async askAssistant(){throw Error('The assistant is not available.');},
};
// The model API serves /classify, /model-evaluation and /monitoring/historical-response; see `connected` below.
async function request<T>(path:string,body?:object):Promise<T>{
  let response:Response;
  try{
    // No cookies, no caching, and a hard timeout so a slow service cannot hang the UI.
    const init:RequestInit=body?{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(body)}:{method:'GET',headers:{Accept:'application/json'}};
    response=await fetch(base+path,{...init,credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(10000)});
  }catch{throw Error('The connected service could not be reached.');}
  if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error('The connected service could not complete this request.');
  return response.json() as Promise<T>;
}
const strings=(value:unknown):string[]=>Array.isArray(value)?value.filter((v):v is string=>typeof v==='string'):[];
/** Accept only the fields the UI uses, and only categories the UI knows, from the model service. */
function toClassification(raw:unknown):Classification{
  const data=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const known=[...new Set(strings(data.categories).filter(category=>categories.includes(category)))];
  const pathway=typeof data.pathway==='string'?data.pathway:'';
  const question=typeof data.question==='string'?data.question:'';
  if(!known.length||!pathway||!question)throw Error('The connected service returned an unexpected classification.');
  return {categories:known,stakeholders:strings(data.stakeholders),pathway,question,suggested_categories:strings(data.suggested_categories).filter(category=>categories.includes(category)),review_required:data.review_required===true,confidential_support:data.confidential_support===true,method:text(data.method).slice(0,120)||undefined,model_note:text(data.model_note).slice(0,400)||undefined};
}
const num=(value:unknown):number|null=>typeof value==='number'&&Number.isFinite(value)?value:null;
const text=(value:unknown):string=>typeof value==='string'?value:'';
const records=(value:unknown):Record<string,unknown>[]=>Array.isArray(value)?value.filter((v):v is Record<string,unknown>=>!!v&&typeof v==='object'):[];
function toScores(row:Record<string,unknown>):ModelScores|null{
  const keys=['accuracy','macro_precision','macro_recall','macro_f1','training_f1','f1_gap'] as const;
  const values=keys.map(key=>num(row[key]));
  return values.every((v):v is number=>v!==null)?Object.fromEntries(keys.map((key,i)=>[key,values[i]])) as unknown as ModelScores:null;
}
function toEvaluation(raw:unknown):ModelEvaluationReport{
  const data=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const comparison=records(data.comparison).flatMap(row=>{const scores=toScores(row);const model=text(row.model);return scores&&model?[{model,...scores}]:[];});
  const folds=records(data.folds).flatMap(row=>{const scores=toScores(row);const fold=num(row.fold);return scores&&fold!==null?[{fold,...scores}]:[];});
  const selected=text(data.selected_model);
  if(!selected||!comparison.length)throw Error('The connected service returned an unexpected evaluation.');
  return {selected_model:selected,encoder:text(data.encoder),method:text(data.method),comparison,folds,limitations:text(data.limitations)};
}
function toResponseHistory(raw:unknown):ResponseHistory{
  const data=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const observations=num(data.observations);
  if(observations===null)throw Error('The connected service returned an unexpected response summary.');
  const by_year=records(data.by_year).flatMap(row=>{const year=num(row.year),count=num(row.observations),median=num(row.median_reported_response_days);return year!==null&&count!==null&&median!==null?[{year,observations:count,median_reported_response_days:median}]:[];});
  return {observations,median_reported_response_days:num(data.median_reported_response_days),by_year,limitations:text(data.limitations)||undefined};
}
/** Only same-site paths are rendered as links; anything else from the service is dropped. */
function toAssistantReply(raw:unknown):AssistantReply{
  const data=(raw&&typeof raw==='object'?raw:{}) as Record<string,unknown>;
  const reply=text(data.reply).slice(0,1200);
  if(!reply)throw Error('The assistant returned an unexpected answer.');
  const links=records(data.links).flatMap(row=>{const path=text(row.path),title=text(row.title);return /^\/(?!\/)[\w\-/#]*$/.test(path)&&title?[{path,title:title.slice(0,60)}]:[];}).slice(0,3);
  return {reply,links,safety_support:data.safety_support===true};
}
/**
 * The model service (Tharollo_AI/backend) provides classification, read-only research summaries and the website assistant. It has no
 * identity, case store or curated evidence, so those operations stay in the browser.
 * If the model service is unavailable, the keyword classifier keeps reporting working.
 */
const connected:TharolloService={
  ...mock,
  async classify(text){
    try{return toClassification(await request<unknown>('/classify',{text}));}
    catch(error){
      if(typeof console!=='undefined')console.warn('Model service unavailable; using the built-in classifier.',error);
      return mock.classify(text);
    }
  },
  modelEvaluation:async()=>toEvaluation(await request<unknown>('/model-evaluation')),
  responseHistory:async()=>toResponseHistory(await request<unknown>('/monitoring/historical-response')),
  async assistantEnabled(){try{return (await request<{enabled?:unknown}>('/assistant/status')).enabled===true;}catch{return false;}},
  async askAssistant(question,role,history){
    let response:Response;
    try{response=await fetch(base+'/assistant',{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({question,role,history}),credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(25000)});}
    catch{throw Error('The assistant could not be reached. Please try again.');}
    if(response.status===429)throw Error('Too many questions. Please wait a minute and try again.');
    if(!response.ok)throw Error('The assistant is unavailable right now. The Help section and Support pages still work.');
    return toAssistantReply(await response.json());
  },
};
export const services:TharolloService=base?connected:mock;
