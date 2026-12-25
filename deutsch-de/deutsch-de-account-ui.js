'use strict';
(()=>{
const a=window.FoxoraDEAccount,$=id=>document.getElementById(id),text=(id,v)=>{$(id).textContent=v};let pending=false;
function status(){text('accountStatus',a.status);$('conflictActions').hidden=!a.conflicts}
a.subscribe(status);
function setBusy(b){pending=b;for(const id of ['loginSubmit','signout','checkout','portal','syncNow','importGuest','keepLocal','keepCloud'])$(id).disabled=b}
async function premium(){if(!a.user){text('premiumStatus','Melde dich an, um deinen Premium-Status zu prüfen.');$('checkout').hidden=true;$('portal').hidden=true;return}try{const p=await a.premium();if(typeof p.premium!=='boolean')throw Error('Ungültiger Premium-Status.');text('premiumStatus',p.premium?'Premium aktiv · alle Niveaus und Prüfungen freigeschaltet.':'Kostenloses Konto · '+(Number.isFinite(p.remaining)?p.remaining+' von 2 Einheiten diese Woche verfügbar.':'Premium ist nicht aktiv.'));$('checkout').hidden=p.premium;$('portal').hidden=false}catch(e){text('premiumStatus','Premium-Status konnte nicht geprüft werden: '+e.message);$('checkout').hidden=true;$('portal').hidden=true}}
async function run(fn){if(pending)return;setBusy(true);try{await fn()}catch(e){text('accountMessage',e.message||'Anfrage fehlgeschlagen.')}finally{setBusy(false)}}
$('loginForm').hidden=!!a.user;$('signedIn').hidden=!a.user;$('accountIdentity').textContent=a.user?.email||'';status();premium();
$('loginForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!a.client)throw Error('Anmeldung nicht verfügbar. Lade die Seite erneut.');const {error}=await a.client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error)throw Error('Anmeldung fehlgeschlagen. Prüfe E-Mail und Passwort.');location.reload()})});
$('signout').addEventListener('click',()=>run(async()=>{await a.sync();const {error}=await a.client.auth.signOut();if(error)throw error;location.reload()}));
$('checkout').addEventListener('click',()=>run(()=>a.checkout()));$('portal').addEventListener('click',()=>run(()=>a.portal()));
$('syncNow').addEventListener('click',()=>run(async()=>{await a.sync();status()}));$('importGuest').addEventListener('click',()=>run(async()=>{const n=await a.importGuest();text('accountMessage',n+' lokale Bereiche übernommen. Bereits vorhandene Kontodaten wurden nicht überschrieben.');if(n)location.reload()}));
$('keepLocal').addEventListener('click',()=>run(async()=>{if(confirm('Cloud-Versionen für die Konfliktbereiche durch dieses Gerät ersetzen?'))await a.resolveConflict(true)}));$('keepCloud').addEventListener('click',()=>run(async()=>{if(confirm('Lokale Konfliktversionen durch die Cloud ersetzen?'))await a.resolveConflict(false)}));
})();
