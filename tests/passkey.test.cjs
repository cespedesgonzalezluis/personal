const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8').match(/<script id="pf-biometric-js">([\s\S]*?)<\/script>/)[1];
function setup({pref=false,href='https://example.test/personal/',can=true,oauth=null}={}){
 const classes=new Set(),local=new Map(pref?[['personal-finance-biometric-lock-v1','1']]:[]),session=new Map(oauth?[['personal-finance-google-return-v1',JSON.stringify(oauth)]]:[]);
 const mkStorage=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 const handlers={},windowHandlers={},events={},status=[],auth={user:{id:'owner',email:'owner@example.test'},error:null,signOuts:0,boot:0,timers:[]};
 const node=()=>({hidden:false,disabled:false,textContent:'',isConnected:true,focus(){this.focused=true},querySelector(){return this.span??=node()},addEventListener(k,f){this[k]=f}});
 const nodes={'pf-passkey':node(),'pf-passkey-note':node(),'pf-google':node()};
 const doc={documentElement:{classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)}},hidden:false,activeElement:node(),getElementById:k=>nodes[k]||null,addEventListener:(k,f)=>handlers[k]=f};
 const window={isSecureContext:true,PublicKeyCredential:can?function(){}:undefined,addEventListener:(k,f)=>windowHandlers[k]=f};
 const client={auth:{getUser:async()=>({data:{user:auth.user},error:null}),signInWithPasskey:async()=>auth.error?{error:auth.error}:{data:{session:{}},error:null},registerPasskey:async()=>({data:{id:'passkey'},error:null}),signOut:async()=>{auth.signOuts++},getSession:async()=>({data:{session:null}})}};
 vm.runInNewContext(source,{window,document:doc,navigator:{credentials:{},userAgent:'iPhone'},location:{href},URL,URLSearchParams,localStorage:mkStorage(local),sessionStorage:mkStorage(session),Date,atob,setTimeout:(f,d)=>{auth.timers.push({f,d});return auth.timers.length},clearTimeout:()=>{}});
 const p=window.PFBio;p.init({client,status:t=>status.push(t),allowedUser:u=>u?.id==='owner',boot:async flag=>{assert(flag);auth.boot++},toast:()=>{}});p.setBooting(false);
 return {p,auth,doc,classes,handlers,windowHandlers,nodes,status,local,session};
}
(async()=>{
 let t=setup();assert.equal(t.nodes['pf-passkey'].hidden,false);await t.nodes['pf-passkey'].click();assert.equal(t.auth.boot,1);
 t=setup({pref:true});t.p.authenticated('owner');assert.equal(t.auth.timers.at(-1).d,300000);t.doc.hidden=true;t.handlers.visibilitychange();assert(t.classes.has('pf-bio-locked'));t.doc.hidden=false;t.auth.error={code:'passkey_disabled'};await t.nodes['pf-passkey'].click();assert(t.classes.has('pf-bio-locked'));assert(t.status.at(-1).includes('Supabase'));
 t.auth.error=null;await t.nodes['pf-passkey'].click();assert(!t.classes.has('pf-bio-locked'));assert.equal(t.auth.boot,0);t.auth.timers.at(-1).f();assert(t.classes.has('pf-bio-locked'));
 t.auth.user={id:'wrong'};await t.nodes['pf-passkey'].click();assert(t.classes.has('pf-bio-locked'));assert.equal(t.auth.signOuts,1);
 t=setup({can:false});assert(t.nodes['pf-passkey'].hidden);assert(!t.nodes['pf-google'].disabled);
 const token=id=>({access_token:'a.'+Buffer.from(JSON.stringify({session_id:id})).toString('base64url')+'.c'});
 t=setup({pref:true,href:'https://example.test/personal/?code=sample',oauth:{time:Date.now(),prior:'old'}});assert(!t.p.consumeGoogleReturn(token('old')));
 t=setup({pref:true,href:'https://example.test/personal/?code=sample',oauth:{time:Date.now(),prior:'old'}});assert(t.p.consumeGoogleReturn(token('new')));assert(!t.p.consumeGoogleReturn(token('new')));
 t=setup({pref:true,oauth:{time:Date.now(),prior:'old'}});assert(!t.p.consumeGoogleReturn(token('new')));
 console.log('PASS: passkey login; hidden lock; cancellation; successful unlock; idle timeout; wrong user denied; Google fallback; callback correlation.');
})().catch(e=>{console.error(e);process.exit(1)});
