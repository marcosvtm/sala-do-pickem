// Só para o ensaio local. Mantém o controle original como fonte dos valores e eventos.
window.mountChoices=(edition,variant)=>{
  const lookup=new Map(edition.teams.map(t=>[t.id,t]));
  const menu=document.createElement('div');
  menu.id='choice-preview'; menu.className='choice-'+variant;
  menu.setAttribute('role','listbox');menu.hidden=true;
  document.body.append(menu);
  let source,trigger;
  function close(focus=true) {
    if(menu.hidden)return;
    menu.hidden=true;
    trigger.setAttribute('aria-expanded','false');
    if(focus)trigger.focus({preventScroll:true});
  }
  function position() {
    if(menu.hidden)return;
    const rect=trigger.getBoundingClientRect(),gap=6,pad=9;
    const width=Math.min(innerWidth-pad*2,Math.max(rect.width,variant==='A'?136:152));
    menu.style.width=width+'px';
    menu.style.left=Math.max(pad,Math.min(rect.right-width,innerWidth-pad-width))+'px';
    const above=rect.top-gap-pad,below=innerHeight-pad-rect.bottom-gap;
    menu.style.maxHeight=Math.max(40,Math.max(above,below))+'px';
    const up=below<menu.offsetHeight && above>below;
    menu.style.top=Math.max(pad,up?rect.top-menu.offsetHeight-gap:rect.bottom+gap)+'px';
  }
  function open(btn,select) {
    if(!menu.hidden && trigger===btn){close();return;}
    close(false);source=select;trigger=btn;
    btn.setAttribute('aria-expanded','true');
    menu.setAttribute('aria-label',btn.getAttribute('aria-label'));
    menu.replaceChildren();
    const options=[...select.options].filter(o=>!o.disabled);
    options.sort((a,b)=>Number(!a.value)-Number(!b.value));
    for(const o of options){
      const team=lookup.get(o.value),b=document.createElement('button');
      b.type='button';b.setAttribute('role','option');
      b.setAttribute('aria-selected',String(o.selected));b.tabIndex=-1;
      b.setAttribute('aria-label',team?.name||'Sem palpite');
      if(team) {
        const img=new Image();img.alt='';img.src='/assets/'+team.logo;
        b.append(img,team.short);
      } else {b.className='none';b.append('Sem palpite');}
      if(o.selected) {
        const check=document.createElement('span');
        check.textContent='✓';check.setAttribute('aria-hidden','true');b.append(check);
      }
      b.onclick=()=>{
        close();
        if(!select.disabled && [...select.options].some(x=>x.value===o.value)){
          select.value=o.value;select.dispatchEvent(new Event('change',{bubbles:true}));
        }
      };
      menu.append(b);
    }
    menu.hidden=false; position();
    (menu.querySelector('[aria-selected=true]')||menu.firstChild).focus({preventScroll:true});
  }
  for(const s of document.querySelectorAll('.po-slot select')){
    const b=document.createElement('button');b.className='pick-trigger';b.type='button';
    b.setAttribute('aria-controls',menu.id);b.setAttribute('aria-haspopup','listbox');b.setAttribute('aria-expanded','false');
    s.tabIndex=-1;s.setAttribute('aria-hidden','true');s.after(b);
    const sync=()=>{
      b.disabled=s.disabled;
      b.setAttribute('aria-label',s.getAttribute('aria-label')+' · '+s.selectedOptions[0]?.textContent);
      if(s===source && s.disabled)close(false);
    };
    sync();new MutationObserver(sync).observe(s,{childList:true,attributes:true});
    b.onclick=()=>open(b,s);
    b.onkeydown=ev=>{if(['ArrowDown','ArrowUp'].includes(ev.key)){ev.preventDefault();open(b,s);}};
  }
  menu.onkeydown=ev=>{
    const keys=['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End','Escape','Tab'];
    if(!keys.includes(ev.key))return;
    if(ev.key==='Tab'){close();return;}
    ev.preventDefault();
    if(ev.key==='Escape'){close();return;}
    const list=[...menu.children],idx=list.indexOf(document.activeElement);
    list[ev.key==='Home'?0:ev.key==='End'?list.length-1:(idx+(keys.indexOf(ev.key)<2?1:-1)+list.length)%list.length].focus();
  };
  document.addEventListener('pointerdown',ev=>{if(!menu.contains(ev.target)&&ev.target!==trigger)close(false);});
  window.addEventListener('resize',position);window.addEventListener('scroll',()=>close(false),{passive:true});
};
