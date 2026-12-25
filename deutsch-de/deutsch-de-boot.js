'use strict';
(async()=>{
 await window.FoxoraDEAccount.ready;
 for(const old of [...document.querySelectorAll('script[type="application/foxora-de"]')]){
  const s=document.createElement('script');s.type='text/javascript';if(old.dataset.src){s.src=old.dataset.src;s.async=false;await new Promise((resolve,reject)=>{s.onload=resolve;s.onerror=reject;old.after(s)}).catch(()=>console.error('Foxora-Skript konnte nicht geladen werden: '+old.dataset.src))}else{s.textContent=old.textContent;old.after(s)}old.remove()
 }
})();
