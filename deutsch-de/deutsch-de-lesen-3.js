'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const topic=document.body.dataset.topic;
 const cfg=window.FoxoraReadingData[topic];
 const all=cfg.questions;
 const storageKey='foxora-de-de-lesen-v3';
 function read(){try{const x=JSON.parse(window.FoxoraStore.getItem(storageKey)||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{}}catch{return {}}}
 const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 function norm(value){
   let s=String(value).normalize('NFC').trim().toLocaleLowerCase('de-CH').replace(/ß/g,'ss').replace(/\s+/g,' ').replace(/[.!?]+$/,'').trim();
   const clock=s.match(/^(?:um )?([0-9]{1,2})(?:(?:[.:])([0-9]{2}))?(?: uhr)?$/);
   if(clock&&(!clock[2]||clock[2]==='00'))s=String(Number(clock[1]));
   return s;
 }
 function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
 let round=[],records=[],index=0,locked=false,finished=false,review=false,lastErrors=[];
 function unresolved(){const t=read()[topic];return Array.isArray(t?.open)?t.open.filter(id=>all.some(q=>q.id===id)):[]}
 function setProgress(n){
   $('progress').setAttribute('aria-valuemax',String(round.length));$('progress').setAttribute('aria-valuenow',String(n));
   $('progressLabel').textContent=n+' / '+round.length;$('fill').style.width=n/round.length*100+'%';
 }
 function passage(q,marked=false){
   const text=cfg.texts[q.textIndex];const card=$('textCard');if(card&&card.dataset.passage!==String(q.textIndex)){card.dataset.passage=String(q.textIndex);card.scrollTop=0;}$('textNumber').textContent='Text '+(q.textIndex+1)+' von '+cfg.texts.length;
   $('textTitle').textContent=text.title;$('passage').replaceChildren();
   for(const [i,sentence] of text.sentences.entries()){
     const p=document.createElement('p');p.textContent=sentence;if(marked&&q.evidence.includes(i))p.className='evidence';$('passage').append(p);
   }
 }
 function show(focus=false){
   locked=false;const q=round[index];passage(q,false);
   $('step').textContent='Aufgabe '+(index+1)+' von '+round.length;setProgress(index);
   $('question').textContent=q.prompt;$('feedback').replaceChildren();$('feedback').className='feedback';$('feedback').hidden=true;
   $('next').disabled=true;$('next').textContent=index===round.length-1?'Runde abschliessen':'Weiter →';
   $('options').replaceChildren();$('coachImage').src='fuchs-tipp.png';$('coachText').textContent='Lies zuerst den Text. Suche dann die Stelle, die deine Antwort begründet.';
   if(q.options.length){
     for(const val of shuffle([q.answer,...q.options])){
       const b=document.createElement('button');b.type='button';b.className='answer-button';b.textContent=val;b.addEventListener('click',()=>respond(val,b));$('options').append(b);
     }
   }else{
     const form=document.createElement('form');form.className='write-form';
     const label=document.createElement('label');label.textContent='Deine Antwort';label.htmlFor='writtenAnswer';
     const input=document.createElement('input');input.id='writtenAnswer';input.type='text';input.autocomplete='off';input.spellcheck=false;input.required=true;input.placeholder='Schreibe ein Wort oder eine kurze Antwort';
     const submit=document.createElement('button');submit.type='submit';submit.textContent='Prüfen';submit.className='primary';submit.disabled=true;
     input.addEventListener('input',()=>submit.disabled=!input.value.trim());
     form.addEventListener('submit',evt=>{evt.preventDefault();if(input.value.trim())respond(input.value,input)});
     form.append(label,input,submit);$('options').append(form);
   }
   if(focus)$('question').focus({preventScroll:true});
 }
 function respond(value,el){
   if(locked||finished||!norm(value))return;locked=true;const q=round[index];
   const ok=q.options.length?value===q.answer:[q.answer,...q.accepted].some(a=>norm(a)===norm(value));
   records.push({id:q.id,own:value,ok});
   if(q.options.length){
     for(const b of $('options').querySelectorAll('button')){b.disabled=true;if(b.textContent===q.answer)b.classList.add('correct');else if(b===el)b.classList.add('wrong')}
   }else{el.disabled=true;el.classList.add(ok?'correct':'wrong');$('options').querySelector('button').disabled=true}
   passage(q,true);
   const firstEvidence=$('passage').querySelector('.evidence');if(firstEvidence&&window.matchMedia?.('(min-width: 761px)').matches){const scroller=$('textCard');if(scroller)scroller.scrollTop=Math.max(0,scroller.scrollTop+firstEvidence.getBoundingClientRect().top-scroller.getBoundingClientRect().top-75);}
   const feedback=$('feedback');feedback.className='feedback '+(ok?'correct':'wrong');feedback.hidden=false;
   const strong=document.createElement('strong');strong.textContent=ok?'Richtig!':'Noch nicht richtig.';feedback.append(strong);
   if(!ok){const sol=document.createElement('p');sol.textContent='Richtige Antwort: '+q.answer;feedback.append(sol)}
   const evidence=document.createElement('p');evidence.textContent='Die gelb markierte Textstelle zeigt dir die Information.';feedback.append(evidence);
   if(q.evidence.length>1){const detail=document.createElement('p');detail.textContent='Bei dieser Frage gehören mehrere Informationen zusammen.';feedback.append(detail)}
   $('coachImage').src=ok?'fuchs-richtig.png':'fuchs-falsch.png';$('coachText').textContent=ok?'Gut gelesen!':'Lies die markierte Textstelle noch einmal.';
   $('next').disabled=false;setProgress(index+1);$('next').focus({preventScroll:true});
 }
 function save(){
   const data=read();const t=data[topic]&&typeof data[topic]==='object'?data[topic]:{rounds:0,days:{},mistakes:{},open:[]};
   t.days??={};t.mistakes??={};const open=new Set(Array.isArray(t.open)?t.open:[]);
   for(const r of records){if(r.ok)open.delete(r.id);else{open.add(r.id);t.mistakes[r.id]=(Number(t.mistakes[r.id])||0)+1}}
   t.open=[...open];t.rounds=(Number(t.rounds)||0)+1;t.last={date:day(),correct:records.filter(r=>r.ok).length,total:records.length};
   const d=t.days[day()]??{rounds:0,answers:0,correct:0};d.rounds++;d.answers+=records.length;d.correct+=t.last.correct;t.days[day()]=d;data[topic]=t;
   try{window.FoxoraStore.setItem(storageKey,JSON.stringify(data));return true}catch{return false}
 }
 function finish(){
   if(finished)return;finished=true;lastErrors=records.filter(r=>!r.ok).map(r=>r.id);
   $('quiz').hidden=true;$('result').hidden=false;$('coach').hidden=true;$('oldMistakes').hidden=true;
   $('resultScore').textContent=(records.length-lastErrors.length)+' von '+records.length+' richtig';
   $('resultText').textContent=lastErrors.length?'Lies die Belegstellen deiner Fehler noch einmal und übe die Aufgaben erneut.':'Sehr gut! Du hast alle Fragen richtig beantwortet.';
   $('retry').hidden=lastErrors.length===0;$('reviewList').replaceChildren();
   for(const r of records.filter(r=>!r.ok)){
     const q=all.find(x=>x.id===r.id);const item=document.createElement('div');item.className='review-entry';
     const title=document.createElement('strong');title.textContent=q.prompt;
     const own=document.createElement('p');own.textContent='Deine Antwort: '+r.own;
     const sol=document.createElement('p');sol.textContent='Lösung: '+q.answer;
     const quote=document.createElement('blockquote');quote.textContent=q.evidence.map(i=>cfg.texts[q.textIndex].sentences[i]).join(' ');
     item.append(title,own,sol,quote);$('reviewList').append(item);
   }
   $('saveStatus').textContent=save()?'Runde lokal gespeichert.':'Der Browser konnte den Fortschritt nicht speichern.';
   $('result').scrollIntoView({behavior:'smooth',block:'start'});
 }
 function start(ids=null){
   round=ids===null?[...all]:all.filter(q=>ids.includes(q.id));if(!round.length)return;const card=$('textCard');if(card){card.dataset.passage='';card.scrollTop=0;}
   review=ids!==null;index=0;records=[];locked=false;finished=false;lastErrors=[];
   $('quiz').hidden=false;$('result').hidden=true;$('coach').hidden=false;$('oldMistakes').hidden=review||unresolved().length===0;
   $('roundLabel').textContent=review?'Fehlertraining':'Leseübung';show();
 }
 $('next').addEventListener('click',()=>{if(!locked||finished)return;if(index+1===round.length)finish();else{index++;show(true)}});
 $('retry').addEventListener('click',()=>start([...lastErrors]));$('restart').addEventListener('click',()=>start());$('oldMistakes').addEventListener('click',()=>start(unresolved()));
 start();
})();
