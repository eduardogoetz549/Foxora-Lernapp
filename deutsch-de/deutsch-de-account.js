'use strict';
(()=>{
const config=window.FoxoraDEConfig,KEYS=['main-v1','grammar-v1','grammar-v2','grammar-v3','alltag-v1','lesen-v1','lesen-v2','lesen-v3','pruefungen-v1','anwenden-v1','lernkartei-v1','unit-v1'].map(x=>'foxora-de-de-'+x);
const SYNC_KEYS=KEYS.filter(k=>k!=='foxora-de-de-anwenden-v1');
const native=window.localStorage;let client=null,user=null,actor='guest',initialized=false,busy=false,again=false,syncTimer=null,status='Anmeldung wird geladen …',conflicts={},listeners=new Set();
const localKey=k=>actor==='guest'?k:k+':konto:'+actor,metaKey=k=>'foxora-de-de-sync:'+actor+':'+k;
function get(k){return native.getItem(localKey(k))}
function metadata(k){try{return JSON.parse(native.getItem(metaKey(k))||'{}')||{}}catch{return {}}}
function meta(k,m){native.setItem(metaKey(k),JSON.stringify(m))}
function emit(){for(const fn of listeners){try{fn()}catch{}}}
function message(s){status=s;emit()}
function schedule(){clearTimeout(syncTimer);syncTimer=setTimeout(sync,300)}
function put(k,v){if(!KEYS.includes(k))throw Error('Ungültiger Lernspeicher');native.setItem(localKey(k),v);if(actor!=='guest'&&SYNC_KEYS.includes(k)){let m=metadata(k);meta(k,{rev:m.rev||0,dirty:true,stamp:(m.stamp||0)+1});schedule()}}
const store={getItem:get,setItem:put};window.FoxoraStore=store;
function sdk(){if(window.supabase)return Promise.resolve(window.supabase);return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';s.onload=()=>resolve(window.supabase);s.onerror=reject;document.head.append(s);setTimeout(()=>reject(Error('Anmeldung konnte nicht geladen werden.')),7000)})}
function timed(p,ms=6500){return Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(Error('Zeitüberschreitung')),ms))])}
async function pull(){
 const {data,error}=await timed(client.from('foxora_de_de_state').select('state_key,value,revision').eq('user_id',actor));if(error)throw error;
 conflicts={};for(const row of data||[]){const k=row.state_key;if(!SYNC_KEYS.includes(k))continue;const m=metadata(k),raw=JSON.stringify(row.value);
  if(m.dirty){if(Number(m.rev||0)!==Number(row.revision)){if(get(k)===raw){meta(k,{rev:row.revision,dirty:false,stamp:m.stamp||0})}else conflicts[k]=row}continue}
  if(get(k)!==raw)native.setItem(localKey(k),raw);meta(k,{rev:row.revision,dirty:false,stamp:m.stamp||0})
 }return data
}
async function sync(){if(!client||actor==='guest')return;if(busy){again=true;return}busy=true;
 try{for(const k of SYNC_KEYS){const m=metadata(k);if(!m.dirty||conflicts[k])continue;const raw=get(k);if(raw===null)continue;const {data,error}=await timed(client.rpc('foxora_de_de_save_state',{p_key:k,p_value:JSON.parse(raw),p_expected_revision:m.rev||0}));if(error)throw error;
  if(!data?.ok){const {data:row,error:err}=await timed(client.from('foxora_de_de_state').select('state_key,value,revision').eq('user_id',actor).eq('state_key',k).maybeSingle());if(err)throw err;if(row)conflicts[k]=row;else throw Error('Synchronisationskonflikt');continue}
  const latest=metadata(k);meta(k,{rev:data.revision,dirty:latest.stamp!==m.stamp,stamp:latest.stamp||0});if(latest.stamp!==m.stamp)again=true
 }message(Object.keys(conflicts).length?'Synchronisationskonflikt: Bitte im Konto entscheiden.':'Lernfortschritt mit deinem Konto synchronisiert.')}
 catch(e){message('Lokal gespeichert. Cloud-Synchronisierung derzeit nicht möglich.')}
 finally{busy=false;if(again){again=false;schedule()}}
}
async function resolveConflict(useLocal){if(busy)return;for(const [k,row] of Object.entries(conflicts)){const m=metadata(k);if(useLocal)meta(k,{rev:row.revision,dirty:true,stamp:(m.stamp||0)+1});else{native.setItem(localKey(k),JSON.stringify(row.value));meta(k,{rev:row.revision,dirty:false,stamp:m.stamp||0})}}conflicts={};await sync();location.reload()}
async function call(name,body={}){await ready;if(!client||actor==='guest')throw Error('Bitte melde dich zuerst an.');const {data,error}=await client.auth.getSession();if(error||!data.session||data.session.user.id!==actor)throw Error('Bitte erneut anmelden.');const r=await timed(fetch(config.url+'/functions/v1/'+name,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+data.session.access_token,apikey:config.key},body:JSON.stringify(body)}),12000);let result;try{result=await r.json()}catch{throw Error('Ungültige Serverantwort.')}if(!r.ok)throw Error(typeof result?.error==='string'?result.error:'Serveranfrage fehlgeschlagen.');return result}
async function redirect(name){const r=await call(name),url=new URL(r.url);if(url.protocol!=='https:'||!['checkout.stripe.com','billing.stripe.com'].includes(url.hostname))throw Error('Stripe hat keinen gültigen Zahlungslink geliefert.');location.assign(url.href)}
async function importGuest(){if(actor==='guest')return 0;let n=0;for(const k of KEYS){const v=native.getItem(k);if(v!==null&&get(k)===null){put(k,v);n++}}await sync();return n}
const ready=(async()=>{try{const supa=await sdk();client=supa.createClient(config.url,config.key,{auth:{detectSessionInUrl:false}});const {data,error}=await timed(client.auth.getSession());if(error)throw error;user=data.session?.user||null;actor=user?.id||'guest';if(user){try{await pull();await sync()}catch{message('Lokal gespeichert. Cloud-Synchronisierung derzeit nicht möglich.')}}else message('Gastmodus: Fortschritt wird lokal gespeichert.');
 client.auth.onAuthStateChange((_event,session)=>{const next=session?.user?.id||'guest';if(initialized&&next!==actor)location.reload()})
 }catch{message('Anmeldung offline oder nicht verfügbar. Gastmodus.')}
 finally{initialized=true;emit()}})();
window.FoxoraDEAccount={ready,get user(){return user},get actor(){return actor},get status(){return status},get conflicts(){return Object.keys(conflicts).length},get client(){return client},subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},sync,resolveConflict,importGuest,call,premium:()=>call('premium-access',{action:'status'}),checkout:()=>redirect('create-checkout'),portal:()=>redirect('customer-portal')};
window.addEventListener('online',()=>void sync());window.addEventListener('pagehide',()=>{if(actor!=='guest')void sync()});
})();
