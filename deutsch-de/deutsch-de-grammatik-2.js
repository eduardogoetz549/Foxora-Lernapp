'use strict';
(() => {
 const $ = id => document.getElementById(id);
 const topic = document.body.dataset.topic;
 const all = window.FoxoraGrammarData[topic];
 const key = 'foxora-de-de-grammar-v2';
 const hints = {"sein-haben": "Mit kein verneinst du ein Nomen mit unbestimmtem Artikel oder ohne Artikel. Mit nicht verneinst du z. B. Eigenschaften oder bestimmte Aussagen.", "artikel-plural": "Es gibt verschiedene Mehrzahl-Endungen. Manche Nomen erhalten einen Umlaut, andere bleiben gleich.", "adjektive": "Der Komparativ beschreibt einen Unterschied, der Superlativ den höchsten Grad. Häufig wird -er und am -sten gebildet.", "pronomen": "Possessivartikel zeigen, wem etwas gehört. Der Stamm richtet sich nach dem Besitzer, die Endung nach dem Nomen.", "akkusativ": "Bestimmte Präpositionen verlangen immer den Akkusativ: durch, für, gegen, ohne, um.", "dativ": "Aus, bei, mit, nach, seit, von und zu verlangen den Dativ. Auch gegenüber steht üblicherweise mit Dativ.", "satzbau": "Bei W-Fragen steht das Fragewort zuerst, das finite Verb danach. Trennbare Verben und zusammengesetzte Verbformen bilden eine Satzklammer.", "praepositionen": "Präpositionen wie mit, aus und bei verlangen Dativ; für, ohne und durch verlangen Akkusativ.", "praesens": "Einige Verben ändern bei du und er/sie/es den Stammvokal. Bei Stämmen auf -t oder -d steht oft zusätzlich e.", "perfekt": "Viele intransitive Verben mit gerichteter Ortsveränderung oder Zustandswechsel bilden das Perfekt mit sein. Sein, werden und bleiben gehören ebenfalls dazu.", "praeteritum": "Schwache Verben erhalten -te und die Personalendung. Starke Verben ändern oft den Stammvokal.", "modalverben": "Dürfen bezeichnet Erlaubnis, sollen häufig eine Anweisung oder Erwartung. Mögen bezeichnet Vorliebe; möchten drückt einen höflichen Wunsch aus.", "konjunktiv": "Mit wenn formulierst du eine vorgestellte oder unwahrscheinliche Bedingung. Häufig benutzt man würde + Infinitiv; wäre und hätte sind sehr gebräuchlich.", "rechtschreibung": "Ein kurzer betonter Vokal kann durch einen folgenden doppelten Konsonanten markiert werden. Nach kurzem Vokal steht häufig ck oder tz. In Schweizer Standardschreibung verwendet man ss statt ß.", "wortschatz": "Ein Wort kann mehrere Bedeutungen haben. Der Kontext entscheidet, welche gemeint ist. Manche Wörter haben auch je nach Bedeutung ein anderes Genus."};
 function read() {try{const d=JSON.parse(window.FoxoraStore.getItem(key)||'{}');return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}}
 const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
 function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a;}
 function normalize(value, strict=false){let s=String(value).normalize('NFC').trim().replace(/\s+/g,' ');return strict?s:s.replace(/[.!?]+$/,'').trim()}
 let queue=[],current=0,answered=false,complete=false,review=false,records=[];
 let lastMistakes=[];
 let modeLabel='';
 function storedMistakes(){const t=read()[topic];return Array.isArray(t?.open)?t.open.filter(id=>all.some(q=>q.id===id)):[]}
 function schedule(ids=null){
  const pool=ids===null?all:all.filter(q=>ids.includes(q.id));
  if(!pool.length)return;
  review=ids!==null;modeLabel=review?'Fehlertraining':'Training';
  queue=shuffle(pool);current=0;records=[];complete=false;answered=false;lastMistakes=[];
  $('quizCard').hidden=false;$('result').hidden=true;$('status').hidden=false;$('coach').hidden=false;$('roundLabel').textContent=modeLabel;
  $('oldMistakes').hidden=review||storedMistakes().length===0;render(false);
 }
 function progress(n){$('progress').setAttribute('aria-valuemax',String(queue.length));$('progress').setAttribute('aria-valuenow',String(n));$('fill').style.width=(n/queue.length*100)+'%'}
 function render(focus=true){
  answered=false;const q=queue[current];
  $('step').textContent='Aufgabe '+(current+1)+' / '+queue.length;progress(current);
  $('question').textContent=q.q;
  $('mode').textContent=q.options.length?'Auswahlaufgabe':'Schreibaufgabe';
  $('context').textContent=q.options.length?'Wähle die richtige Antwort.':'Schreibe deine Antwort und bestätige mit Prüfen.';
  $('feedback').replaceChildren();$('feedback').className='feedback';
  $('hint').hidden=true;$('tip').disabled=false;$('tip').textContent='🦊 Tipp anzeigen';
  $('next').disabled=true;$('next').classList.remove('active');$('next').textContent=current===queue.length-1?'Runde abschliessen':'Weiter →';
  $('coachImg').src='fuchs-idle.png';$('coachText').textContent='Versuche zuerst, die Aufgabe selbst zu lösen.';
  $('options').replaceChildren();$('options').className=q.options.length?'options':'';
  if(q.options.length){
   for(const value of shuffle([q.answer,...q.options])){
    const b=document.createElement('button');b.className='option';b.type='button';b.textContent=value;
    b.addEventListener('click',()=>check(value,b));$('options').append(b);
   }
  }else{
   const form=document.createElement('form');form.className='write-form';
   const input=document.createElement('input');input.type='text';input.className='write-input';input.setAttribute('aria-label','Deine Antwort');input.placeholder='Deine Antwort';input.autocomplete='off';input.spellcheck=false;input.setAttribute('autocapitalize','off');input.required=true;
   const button=document.createElement('button');button.type='submit';button.textContent='Prüfen';button.disabled=true;
   input.addEventListener('input',()=>{button.disabled=!input.value.trim()});
   form.addEventListener('submit',evt=>{evt.preventDefault();if(input.value.trim())check(input.value,input)});
   form.append(input,button);$('options').append(form);
  }
  if(focus)$('question').focus({preventScroll:true});
 }
 function check(value,el){
  if(answered||complete)return;answered=true;const q=queue[current];
  const ok=q.options.length ? value===q.answer : [q.answer,...(q.accepted||[])].some(a=>normalize(value,q.strictPunctuation)===normalize(a,q.strictPunctuation));
  records.push({id:q.id,own:value,ok});
  if(q.options.length){
   $('options').querySelectorAll('button').forEach(b=>{b.disabled=true;if(b.textContent===q.answer)b.classList.add('correct');else if(b===el)b.classList.add('wrong')});
  }else{
   el.disabled=true;el.classList.add(ok?'correct':'wrong');$('options').querySelector('button').disabled=true;
  }
  const fb=$('feedback');fb.classList.add('show',ok?'good':'bad');const heading=document.createElement('strong');heading.className=ok?'correct-label':'wrong-label';heading.textContent=ok?'Richtig!':'Noch nicht richtig.';fb.append(heading);
  if(!ok){const sol=document.createElement('div');sol.textContent='Richtige Antwort: '+[q.answer,...(q.accepted||[])].join(' / ');fb.append(sol);}
  const why=document.createElement('div');why.textContent=q.why;fb.append(why);
  $('coachImg').src=ok?'fuchs-richtig.png':'fuchs-falsch.png';$('coachText').textContent=ok?'Gut gemacht!':'Kein Problem – Fehler helfen dir beim Lernen.';
  $('next').disabled=false;$('next').classList.add('active');$('tip').disabled=true;progress(current+1);
  $('next').focus({preventScroll:true});
 }
 function saveRound(){
  const d=read();const t=d[topic]&&typeof d[topic]==='object'?d[topic]:{rounds:0,days:{},mistakes:{},open:[]};
  t.days??={};t.mistakes??={};const open=new Set(Array.isArray(t.open)?t.open:[]);
  for(const r of records){if(r.ok)open.delete(r.id);else{open.add(r.id);t.mistakes[r.id]=(Number(t.mistakes[r.id])||0)+1;}}
  t.open=[...open];t.rounds=(Number(t.rounds)||0)+1;t.last={date:day(),correct:records.filter(r=>r.ok).length,total:records.length};
  const today=t.days[day()]??{rounds:0,answers:0,correct:0};today.rounds++;today.answers+=records.length;today.correct+=t.last.correct;t.days[day()]=today;d[topic]=t;
  try{window.FoxoraStore.setItem(key,JSON.stringify(d));return true}catch{return false}
 }
 function finish(){
  if(complete)return;complete=true;lastMistakes=records.filter(r=>!r.ok).map(r=>r.id);const score=records.length-lastMistakes.length;
  $('quizCard').hidden=true;$('result').hidden=false;$('status').hidden=true;$('coach').hidden=true;$('oldMistakes').hidden=true;
  $('resultScore').textContent=score+' / '+records.length;
  $('resultText').textContent=lastMistakes.length?'Du kannst die '+lastMistakes.length+' falsch beantwortete(n) Aufgabe(n) gezielt wiederholen.':'Alle Antworten sind richtig. Sehr gut!';
  $('reviewList').replaceChildren();
  for(const r of records.filter(r=>!r.ok)){const q=all.find(x=>x.id===r.id);const li=document.createElement('li');const strong=document.createElement('strong');strong.textContent=q.q;li.append(strong,document.createElement('br'),document.createTextNode('Deine Antwort: '+r.own),document.createElement('br'),document.createTextNode('Lösung: '+[q.answer,...(q.accepted||[])].join(' / ')+' · '+q.why));$('reviewList').append(li);}
  $('mistakesDetails').hidden=lastMistakes.length===0;
  $('mistakesBtn').hidden=lastMistakes.length===0;
  const saved=saveRound();$('saveStatus').textContent=saved?'Runde lokal gespeichert.':'Der Browser konnte den Fortschritt nicht speichern.';
  $('result').scrollIntoView({block:'start',behavior:'smooth'});
 }
 $('tip').addEventListener('click',()=>{if(answered)return;const showing=$('hint').hidden;$('hint').hidden=!showing;$('hint').textContent=hints[topic]||'Schau in der Theorie nach.';$('tip').textContent=showing?'Tipp ausblenden':'🦊 Tipp anzeigen';$('coachImg').src=showing?'fuchs-tipp.png':'fuchs-idle.png';});
 $('next').addEventListener('click',()=>{if(!answered||complete)return;if(current+1===queue.length)finish();else{current++;render();}});
 $('restart').addEventListener('click',()=>schedule());
 $('mistakesBtn').addEventListener('click',()=>schedule([...lastMistakes]));
 $('oldMistakes').addEventListener('click',()=>schedule(storedMistakes()));
 schedule();
})();
