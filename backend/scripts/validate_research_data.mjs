import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const inputDir = resolve(root, 'FROM_NOISE_TO_NARRATIVE', 'data', 'processed');
const files = ['University_Reference.csv','University_Protest_Events.csv','Student_Grievances.csv','Property_Damage.csv','Stakeholder_Responses.csv'];
function parseCsv(text) {
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}else if(c==='"')quoted=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=c}
  if(cell||row.length){row.push(cell.replace(/\r$/,''));rows.push(row)}
  const headers=rows.shift()||[];return rows.filter(r=>r.some(v=>v.trim())).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])));
}
const specs={
  'University_Reference.csv':{key:'University_ID',required:['University_ID','University_Name','Province']},
  'University_Protest_Events.csv':{key:'Event_ID',required:['Event_ID','Year','University','Verification_Status']},
  'Student_Grievances.csv':{key:'Grievance_ID',required:['Grievance_ID','University','Grievance_Category','Verification_Status']},
  'Property_Damage.csv':{key:'Damage_ID',required:['Damage_ID','Reporting_Scope','Verification_Status']},
  'Stakeholder_Responses.csv':{key:'Response_ID',required:['Response_ID','Stakeholder','Verification_Status']}
};
const result={generatedAt:new Date().toISOString(),sourceDirectory:'FROM_NOISE_TO_NARRATIVE/data/processed',files:[]};
for(const name of files){
  try{const rows=parseCsv((await readFile(resolve(inputDir,name),'utf8')).replace(/^\uFEFF/,'')),headers=Object.keys(rows[0]||{}),spec=specs[name],counts={},ids=new Map();for(const row of rows){if('Verification_Status'in row){const status=row.Verification_Status||'(missing)';counts[status]=(counts[status]||0)+1}const key=row[spec.key];if(key)ids.set(key,(ids.get(key)||0)+1)}
    const duplicates=[...ids].filter(([,n])=>n>1).map(([id,count])=>({id,count}));const missingRequired=Object.fromEntries(spec.required.map(h=>[h,rows.filter(r=>!String(r[h]||'').trim()).length]));
    result.files.push({file:name,rows:rows.length,columns:headers.length,headers,missingRequired,duplicateKeys:duplicates.length,validationStatusCounts:Object.keys(counts).length?counts:null,duplicateKeyExamples:duplicates.slice(0,10)});
  }catch(error){result.files.push({file:name,error:error.message})}
}
const out=process.argv[2]?resolve(process.argv[2]):null;
if(out){await mkdir(resolve(out,'..'),{recursive:true});await writeFile(out,JSON.stringify(result,null,2));}
console.log(JSON.stringify(result,null,2));
