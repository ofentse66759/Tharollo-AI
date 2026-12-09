
const $=(selector,root=document)=>root.querySelector(selector);
const screen=$('#screen');
const dialog=$('#case-dialog');
const route=location.pathname.replace(/\/$/,'').split('/').at(-1);
const panels=[
  ['admin','Overview','M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z'],
  ['cases','All Cases','M6 5h14 M6 12h14 M6 19h14 M3 5h.1 M3 12h.1 M3 19h.1'],
  ['report','Report','M12 4v16 M4 12h16'],
  ['track','Track a concern','M4 12a8 8 0 1 0 8-8 M12 8v5l3 2'],
  ['insights','Insights','M4 20V4 M4 20h16 M8 16v-4 M12 16V8 M16 16v-6'],
  ['evidence','Evidence','M5 4h11l3 3v13H5z M8 9h8 M8 13h8 M8 17h5'],
  ['awareness','Awareness','M12 21s7-4 7-9V5l-7-3-7 3v7c0 5 7 9 7 9z M12 8v5 M12 16h.1'],
];
const pathFor=(key)=>key==='admin'?'/admin':'/admin/'+key;
const escapeMap={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
const esc=(value)=>String(value??'').replace(/[&<>"']/g,char=>escapeMap[char]);
const icon=(path)=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const day=(date)=>date?new Intl.DateTimeFormat('en-ZA',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date)):'—';
const today=new Date().toISOString().slice(0,10);
const completed=item=>['Resolved','Confirmed'].includes(item.status);
const overdue=item=>!completed(item)&&item.deadline&&item.deadline<today;
const totals=(items,key,values)=>values.map(label=>[label,items.filter(item=>item[key]===label).length]);
const states=['All','Active','Resolved','Overdue'];
const money=new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR',maximumFractionDigits:0});
let config={};
let cases=[];
let filters={status:'All',category:'',from:'',to:'',search:''};
const colours=['#7289ac','#4779d6','#2358b3','#b58529','#8257ac','#198368'];

async function api(endpoint,options={}){
  const {method='GET',body}=options;
  const response=await fetch('/api/console/'+endpoint,{
    method,credentials:'same-origin',cache:'no-store',
    ...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),
  });
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Request failed.');
  return data;
}
function notify(text,error=false){
  const message=$('#message');
  message.textContent=text;
  message.hidden=!text;
  message.classList.toggle('error',error);
}
function options(values,selected=''){
  return values.map(value=>`<option${value===selected?' selected':''}>${esc(value)}</option>`).join('');
}
function badge(item){
  const tone=item.status==='Confirmed'?'done':item.status==='Resolved'?'waiting':'';
  return `<span class="badge ${tone}">${esc(item.status)}</span>`+(overdue(item)?' <span class="badge late">Overdue</span>':'');
}
function rows(items){
  if(!items.length)return '<p class="empty">No cases match.</p>';
  return `<div class="table-wrap"><table><thead><tr><th scope="col">Concern</th><th scope="col">Institution</th><th scope="col">Issue type</th><th scope="col">Reported</th><th scope="col">Status</th></tr></thead><tbody>
    ${items.map(item=>`<tr><td><button class="case-title" type="button" data-open="${esc(item.id)}">${esc(item.title)}</button><div class="muted">${esc(item.reference)} ${item.confidential?' · Confidential':''}</div></td><td>${esc(item.institution)}</td><td>${esc(item.category)}</td><td>${day(item.createdAt)}</td><td>${badge(item)}</td></tr>`).join('')}
  </tbody></table></div>`;
}
function bars(items){
  if(!items.some(([,count])=>count))return '<p class="empty">No recorded activity.</p>';
  const max=Math.max(...items.map(([,count])=>count),1);
  return `<div class="chart">${items.map(([label,count])=>`<div class="bar-row"><span>${esc(label)}</span><div class="bar-track" aria-hidden="true"><i style="width:${count/max*100}%"></i></div><b>${count}</b></div>`).join('')}</div>`;
}
function donut(items){
  const total=items.reduce((sum,[,count])=>sum+count,0);
  let progress=0;
  const strokes=items.map(([,count],index)=>{
    const length=total?count/total*100:0;
    const start=progress;
    progress+=length;
    return count?`<circle cx="55" cy="55" r="42" pathLength="100" stroke="${colours[index]}" stroke-dasharray="${length} 100" stroke-dashoffset="${-start}" transform="rotate(-90 55 55)"/>`:'';
  });
  return `<svg class="donut" viewBox="0 0 110 110" role="img" aria-label="${total} total cases"><g fill="none" stroke-width="12"><circle cx="55" cy="55" r="42" stroke="var(--line)"/>${strokes.join('')}</g><text x="55" y="56" dominant-baseline="middle" text-anchor="middle">${total}</text></svg>
    <div class="donut-legend">${items.map(([label,count],index)=>`<div><i class="key" aria-hidden="true" style="background:${colours[index]}"></i><span>${esc(label)}</span><b>${count}</b></div>`).join('')}</div>`;
}
function timeline(updates){
  return `<ol class="list timeline">${[...updates].reverse().map(update=>`<li><b>${esc(update.status)}</b><small>${day(update.at)}</small>${esc(update.text)}</li>`).join('')}</ol>`;
}
function overview(){
  const active=cases.filter(item=>!completed(item)).length;
  const proposed=cases.filter(item=>item.status==='Resolved').length;
  const confirmed=cases.filter(item=>item.status==='Confirmed').length;
  const counts=[['Total cases',cases.length],['Active',active],['Resolved or confirmed',proposed+confirmed],['Overdue',cases.filter(overdue).length]];
  const activity=cases.flatMap(item=>item.updates.map(update=>({...update,item}))).sort((a,b)=>b.at.localeCompare(a.at)).slice(0,5);
  return `<div class="stack">
    <div class="metrics">${counts.map(([label,value],index)=>`<article class="metric"><span>${label}</span>${icon(panels[[0,1,4,6][index]][2])}<strong>${value}</strong></article>`).join('')}</div>
    <div class="quad">
      <section class="panel"><h2>Cases by issue type</h2><p class="muted">Across ${config.institutions.length} fictional institutions</p>${bars(totals(cases,'category',config.categories))}</section>
      <section class="panel"><h2>Case status</h2>${donut(totals(cases,'status',config.statuses))}</section>
    </div>
    <div class="quad">
      <section class="panel"><div class="panel-head"><h2>Recent cases</h2><a class="link" href="/admin/cases">All cases →</a></div>${rows(cases.slice(0,4))}</section>
      <section class="panel"><div class="panel-head"><h2>Recent activity</h2></div><ul class="list">${activity.map(update=>`<li><b>${esc(update.status)}</b><div class="muted">${esc(update.item.title)} · ${day(update.at)}</div></li>`).join('')}</ul></section>
    </div>
  </div>`;
}
function allCases(){
  return `<div class="stack">
    <section class="panel"><div class="panel-head"><h2>Find a case</h2><button id="clear" type="button" class="secondary">Clear filters</button></div>
      <div class="filters">
        <div class="toggle" role="group" aria-label="Case status">${states.map(status=>`<button type="button" data-filter="${status}" aria-pressed="${status===filters.status}">${status}</button>`).join('')}</div>
        <div class="field"><label for="filter-category">Issue type</label><select id="filter-category"><option value="">All issue types</option>${options(config.categories,filters.category)}</select></div>
        <div class="field"><label for="filter-from">Reported from</label><input type="date" id="filter-from" value="${esc(filters.from)}"></div>
        <div class="field"><label for="filter-to">Reported to</label><input type="date" id="filter-to" value="${esc(filters.to)}"></div>
        <div class="field"><label for="filter-search">Find by title or reference</label><input type="search" id="filter-search" value="${esc(filters.search)}"></div>
      </div>
    </section>
    <section class="panel"><div class="panel-head"><h2>Cases</h2><span id="count" role="status" class="muted"></span></div><div id="results"></div></section>
  </div>`;
}
function refreshFilters(){
  const query=filters.search.trim().toLowerCase();
  const matches=cases.filter(item=>{
    const selected=filters.status==='All'||(filters.status==='Active'&&!completed(item))
      ||(filters.status==='Resolved'&&completed(item))||(filters.status==='Overdue'&&overdue(item));
    const reported=item.createdAt.slice(0,10);
    return selected&&(!filters.category||item.category===filters.category)
      &&(!filters.from||reported>=filters.from)&&(!filters.to||reported<=filters.to)
      &&(!query||[item.title,item.reference].some(value=>value.toLowerCase().includes(query)));
  });
  $('#count').textContent=filters.from&&filters.to&&filters.from>filters.to?'Start date must be on or before the end date.':matches.length+' of '+cases.length+' cases';
  $('#results').innerHTML=rows(matches);
}
function signIn(){
  return `<form class="panel form compact" id="login"><h2>Administrator sign-in</h2>
    <p>Sign in to manage cases and see confidential records.</p>
    ${config.adminConfigured?'':'<p class="error">Administrator access is disabled until a local password is configured.</p>'}
    <div class="field"><label for="password">Administrator password</label><input id="password" name="password" type="password" autocomplete="current-password" required></div>
    <div><button class="primary" ${config.adminConfigured?'':'disabled'}>Sign in</button></div>
  </form>`;
}
function openCase(item){
  const index=config.statuses.indexOf(item.status);
  const candidate=config.statuses[index+1];
  const choices=candidate&&candidate!=='Confirmed'?[item.status,candidate]:[item.status];
  dialog.innerHTML=`<div class="panel-head"><div><span class="muted">${esc(item.reference)} · ${esc(item.institution)}</span><h2 id="case-heading">${esc(item.title)}</h2><p>${esc(item.category)} ${item.confidential?' · Confidential':''}</p></div><button type="button" class="secondary" data-close aria-label="Close case">Close</button></div>
    <div class="stack"><p>${esc(item.description)}</p>${badge(item)}
      <form class="form" id="edit" data-id="${esc(item.id)}"><div class="form-grid">
        <div class="field"><label for="owner">Responsible unit</label><input id="owner" name="owner" value="${esc(item.owner)}" maxlength="100"></div>
        <div class="field"><label for="deadline">Response deadline</label><input id="deadline" name="deadline" type="date" value="${esc(item.deadline)}"></div>
        <div class="field"><label for="status">Workflow status</label><select id="status" name="status">${options(choices,item.status)}</select></div>
      </div><div class="field"><label for="role-update">Case update</label><textarea id="role-update" name="text" maxlength="2000" placeholder="Record the next action or proposed resolution."></textarea></div>
      <p>Resolved records a proposed outcome. The student confirms it using their receipt.</p><div><button class="primary">Save update</button></div><p id="edit-feedback" role="status" hidden></p></form>
      <section><h3>Case timeline</h3>${timeline(item.updates)}</section>
    </div>`;
  if(!dialog.open)dialog.showModal();
}
function report(){
  return `<form class="panel form" id="report"><h2>Tell us what happened</h2><p>Use fictional information. Keep the receipt after you submit.</p>
    <div class="field"><label for="institution">Institution</label><select id="institution" name="institution" required><option value="">Choose an institution</option>${options(config.institutions)}</select></div>
    <div class="field"><label for="title">Short title</label><input id="title" name="title" maxlength="120" required></div>
    <div class="field"><label for="description">Describe the concern</label><textarea id="description" name="description" minlength="12" maxlength="3000" required></textarea></div>
    <div class="field"><label for="category">Issue type</label><select id="category" name="category"><option value="">Suggest from my description</option>${options(config.categories)}</select></div>
    <div class="actions"><button id="suggest" type="button" class="secondary">Suggest a category</button><span id="suggestion" class="muted" role="status"></span></div>
    <div class="field"><label class="checkbox"><input name="confidential" type="checkbox"> Keep this concern confidential</label><p class="muted">Only signed-in administrators can see confidential records. Safety reports are confidential by default.</p></div>
    <div><button class="primary">Submit concern</button></div>
  </form>`;
}
function track(){
  return `<div class="stack"><form class="panel form" id="track"><h2>Enter your report receipt</h2><div class="field"><label for="receipt">Private receipt</label><input name="receipt" id="receipt" required minlength="43" maxlength="43" autocomplete="off"></div><div class="actions"><button class="primary" name="action" value="track">Check status</button><button class="secondary" name="action" value="confirm">Confirm resolution</button></div><p>Confirm only if the university has proposed an outcome and the concern is resolved. Confidential reports are not shown here.</p></form><div id="tracking-result"></div></div>`;
}
async function insightsPage(){
  const data=await api('insights');
  return `<div class="quad">
    <section class="panel"><div class="panel-head"><h2>Institutional response flags</h2></div><p class="muted">A flag appears when at least ${data.minimum} non-confidential commitments are overdue at one institution.</p>
    ${data.flags.length?`<ul class="list">${data.flags.map(flag=>`<li><b>${esc(flag.institution)}</b> · ${flag.count} overdue commitments</li>`).join('')}</ul>`:'<p class="empty">No flags meet the reporting threshold.</p>'}</section>
    <section class="panel"><h2>Escalation timeline</h2><p class="muted">Overdue commitments by week they were due. Small groups and confidential cases are excluded.</p>${data.timeline.length?bars(data.timeline.map(point=>[day(point.week),point.count])):'<p class="empty">No weeks meet the reporting threshold.</p>'}</section>
  </div>`;
}
async function evidencePage(){
  const data=await api('evidence');
  return `<section class="panel"><h2>Historically recorded protest events</h2><p class="muted">${esc(data.source)}</p><p class="muted">Source coverage varies across years. The 2026 data is partial. These counts describe recorded history.</p>${bars(data.years)}</section>`;
}
function awareness(){
  return `<form class="panel form" id="calculator"><h2>Compare a repair cost with education spending</h2><p>Enter your own assumptions to illustrate what a repair budget could cover. The result is a spending comparison.</p>
    <div class="form-grid"><div class="field"><label for="damage">Estimated repair cost (R)</label><input id="damage" name="damage" type="number" min="0" max="1000000000000" step=".01" required></div>
    <div class="field"><label for="unit-cost">Cost of one item (R)</label><input id="unit-cost" name="unit" type="number" min=".01" max="1000000000000" step=".01" required></div></div>
    <div class="field"><label for="unit">Education item</label><select id="unit" name="item"><option>Textbooks</option><option>Meal vouchers</option><option>Library equipment units</option></select></div>
    <div><button class="primary">Compare costs</button></div><output id="comparison" aria-live="polite"></output></form>`;
}
async function render(){
  if((route==='admin'||route==='cases')&&!config.admin){
    screen.innerHTML=signIn();
    return;
  }
  const routes={admin:overview,cases:allCases,report,track,insights:insightsPage,evidence:evidencePage,awareness};
  if(route==='admin'||route==='cases')cases=await api('cases');
  screen.innerHTML=await (routes[route]||report)();
  if(route==='cases')refreshFilters();
}
async function handleSubmit(event){
  const form=event.target;
  if(!(form instanceof HTMLFormElement))return;
  event.preventDefault();
  const body=Object.fromEntries(new FormData(form));
  const submit=event.submitter;
  if(submit)submit.disabled=true;
  try {
    if(form.id==='login'){
      await api('login',{method:'POST',body});
      location.reload();
    }else if(form.id==='edit'){
      await api('cases/'+form.dataset.id,{method:'PATCH',body});
      const updated=await api('cases');
      cases=updated;
      const item=cases.find(record=>record.id===form.dataset.id);
      screen.innerHTML=route==='cases'?allCases():overview();
      if(route==='cases')refreshFilters();
      openCase(item);
      const status=$('#edit-feedback');
      status.textContent='Case update saved.';
      status.hidden=false;
    }else if(form.id==='report'){
      body.confidential=form.elements.confidential.checked;
      const data=await api('report',{method:'POST',body});
      screen.innerHTML=`<section class="panel form"><h2>Concern received</h2><p>Reference: <b>${esc(data.reference)}</b></p><p>Save this private receipt. ${data.confidential?'You can use it to confirm a proposed resolution when your university tells you it is ready.':'You can use it to check status or confirm a resolution.'}</p><code class="receipt">${esc(data.receipt)}</code><div><a class="primary" href="/admin/track">Go to case tracking</a></div></section>`;
    }else if(form.id==='track'){
      if(submit?.value==='confirm'){
        await api('confirm',{method:'POST',body});
        $('#tracking-result').innerHTML='<section class="panel"><h2>Resolution confirmed</h2></section>';
      }else{
        const item=await api('track',{method:'POST',body});
        $('#tracking-result').innerHTML=`<section class="panel stack"><h2>${esc(item.title)}</h2><p>${esc(item.reference)} · Responsible unit: ${esc(item.owner||'Being assigned')} · Due ${day(item.deadline)}</p>${badge(item)}${timeline(item.updates)}</section>`;
      }
    }else if(form.id==='calculator'){
      const count=Math.floor(Number(body.damage)/Number(body.unit));
      $('#comparison').textContent=money.format(Number(body.damage))+' would cover '+count.toLocaleString('en-ZA')+' '+body.item.toLowerCase()+' at '+money.format(Number(body.unit))+' each.';
    }
  }catch(error){
    if(form.id==='edit'){
      const status=$('#edit-feedback');
      status.textContent=error.message;
      status.className='error';
      status.hidden=false;
    } else{
      if(form.id==='track')$('#tracking-result').replaceChildren();
      notify(error.message,true);
    }
  }finally{
    if(submit)submit.disabled=false;
  }
}
document.addEventListener('submit',handleSubmit);
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.open){
    const item=cases.find(entry=>entry.id===button.dataset.open);
    if(item)openCase(item);
  }else if(button.hasAttribute('data-close')){
    dialog.close();
  }else if(button.dataset.filter){
    filters.status=button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(control=>control.setAttribute('aria-pressed',String(control===button)));
    refreshFilters();
  }else if(button.id==='clear'){
    filters={status:'All',category:'',from:'',to:'',search:''};
    screen.innerHTML=allCases();
    refreshFilters();
    $('#clear').focus();
  }else if(button.id==='suggest'){
    try{
      const data=await api('classify',{method:'POST',body:{text:$('#title').value+' '+$('#description').value}});
      $('#category').value=data.category;
      $('#suggestion').textContent='Suggested: '+data.category+'. You can change it.';
    }catch(error){notify(error.message,true);}
  }else if(button.id==='account'){
    try{await api('logout',{method:'POST',body:{}});location.reload();}
    catch(error){notify(error.message,true);}
  }
});
screen.addEventListener('input',event=>{
  const key=event.target.id?.slice('filter-'.length);
  if(event.target.id?.startsWith('filter-')&&Object.hasOwn(filters,key)){
    filters[key]=event.target.value;
    refreshFilters();
  }
});
$('#today').textContent=new Date().toLocaleDateString('en-ZA',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
$('#page-title').textContent=route==='admin'?'Case operations':panels.find(([key])=>key===route)?.[1]||'Report';
$('#nav').innerHTML=panels.map(([key,label,path])=>`<a href="${pathFor(key)}"${key===route?' aria-current="page"':''}>${icon(path)}${label}</a>`).join('');
try{
  config=await api('config');
  if(config.admin){
    $('#account').textContent='Sign out';
    $('#account').hidden=false;
  }
  await render();
}catch(error){
  screen.replaceChildren();
  notify(error.message,true);
}
