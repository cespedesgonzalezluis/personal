(function(root){
'use strict';
const defaults=()=>({schema:1,lists:[{id:'super',name:'Supermercado',grocery:true},{id:'home',name:'Hogar'},{id:'tech',name:'Tecnología'},{id:'personal',name:'Personal'},{id:'travel',name:'Viajes'}],items:[]});
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=x=>{try{const u=new URL(x);return /^https?:$/.test(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}};
const safePhoto=x=>{try{const u=new URL(x);return u.protocol==='https:'&&["www.ikea.com","ikea.com","www.falabella.com","falabella.com","www.paris.cl","paris.cl","simple.ripley.cl","www.ripley.cl","ripley.cl","www.jumbo.cl","jumbo.cl","www.lider.cl","lider.cl","www.sodimac.cl","sodimac.cl","www.easy.cl","easy.cl","www.mercadolibre.cl","mercadolibre.cl","articulo.mercadolibre.cl","www.pcfactory.cl","pcfactory.cl","www.casaideas.cl","casaideas.cl","www.decathlon.cl","decathlon.cl","www.tottus.cl","tottus.cl","www.unimarc.cl","unimarc.cl","www.santaisabel.cl","santaisabel.cl","www.maconline.com","maconline.com","mistorechile.cl","www.mistorechile.cl","www.ikea.cl","images.ikea.com","media.falabella.com","images.falabella.com","falabella.scene7.com","paris.scene7.com","images.ripley.com","ripleycl.imgix.net","http2.mlstatic.com","www.botanicartificial.cl","botanicartificial.cl","cdn.shopify.com"].includes(u.hostname)&&!u.port&&!u.username&&!u.password?u.href:''}catch{return ''}};
const photo=x=>safePhoto(x)?'<img class="shop-photo" src="'+esc(safePhoto(x))+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'';
const money=n=>n==null?'—':'$'+Number(n).toLocaleString('es-CL');
const amount=n=>'<span class="private-amount">'+money(n)+'</span>';
const today=()=>{const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Santiago',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());return ['year','month','day'].map(t=>parts.find(p=>p.type===t).value).join('-');};
const total=x=>x.price==null?null:x.price*x.qty;
const sum=xs=>xs.reduce((s,x)=>s+(total(x)||0),0);
const dateLabel=d=>d?d.split('-').reverse().join('/'):'—';
const id=()=>crypto.randomUUID();
const opts=(values,selected)=>values.map(([v,l])=>'<option value="'+esc(v)+'" '+(v===selected?'selected':'')+'>'+esc(l)+'</option>').join('');
const numeric=(v,optional=true)=>{if(String(v).trim()===''&&optional)return null;const n=Number(v);if(!Number.isSafeInteger(n)||n<0||n>999999999999)throw Error('Revisa el monto o cantidad.');return n};
const empty=t=>'<div class="shop-empty">'+esc(t)+'</div>';
let current=null,working=false;
function repository(client,userId){
 const query=()=>client.from('settings');
 const key=q=>q.eq('user_id',userId).eq('category','system').eq('metric','shopping-v1');
 return {
  async read(){const {data,error}=await key(query().select('value,updated_at')).maybeSingle();if(error)throw error;if(data&&(!data.value||data.value.schema!==1||!Array.isArray(data.value.items)||!Array.isArray(data.value.lists)))throw Error('Formato desconocido. No se sobrescribirán los datos.');return {doc:data?data.value:defaults(),version:data?.updated_at??null}},
  async write(doc,version){
   const stamp=new Date(Math.max(Date.now(),version?Date.parse(version)+1:0)).toISOString();
   const row={user_id:userId,category:'system',metric:'shopping-v1',value:doc,updated_at:stamp};
   const q=version?key(query().update({value:doc,updated_at:stamp})).eq('updated_at',version).select('updated_at'):query().insert(row).select('updated_at');
   const {data,error}=await q;
   if(error){if(error.code==='23505')throw Error('Otra sesión guardó cambios. Actualiza y vuelve a intentarlo.');throw error}
   if(!data?.length)throw Error('Otra sesión guardó cambios. Actualiza y vuelve a intentarlo.');
   return data[0].updated_at;
  }
 };
}
function mount(config){
 if(current&&working){config.host.innerHTML='<div class="shop-empty">Guardado en curso. Vuelve a abrir Compras al terminar.</div>';return}
 const previous=current?.userId===config.userId?current:null;
 const ctx={...config,repo:config.repo||repository(config.client,config.userId),tab:previous?.tab||'Resumen',list:previous?.list||'all',search:'',doc:null,version:null};
 current=ctx;const host=config.host;
 const active=()=>current===ctx&&config.isCurrent();
 const render=()=>{if(active())draw(ctx)};
 host.innerHTML='<div class="shop-empty" role="status">Cargando compras…</div>';
 (async()=>{try{Object.assign(ctx,await ctx.repo.read());render()}catch(e){if(active()){host.innerHTML='<div class="shop-empty">No se pudieron cargar las compras. <button type="button" class="shop-btn">Reintentar</button></div>';host.querySelector('button').onclick=()=>mount(config)}}})();
}
function dialog(ctx,title,body,submit,extra){
 const d=document.createElement('dialog');d.className='pf-move-dialog shop-dialog';d.innerHTML='<form><h2>'+esc(title)+'</h2>'+body+'<p role="status" class="shop-status"></p><div class="shop-actions">'+(extra||'')+'<span class="shop-spacer"></span><button type="button" data-close>Cancelar</button><button class="shop-primary" type="submit">Guardar</button></div></form>';
 const f=d.querySelector('form'),status=d.querySelector('[role=status]');d.querySelector('[data-close]').onclick=()=>{if(!working)d.close()};d.oncancel=e=>{if(working)e.preventDefault()};d.onclose=()=>d.remove();
 f.onsubmit=async e=>{e.preventDefault();if(working||!f.reportValidity())return;try{await submit(new FormData(f),f);d.close()}catch(err){status.textContent=err.message||'No se pudo guardar.'}};
 document.body.append(d);d.showModal();return d;
}
async function mutate(ctx,change){
 if(working||current!==ctx||!ctx.isCurrent())throw Error('Abre Compras y vuelve a intentarlo.');
 working=true;const next=clone(ctx.doc);
 try{change(next);ctx.version=await ctx.repo.write(next,ctx.version);ctx.doc=next;if(ctx.isCurrent())draw(ctx);ctx.toast?.('Cambios guardados')}
 finally{working=false}
}
function listDialog(ctx,list){
 dialog(ctx,list?'Editar lista':'Nueva lista','<label>Nombre<input name="name" required maxlength="60" value="'+esc(list?.name||'')+'"></label><label class="shop-check"><input type="checkbox" name="grocery" '+(list?.grocery?'checked':'')+'> Modo supermercado</label>',async data=>{
  const name=String(data.get('name')).trim();if(!name)throw Error('Escribe un nombre.');await mutate(ctx,doc=>{if(doc.lists.some(l=>l.id!==list?.id&&l.name.toLowerCase()===name.toLowerCase()))throw Error('Ya existe una lista con ese nombre.');if(list)Object.assign(doc.lists.find(x=>x.id===list.id),{name,grocery:data.has('grocery')});else{const l={id:id(),name,grocery:data.has('grocery')};doc.lists.push(l);ctx.list=l.id;ctx.tab='Listas'}});
 });
}
function itemDialog(ctx,item){
 const x=item||{name:'',list:ctx.list==='all'?ctx.doc.lists[0]?.id:ctx.list,qty:1,unit:'',price:null,target:null,priority:'Normal',notes:'',link:'',store:'',section:''};
 if(!ctx.doc.lists.length)return listDialog(ctx);
 const d=dialog(ctx,item?'Editar producto':'Nuevo producto','<div class="shop-import"><label>Enlace del producto<input name="link" type="url" placeholder="https://…" value="'+esc(x.link)+'"></label><button type="button" class="shop-primary" data-import>Obtener datos</button><small>Pega un enlace de producto de una tienda compatible. Los campos que falten se pueden completar manualmente.</small><div class="shop-import-preview">'+photo(x.image)+'</div><p data-import-status role="status"></p><input type="hidden" name="image" value="'+esc(safePhoto(x.image))+'"><input type="hidden" name="sku" value="'+esc(x.sku||'')+'"></div><label>Producto<input name="name" required maxlength="150" value="'+esc(x.name)+'"></label><div class="shop-fields"><label>Lista<select name="list">'+opts(ctx.doc.lists.map(l=>[l.id,l.name]),x.list)+'</select></label><label>Prioridad<select name="priority">'+opts(['Alta','Normal','Baja'].map(s=>[s,s]),x.priority)+'</select></label><label>Cantidad<input type="number" name="qty" min="1" max="9999" required value="'+x.qty+'"></label><label>Unidad / formato<input name="unit" maxlength="50" placeholder="ej. bolsa, paquete" value="'+esc(x.unit)+'"></label><label>Precio unitario · CLP<input type="number" min="0" max="999999999999" data-private-amount name="price" value="'+(x.price??'')+'"></label><label>Precio objetivo · CLP<input type="number" min="0" max="999999999999" data-private-amount name="target" value="'+(x.target??'')+'"></label><label>Tienda<input name="store" maxlength="100" value="'+esc(x.store)+'"></label><label>Sección del supermercado<input name="section" maxlength="60" placeholder="Verduras, limpieza…" value="'+esc(x.section)+'"></label></div><label>Notas<textarea name="notes" maxlength="1000">'+esc(x.notes)+'</textarea></label><label class="shop-check"><input type="checkbox" name="favorite" '+(x.favorite?'checked':'')+'> Producto recurrente</label>',async data=>{
 const name=String(data.get('name')).trim(),link=String(data.get('link')).trim();if(!name||link&&!url(link))throw Error('Revisa el nombre y el enlace (http o https).');
 const fields={name,link:link?url(link):'',image:safePhoto(data.get('image')),sku:String(data.get('sku')||'').slice(0,60),list:String(data.get('list')),qty:numeric(data.get('qty'),false),price:numeric(data.get('price')),target:numeric(data.get('target')),priority:String(data.get('priority')),unit:String(data.get('unit')).trim(),store:String(data.get('store')).trim(),section:String(data.get('section')).trim(),notes:String(data.get('notes')).trim(),favorite:data.has('favorite')};
 if(fields.qty<1||fields.qty>9999||fields.price!==null&&!Number.isSafeInteger(fields.price*fields.qty))throw Error('Cantidad o total inválido.');
 await mutate(ctx,doc=>{if(item)Object.assign(doc.items.find(i=>i.id===item.id),fields);else doc.items.push({...fields,id:id(),status:'pending',offers:[],created:today()})});
 });
 const f=d.querySelector('form'),btn=d.querySelector('[data-import]'),status=d.querySelector('[data-import-status]');
 btn.onclick=async()=>{
  const input=f.elements.link.value.trim();if(!url(input)){status.textContent='Pega un enlace válido.';return}
  if(!ctx.client?.functions){status.textContent='La captura automática solo está disponible en Personal One conectado.';return}
  btn.disabled=true;status.textContent='Buscando información del producto…';
  try{
   const {data,error}=await ctx.client.functions.invoke('shopping-product',{body:{url:input}});
   if(error){let message='No se pudieron obtener los datos. Puedes completarlos manualmente.';try{const result=await error.context?.json();if(result?.error)message=result.error}catch{}throw Error(message)}
   if(!data?.name)throw Error(data?.error||'No se encontró el producto.');
   if(!d.open||f.elements.link.value.trim()!==input)return;
   for(const [key,value] of [['name',data.name],['store',data.store],['price',data.price]])if(value!==null&&value!==undefined&&(!f.elements[key].value||!item))f.elements[key].value=value;
   const image=safePhoto(data.image);f.elements.image.value=image;f.elements.sku.value=String(data.sku||'').slice(0,60);
   if(!item&&ctx.list==='all'){const list=ctx.doc.lists.find(l=>l.name.toLowerCase()===String(data.category).toLowerCase());if(list)f.elements.list.value=list.id}
   d.querySelector('.shop-import-preview').innerHTML=photo(image);
   status.textContent=data.price==null?'Producto encontrado. Confirma el precio manualmente.':'Datos obtenidos. Confirma el producto, la variante y el precio antes de guardar.';
  }catch(e){status.textContent=e.message||'No se pudo obtener el producto.'}
  finally{btn.disabled=false}
 };
}
function offerDialog(ctx,item){
 dialog(ctx,'Registrar precio','<label>Tienda<input name="store" required maxlength="100" value="'+esc(item.store)+'"></label><label>Precio unitario · CLP<input name="price" type="number" required min="0" max="999999999999" data-private-amount></label><label>Fecha<input name="date" type="date" required max="'+today()+'" value="'+today()+'"></label><label>Enlace de la oferta<input name="link" type="url" placeholder="https://…"></label>',async data=>{
 const store=String(data.get('store')).trim(),link=String(data.get('link')).trim();if(!store||link&&!url(link))throw Error('Revisa la tienda y el enlace.');
 const offer={id:id(),store,price:numeric(data.get('price'),false),date:String(data.get('date')),link:url(link)};
 await mutate(ctx,doc=>{const x=doc.items.find(x=>x.id===item.id);x.offers.push(offer)});
 });
}
function latestOffers(x){const map=new Map();for(const o of [...(x.offers||[])].reverse().sort((a,b)=>b.date.localeCompare(a.date))){const k=o.store.trim().toLowerCase();if(!map.has(k))map.set(k,o)}return [...map.values()].sort((a,b)=>a.price-b.price)}
function finishDialog(ctx,item){
 dialog(ctx,'Confirmar compra','<label>Fecha de compra<input type="date" name="date" required max="'+today()+'" value="'+today()+'"></label><label>Total pagado · CLP<input name="paid" type="number" min="0" max="999999999999" data-private-amount required value="'+(total(item)??'')+'"></label><p>Guardar en el historial no crea un gasto financiero automáticamente.</p>',async data=>{await mutate(ctx,doc=>{const x=doc.items.find(x=>x.id===item.id);x.status='bought';x.paid=numeric(data.get('paid'),false);x.bought=String(data.get('date'));x.cart=false})});
}
function copyItem(ctx,x){return mutate(ctx,doc=>{const copy={...clone(x),id:id(),created:today(),status:'pending',cart:false};delete copy.finance;delete copy.paid;delete copy.bought;doc.items.push(copy);ctx.list=x.list;ctx.tab='Listas'})}
async function transfer(ctx,item,request){
 if(working||current!==ctx||!ctx.isCurrent())throw Error('Espera a que termine el guardado.');
 if(!ctx.finance)throw Error('Integración no disponible.');
 working=true;
 try{
  let doc=clone(ctx.doc),x=doc.items.find(x=>x.id===item.id);
  if(x.finance?.done)return;
  if(!x.finance){x.finance={...request,done:false};ctx.version=await ctx.repo.write(doc,ctx.version);ctx.doc=doc;}
  await ctx.finance(x,x.finance);
  doc=clone(ctx.doc);doc.items.find(x=>x.id===item.id).finance.done=true;ctx.version=await ctx.repo.write(doc,ctx.version);ctx.doc=doc;
  ctx.toast?.('Gasto registrado');
 }finally{working=false;if(ctx.isCurrent())draw(ctx)}
}
function financeDialog(ctx,x){
 if(x.finance){return transfer(ctx,x,x.finance)}
 const types=ctx.categories?.()||['compras'];const period=x.bought.slice(0,7),minDue=ctx.minDue?.()||period;
 const d=dialog(ctx,'Registrar gasto','<label>Destino<select name="dest"><option value="monthly">Reporte Mensual</option><option value="card">Tarjeta de Crédito (registro de compra)</option></select></label><label data-monthly>Categoría<select name="category">'+opts(types.map(t=>[t,t]),types[0])+'</select></label><label data-card hidden>Mes de facturación<input name="due" type="month" min="'+esc(minDue)+'" value="'+esc(minDue)+'"></label><label data-card hidden>Cuotas registradas<input name="installments" type="number" min="1" max="60" value="1"></label><p>Se registra una sola vez en el destino elegido. No se crea un segundo gasto.</p>',async data=>{await transfer(ctx,x,{dest:String(data.get('dest')),category:String(data.get('category')),due:String(data.get('due')),installments:numeric(data.get('installments'),false)})});
 const f=d.querySelector('form');f.elements.dest.onchange=()=>{f.querySelector('[data-monthly]').hidden=f.elements.dest.value!=='monthly';for(const label of f.querySelectorAll('[data-card]'))label.hidden=f.elements.dest.value!=='card'};
}
function draw(ctx){
 const {host,doc}=ctx;if(!doc)return;
 const selected=doc.lists.find(l=>l.id===ctx.list);if(ctx.list!=='all'&&!selected)ctx.list='all';
 const pending=doc.items.filter(x=>x.status==='pending'),bought=doc.items.filter(x=>x.status==='bought');
 const find=xs=>xs.filter(x=>(ctx.list==='all'||x.list===ctx.list)&&(!ctx.search||[x.name,x.store,x.notes,x.section].join(' ').toLowerCase().includes(ctx.search.toLowerCase())));
 const shopping=ctx.tab==='Listas'&&selected?.grocery;
 const label=x=>doc.lists.find(l=>l.id===x.list)?.name||'Sin lista';
 const link=(u,t)=>url(u)?'<a href="'+esc(url(u))+'" target="_blank" rel="noopener noreferrer">'+esc(t)+'</a>':'';
 const action=(name,x,text)=>'<button type="button" class="shop-btn" data-action="'+name+'" data-id="'+esc(x.id)+'">'+esc(text)+'</button>';
 const metric=(t,v,sub)=>'<div class="shop-card shop-metric"><small>'+esc(t)+'</small><strong>'+v+'</strong><small>'+esc(sub||'')+'</small></div>';
 const toolbar='<div class="shop-toolbar"><label>Lista<select data-filter>'+opts([['all','Todas las listas'],...doc.lists.map(l=>[l.id,l.name])],ctx.list)+'</select></label><label>Buscar<input type="search" data-search placeholder="Producto o tienda" value="'+esc(ctx.search)+'"></label></div>';
 const row=x=>'<article class="shop-row '+(x.cart?'in-cart':'')+'">'+(shopping?'<input type="checkbox" data-cart data-id="'+esc(x.id)+'" aria-label="En carro: '+esc(x.name)+'" '+(x.cart?'checked':'')+'>':(photo(x.image)||'<span class="shop-glyph" aria-hidden="true">▣</span>'))+'<div class="shop-info"><strong>'+esc(x.name)+(x.favorite?' <span title="Recurrente">★</span>':'')+'</strong><small>'+esc([label(x),x.store,x.qty+' '+(x.unit||'ud.'),x.section].filter(Boolean).join(' · '))+'</small>'+ (x.notes?'<small>'+esc(x.notes)+'</small>':'')+link(x.link,'Abrir enlace')+'</div><div class="shop-row-value"><strong>'+amount(x.status==='bought'?x.paid:total(x))+'</strong><small>'+esc(x.status==='bought'?dateLabel(x.bought):x.priority==='Alta'?'Prioridad alta':x.price==null?'Sin precio':'Estimado')+'</small></div><div class="shop-row-actions">'+(x.status==='pending'?action('edit',x,'Editar')+action('finish',x,'Comprado')+action('remove',x,'Eliminar'):action('repeat',x,'Volver a comprar')+(x.finance?.done?'<span class="shop-chip">Registrado</span>':x.paid>0?action('finance',x,x.finance?'Reintentar registro':'Registrar gasto'):'')+(!x.finance?action('remove',x,'Eliminar'):'') )+'</div></article>';
 const gridRows=xs=>xs.length?xs.map(row).join(''):empty('No hay productos en esta vista.');
 const tabContent=()=>{
  if(ctx.tab==='Resumen'){
    const gro=pending.filter(x=>doc.lists.find(l=>l.id===x.list)?.grocery);
    return '<div class="shop-metrics">'+metric('Pendientes',pending.length,'Productos')+metric('Total estimado',amount(sum(pending)),pending.filter(x=>x.price==null).length+' sin precio')+metric('Supermercado',amount(sum(gro)),gro.length+' productos')+metric('Comprados',bought.length,'En historial')+'</div><div class="shop-card"><h2>Compras por lista</h2><div class="shop-list-summary">'+doc.lists.map(l=>{const a=pending.filter(x=>x.list===l.id),v=sum(a);return '<button class="shop-summary-row" type="button" data-open-list="'+esc(l.id)+'"><span>'+esc(l.name)+'<small>'+a.length+' pendientes</small></span><strong>'+amount(v)+'</strong><i style="--progress:'+Math.min(100,sum(pending)?100*v/sum(pending):0)+'%"></i></button>'}).join('')+'</div></div><div class="shop-card"><h2>Próximas compras</h2>'+toolbar+gridRows(find(pending).sort((a,b)=>Number(b.priority==='Alta')-Number(a.priority==='Alta')))+'</div>';
  }
  if(ctx.tab==='Listas'){
   const xs=find(pending),cart=xs.filter(x=>x.cart);
   const groups=shopping?[...new Set(xs.map(x=>x.section||'Otros'))].sort().map(s=>'<h3 class="shop-section">'+esc(s)+'</h3>'+gridRows(xs.filter(x=>(x.section||'Otros')===s))).join(''):gridRows(xs);
   const cards='<div class="shop-list-grid">'+doc.lists.map(l=>'<button class="shop-list-card '+(ctx.list===l.id?'selected':'')+'" data-open-list="'+esc(l.id)+'"><strong>'+esc(l.name)+'</strong><small>'+pending.filter(x=>x.list===l.id).length+' pendientes'+(l.grocery?' · Supermercado':'')+'</small></button>').join('')+'</div>';
   return cards+'<div class="shop-card"><div class="shop-heading"><h2>'+esc(selected?.name||'Todas las listas')+'</h2>'+(selected?action('listedit',selected,'Editar lista'):'')+'</div>'+toolbar+(shopping?'<div class="shop-cart">'+metric('En el carro',amount(sum(cart)),cart.length+' de '+xs.length)+metric('Pendiente',amount(sum(xs.filter(x=>!x.cart))),xs.length-cart.length+' productos')+'</div><div class="shop-progress"><i style="width:'+(xs.length?100*cart.length/xs.length:0)+'%"></i></div>':'')+(xs.length?groups:empty('Agrega productos para comenzar.'))+'</div>';
  }
  if(ctx.tab==='Seguimiento'){
   return '<div class="shop-card"><h2>Comparador de tiendas</h2>'+toolbar+(find(pending).length?find(pending).map(x=>{const latest=latestOffers(x),best=latest[0],history=[...(x.offers||[])].sort((a,b)=>b.date.localeCompare(a.date));return '<article class="shop-compare"><div class="shop-heading"><div><strong>'+esc(x.name)+'</strong><small>'+esc(label(x))+'</small></div>'+action('offer',x,'+ Registrar precio')+'</div><div class="shop-price-band"><span>Menor precio registrado <b>'+amount(best?.price??null)+'</b></span><span>Objetivo <b>'+amount(x.target)+'</b></span>'+(best&&x.target!=null&&best.price<=x.target?'<span class="shop-chip">Objetivo alcanzado</span>':'')+'</div>'+(latest.length?latest.map(o=>'<div class="shop-offer"><span>'+esc(o.store)+' <small>'+dateLabel(o.date)+'</small> '+link(o.link,'Ver oferta')+'</span><strong>'+amount(o.price)+'</strong></div>').join(''):empty('Sin precios registrados.'))+(history.length?'<details><summary>Historial de precios ('+history.length+')</summary>'+history.map(o=>'<div class="shop-offer"><span>'+dateLabel(o.date)+' · '+esc(o.store)+'</span><strong>'+amount(o.price)+'</strong></div>').join('')+'</details>':'')+'</article>'}).join(''):empty('Agrega un producto para comparar precios.'))+'</div>';
  }
  return '<div class="shop-metrics">'+metric('Compras realizadas',bought.length,'Historial')+metric('Total pagado',amount(bought.reduce((s,x)=>s+(x.paid||0),0)),'Todos los registros')+'</div><div class="shop-card"><h2>Historial de compras</h2>'+toolbar+gridRows(find(bought).sort((a,b)=>b.bought.localeCompare(a.bought)))+'</div>';
 };
 host.innerHTML='<section class="shop-page"><header class="app-page-header shop-header"><div><h1>Compras</h1><p>Organiza y planifica tus próximas compras.</p></div><div class="shop-actions"><button class="shop-btn" data-action="refresh" aria-label="Actualizar compras">↻</button><button class="shop-btn" data-action="listnew">+ Lista</button><button class="shop-primary" data-action="new">+ Producto</button></div></header><nav class="shop-tabs" aria-label="Vistas de compras">'+['Resumen','Listas','Seguimiento','Historial'].map(t=>'<button type="button" data-tab="'+t+'" aria-pressed="'+(ctx.tab===t)+'">'+t+'</button>').join('')+'</nav><p class="shop-feedback" role="status"></p>'+tabContent()+'</section>';
 host.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{ctx.tab=b.dataset.tab;ctx.list='all';ctx.search='';draw(ctx)});
 host.querySelectorAll('[data-open-list]').forEach(b=>b.onclick=()=>{ctx.list=b.dataset.openList;ctx.tab='Listas';ctx.search='';draw(ctx)});
 host.querySelector('[data-filter]')?.addEventListener('change',e=>{ctx.list=e.target.value;draw(ctx)});
 host.querySelector('[data-search]')?.addEventListener('input',e=>{ctx.search=e.target.value;const p=e.target.selectionStart;draw(ctx);const input=host.querySelector('[data-search]');input.focus();input.setSelectionRange(p,p)});
 const run=async f=>{try{await f()}catch(e){const n=host.querySelector('.shop-feedback');if(n)n.textContent=e.message||'No se pudo guardar.';ctx.toast?.('No se pudo guardar','error',e.message)}};
 host.querySelectorAll('[data-cart]').forEach(el=>el.onchange=()=>run(async()=>{try{await mutate(ctx,d=>{d.items.find(x=>x.id===el.dataset.id).cart=el.checked})}catch(e){if(ctx.isCurrent())draw(ctx);throw e}}));
 host.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>run(async()=>{
  if(working)return;const x=doc.items.find(i=>i.id===b.dataset.id),l=doc.lists.find(i=>i.id===b.dataset.id);
  switch(b.dataset.action){
   case 'refresh':mount(ctx);break;
   case 'new':itemDialog(ctx);break;
   case 'listnew':listDialog(ctx);break;
   case 'listedit':listDialog(ctx,l);break;
   case 'edit':itemDialog(ctx,x);break;
   case 'finish':finishDialog(ctx,x);break;
   case 'offer':offerDialog(ctx,x);break;
   case 'repeat':await copyItem(ctx,x);break;
   case 'finance':await financeDialog(ctx,x);break;
   case 'remove':if(confirm('¿Eliminar '+x.name+'?'))await mutate(ctx,d=>{d.items=d.items.filter(i=>i.id!==x.id)});break;
  }
 }));
}
root.PFShopping={mount,busy:()=>working,repository,defaults,latestOffers,url,total};
})(typeof window!=='undefined'?window:globalThis);
