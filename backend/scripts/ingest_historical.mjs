import { readFile, writeFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve, basename } from 'node:path';
import { randomUUID } from 'node:crypto';

// Imports source rows as JSONB snapshots; it does not normalize, deduplicate or delete rows.
const args=process.argv.slice(2),opts={};
for(let i=0;i<args.length;i++)if(args[i].startsWith('--'))opts[args[i].slice(2)]=args[++i];
if(!opts.raw&&!opts.cleaned){console.error('Usage: node backend/scripts/ingest_historical.mjs [--raw path.csv] [--cleaned path.csv]');process.exit(2)}
if(!process.env.DATABASE_URL){console.error('Set DATABASE_URL for the target PostgreSQL database. The value is never printed.');process.exit(2)}
function parseCsv(text){const out=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++}else if(c==='"')quoted=false;else cell+=c}else if(c==='"')quoted=true;else if(c===','){row.push(cell);cell=''}else if(c==='\n'){row.push(cell.replace(/\r$/,''));out.push(row);row=[];cell=''}else cell+=c}if(cell||row.length){row.push(cell.replace(/\r$/,''));out.push(row)}const headers=(out.shift()||[]).map((x,i)=>i===0?x.replace(/^\uFEFF/,''):x);return out.filter(r=>r.some(Boolean)).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]??''])))}
const tmp=join(tmpdir(),`izwi-import-${randomUUID()}`), sqlPath=`${tmp}.sql`, csvPath=`${tmp}.csv`;
const q=s=>`'${String(s).replaceAll("'","''")}'`;
try{
 for(const kind of ['raw','cleaned']){
  if(!opts[kind])continue;
  const source=resolve(opts[kind]),rows=parseCsv((await readFile(source,'utf8')).replace(/^\uFEFF/,''));
  if(!rows.length)throw Error(`${basename(source)} contains no data rows.`);
  const csv=rows.map((r,i)=>`${i+1},"${JSON.stringify(r).replaceAll('"','""')}"`).join('\n');
  await writeFile(csvPath,csv,'utf8');
  const target=kind==='raw'?'historical_raw_records':'historical_cleaned_records';
  const insert=kind==='raw'
    ? `insert into ${target}(source_file,row_number,payload) select ${q(source)},row_number,payload from izwi_ingest on conflict(source_file,row_number) do nothing;`
    : `insert into ${target}(source_file,row_number,payload,validation_status) select ${q(source)},row_number,payload,payload->>'Validation_Status' from izwi_ingest on conflict(source_file,row_number) do nothing;`;
  const sql=`begin; create temporary table izwi_ingest(row_number integer,payload jsonb);\n\\copy izwi_ingest(row_number,payload) from '${csvPath.replaceAll("'","''")}' with (format csv,header false)\n${insert}\ncommit;\n`;
  await writeFile(sqlPath,sql,'utf8');
  const result=spawnSync(process.env.PSQL_PATH||'psql',['--no-psqlrc','--set','ON_ERROR_STOP=1','--dbname',process.env.DATABASE_URL,'--file',sqlPath],{stdio:'inherit',windowsHide:true});
  if(result.error)throw result.error;if(result.status!==0)throw Error(`psql import failed for ${basename(source)} with exit code ${result.status}.`);
  console.log(`Imported ${rows.length} ${kind} records from ${basename(source)}; existing source row keys were left unchanged.`);
 }
}catch(e){console.error(e.message);process.exitCode=1}finally{await Promise.all([rm(sqlPath,{force:true}),rm(csvPath,{force:true})])}
