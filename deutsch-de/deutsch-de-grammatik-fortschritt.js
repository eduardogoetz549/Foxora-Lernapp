(() => {
 let data={};
 function getGrammar(){const rows=[];for(const level of [1,2,3]){try{const x=JSON.parse(window.FoxoraStore.getItem('foxora-de-de-grammar-v'+level)||'{}');if(x&&typeof x==='object')for(const [k,v] of Object.entries(x))rows.push([k,v,level,"grammar"]);}catch{}}try{const x=JSON.parse(window.FoxoraStore.getItem("foxora-de-de-alltag-v1")||"{}");for(const [k,v] of Object.entries(x)){const m=k.match(/^(.*)-([1-3])$/);if(m)rows.push([m[1],v,Number(m[2]),"alltag"]);}}catch{}for(const level of [1,2,3]){try{const x=JSON.parse(window.FoxoraStore.getItem("foxora-de-de-lesen-v"+level)||"{}");for(const [k,v] of Object.entries(x))rows.push([k,v,level,"lesen"]);}catch{}}return rows;}
 const $=id=>document.getElementById(id);
 const original=window.refresh;
 function update(){
  if(original)original();
  data=getGrammar();
  const grammarTitles=window.FoxoraGrammarTitles||{};const alltagTitles=window.FoxoraAlltagTitles||{};
  const today=dayKey();
  const startToday=stats.days[today]?.rounds||0;
  const startTotal=stats.rounds||0;
  let grammarToday=0,total=0,answers=stats.days[today]?.answers||0;
  const allDays={...stats.days};
  let completed=0,alltagCompleted=0,readingCompleted=0,open=0;
  const topics=[],todayTopics=[];
  for(const [k,v,level,kind] of data){
    const titles=kind==="grammar"?grammarTitles:alltagTitles;
    if(!titles[k]||!v||!v.rounds)continue;
    total+=v.rounds;grammarToday+=v.days?.[today]?.rounds||0;answers+=v.days?.[today]?.answers||0;if(kind==="alltag")alltagCompleted++;else if(kind==="lesen")readingCompleted++;else completed++;
    const n=Array.isArray(v.open)?v.open.length:0;open+=n;
    topics.push((kind==='lesen'?'Leseverstehen · ':kind==='alltag'?'Alltag · ':'Grammatik · ')+titles[k]+' · Niveau '+level+' · '+v.rounds+' Runde(n)'+(n?' · '+n+' offene Fehler':''));
    if(v.days?.[today]?.rounds)todayTopics.push((kind==='lesen'?'Leseverstehen · ':kind==='alltag'?'Alltag · ':'Grammatik · ')+titles[k]+' · Niveau '+level+' · '+v.days[today].rounds+' Runde(n)');
    for(const [d,s] of Object.entries(v.days||{}))if(s.rounds)allDays[d]={rounds:1};
  }
  try{const units=JSON.parse(window.FoxoraStore.getItem('foxora-de-de-unit-v1')||'{}');for(const [level,u] of Object.entries(units)){if(!u?.rounds)continue;total+=u.rounds;grammarToday+=u.days?.[today]?.rounds||0;answers+=u.days?.[today]?.answers||0;topics.push('15-Minuten-Einheit · Niveau '+level+' · '+u.rounds+' Runde(n)');if(u.days?.[today]?.rounds)todayTopics.push('15-Minuten-Einheit · Niveau '+level+' · '+u.days[today].rounds+' Runde(n)');for(const [d,v] of Object.entries(u.days||{}))if(v.rounds)allDays[d]={rounds:1};}}catch{}
  $('dGoal').textContent=answers+'/20';$('dGoalFill').style.width=Math.min(100,answers/20*100)+'%';
  let streak=0,walk=new Date();if(!allDays[today]?.rounds)walk.setDate(walk.getDate()-1);while(allDays[dayKey(walk)]?.rounds){streak++;walk.setDate(walk.getDate()-1)}$('dStreak').textContent=streak;
  function render(el,headline,items){el.replaceChildren();const p=document.createElement('p');p.textContent=headline;el.append(p);if(items.length){const list=document.createElement('ul');list.style.cssText='list-style:none;margin-top:.8rem;line-height:1.65';for(const t of items){const li=document.createElement('li');li.textContent=t;list.append(li)}el.append(list)}}
  render($('todayCompletedList'),startToday+grammarToday+' Runde(n) heute',[...(startToday?['Start bei null · '+startToday+' Runde(n)']:[]),...todayTopics]);
  render($('totalCompletedList'),startTotal+total+' Runde(n) insgesamt · '+completed+'/45 Grammatik- und '+alltagCompleted+'/18 Alltag- und '+readingCompleted+'/18 Lese-Lerneinheiten',[...(startTotal?['Start bei null · '+startTotal+' Runde(n)']:[]),...topics]);
  const existing=$('errorSummary').textContent;
  $('errorSummary').textContent=existing+' · Grammatik, Alltag und Leseverstehen: '+open+' offene Aufgaben. Öffne das jeweilige Thema, um die Fehler zu wiederholen.';
 }
 window.refresh=update;update();window.addEventListener('pageshow',update);window.addEventListener('storage',update);
})();
