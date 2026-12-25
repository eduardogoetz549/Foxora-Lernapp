'use strict';
(()=>{
const a=window.FoxoraDEAccount,$=id=>document.getElementById(id),file=document.body.dataset.file,unit=document.body.dataset.unit==='true';let busy=false;
async function load(){if(busy)return;busy=true;$('openLesson').disabled=true;
 try{const r=await a.call('premium-access',{action:'lesson',file});if(typeof r.html!=='string')throw Error('Der Server hat keine Lektion geliefert.');const doc=new DOMParser().parseFromString(r.html,'text/html');if(doc.querySelector('meta[name="foxora-private-file"]')?.content!==file)throw Error('Der private Inhalt stimmt nicht mit der angeforderten Lektion überein.');document.open();document.write('<!doctype html>\n'+doc.documentElement.outerHTML);document.close()}
 catch(e){$('gateMessage').textContent=e.message||'Der Inhalt konnte nicht geladen werden.';$('openLesson').disabled=false;busy=false}
}
(async()=>{await a.ready;if(!a.user){$('gateMessage').textContent='Melde dich mit deinem Foxora-Konto an, um fortzufahren.';return}
 try{const s=await a.premium();if(typeof s.premium!=='boolean')throw Error('Ungültiger Premium-Status.');if(unit){if(s.premium||Number(s.remaining)>0){$('gateMessage').textContent=s.premium?'Premium: unbegrenzte Lerneinheiten.':'Noch '+s.remaining+' von 2 kostenlosen Starts diese Woche.';$('openLesson').hidden=false;$('openLesson').addEventListener('click',load)}else $('gateMessage').textContent='Du hast deine zwei kostenlosen Starts diese Woche bereits genutzt. Weitere Einheiten gehören zu Premium.'}else if(s.premium){$('gateMessage').textContent='Premium aktiv. Inhalt wird geladen …';await load()}else $('gateMessage').textContent='Diese Übung ist Teil von Premium. Mit einem aktiven Abo kannst du sie öffnen.'}
 catch(e){$('gateMessage').textContent='Zugriffsprüfung fehlgeschlagen: '+e.message}
})();
})();
