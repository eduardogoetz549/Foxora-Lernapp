'use strict';
(()=>{
const $=id=>document.getElementById(id),data=window.FoxoraApplyData,level=Number(document.body.dataset.level),key='foxora-de-de-anwenden-v1';
let idx=0,step=0,all={},audio=null,token=0;
function load(){try{const o=JSON.parse(window.FoxoraStore.getItem(key)||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{}}catch{return {}}}
all=load();try{window.speechSynthesis?.getVoices()}catch{}const sessionKey=i=>level+'-'+data[i].topic;
function state(i=idx){return all[sessionKey(i)]??={draft:'',answers:[null,null,null],checked:false,criteria:[false,false,false],phrases:Array(8).fill(false),free:false,writing:false,speaking:false,model:false}}
function save(){try{const latest=load();Object.assign(latest,{[sessionKey(idx)]:state()});window.FoxoraStore.setItem(key,JSON.stringify(latest));return true}catch{return false}}
function btn(t,fn){const b=document.createElement('button');b.type='button';b.textContent=t;b.addEventListener('click',fn);return b}
function el(tag,t){const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e}
function text(id,t){$(id).textContent=t}
function stages(s){return Number(s.checked)+Number(s.writing)+Number(s.speaking)}
function nav(){const panel=$('situations');panel.replaceChildren();data.forEach((q,i)=>{const b=btn(q.title,()=>{if(i===idx)return;save();stop();idx=i;step=0;render();$('situation').focus()});b.setAttribute('aria-current',String(i===idx));const sub=el('small',stages(state(i))+' / 3 Schritte');b.append(sub);panel.append(b)});const count=data.filter((q,i)=>stages(state(i))===3).length;text('summary',count+' / 6 Situationen abgeschlossen')}
function stop(){token++;if(audio){audio.pause();audio=null}if(window.speechSynthesis)window.speechSynthesis.cancel()}
function audioMessage(t){text('audioStatus',t);text('speakStatus',t)}
function speech(turns,speed,myToken){
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){audioMessage('Keine Sprachausgabe verfügbar. Lies stattdessen den Dialogtext.');return}
 const voices=window.speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().startsWith('de'));
 if(!voices.length){audioMessage('Die deutsche Browserstimme ist nicht verfügbar. Lies stattdessen den Dialogtext.');return}
 audioMessage('Browser-Sprachausgabe läuft …');
 let j=0;
 function next(){if(myToken!==token)return;if(j>=turns.length){audioMessage('Wiedergabe beendet.');return}
  const t=turns[j++],u=new window.SpeechSynthesisUtterance(t.text);u.lang='de-CH';u.voice=voices.find(v=>v.lang.toLowerCase()==='de-ch')||voices[(t.speaker==='B'&&voices.length>1)?1:0];u.lang=u.voice.lang;u.rate=speed;u.onend=next;u.onerror=()=>{if(myToken===token)audioMessage('Sprachausgabe nicht möglich. Lies den Text stattdessen.');};window.speechSynthesis.speak(u)
 }next()
}
function play(i=null){stop();const myToken=token,q=data[idx],speed=Number($(step===2?'speakSpeed':'speed').value||1),turns=i===null?q.turns:[q.turns[i]];
 if(q.audio&&window.Audio){
  const file=q.audio+(i===null?'-dialogue.mp3':'-phrase-'+String(i+1).padStart(2,'0')+'.mp3');
  const a=new window.Audio(file);audio=a;a.playbackRate=speed;let fallback=false;
  const fail=()=>{if(myToken!==token||fallback)return;fallback=true;a.pause();audio=null;speech(turns,speed,myToken)};
  a.addEventListener('ended',()=>{if(myToken===token){audio=null;audioMessage('Wiedergabe beendet.')}});a.addEventListener('error',fail);audioMessage('Originalaufnahme läuft …');
  try{const p=a.play();if(p&&p.catch)p.catch(fail)}catch{fail()}
 }else speech(turns,speed,myToken)
}
function listenRender(){const q=data[idx],s=state();$('dialogueText').replaceChildren();for(const t of q.turns){const p=el('p');const b=el('strong',t.speaker+': ');p.append(b,document.createTextNode(t.text));$('dialogueText').append(p)}
 $('questions').replaceChildren();q.questions.forEach((question,i)=>{const fs=el('fieldset'),legend=el('legend',(i+1)+'. '+question.prompt);fs.append(legend);question.options.forEach((o,j)=>{const label=el('label');label.className='answer-choice';const input=el('input');input.type='radio';input.name='listen-'+i;input.checked=s.answers[i]===j;input.addEventListener('change',()=>{const wasChecked=s.checked;s.answers[i]=j;s.checked=false;save();if(wasChecked){listenRender();$('questions').children[i].children[j+1].children[0].focus()}else $('checkListening').disabled=s.answers.some(a=>a===null);nav()});label.append(input,document.createTextNode(o));if(s.checked){if(j===question.answer)label.classList.add('good');else if(j===s.answers[i])label.classList.add('bad')}fs.append(label)});if(s.checked){const p=el('p',question.why);p.className='why';fs.append(p)}$('questions').append(fs)});
 $('checkListening').disabled=s.answers.some(a=>a===null);text('listenResult',s.checked?q.questions.filter((q,i)=>q.answer===s.answers[i]).length+' von 3 richtig. Die Erklärungen stehen bei den Fragen.':'');
}
function writingRender(){const q=data[idx],s=state();text('prompt',q.prompt);text('helpText',q.help);$('draft').value=s.draft;text('model',q.model);$('modelBox').hidden=!s.model;$('showModel').disabled=!s.draft.trim();$('criteria').replaceChildren();
 q.criteria.concat('Ich habe Rechtschreibung, Satzbau und Verbformen überprüft.').forEach((t,i)=>{const label=el('label');label.className='checkline';const input=el('input');input.type='checkbox';input.checked=!!s.criteria[i];input.addEventListener('change',()=>{s.criteria[i]=input.checked;s.writing=false;save();writeUpdate();nav()});label.append(input,document.createTextNode(t));$('criteria').append(label)});
 writeUpdate();text('saveStatus','')}
function writeUpdate(){const s=state();text('wordCount',s.draft.trim()?s.draft.trim().split(/\s+/).length+' Wörter':'0 Wörter');$('showModel').disabled=!s.draft.trim();$('copyDraft').disabled=!s.draft.trim();$('finishWriting').disabled=!s.draft.trim()||![0,1,2,3].every(i=>s.criteria[i]);text('writeStatus',s.writing?'Schreibübung als selbst kontrolliert markiert.':'')}
function speakingRender(){const q=data[idx],s=state();$('phrases').replaceChildren();q.turns.forEach((t,i)=>{const div=el('div');div.className='phrase';div.append(el('p',t.speaker+': '+t.text),btn('▶ Anhören',()=>play(i)));const label=el('label');label.className='checkline';const input=el('input');input.type='checkbox';input.checked=!!s.phrases[i];input.addEventListener('change',()=>{s.phrases[i]=input.checked;s.speaking=false;save();speakUpdate();nav()});label.append(input,document.createTextNode('Nachgesprochen'));div.append(label);$('phrases').append(div)});text('speakingTask',level===1?'Antworte passend zur Situation in drei eigenen Sätzen.':level===2?'Erkläre die Situation in eigenen Worten und formuliere eine passende Bitte oder einen Vorschlag (ca. 30–60 Sekunden).':'Nimm begründet Stellung zur Situation. Nenne ein Gegenargument und formuliere eine Schlussfolgerung (ca. 1–2 Minuten).');$('freeSpeak').checked=s.free;speakUpdate()}
function speakUpdate(){const s=state();$('finishSpeaking').disabled=!s.free||!s.phrases.every(Boolean);text('speakResult',s.speaking?'Sprechübung als abgeschlossen markiert.':s.phrases.filter(Boolean).length+' / '+s.phrases.length+' Sätze nachgesprochen.')}
function setStep(n){save();stop();step=n;['listen','write','speak'].forEach((id,i)=>{$(id).hidden=i!==step});Array.from($('steps').children).forEach((b,i)=>b.setAttribute('aria-current',i===step?'step':'false'));$('prevStep').disabled=step===0&&idx===0;$('nextStep').disabled=step===2&&idx===data.length-1;$('nextStep').textContent=step===0?'Weiter zum Schreiben →':step===1?'Weiter zum Sprechen →':'Nächste Situation →';audioMessage('');if(step===0)listenRender();else if(step===1)writingRender();else speakingRender()}
function render(){text('situation',data[idx].title);$('transcript').open=false;$('help').open=false;nav();setStep(step)}
Array.from($('steps').children).forEach((b,i)=>b.addEventListener('click',()=>setStep(i)));
$('playDialogue').addEventListener('click',()=>play());for(const id of ['stopAudio','stopSpeaking'])$(id).addEventListener('click',()=>{stop();audioMessage('Wiedergabe gestoppt.')});
$('checkListening').addEventListener('click',()=>{if(state().answers.some(a=>a===null))return;state().checked=true;save();listenRender();nav()});
$('draft').addEventListener('input',()=>{const s=state();if(s.draft!==$('draft').value){s.draft=$('draft').value;s.writing=false;s.criteria=[false,false,false,false];for(const label of $('criteria').children)label.children[0].checked=false;text('saveStatus',save()?'Entwurf lokal gespeichert.':'Speichern nicht möglich.');writeUpdate();nav()}});
$('saveDraft').addEventListener('click',()=>text('saveStatus',save()?'Entwurf lokal gespeichert.':'Speichern nicht möglich.'));
$('showModel').addEventListener('click',()=>{if(!state().draft.trim())return;state().model=true;save();$('modelBox').hidden=false});
$('copyDraft').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(state().draft);text('saveStatus','Text kopiert.')}catch{$('draft').focus();$('draft').select();text('saveStatus','Text markiert – bitte manuell kopieren.')}});
$('finishWriting').addEventListener('click',()=>{if($('finishWriting').disabled)return;state().writing=true;save();writeUpdate();nav()});
$('freeSpeak').addEventListener('change',()=>{state().free=$('freeSpeak').checked;state().speaking=false;save();speakUpdate();nav()});
$('finishSpeaking').addEventListener('click',()=>{if($('finishSpeaking').disabled)return;state().speaking=true;save();speakUpdate();nav()});
$('prevStep').addEventListener('click',()=>{if(step>0)setStep(step-1);else if(idx>0){save();stop();idx--;step=2;render()}});
$('nextStep').addEventListener('click',()=>{if(step<2)setStep(step+1);else if(idx<data.length-1){save();stop();idx++;step=0;render()}});
window.addEventListener('pagehide',()=>{save();stop()});
render();
})();
