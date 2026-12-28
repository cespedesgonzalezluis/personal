const ORIGIN='https://cespedesgonzalezluis.github.io';
const HEADERS={'Access-Control-Allow-Origin':ORIGIN,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-retry-count, traceparent, tracestate, baggage','Vary':'Origin','Content-Type':'application/json','Cache-Control':'no-store'};
const send=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:HEADERS});
function productURL(raw){try{const u=new URL(raw);if(u.protocol!=='https:'||u.hostname!=='www.ikea.com'||u.port||u.username||u.password||!/^\/cl\/es\/p\/[a-z0-9-]+-\d{8}\/?$/i.test(u.pathname))return null;return new URL(u.pathname,'https://www.ikea.com')}catch{return null}}
function clean(v){return typeof v==='string'?v.replace(/&(?:amp|quot|apos|lt|gt|nbsp|#\d+|#x[\da-f]+);/gi,e=>{const x=e.slice(1,-1).toLowerCase();if(x.startsWith('#')){const n=x[1]==='x'?parseInt(x.slice(2),16):Number(x.slice(1));return n>0&&n<=0x10ffff?String.fromCodePoint(n):''}return ({amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' '})[x]||e}).replace(/\s+/g,' ').trim():''}
function imageURL(raw){try{const u=new URL(typeof raw==='string'?raw:raw?.url||raw?.contentUrl);return u.protocol==='https:'&&['www.ikea.com','www.ikea.cl','images.ikea.com'].includes(u.hostname)&&!u.port&&!u.username&&!u.password?u.href:''}catch{return ''}}
function extract(html){
 const meta={};
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const attrs={};for(const a of m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g))attrs[a[1].toLowerCase()]=a[2]??a[3]??a[4];const key=(attrs.property||attrs.name||attrs.itemprop||'').toLowerCase();if(key&&attrs.content)meta[key]=clean(attrs.content)}
 let products=[];
 const visit=x=>{if(Array.isArray(x)){x.forEach(visit);return}if(!x||typeof x!=='object')return;const types=Array.isArray(x['@type'])?x['@type']:[x['@type']];if(types.some(t=>typeof t==='string'&&/(^|\/)Product$/.test(t)))products.push(x);if(x['@graph'])visit(x['@graph']);if(x.mainEntity)visit(x.mainEntity)};
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)){try{visit(JSON.parse(m[1]))}catch{}}
 const p=products[0]||{},offer=Array.isArray(p.offers)?p.offers.find(o=>o?.priceCurrency==='CLP')||{}:p.offers||{};
 const curr=offer.priceCurrency||meta['product:price:currency']||meta['og:price:currency']||meta.pricecurrency;
 const raw=offer.price??meta['product:price:amount']??meta['og:price:amount']??meta.price;
 let price=null;if(String(curr).toUpperCase()==='CLP'&&raw!==undefined&&raw!==null&&String(raw).trim()!==''){const n=Number(String(raw).replace(/\s/g,''));if(Number.isSafeInteger(n)&&n>=0&&n<=999999999999)price=n}
 const name=clean(p.name||meta['og:title']||'').replace(/\s*[-|]\s*IKEA(?: Chile)?$/i,'').slice(0,150);
 const img=imageURL(Array.isArray(p.image)?p.image[0]:p.image)||imageURL(meta['og:image']);
 return {name,price,image:img,store:'IKEA',category:'Hogar',sku:clean(String(p.sku||p.productID||'')).slice(0,60)};
}
async function readLimited(response){const max=2500000;const reader=response.body?.getReader();if(!reader)throw Error('Sin contenido');let bytes=0,result='';const decoder=new TextDecoder();try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max)throw Error('Página demasiado grande');result+=decoder.decode(value,{stream:true})}return result+decoder.decode()}finally{await reader.cancel().catch(()=>{})}}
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
  const input=JSON.parse(body),u=productURL(input.url);if(!u)return send({error:'Por ahora solo se admiten productos de IKEA Chile'},400);
  const response=await fetch(u,{redirect:'error',headers:{'Accept':'text/html','Accept-Language':'es-CL,es;q=0.9'},signal:AbortSignal.timeout(12000)});
  if(!response.ok||!response.headers.get('content-type')?.includes('text/html'))return send({error:'La tienda no entregó información. Puedes completar los datos manualmente.'},422);
  const result=extract(await readLimited(response));if(!result.name)return send({error:'No se encontró el producto. Puedes completar los datos manualmente.'},422);
  return send({...result,url:u.href,checkedAt:new Date().toISOString()});
 }catch{return send({error:'No se pudo obtener el producto. Puedes completar los datos manualmente.'},422)}
});