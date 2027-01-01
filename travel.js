/* Personal One · Viajes. User-scoped settings document with optimistic locking. */
(function(root){
'use strict';
const codes='AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW XK'.split(' ');
const countryNames=new Intl.DisplayNames(['es-CL'],{type:'region'});
const countries=codes.map(code=>({code,name:countryNames.of(code)})).sort((a,b)=>a.name.localeCompare(b.name,'es'));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const today=()=>{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(k=>p.find(x=>x.type===k).value).join('-')};
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d+'T12:00:00Z').toISOString().slice(0,10)===d;
const days=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000)+1;
const dateText=(d,options={day:'numeric',month:'short',year:'numeric'})=>new Intl.DateTimeFormat('es-CL',{...options,timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'));
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const status=(t,d=today())=>d<t.start?'Próximo':d>t.end?'Finalizado':'En curso';
const sortTrips=ts=>[...ts].sort((a,b)=>b.start.localeCompare(a.start)||b.created.localeCompare(a.created)||b.id.localeCompare(a.id));
const choose=(ts,d=today())=>{const sorted=sortTrips(ts);return sorted.find(t=>status(t,d)==='En curso')||[...sorted].sort((a,b)=>b.created.localeCompare(a.created)||b.start.localeCompare(a.start))[0]||null};
const emptyDoc=()=>({schema:1,trips:[]});
const fmt=(n,c)=>c==='CLP'?'$'+n.toLocaleString('es-CL'):'US$ '+(n/100).toLocaleString('es-CL',{minimumFractionDigits:2,maximumFractionDigits:2});
const amount=(n,c)=>'<span class="private-amount">'+fmt(n,c)+'</span>';
const sums=xs=>xs.reduce((out,x)=>(out[x.currency]+=x.minor,out),{CLP:0,USD:0});
const parseAmount=(value,c)=>{const s=String(value).trim().replace(',','.');if(!['CLP','USD'].includes(c)||!(c==='CLP'?/^\d+$/:/^\d+(?:\.\d{1,2})?$/).test(s))throw Error(c==='CLP'?'Ingresa pesos sin decimales.':'Ingresa dólares con hasta dos decimales.');const [whole,fraction='']=s.split('.');const n=c==='CLP'?Number(whole):Number(whole)*100+Number(fraction.padEnd(2,'0'));if(!Number.isSafeInteger(n)||n<=0||n>999999999999)throw Error('Ingresa un valor mayor que cero y válido.');return n};
/* Allocation metadata is optional so existing trips and expenses remain valid. */
const SELF='self';
const people=t=>[{id:SELF,name:'Tú'},...(t.participants||[])];
const modes=['equal','percent','quantity','amount'];
const modeLabels={equal:'Partes iguales',percent:'Porcentaje',quantity:'Cantidad',amount:'Monto'};
const memberIds=t=>new Set(people(t).map(p=>p.id));
const validParticipants=t=>t.participants===undefined||(Array.isArray(t.participants)&&t.participants.length<=40&&t.participants.every(p=>p&&typeof p.id==='string'&&p.id!==SELF&&typeof p.name==='string'&&p.name.trim())&&new Set(t.participants.map(p=>p.id)).size===t.participants.length);
function validSplit(t,s){
 if(s===undefined)return true;
 if(!s||typeof s!=='object')return false;
 const ids=memberIds(t);
 if(s.mode==='personal')return ids.has(s.person);
 return modes.includes(s.mode)&&Array.isArray(s.entries)&&s.entries.length>=2&&s.entries.length<=41&&new Set(s.entries.map(e=>e?.id)).size===s.entries.length&&s.entries.every(e=>e&&ids.has(e.id)&&Number.isSafeInteger(e.weight)&&e.weight>0&&e.weight<=999999999999);
}
/* Largest remainder in native minor units; exact even for large amounts. */
function allocate(minor,split){
 if(!split||split.mode==='personal')return [{id:split?.person||SELF,minor}];
 const total=split.entries.reduce((n,e)=>n+BigInt(e.weight),0n),m=BigInt(minor);
 const rows=split.entries.map((e,i)=>{const product=m*BigInt(e.weight);return {id:e.id,minor:Number(product/total),rest:product%total,i}});
 const remaining=minor-rows.reduce((n,e)=>n+e.minor,0);
 const order=[...rows].sort((a,b)=>a.rest>b.rest?-1:a.rest<b.rest?1:a.i-b.i);
 for(let i=0;i<remaining;i++)order[i].minor++;
 return rows.map(({id,minor})=>({id,minor}));
}
function totalsByPerson(t){
 const out=new Map(people(t).map(p=>[p.id,{...p,CLP:0,USD:0,count:0}]));
 for(const x of t.expenses)for(const a of allocate(x.minor,x.split)){const p=out.get(a.id);if(p){p[x.currency]+=a.minor;p.count++}}
 return [...out.values()];
}
function buildSplit(mode,entries,minor,currency,allowed){
 if(mode==='personal'){
  if(!allowed.has(entries[0]?.id))throw Error('Selecciona una persona.');
  return {mode,person:entries[0].id};
 }
 if(!modes.includes(mode)||entries.length<2||new Set(entries.map(e=>e.id)).size!==entries.length||entries.some(e=>!allowed.has(e.id)))throw Error('Selecciona al menos dos participantes.');
 const weighted=entries.map(e=>{
  let weight;
  if(mode==='equal')weight=1;
  else if(mode==='quantity'){if(!/^\d+$/.test(e.value)||Number(e.value)<1||Number(e.value)>9999)throw Error('Ingresa cantidades enteras entre 1 y 9.999.');weight=Number(e.value)}
  else if(mode==='percent')weight=parseAmount(e.value,'USD');
  else weight=parseAmount(e.value,currency);
  return {id:e.id,weight};
 });
 const total=weighted.reduce((n,e)=>n+e.weight,0);
 if(mode==='percent'&&total!==10000)throw Error('Los porcentajes deben sumar 100%.');
 if(mode==='amount'&&total!==minor)throw Error('Los montos por persona deben sumar el valor del gasto.');
 return {mode,entries:weighted};
}
const avatar=p=>'<span class="tr-avatar" aria-hidden="true">'+esc(p.name.trim().split(/\s+/).slice(0,2).map(s=>Array.from(s)[0]||'').join('').toUpperCase())+'</span>';
function personDialog(ctx,t,p){
 const d=dialog(ctx,p?'Editar participante':'Agregar participante','<label>Nombre<input name="name" maxlength="60" required placeholder="Ej. Anita" value="'+esc(p?.name||'')+'"></label>',async data=>{
  const name=String(data.get('name')).trim();
  if(!name)throw Error('Ingresa un nombre.');
  await mutate(ctx,doc=>{const trip=doc.trips.find(y=>y.id===t.id);trip.participants=trip.participants||[];if(trip.participants.length>=40&&!p)throw Error('Máximo 40 acompañantes por viaje.');if(people(trip).some(y=>y.id!==p?.id&&normalize(y.name)===normalize(name)))throw Error('Ya existe un participante con ese nombre.');if(p)trip.participants.find(y=>y.id===p.id).name=name;else trip.participants.push({id:crypto.randomUUID(),name})});
 },{submitLabel:p?'Guardar':'Agregar',message:p?'Participante actualizado':'Participante agregado'});
 if(p&&d){
  const used=t.expenses.some(x=>allocate(x.minor,x.split).some(a=>a.id===p.id));
  if(!used){const del=document.createElement('button');del.type='button';del.className='tr-danger';del.textContent='Eliminar';d.querySelector('.tr-dialog-actions').prepend(del);del.onclick=()=>{d.close();ctx.dialog=null;confirmDelete(ctx,'¿Eliminar participante?','Se eliminará '+p.name+' de este viaje.',doc=>{const trip=doc.trips.find(y=>y.id===t.id);if(trip.expenses.some(x=>allocate(x.minor,x.split).some(a=>a.id===p.id)))throw Error('Este participante tiene gastos asociados.');trip.participants=trip.participants.filter(y=>y.id!==p.id)})}}
 }
}
function personPanel(t){
 const list=totalsByPerson(t);
 return '<section class="tr-panel tr-people"><div class="tr-section-head"><h2>Total por persona</h2><button type="button" class="tr-button" data-action="add-person">'+icon('plus')+' Participante</button></div><div class="tr-person-grid">'+list.map(p=>'<article class="tr-person-card"><div class="tr-person-head">'+avatar(p)+'<div class="tr-person-name"><strong>'+esc(p.name)+'</strong><small>'+p.count+' '+(p.count===1?'gasto':'gastos')+'</small></div>'+(p.id!==SELF?'<button class="tr-icon-button" type="button" data-person="'+esc(p.id)+'" aria-label="Editar '+esc(p.name)+'">'+icon('edit')+'</button>':'')+'</div><div class="tr-person-totals"><div><small>CLP</small><strong>'+amount(p.CLP,'CLP')+'</strong></div><div><small>USD</small><strong>'+amount(p.USD,'USD')+'</strong></div></div></article>').join('')+'</div>'+(list.length===1?'<p class="tr-people-hint">Agrega acompañantes para distribuir los gastos del viaje.</p>':'')+'<button class="tr-primary tr-add tr-person-add-expense" type="button" data-action="add">'+icon('plus')+' Registrar gasto</button></section>';
}
function splitLabel(t,x){
 if(!x.split||x.split.mode==='personal'){
  const who=people(t).find(p=>p.id===(x.split?.person||SELF));
  return who&&who.id!==SELF?'<small class="tr-sharing-label">'+esc(who.name)+'</small>':'';
 }
 const my=allocate(x.minor,x.split).find(a=>a.id===SELF);
 return '<small class="tr-sharing-label">Compartido · '+x.split.entries.length+' personas'+(my?' · Mi parte: '+amount(my.minor,x.currency):'')+'</small>';
}

const validateTrip=t=>t&&typeof t.id==='string'&&typeof t.name==='string'&&codes.includes(t.country)&&validDate(t.start)&&validDate(t.end)&&t.start<=t.end&&typeof t.created==='string'&&validParticipants(t)&&Array.isArray(t.expenses)&&t.expenses.every(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&validDate(x.date)&&['CLP','USD'].includes(x.currency)&&Number.isSafeInteger(x.minor)&&x.minor>0&&x.minor<=999999999999&&validSplit(t,x.split));
function repository(client,userId){
 const key=q=>q.eq('user_id',userId).eq('category','system').eq('metric','travel-v1');
 return {
  async read(){const {data,error}=await key(client.from('settings').select('value,updated_at')).maybeSingle();if(error)throw error;if(data&&(!data.value||data.value.schema!==1||!Array.isArray(data.value.trips)||!data.value.trips.every(validateTrip)))throw Error('Formato desconocido. No se sobrescribirán los datos.');return {doc:data?data.value:emptyDoc(),version:data?.updated_at??null}},
  async write(doc,version){const stamp=new Date(Math.max(Date.now(),version?Date.parse(version)+1:0)).toISOString();const row={user_id:userId,category:'system',metric:'travel-v1',value:doc,updated_at:stamp};const table=client.from('settings');const query=version?key(table.update({value:doc,updated_at:stamp})).eq('updated_at',version).select('updated_at'):table.insert(row).select('updated_at');const {data,error}=await query;if(error&&error.code!=='23505')throw error;if(error||!data?.length)throw Error('Otra sesión guardó cambios. Cierra este formulario, actualiza Viajes y vuelve a intentarlo.');return data[0].updated_at}
 }
}
const icons={plus:'<path d="M12 5v14M5 12h14"/>',chevron:'<path d="m6 9 6 6 6-6"/>',edit:'<path d="m15 5 4 4M4 20l4-.8L20 7a2.8 2.8 0 0 0-4-4L4 15z"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7M10 11v5m4-5v5"/>',bag:'<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 11v6m6-6v6"/>',receipt:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6m-6 4h6"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',check:'<path d="m5 12 4 4L19 6"/>'};
const icon=name=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[name]+'</svg>';
const flag=code=>'<span class="tr-flag" aria-label="'+esc(countryNames.of(code))+'"><span aria-hidden="true">'+esc(code)+'</span><img alt="" referrerpolicy="no-referrer" src="https://flagcdn.com/w160/'+code.toLowerCase()+'.png"></span>';
const bindFlags=host=>host.querySelectorAll('.tr-flag img').forEach(img=>{img.onerror=()=>img.remove();if(img.complete&&!img.naturalWidth)img.remove()});
const badge=t=>'<span class="tr-badge '+(status(t)==='En curso'?'active':'')+'">'+(status(t)==='En curso'?'<i></i>':'')+status(t)+'</span>';
let current=null,working=false;
const alive=ctx=>current===ctx&&ctx.isCurrent()&&ctx.container.isConnected;
function mount(config){
 if(current?.dialog?.open&&!working)current.dialog.close();
 const container=document.createElement('div');container.className='tr-page';config.host.replaceChildren(container);
 if(working){container.innerHTML='<div class="tr-empty" role="status">Guardado en curso. Vuelve a abrir Viajes al terminar.</div>';return}
 const ctx={...config,container,repo:config.repo||repository(config.client,config.userId),selected:null,day:null,view:'expenses',currency:'CLP',doc:null,version:null};current=ctx;
 container.innerHTML='<div class="tr-empty" role="status">Cargando viajes…</div>';
 (async()=>{try{Object.assign(ctx,await ctx.repo.read());if(alive(ctx)){ctx.selected=choose(ctx.doc.trips)?.id;draw(ctx)}}catch(e){if(alive(ctx)){container.innerHTML='<div class="tr-empty">No se pudieron cargar los viajes. <button type="button" class="tr-button">Reintentar</button></div>';container.querySelector('button').onclick=()=>mount(config)}}})();
}
async function mutate(ctx,change){
 if(working||!alive(ctx))throw Error('Abre Viajes y vuelve a intentarlo.');
 working=true;const next=JSON.parse(JSON.stringify(ctx.doc));
 try{change(next);ctx.version=await ctx.repo.write(next,ctx.version);ctx.doc=next}
 finally{working=false}
}
function after(ctx,message){if(alive(ctx))draw(ctx);ctx.toast?.(message)}
function dialog(ctx,title,body,onSubmit,options={}){
 if(!alive(ctx)||ctx.dialog?.open)return;
 const d=document.createElement('dialog');d.className='pf-move-dialog tr-dialog';
 d.innerHTML='<form><div class="tr-dialog-head"><h2>'+esc(title)+'</h2><button type="button" class="tr-icon-button" data-close aria-label="Cerrar">'+icon('close')+'</button></div>'+body+'<p class="tr-error" role="alert"></p><div class="tr-dialog-actions">'+(options.extra||'')+'<span></span><button class="tr-button" type="button" data-cancel>Cancelar</button><button class="tr-primary" type="submit">'+esc(options.submitLabel||'Guardar')+'</button></div></form>';
 const f=d.querySelector('form'),error=d.querySelector('.tr-error');ctx.dialog=d;
 const close=()=>{if(!working)d.close()};
 d.querySelector('[data-close]').onclick=close;d.querySelector('[data-cancel]').onclick=close;d.oncancel=e=>{if(working)e.preventDefault()};d.onclose=()=>{d.remove();if(ctx.dialog===d)ctx.dialog=null};
 f.onsubmit=async e=>{
  e.preventDefault();if(working||!f.reportValidity())return;
  const data=new FormData(f);error.textContent='';const buttons=[...f.querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
  try{await onSubmit(data,f);d.close();after(ctx,options.message||'Cambios guardados')}
  catch(err){error.textContent=err.message||'No se pudo guardar.'}
  finally{buttons.forEach(b=>b.disabled=false)}
 };
 document.body.append(d);d.showModal();return d
}
function confirmDelete(ctx,title,description,change){
 dialog(ctx,title,'<p class="tr-confirm-copy">'+esc(description)+'</p>',()=>mutate(ctx,change),{submitLabel:'Eliminar',message:'Registro eliminado'})
}
function tripDialog(ctx,t){
 const code=t?.country||'CL';
 const d=dialog(ctx,t?'Editar viaje':'Nuevo viaje','<label>Nombre del viaje<input name="name" required maxlength="100" placeholder="Ej. Puerto Varas 2027" value="'+esc(t?.name||'')+'"></label><div class="tr-country-field"><label>País<input type="search" data-country-search placeholder="Buscar país" autocomplete="off"></label><div class="tr-country-choice"><span data-flag>'+flag(code)+'</span><select name="country" required aria-label="País"></select></div></div><div class="tr-fields"><label>Fecha de inicio<input type="date" name="start" required value="'+esc(t?.start||today())+'"></label><label>Fecha de término<input type="date" name="end" required value="'+esc(t?.end||today())+'"></label></div>',async data=>{
  const name=String(data.get('name')).trim(),country=String(data.get('country')),start=String(data.get('start')),end=String(data.get('end'));
  if(!name||!codes.includes(country)||!validDate(start)||!validDate(end)||start>end)throw Error('Revisa el nombre, país y fechas del viaje.');
  const newId=t?.id||crypto.randomUUID();
  await mutate(ctx,doc=>{if(t)Object.assign(doc.trips.find(x=>x.id===t.id),{name,country,start,end});else doc.trips.push({id:newId,name,country,start,end,created:new Date().toISOString(),expenses:[]})});
  ctx.selected=newId;ctx.day=null;if(!t)ctx.view='expenses'
 },{submitLabel:t?'Guardar':'Crear viaje',message:t?'Viaje actualizado':'Viaje creado'});
 if(!d)return;
 const select=d.querySelector('select'),search=d.querySelector('[data-country-search]'),preview=d.querySelector('[data-flag]');
 const updateFlag=()=>{preview.innerHTML=select.value?flag(select.value):'';bindFlags(preview)};
 const fill=(filter,selected)=>{
  const q=normalize(filter),items=countries.filter(c=>normalize(c.name).includes(q)||c.code.toLowerCase()===q);
  select.innerHTML=items.length?items.map(c=>'<option value="'+c.code+'">'+esc(c.name)+'</option>').join(''):'<option value="">No se encontraron países</option>';
  if(items.some(c=>c.code===selected))select.value=selected;
  updateFlag()
 };
 fill('',code);search.oninput=()=>fill(search.value,select.value);select.onchange=updateFlag;
 const start=d.querySelector('[name=start]'),end=d.querySelector('[name=end]');start.onchange=()=>{end.min=start.value;if(end.value<start.value)end.value=start.value};end.min=start.value;
}
function expenseDialog(ctx,t,x){
 const curr=x?.currency||'CLP',value=x?(curr==='CLP'?String(x.minor):(x.minor/100).toFixed(2)):'';
 const members=people(t),allowed=memberIds(t),existing=x?.split,shared=existing&&existing.mode!=='personal';
 const chosen=new Map((shared?existing.entries:members.map(p=>({id:p.id,weight:1}))).map(p=>[p.id,p.weight]));
 const opts=members.map(p=>'<option value="'+esc(p.id)+'" '+((existing?.person||SELF)===p.id?'selected':'')+'>'+esc(p.name)+'</option>').join('');
 const sharing=members.length>1?'<fieldset class="tr-currency tr-scope"><legend>Tipo de gasto</legend><label><input type="radio" name="scope" value="personal" '+(!shared?'checked':'')+'><span>Personal</span></label><label><input type="radio" name="scope" value="shared" '+(shared?'checked':'')+'><span>Compartido</span></label></fieldset><div data-personal><label>Asignar a<select name="person">'+opts+'</select></label></div><div data-shared><label>Dividir por<select name="splitMode">'+modes.map(m=>'<option value="'+m+'" '+((shared?existing.mode:'equal')===m?'selected':'')+'>'+modeLabels[m]+'</option>').join('')+'</select></label><div class="tr-split-list">'+members.map(p=>'<div class="tr-split-row" data-member-row="'+esc(p.id)+'"><label class="tr-member-check"><input type="checkbox" data-member value="'+esc(p.id)+'" '+(chosen.has(p.id)?'checked':'')+'>'+avatar(p)+'<span>'+esc(p.name)+'</span></label><div class="tr-weight"><input type="text" inputmode="decimal" data-weight aria-label="División de '+esc(p.name)+'" maxlength="15"><small data-unit></small></div><strong data-share-preview class="private-amount"></strong></div>').join('')+'</div><p class="tr-split-summary" data-split-summary role="status"></p></div>':'';
 const d=dialog(ctx,x?'Editar gasto':'Registrar gasto','<label>Fecha<input type="date" name="date" required value="'+esc(x?.date||today())+'"></label><label>Nombre del gasto<input name="name" required maxlength="150" placeholder="Ej. Almuerzo" value="'+esc(x?.name||'')+'"></label><fieldset class="tr-currency"><legend>Moneda</legend><label><input type="radio" name="currency" value="CLP" '+(curr==='CLP'?'checked':'')+'><span>CLP <small>Pesos</small></span></label><label><input type="radio" name="currency" value="USD" '+(curr==='USD'?'checked':'')+'><span>USD <small>Dólares</small></span></label></fieldset><label>Valor<div class="tr-amount-input"><span data-prefix>'+(curr==='CLP'?'$':'US$')+'</span><input type="text" name="amount" data-private-amount inputmode="'+(curr==='CLP'?'numeric':'decimal')+'" required placeholder="0" value="'+esc(value)+'" maxlength="15"></div></label>'+sharing,async (data,f)=>{
  const date=String(data.get('date')),name=String(data.get('name')).trim(),currency=String(data.get('currency')),minor=parseAmount(data.get('amount'),currency);
  if(!validDate(date)||!name)throw Error('Revisa la fecha y el nombre.');
  const split=data.get('scope')==='shared'?readSplit(f,minor,currency):buildSplit('personal',[{id:String(data.get('person')||SELF)}],minor,currency,allowed);
  await mutate(ctx,doc=>{const expenses=doc.trips.find(y=>y.id===t.id).expenses;if(x)Object.assign(expenses.find(y=>y.id===x.id),{date,name,currency,minor,split});else expenses.push({id:crypto.randomUUID(),date,name,currency,minor,split})});ctx.day=null
 },{message:x?'Gasto actualizado':'Gasto registrado'});
 if(!d)return;
 const f=d.querySelector('form'),input=f.elements.amount;
 const scope=()=>f.querySelector('[name=scope]:checked')?.value||'personal';
 const rows=[...f.querySelectorAll('[data-member-row]')];
 const entries=()=>rows.filter(r=>r.querySelector('[data-member]').checked).map(r=>({id:r.dataset.memberRow,value:r.querySelector('[data-weight]').value.trim()}));
 function readSplit(f,minor,currency){return buildSplit(f.elements.splitMode.value,entries(),minor,currency,allowed)}
 const mode=()=>f.elements.splitMode?.value||'equal';
 function fillWeights(saved=false){
  const m=mode(),currency=f.elements.currency.value,checked=rows.filter(r=>r.querySelector('[data-member]').checked);
  let minor=0;try{minor=parseAmount(input.value,currency)}catch{}
  const initial=checked.length?allocate(minor,{mode:'equal',entries:checked.map(r=>({id:r.dataset.memberRow,weight:1}))}):[];
  const percentages=checked.length?allocate(10000,{mode:'equal',entries:checked.map(r=>({id:r.dataset.memberRow,weight:1}))}):[];
  const savedAmounts=saved&&shared?allocate(minor,existing):[];
  for(const r of rows){
   const id=r.dataset.memberRow,weight=chosen.get(id),w=r.querySelector('[data-weight]'),idx=checked.indexOf(r);
   const v=m==='quantity'?(saved&&weight?weight:1):m==='percent'?(saved&&weight?weight/100:(percentages[idx]?.minor||0)/100):m==='amount'?((saved?(savedAmounts.find(a=>a.id===id)?.minor||0):(initial[idx]?.minor||0))/(currency==='USD'?100:1)):1;
   w.value=String(v);
  }
 }
 function renderSplit(){
  if(!members.slice(1).length)return;
  const isShared=scope()==='shared',m=mode(),currency=f.elements.currency.value;
  f.querySelector('[data-personal]').hidden=isShared;f.querySelector('[data-shared]').hidden=!isShared;
  for(const r of rows){const checked=r.querySelector('[data-member]').checked,w=r.querySelector('[data-weight]');r.querySelector('.tr-weight').hidden=m==='equal';w.disabled=!checked||m==='equal';w.inputMode=m==='quantity'?'numeric':'decimal';r.querySelector('[data-unit]').textContent=m==='percent'?'%':m==='quantity'?'un.':currency;r.querySelector('[data-share-preview]').textContent='—'}
  if(!isShared)return;
  const info=f.querySelector('[data-split-summary]');
  try{const minor=parseAmount(input.value,currency),split=readSplit(f,minor,currency),splitAmounts=allocate(minor,split);for(const r of rows){const a=splitAmounts.find(a=>a.id===r.dataset.memberRow);if(a)r.querySelector('[data-share-preview]').textContent=fmt(a.minor,currency)}info.innerHTML='<span>Distribución completa</span><strong class="private-amount">'+fmt(minor,currency)+'</strong>';info.classList.remove('invalid')}
  catch(e){info.textContent=input.value?e.message:'Ingresa el valor del gasto.';info.classList.add('invalid')}
 }
 if(members.length>1){
  fillWeights(!!shared);renderSplit();
  f.querySelectorAll('[name=scope]').forEach(r=>r.onchange=renderSplit);
  f.elements.splitMode.onchange=()=>{fillWeights();renderSplit()};
  rows.forEach(r=>{r.querySelector('[data-member]').onchange=()=>{if(mode()==='percent'||mode()==='amount')fillWeights();renderSplit()};r.querySelector('[data-weight]').oninput=renderSplit});
  input.addEventListener('input',renderSplit);
 }
 for(const r of f.querySelectorAll('[name=currency]'))r.onchange=()=>{input.inputMode=r.value==='CLP'?'numeric':'decimal';d.querySelector('[data-prefix]').textContent=r.value==='CLP'?'$':'US$';if(mode()==='amount')fillWeights();renderSplit()};
}
function picker(ctx){
 if(!alive(ctx)||ctx.dialog?.open)return;
 const d=document.createElement('dialog');d.className='pf-move-dialog tr-dialog tr-picker';ctx.dialog=d;
 d.innerHTML='<div class="tr-dialog-head"><h2>Mis viajes</h2><button class="tr-icon-button" data-close type="button" aria-label="Cerrar">'+icon('close')+'</button></div><div class="tr-trip-list">'+sortTrips(ctx.doc.trips).map(t=>'<button class="tr-trip-option" type="button" data-id="'+esc(t.id)+'">'+flag(t.country)+'<span class="tr-trip-copy"><strong>'+esc(t.name)+'</strong><small>'+dateText(t.start)+' – '+dateText(t.end)+'</small>'+badge(t)+'</span>'+(t.id===ctx.selected?'<span class="tr-selected">'+icon('check')+'</span>':'')+'</button>').join('')+'</div>';
 d.querySelector('[data-close]').onclick=()=>d.close();d.onclose=()=>{d.remove();if(ctx.dialog===d)ctx.dialog=null};
 for(const b of d.querySelectorAll('[data-id]'))b.onclick=()=>{ctx.selected=b.dataset.id;ctx.day=null;ctx.view='expenses';d.close();draw(ctx)};
 document.body.append(d);bindFlags(d);d.showModal()
}
function series(t){
 const ds=new Set(t.expenses.map(x=>x.date));
 if(days(t.start,t.end)<=366){for(let dt=new Date(t.start+'T12:00:00Z');dt.toISOString().slice(0,10)<=t.end;dt.setUTCDate(dt.getUTCDate()+1))ds.add(dt.toISOString().slice(0,10))}
 const totals=new Map([...ds].sort().map(d=>[d,{CLP:0,USD:0}]));for(const x of t.expenses)totals.get(x.date)[x.currency]+=x.minor;
 return [...totals]
}
function draw(ctx){
 if(!alive(ctx))return;
 const h=ctx.container,t=ctx.doc.trips.find(x=>x.id===ctx.selected)||choose(ctx.doc.trips);
 ctx.selected=t?.id||null;
 const header='<header class="tr-heading"><h1>Viajes</h1><button class="tr-button tr-new" type="button" data-action="new">'+icon('plus')+' Nuevo viaje</button></header>';
 if(!t){h.innerHTML=header+'<section class="tr-panel tr-empty tr-empty-first"><span class="tr-empty-icon">'+icon('bag')+'</span><h2>Tu próximo viaje empieza aquí</h2><p>Crea un viaje para registrar tus gastos en pesos y dólares.</p><button class="tr-primary" type="button" data-action="new">'+icon('plus')+' Crear viaje</button></section>';h.querySelectorAll('[data-action=new]').forEach(b=>b.onclick=()=>tripDialog(ctx));return}
 const total=sums(t.expenses),duration=days(t.start,t.end),st=status(t);
 const dateInfo=dateText(t.start)+' – '+dateText(t.end)+(st==='En curso'?' · Día '+days(t.start,today())+' de '+duration:' · '+duration+' '+(duration===1?'día':'días'));
 const values=series(t),max=Math.max(1,...values.map(([,v])=>v[ctx.currency]));
 const chart=t.expenses.length?'<section class="tr-panel tr-chart-panel"><div class="tr-section-head"><h2>Gastos por día</h2><div class="tr-switch" role="group" aria-label="Moneda del gráfico">'+['CLP','USD'].map(c=>'<button type="button" data-currency="'+c+'" aria-pressed="'+(c===ctx.currency)+'">'+c+'</button>').join('')+'</div></div><div class="tr-chart"><div class="tr-bars" style="--count:'+values.length+'">'+values.map(([d,v])=>'<button type="button" class="tr-bar '+(ctx.day===d?'selected':'')+'" data-day="'+d+'" aria-pressed="'+(ctx.day===d)+'" aria-label="'+esc(dateText(d))+'" title="'+esc(dateText(d))+'"><span class="tr-bar-value">'+amount(v[ctx.currency],ctx.currency)+'</span><span class="tr-bar-track"><span style="--height:'+Math.max(3,v[ctx.currency]/max*100)+'%" class="'+(v[ctx.currency]?'':'zero')+'"></span></span><small>'+esc(dateText(d,{day:'numeric',month:'short'}))+'</small></button>').join('')+'</div></div></section>':'';
 const grouped=new Map();for(const x of [...t.expenses].reverse().sort((a,b)=>b.date.localeCompare(a.date))){if(ctx.day&&x.date!==ctx.day)continue;if(!grouped.has(x.date))grouped.set(x.date,[]);grouped.get(x.date).push(x)}
 const groupHTML=[...grouped].map(([d,xs])=>{const sum=sums(xs);return '<section class="tr-day"><div class="tr-day-head"><h3>'+esc(cap(dateText(d,{weekday:'long',day:'numeric',month:'long'})))+'</h3><div>'+['CLP','USD'].filter(c=>sum[c]>0).map(c=>amount(sum[c],c)).join(' · ')+'</div></div>'+xs.map(x=>'<button class="tr-expense" type="button" data-expense="'+esc(x.id)+'" aria-label="Editar '+esc(x.name)+'"><span class="tr-receipt">'+icon('receipt')+'</span><span class="tr-expense-name"><strong>'+esc(x.name)+'</strong>'+splitLabel(t,x)+'</span><span class="tr-expense-value">'+amount(x.minor,x.currency)+'<small>'+x.currency+'</small></span><span class="tr-row-edit">'+icon('edit')+'</span></button>').join('')+'</section>'}).join('');
 const tabSwitch='<div class="tr-view-switch" role="group" aria-label="Vista del viaje"><button type="button" data-view="expenses" aria-pressed="'+(ctx.view!=='people')+'">'+icon('receipt')+' Gastos</button><button type="button" data-view="people" aria-pressed="'+(ctx.view==='people')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a6 6 0 0 1 12 0v2M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 4v2"/></svg> Por persona</button></div>';
 h.innerHTML=header+'<section class="tr-panel tr-overview"><div class="tr-trip-head"><button class="tr-trip-select" type="button" data-action="picker" aria-label="Seleccionar viaje">'+flag(t.country)+'<span class="tr-trip-copy"><strong>'+esc(t.name)+'</strong><small>'+esc(dateInfo)+'</small></span><span class="tr-chevron">'+icon('chevron')+'</span></button>'+badge(t)+'<button class="tr-icon-button" type="button" data-action="edit-trip" aria-label="Editar viaje">'+icon('edit')+'</button></div><div class="tr-totals"><div><small>Total CLP</small><strong>'+amount(total.CLP,'CLP')+'</strong></div><div><small>Total USD</small><strong>'+amount(total.USD,'USD')+'</strong></div></div><div class="tr-overview-foot"><span>'+t.expenses.length+' '+(t.expenses.length===1?'movimiento':'movimientos')+'</span><button type="button" class="tr-link" data-action="delete-trip">'+icon('trash')+' Eliminar viaje</button></div></section>'+tabSwitch+(ctx.view==='people'?personPanel(t):chart+'<section class="tr-panel tr-movements"><div class="tr-section-head"><h2>Gastos del viaje</h2><button class="tr-primary tr-add" type="button" data-action="add">'+icon('plus')+' Registrar gasto</button></div>'+(ctx.day?'<button class="tr-filter tr-button" type="button" data-action="clear">'+esc(dateText(ctx.day))+' '+icon('close')+'</button>':'')+(groupHTML||'<div class="tr-empty"><span class="tr-empty-icon">'+icon('receipt')+'</span><h3>'+(ctx.day?'Sin gastos en esta fecha':'Aún no hay gastos')+'</h3><p>'+(ctx.day?'Selecciona otro día o quita el filtro.':'Registra tu primer gasto para empezar.')+'</p></div>')+'</section>')+'<div class="tr-mobile-add"><button class="tr-primary" type="button" data-action="add">'+icon('plus')+' Registrar gasto</button></div>';
 bindFlags(h);
 const actions={new:()=>tripDialog(ctx),picker:()=>picker(ctx),'edit-trip':()=>tripDialog(ctx,t),'delete-trip':()=>confirmDelete(ctx,'¿Eliminar viaje?','Se eliminará '+t.name+' y sus '+t.expenses.length+' movimientos.',doc=>{doc.trips=doc.trips.filter(x=>x.id!==t.id);ctx.selected=null;ctx.day=null}),add:()=>expenseDialog(ctx,t),'add-person':()=>personDialog(ctx,t),clear:()=>{ctx.day=null;draw(ctx)}};
 h.querySelectorAll('[data-action]').forEach(b=>b.onclick=actions[b.dataset.action]);
 h.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{ctx.view=b.dataset.view;draw(ctx)});
 h.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{const p=people(t).find(y=>y.id===b.dataset.person);if(p&&p.id!==SELF)personDialog(ctx,t,p)});
 h.querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>{ctx.day=ctx.day===b.dataset.day?null:b.dataset.day;draw(ctx);h.querySelector('.tr-movements').scrollIntoView({block:'nearest',behavior:'smooth'})});
 h.querySelectorAll('[data-currency]').forEach(b=>b.onclick=()=>{ctx.currency=b.dataset.currency;draw(ctx)});
 h.querySelectorAll('[data-expense]').forEach(b=>b.onclick=()=>{const x=t.expenses.find(x=>x.id===b.dataset.expense);expenseDialog(ctx,t,x);const d=ctx.dialog;if(!d)return;const del=document.createElement('button');del.type='button';del.className='tr-danger';del.textContent='Eliminar';d.querySelector('.tr-dialog-actions').prepend(del);del.onclick=()=>{d.close();ctx.dialog=null;confirmDelete(ctx,'¿Eliminar gasto?','Se eliminará '+x.name+' del viaje.',doc=>{const trip=doc.trips.find(y=>y.id===t.id);trip.expenses=trip.expenses.filter(y=>y.id!==x.id)})}})
}
root.PFTravel={mount,busy:()=>working,close:()=>{if(!working&&current?.dialog?.open)current.dialog.close()}};
if(typeof module!=='undefined'&&module.exports)module.exports={choose,status,days,parseAmount,sums,series,validDate,repository,allocate,buildSplit,totalsByPerson,validSplit,validateTrip};
})(typeof window==='undefined'?globalThis:window);

