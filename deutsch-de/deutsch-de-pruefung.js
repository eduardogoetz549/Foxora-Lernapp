'use strict';
(()=>{
const $=id=>document.getElementById(id),kind=document.body.dataset.kind,level=Number(document.body.dataset.level),minutes=Number(document.body.dataset.minutes),grammar=kind==='grammatik',storeKey='foxora-de-de-pruefungen-v1',recordKey=kind+'-'+level;
const titles=grammar?window.FoxoraGrammarTitles:window.FoxoraAlltagTitles;
let queue=[],answers=[],pos=0,active=false,ticker=null,deadline=0;
function shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function build(){
 const result=[];
 for(const [topic,title] of Object.entries(titles)){
  const pool=grammar?window.FoxoraGrammarData[topic]:window.FoxoraAlltagData[topic+'-'+level];
  const choice=shuffle(pool.filter(q=>q.options.length)),write=shuffle(pool.filter(q=>!q.options.length));
  const c=grammar?1+Math.floor(Math.random()*2):2,w=(grammar?3:4)-c;
  if(choice.length<c||write.length<w)throw new Error('Zu wenige Aufgaben für '+title);
  const wrap=q=>({...q,topic,title,type:grammar?'grammatik':'alltag',choices:q.options.length?shuffle([q.answer,...q.options]):[]});
  result.push(...choice.slice(0,c).map(wrap),...write.slice(0,w).map(wrap));
  if(!grammar){
   const data=window.FoxoraReadingData[topic],q=shuffle(data.questions)[0];
   result.push({...q,q:q.prompt,topic,title,type:'lesen',choices:q.options.length?shuffle([q.answer,...q.options]):[],passage:data.texts[q.textIndex]});
  }
 }
 return shuffle(result);
}
function norm(value,q){let s=String(value??'').normalize('NFC').trim().replace(/\s+/g,' ');if(q.type==='lesen')s=s.toLocaleLowerCase('de-CH').replace(/ß/g,'ss');return q.strictPunctuation?s:s.replace(/[.!?]+$/,'').trim()}
function evaluate(q,v){return !!String(v??'').trim()&&(q.choices.length?v===q.answer:[q.answer,...(q.accepted||[])].some(a=>norm(a,q)===norm(v,q)))}
function read(){try{const d=JSON.parse(window.FoxoraStore.getItem(storeKey)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}}
function lastResult(){const r=read()[recordKey]?.last;$('lastResult').textContent=r?'Letzte Prüfung: '+r.correct+' / '+r.total+' Punkte · '+r.percent+' %':'Noch keine Prüfung in diesem Browser abgegeben.'}
function count(){return answers.filter(x=>String(x||'').trim()).length}
function button(value,action,cls){const b=document.createElement('button');b.type='button';b.textContent=value;if(cls)b.className=cls;b.addEventListener('click',action);return b}
function update(){
 const n=count();$('answered').textContent=n+' / '+queue.length+' beantwortet';$('fill').style.width=100*n/queue.length+'%';$('progress').setAttribute('aria-valuenow',n);
 Array.from($('questionMap').children).forEach((b,i)=>{const answered=!!String(answers[i]||'').trim();b.classList.toggle('answered',answered);b.setAttribute('aria-current',i===pos?'step':'false');b.setAttribute('aria-label','Aufgabe '+(i+1)+(answered?', beantwortet':', unbeantwortet'))});
 $('clear').disabled=!String(answers[pos]||'').trim();
}
function render(focus=true){
 const q=queue[pos];$('step').textContent='Aufgabe '+(pos+1)+' / '+queue.length;$('topic').textContent=q.title+' · '+(q.type==='lesen'?'Leseverstehen':q.choices.length?'Auswahlaufgabe':'Schreibaufgabe');$('question').textContent=q.q;$('instruction').textContent=q.choices.length?'Wähle eine Antwort.':'Schreibe deine Antwort.';
 $('reading').hidden=!q.passage;$('passage').replaceChildren();
 if(q.passage){$('textTitle').textContent=q.passage.title;for(const t of q.passage.sentences){const p=document.createElement('p');p.textContent=t;$('passage').append(p)}}
 $('options').replaceChildren();
 if(q.choices.length){for(const value of q.choices){const b=button(value,()=>{if(!active)return;answers[pos]=value;for(const option of $('options').children){const selected=option===b;option.classList.toggle('selected',selected);option.setAttribute('aria-pressed',String(selected))}update()},'option');const selected=answers[pos]===value;b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));$('options').append(b)}}
 else{const input=document.createElement('input');input.className='write-input';input.type='text';input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','off');input.setAttribute('aria-label','Deine Antwort');input.placeholder='Deine Antwort';input.value=answers[pos]||'';input.addEventListener('input',()=>{if(active){answers[pos]=input.value;update()}});$('options').append(input)}
 $('prev').disabled=pos===0;$('next').disabled=pos===queue.length-1;update();if(focus)$('question').focus({preventScroll:true});
}
function tick(){if(!active)return;const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));$('timer').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$('timer').classList.toggle('urgent',left<=60);if(!left)finish(true)}
function start(){
 if(active)return;
 try{queue=build();if(queue.length!==(grammar?45:30))throw new Error('Aufgabenbank unvollständig.')}catch(e){$('loadError').textContent='Prüfung konnte nicht gestartet werden: '+e.message;return}
 answers=Array(queue.length).fill('');pos=0;active=true;deadline=Date.now()+minutes*60000;
 $('intro').hidden=true;$('exam').hidden=false;$('result').hidden=true;$('questionMap').replaceChildren();
 queue.forEach((q,i)=>$('questionMap').append(button(String(i+1),()=>{if(active){pos=i;render()}})));
 render();tick();clearInterval(ticker);ticker=setInterval(tick,1000);
}
function topicLink(q){return q.type==='grammatik'?'deutsch-de-'+q.topic+'-'+level+'-oberstufe.html':'deutsch-de-alltag-'+(q.type==='lesen'?'lesen-':'')+q.topic+'-'+level+'-oberstufe.html'}
function p(text){const p=document.createElement('p');p.textContent=text;return p}
function finish(auto=false){
 if(!active)return;active=false;clearInterval(ticker);if($('confirmDialog').open)$('confirmDialog').close('expired');
 const by={},correct=queue.reduce((n,q,i)=>{const ok=evaluate(q,answers[i]);const t=by[q.topic]??={title:q.title,correct:0,total:0};t.correct+=Number(ok);t.total++;return n+Number(ok)},0),percent=Math.round(correct/queue.length*100);
 $('exam').hidden=true;$('result').hidden=false;$('resultScore').textContent=correct+' / '+queue.length+' Punkte · '+percent+' %';$('resultText').textContent=(auto?'Zeit abgelaufen. ':'')+count()+' Aufgaben beantwortet, '+(queue.length-count())+' unbeantwortet.';
 $('topicResults').replaceChildren();
 for(const [topic,title] of Object.entries(titles)){
  const t=by[topic],row=document.createElement('div');row.className='topic-result';const a=document.createElement('strong');a.textContent=title;const score=document.createElement('span');score.textContent=t.correct+' / '+t.total;const link=document.createElement('a');link.href=topicLink(queue.find(q=>q.topic===topic&&q.type!=='lesen'));link.textContent='Thema üben';row.append(a,score,link);$('topicResults').append(row);
 }
 $('solutions').replaceChildren();
 queue.forEach((q,i)=>{
  const ok=evaluate(q,answers[i]),d=document.createElement('details'),s=document.createElement('summary');d.className='solution';s.className=ok?'good':'bad';s.textContent=(ok?'Richtig':'Falsch')+' · '+(i+1)+'. '+q.title;d.append(s,p(q.q),p('Deine Antwort: '+(answers[i].trim()||'Keine Antwort')),p('Lösung: '+[q.answer,...(q.accepted||[])].join(' / ')));
  if(q.why)d.append(p(q.why));if(q.passage){const b=document.createElement('blockquote');b.textContent='Textbeleg: '+q.evidence.map(j=>q.passage.sentences[j]).join(' ');d.append(b)}
  const link=document.createElement('a');link.href=topicLink(q);link.textContent='Passende Übungen öffnen';link.style.textDecoration='underline';d.append(link);$('solutions').append(d);
 });
 try{const data=read(),old=data[recordKey]||{},last={date:new Date().toISOString(),correct,total:queue.length,percent};data[recordKey]={attempts:(Number(old.attempts)||0)+1,last};window.FoxoraStore.setItem(storeKey,JSON.stringify(data));$('saveStatus').textContent='Prüfungsergebnis lokal gespeichert.'}catch{$('saveStatus').textContent='Der Browser konnte das Ergebnis nicht speichern.'}
 $('result').focus();$('result').scrollIntoView({block:'start'});
}
$('start').addEventListener('click',start);
$('prev').addEventListener('click',()=>{if(active&&pos>0){pos--;render()}});
$('next').addEventListener('click',()=>{if(active&&pos<queue.length-1){pos++;render()}});
$('clear').addEventListener('click',()=>{if(active){answers[pos]='';render(false)}});
$('submit').addEventListener('click',()=>{if(!active)return;const blank=queue.length-count();$('confirmText').textContent=blank?blank+' Aufgaben sind unbeantwortet und zählen als falsch. Nach der Abgabe werden die Lösungen angezeigt.':'Alle Aufgaben sind beantwortet. Nach der Abgabe kannst du keine Antworten mehr ändern.';const d=$('confirmDialog');if(typeof d.showModal==='function'){d.returnValue='';d.showModal()}else if(confirm($('confirmText').textContent))finish()});
$('confirmDialog').addEventListener('close',()=>{if($('confirmDialog').returnValue==='submit')finish()});
$('restart').addEventListener('click',()=>{$('result').hidden=true;$('intro').hidden=false;lastResult();$('start').focus()});
window.addEventListener('beforeunload',e=>{if(active){e.preventDefault();e.returnValue=''}});
window.addEventListener('pageshow',tick);document.addEventListener('visibilitychange',tick);
lastResult();
})();
