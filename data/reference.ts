/* File: data/reference.ts | Defines shared categories, roles, universities and navigation. */
import { campusDirectory } from './campuses';
import type { FinancialLoss, HistoricalCase, Role, University } from '@/types';
export const roleLabels: Record<Role,string> = {student:'Student',src:'SRC representative',management:'University management',sasria:'Sasria collaborator',stakeholder:'External stakeholder',admin:'System administrator'};
export const nav: Record<Role,Array<[string,string]>> = {
  student:[['dashboard','Overview'],['report','Report a concern'],['community','Community concerns'],['concerns','My concerns'],['notifications','Notifications'],['support','Support and rights']],
  src:[['dashboard','Overview'],['grievances','Collective concerns'],['assisted-reporting','Assisted reporting'],['memorandum','Memorandum'],['collaboration','Engagement centre']],
  management:[['dashboard','Overview'],['grievances','Grievances'],['interventions','Intervention evidence'],['analytics','Analytics'],['collaboration','Collaboration']],
  sasria:[['dashboard','Overview'],['financial-impact','Historical losses'],['simulator','Impact simulator']],
  stakeholder:[['dashboard','Overview'],['referrals','Referrals'],['collaboration','Collaboration']],
  admin:[['dashboard','Overview'],['datasets','Datasets'],['research','Research'],['model-evaluation','Model evaluation']],
};
export const categories = ['NSFAS and funding','Student debt and financial exclusion','Accommodation','Registration','Academic concerns','Food insecurity','Student welfare','Mental health support','Accessibility and disability support','Discrimination','Campus safety','Gender-based violence','Administrative challenges','Other'];
export const confidentialCategories = ['Gender-based violence','Discrimination','Campus safety','Mental health support'];
export function requiresConfidential(selected:string[]){return selected.some(c=>confidentialCategories.includes(c))||selected[0]==='Student welfare';}
export const organisations=['NSFAS','DHET','Accommodation provider','University Ombud','Student support services','Other authorised organisation'];
export const universityRows=[
 ['cput','Cape Peninsula University of Technology','Western Cape','District Six'],['cut','Central University of Technology','Free State','Bloemfontein'],['dut','Durban University of Technology','KwaZulu-Natal','Steve Biko'],['mut','Mangosuthu University of Technology','KwaZulu-Natal','Umlazi'],['nmu','Nelson Mandela University','Eastern Cape','South Campus'],
 ['nwu','North-West University','North West','Mahikeng'],['rhodes','Rhodes University','Eastern Cape','Makhanda'],['smu','Sefako Makgatho Health Sciences University','Gauteng','Ga-Rankuwa'],['spu','Sol Plaatje University','Northern Cape','Central Campus'],['sun','Stellenbosch University','Western Cape','Stellenbosch'],['tut','Tshwane University of Technology','Gauteng','Pretoria'],['uct','University of Cape Town','Western Cape','Upper Campus'],
 ['ufh','University of Fort Hare','Eastern Cape','Alice'],['ufs','University of the Free State','Free State','Bloemfontein'],['uj','University of Johannesburg','Gauteng','Auckland Park'],['ukzn','University of KwaZulu-Natal','KwaZulu-Natal','Howard College'],['ul','University of Limpopo','Limpopo','Turfloop'],['ump','University of Mpumalanga','Mpumalanga','Mbombela'],['up','University of Pretoria','Gauteng','Hatfield'],['unisa','University of South Africa','Gauteng','Muckleneuk'],
 ['uwc','University of the Western Cape','Western Cape','Bellville'],['univen','University of Venda','Limpopo','Thohoyandou'],['wits','University of the Witwatersrand','Gauteng','Braamfontein'],['unizulu','University of Zululand','KwaZulu-Natal','KwaDlangezwa'],['vut','Vaal University of Technology','Gauteng','Vanderbijlpark'],['wsu','Walter Sisulu University','Eastern Cape','Mthatha'],
] as const;
export const universities:University[]=universityRows.map(([id,name,province,campus])=>{
  const entry=campusDirectory[id];
  return {id,name,province,campus,campuses:entry.campuses,campusSource:entry.source,campusNote:'note' in entry?entry.note:undefined};
});
export function campusNames(universityId:string,existingNames:readonly string[]=[]){
  const institutions=universityId?universities.filter(item=>item.id===universityId):universities;
  return [...new Set([...institutions.flatMap(item=>item.campuses),...existingNames.filter(Boolean)])]
    .sort((a,b)=>a.localeCompare(b,'en-ZA'));
}
export const universityName=(id:string)=>universities.find(u=>u.id===id)?.name??id;
const source={title:'SAnews / DHET, 12 April 2016',url:'https://www.sanews.gov.za/node/30536',provenance:'Verified historical evidence' as const,limitations:'A reported nominal-cost snapshot for 14 institutions with quantified damage. Coverage is incomplete and does not measure present-day risk.'};
const costs: [string,number][]=[['nwu',151000000],['ukzn',82000000],['uwc',46544446],['tut',5073747.73],['unizulu',4500000],['uct',3200000],['ufs',2800000],['ul',1786294.52],['wits',1410223],['cput',689850.14],['sun',352000],['wsu',351287.19],['uj',345000],['rhodes',250000]];
export const losses: FinancialLoss[]=costs.map(([id,amount])=>({university:universityName(id),province:universities.find(u=>u.id===id)!.province,year:2016,amount,type:'Reported nominal cost',category:'Property damage',source}));
export const evidence: HistoricalCase[]=[
 {id:'spu-24',university:universityName('spu'),year:2024,categories:categories.slice(0,1).concat(categories[2]),summary:'The university reported demands for delayed NSFAS allowances and improvements to accredited off-campus accommodation.',response:'SPU explained that eligibility and first-time recipient details needed to be checked before some payments.',outcome:'Long-term resolution was not established in the statement.',source:{title:'SPU statement, 7 March 2024',url:'https://www.spu.ac.za/index.php/statement-on-student-protests/',provenance:'Verified historical evidence',limitations:'University account of the event. It does not measure the effect of individual actions.'}},
 {id:'nmu-24',university:universityName('nmu'),year:2024,categories:[categories[0],categories[2]],summary:'The annual report documented delays in NSFAS allowances and accommodation funding constraints.',response:'The institution documented funding and accommodation arrangements in its annual reporting.',outcome:'The report does not establish a student-confirmed outcome for the case used here.',source:{title:'Nelson Mandela University integrated report 2024',url:'https://publications.mandela.ac.za/publications/media/Store/documents/Annual%20Reports/Nelson_Mandela_Uni_Integrated_Annual_Report_2024.pdf#page=37',provenance:'Verified historical evidence',limitations:'Annual reporting provides institutional context, not intervention-level proof.'}},
 {id:'cput-capacity',university:universityName('cput'),year:2024,categories:[categories[2]],summary:'Accommodation demand and capacity are research themes for review.',response:'No case-specific response verified for this prototype.',outcome:'Unknown',source:{title:'Parliamentary infrastructure reporting, 2024',url:'https://www.parliament.gov.za/storage/app/media/Pages/2024/05-09-2024_Provincial_Week_2024/general/Education_Sport_Arts_and_Culture_Infrastructure.pdf',provenance:'Unverified/incomplete research record',limitations:'Contextual research lead only. Verify any campus or outcome claim before relying on it.'}},
];
