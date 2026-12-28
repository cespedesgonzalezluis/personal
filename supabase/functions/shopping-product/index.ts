const ORIGIN='https://cespedesgonzalezluis.github.io';
const HEADERS={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-retry-count, traceparent, tracestate, baggage','Vary':'Origin','Content-Type':'application/json','Cache-Control':'no-store'};
const send=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:HEADERS});
// One shared parser. The allowlist defines trusted outbound hosts, not store-specific parsers.
const HOSTS={
 'www.ikea.com':['IKEA','Hogar'],'ikea.com':['IKEA','Hogar'],
 'www.falabella.com':['Falabella',''],'falabella.com':['Falabella',''],
 'www.paris.cl':['Paris',''],'paris.cl':['Paris',''],
 'simple.ripley.cl':['Ripley',''],'www.ripley.cl':['Ripley',''],'ripley.cl':['Ripley',''],
 'www.jumbo.cl':['Jumbo','Supermercado'],'jumbo.cl':['Jumbo','Supermercado'],
 'www.lider.cl':['Lider','Supermercado'],'lider.cl':['Lider','Supermercado'],
 'www.sodimac.cl':['Sodimac','Hogar'],'sodimac.cl':['Sodimac','Hogar'],
 'www.easy.cl':['Easy','Hogar'],'easy.cl':['Easy','Hogar'],
 'www.mercadolibre.cl':['Mercado Libre',''],'mercadolibre.cl':['Mercado Libre',''],'articulo.mercadolibre.cl':['Mercado Libre',''],
 'www.pcfactory.cl':['PC Factory','Tecnología'],'pcfactory.cl':['PC Factory','Tecnología'],
 'www.casaideas.cl':['Casaideas','Hogar'],'casaideas.cl':['Casaideas','Hogar'],
 'www.decathlon.cl':['Decathlon','Personal'],'decathlon.cl':['Decathlon','Personal'],
 'www.tottus.cl':['Tottus','Supermercado'],'tottus.cl':['Tottus','Supermercado'],
 'www.unimarc.cl':['Unimarc','Supermercado'],'unimarc.cl':['Unimarc','Supermercado'],
 'www.santaisabel.cl':['Santa Isabel','Supermercado'],'santaisabel.cl':['Santa Isabel','Supermercado'],
 'www.maconline.com':['MacOnline','Tecnología'],'maconline.com':['MacOnline','Tecnología'],
 'mistorechile.cl':['Mi Store','Tecnología'],'www.mistorechile.cl':['Mi Store','Tecnología']
};
const IMAGE_HOSTS=new Set([...Object.keys(HOSTS),'www.ikea.cl','images.ikea.com','media.falabella.com','images.falabella.com','falabella.scene7.com','paris.scene7.com','images.ripley.com','ripleycl.imgix.net','http2.mlstatic.com']);
const merchant=u=>Object.hasOwn(HOSTS,u.hostname)?HOSTS[u.hostname]:null;
function productURL(raw){
 try{if(typeof raw!=='string'||raw.length>2048)return null;const u=new URL(raw);
 if(u.protocol!=='https:'||u.port||u.username||u.password||!merchant(u)||u.pathname==='/'||/[\u0000-\u001f\\]/.test(u.pathname))return null;
 if(merchant(u)[0]==='IKEA'&&!/^\/cl\/es\/p\/[a-z0-9-]+-\d{8}\/?$/i.test(u.pathname))return null;
 const decoded=decodeURIComponent(u.pathname);if(/(?:^|\/)(?:login|logout|account|checkout|cart|carro|mi-cuenta|auth|oauth|redirect)(?:\/|$)/i.test(decoded))return null;
 // Remove query and fragment: never forward tracking IDs or account parameters.
 u.search='';u.hash='';return u;
 }catch{return null}
}
function clean(v){return typeof v==='string'?v.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[\da-f]+);/gi,e=>{const x=e.slice(1,-1).toLowerCase();if(x.startsWith('#')){const n=x[1]==='x'?parseInt(x.slice(2),16):Number(x.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}return ({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[x]||e}).replace(/\s+/g,' ').trim():''}
function imageURL(raw,base){try{const v=typeof raw==='string'?raw:raw?.url||raw?.contentUrl;if(!v)return '';const u=new URL(v,base);return u.protocol==='https:'&&IMAGE_HOSTS.has(u.hostname)&&!u.port&&!u.username&&!u.password?u.href:''}catch{return ''}}
const asArray=x=>Array.isArray(x)?x:x==null?[]:[x];
const typeIs=(x,t)=>asArray(x?.['@type']).some(v=>typeof v==='string'&&(v===t||v.endsWith('/'+t)));
function clp(raw,currency){
 if(String(currency).toUpperCase()!=='CLP'||raw==null||String(raw).trim()==='')return null;
 let s=String(raw).trim().replace(/[\s$]/g,'');
 if(/^\d{1,3}(?:\.\d{3})+(?:,00)?$/.test(s))s=s.replace(/\./g,'').replace(/,00$/,'');
 else if(/^\d+,00$/.test(s))s=s.replace(/,00$/,'');
 else if(!/^\d+(?:\.0{1,2})?$/.test(s))return null;
 const n=Number(s);return Number.isSafeInteger(n)&&n>=0&&n<=999999999999?n:null;
}
const norm=s=>clean(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function categoryFor(name,category,fallback){
 if(fallback)return fallback;const s=norm(name+' '+category);
 if(/\b(macetero|mueble|decoracion|cocina|sofa|alfombra|lampara|estante|mesa|silla|hogar|cama|jardin)\b/.test(s))return 'Hogar';
 if(/\b(tv|televisor|smartphone|celular|notebook|laptop|monitor|audifonos|computador|tecnologia|ipad|iphone|tablet|mouse|teclado|videojuego)\b/.test(s))return 'Tecnología';
 if(/\b(supermercado|alimento|leche|fruta|pasta|arroz|verdura|huevos|pollo|atun|detergente|limpieza)\b/.test(s))return 'Supermercado';
 if(/\b(maleta|equipaje|viaje|bolso de viaje)\b/.test(s))return 'Viajes';
 if(/\b(ropa|zapatilla|zapatillas|perfume|vestuario|shampoo|camiseta|zapato|zapatos|pantalon|mochila)\b/.test(s))return 'Personal';
 return '';
}
function restricted(name,category){return /\b(vino|vinos|cerveza|cervezas|vodka|whisky|whiskey|ron|pisco|tequila|licor|licores|alcohol|alcoholes|tabaco|cigarro|cigarrillo|cigarrillos|vape|vaporizador|nicotina|cannabis|marihuana|pornografia|pistola|municion|municiones|armas|explosivos|fuegos artificiales)\b/.test(norm(name+' '+category))}
function extract(html,base='https://www.ikea.com/cl/es/p/producto-12345678/'){
 const u=productURL(base);if(!u)return {name:'',price:null,image:'',store:'',category:'',sku:''};
 const [store,fallback]=merchant(u),meta=Object.create(null);
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const attrs=Object.create(null);for(const a of m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[a[1].toLowerCase()]=a[2]??a[3]??a[4];const key=(attrs.property||attrs.name||attrs.itemprop||'').toLowerCase();if(key&&attrs.content&&!meta[key])meta[key]=clean(attrs.content)}
 const products=[];
 const visit=(x,depth=0)=>{if(depth>12)return;if(Array.isArray(x)){x.forEach(v=>visit(v,depth+1));return}if(!x||typeof x!=='object')return;if(typeIs(x,'Product'))products.push(x);if(x['@graph'])visit(x['@graph'],depth+1);if(x.mainEntity)visit(x.mainEntity,depth+1);if(typeIs(x,'ProductGroup'))visit(x.hasVariant,depth+1)};
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*(?:"application\/ld\+json"|'application\/ld\+json'|application\/ld\+json)[^>]*>([\s\S]*?)<\/script\s*>/gi)){try{visit(JSON.parse(m[1].trim()))}catch{}}
 const samePage=x=>{try{const p=productURL(new URL(String(x),u).href);return p?.hostname===u.hostname&&p.pathname.replace(/\/$/,'')===u.pathname.replace(/\/$/,'')}catch{return false}};
 const matches=products.filter(p=>samePage(p.url)||samePage(p['@id'])||asArray(p.offers).some(o=>samePage(o?.url)));
 // If the page includes multiple variants and none is identifiable, use only explicitly product-level metadata rather than a random variant.
 const p=matches.length===1?matches[0]:products.length===1?products[0]:{};
 const productMeta=/^(?:og:)?product(?:[.:]|$)/i.test(meta['og:type']||'')||Boolean(meta['product:price:amount']||meta['product:retailer_item_id']||meta['og:price:amount']);
 const hasProduct=Boolean(p.name)||productMeta;
 if(!hasProduct)return {name:'',price:null,image:'',store,category:'',sku:''};
 let name=clean(p.name||meta['og:title']||'').slice(0,150);
 const suffix=new RegExp('\\s*[-|]\\s*'+store.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&')+'(?: Chile)?$','i');name=name.replace(suffix,'');
 const rawCategory=asArray(p.category).map(c=>typeof c==='string'?c:c?.name||'').join(' ')||meta['product:category']||'';
 if(restricted(name,rawCategory))return {name:'',price:null,image:'',store,category:'',sku:'',restricted:true};
 // Preserve exact amounts only when a concrete single offer or consistent offers are identified.
 const offers=asArray(p.offers).flatMap(o=>typeIs(o,'AggregateOffer')?asArray(o.offers):[o]).filter(o=>o&&typeof o==='object');
 const offerPrices=offers.map(o=>clp(o.price??o.priceSpecification?.price,o.priceCurrency??o.priceSpecification?.priceCurrency)).filter(v=>v!=null);
 const differs=new Set(offerPrices).size>1;
 const metaPrice=clp(meta['product:price:amount']??meta['og:price:amount']??meta.price,meta['product:price:currency']||meta['og:price:currency']||meta.pricecurrency);
 const price=differs?null:offerPrices.length?offerPrices[0]:metaPrice;
 const img=asArray(p.image).map(v=>imageURL(v,u.href)).find(Boolean)||imageURL(meta['og:image:secure_url']||meta['og:image'],u.href);
 return {name,price,image:img||'',store,category:categoryFor(name,rawCategory,fallback),sku:clean(String(p.sku||p.productID||meta['product:retailer_item_id']||'')).slice(0,60)};
}
async function fetchProduct(url){
 const signal=AbortSignal.timeout(14000);let u=url;
 for(let i=0;i<4;i++){
  const response=await fetch(u,{redirect:'manual',headers:{Accept:'text/html','Accept-Language':'es-CL,es;q=0.9'},signal});
  if([301,302,303,307,308].includes(response.status)){
   const location=response.headers.get('location');await response.body?.cancel().catch(()=>{});
   if(!location)throw Error('Redirección sin destino');
   const next=productURL(new URL(location,u).href);if(!next)throw Error('Redirección fuera de tiendas verificadas');u=next;continue;
  }
  return {response,url:u};
 }
 throw Error('Demasiadas redirecciones');
}
async function readLimited(response){const max=5000000;const reader=response.body?.getReader();if(!reader)throw Error('Sin contenido');let bytes=0,result='';const decoder=new TextDecoder();try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max)throw Error('Página demasiado grande');result+=decoder.decode(value,{stream:true})}return result+decoder.decode()}finally{await reader.cancel().catch(()=>{})}}
Deno.serve(async req=>{
 if(req.headers.get('origin')&&req.headers.get('origin')!==ORIGIN)return send({error:'Origen no permitido'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:HEADERS});
 if(req.method!=='POST')return send({error:'Método no permitido'},405);
 const auth=req.headers.get('authorization')||'';if(!/^Bearer [A-Za-z0-9._-]{20,}$/.test(auth))return send({error:'Inicia sesión para obtener productos'},401);
 try{
  const base=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY');if(!base||!key)return send({error:'Servicio no configurado'},503);
  const userRes=await fetch(base+'/auth/v1/user',{headers:{Authorization:auth,apikey:key},signal:AbortSignal.timeout(5000)});
  if(!userRes.ok)return send({error:'Sesión inválida'},401);
  const user=await userRes.json();if(user.email?.toLowerCase()!=='cespedesluis.gonzalez@gmail.com'||user.app_metadata?.provider!=='google')return send({error:'Cuenta no autorizada'},403);
  if(Number(req.headers.get('content-length'))>4096)return send({error:'Solicitud demasiado grande'},413);
  const body=await req.text();if(body.length>4096)return send({error:'Solicitud demasiado grande'},413);
  const input=JSON.parse(body),u=productURL(input.url);if(!u)return send({error:'Tienda aún no incluida en la captura automática. Puedes guardar el enlace y completar los datos manualmente.'},400);
  const {response,url:finalURL}=await fetchProduct(u);
  if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))return send({error:'La tienda no entregó información. Puedes completar los datos manualmente.'},422);
  const result=extract(await readLimited(response),finalURL.href);if(result.restricted)return send({error:'Este tipo de producto no admite captura automática.'},422);if(!result.name)return send({error:'No se encontró el producto. Puedes completar los datos manualmente.'},422);
  return send({...result,url:finalURL.href,checkedAt:new Date().toISOString()});
 }catch{return send({error:'No se pudo obtener el producto. Puedes completar los datos manualmente.'},422)}
});