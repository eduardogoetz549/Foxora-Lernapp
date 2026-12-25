(() => {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = [...document.querySelectorAll('[role="tabpanel"]')];
  function select(i, focus = false, updateHash = true) {
    tabs.forEach((t,j) => { const active = i===j; t.classList.toggle('active',active); t.setAttribute('aria-selected',String(active)); t.tabIndex=active?0:-1; panels[j].classList.toggle('active',active); panels[j].hidden=!active; });
    if(focus) tabs[i].focus();
    if(updateHash) { try { history.replaceState(null,'','#niveau-'+(i+1)); } catch(_){} }
  }
  tabs.forEach((t,i) => {
    t.addEventListener('click',()=>select(i));
    t.addEventListener('keydown',event=>{let j=i;if(event.key==='ArrowRight')j=(i+1)%tabs.length;else if(event.key==='ArrowLeft')j=(i+tabs.length-1)%tabs.length;else if(event.key==='Home')j=0;else if(event.key==='End')j=tabs.length-1;else return;event.preventDefault();select(j,true);});
  });
  function fromHash(){const match=location.hash.match(/^#niveau-([1-3])$/);select(match?Number(match[1])-1:0,false,false);}
  fromHash();window.addEventListener('hashchange',fromHash);
  const search=document.getElementById('verbSearch');
  if(search) search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase('de');let count=0;document.querySelectorAll('.reference-table tbody tr').forEach(row=>{const match=row.textContent.toLocaleLowerCase('de').includes(q);row.hidden=!match;if(match)count++;});document.getElementById('verbCount').textContent=count+' Verben gefunden.';});
})();