/* File: services/index.ts | Provides demo sign-in, topic classification and service operations. */
import { apiBaseUrl as base } from '@/lib/runtime';
import type { Classification, HistoricalCase, ReportInput, Role, User } from '@/types';
import { categories, confidentialCategories, evidence } from '@/data/reference';
type Match = { item: HistoricalCase; score: number };
export interface TharolloService {
  signIn(role: Role, organisation?: string): Promise<User>;
  classify(text: string): Promise<Classification>;
  findEvidence(categories: string[]): Promise<Match[]>;
  createReference(input: ReportInput): Promise<string>;
}
const terms: [number,RegExp][]=[
  [11,/\bgbv\b|harass|sexual assault|gender.based violence/i],[10,/unsafe|safety|stalk/i],[9,/discrimination|racism/i],[7,/mental health|anxiety|depress|counsel/i],
  [8,/disabil|accessib|wheelchair/i],[1,/debt|fee balance|financial exclusion/i],[0,/nsfas|allowance|funding|bursary|stipend/i],[2,/accommodation|residence|housing|rent|room/i],
  [3,/register|registration|enrol/i],[4,/academic|exam|marks|lecture/i],[5,/hunger|food|meal/i],[6,/welfare|emergency help|cannot afford/i],[12,/administrat|document|communication/i],
];
const mock: TharolloService={
  async signIn(role,organisation){return {id:'demo-'+role,name:role==='student'?'Demo student':'Demo '+role,role,organisation};},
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
};
async function request<T>(path:string,body:object):Promise<T>{
  const response=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!response.ok)throw Error('The connected service could not complete this request.');
  return response.json() as Promise<T>;
}
// Only model inference is remote in this prototype. Demo identity, case
// creation and curated research evidence remain in their existing local flows.
export const services:TharolloService={
  signIn:mock.signIn,
  classify:text=>base?request('/classify',{text}):mock.classify(text),
  findEvidence:mock.findEvidence,
  createReference:mock.createReference,
};
