import { teamMark } from './team-mark.js';

const states = {
  hit: ['✓','Acertou'], miss: ['×','Errou'], possible: ['◌','Ainda possível'],
  pending: ['…','Pendente'], unpicked: ['−','Sem palpite opcional'], unknown: ['?','Sem evidência'],
};
const rounds = ['Quartas 1','Quartas 2','Quartas 3','Quartas 4','Semifinal 1','Semifinal 2','Grande Final','3º lugar opcional'];
function node(tag, cls, text) {
  const el = document.createElement(tag);
  el.className = cls;
  if (text != null) el.textContent = text;
  return el;
}

export function thumbnails(table) {
  const legend = node('div','mini-key');
  legend.hidden = true;
  for (const [key, [symbol,label]] of Object.entries(states)) {
    const entry = node('span','mini-'+key);
    const sign = node('b','',symbol);
    sign.setAttribute('aria-hidden','true');
    entry.append(sign,label);
    legend.append(entry);
  }
  table.after(legend);
  const tip = node('div','mini-tip');
  tip.hidden = true;
  tip.setAttribute('aria-hidden','true');
  document.body.append(tip);
  let anchor;
  function hide() { tip.hidden = true; anchor = null; }
  function show(target) {
    if (!target.isConnected) return;
    anchor = target;
    tip.textContent = target.getAttribute('aria-label');
    tip.hidden = false;
    const b = target.getBoundingClientRect(), t = tip.getBoundingClientRect();
    tip.style.left = Math.max(6, Math.min(innerWidth-t.width-6, b.left+(b.width-t.width)/2))+'px';
    tip.style.top = (b.top > t.height+10 ? b.top-t.height-6 : b.bottom+6)+'px';
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape') hide();});
  document.addEventListener('pointerdown',e=>{if(!anchor?.contains(e.target)) hide();});
  document.addEventListener('scroll',hide,true);
  window.addEventListener('resize',hide);
  function hint(button,label) {
    button.type = 'button';
    button.setAttribute('aria-label',label);
    button.onpointerenter = e=>{if(e.pointerType!=='touch') show(button);};
    button.onpointerleave = e=>{if(e.pointerType!=='touch' && anchor===button && !button.matches(':focus-visible')) hide();};
    button.onfocus = button.onclick = ()=>show(button);
    button.onblur = ()=>{if(anchor===button) hide();};
  }
  function paint({belt,phase,card},badges) {
    const playoff = phase.format==='bracket';
    if (!Array.isArray(badges) || badges.length !== (playoff?8:10)) {
      belt.textContent = '? Sem evidência dos palpites';
      return;
    }
    belt.replaceChildren();
    let i = 0;
    for (const [group,count] of (playoff?[4,2,1,1]:[2,6,2]).entries()) {
      const cluster = node('div','mini-group group-'+group);
      for(let j=0;j<count;j++,i++) {
        const badge = badges[i];
        const category = playoff ? rounds[i] : i<2?'3–0':i<8?'3–1 ou 3–2':'0–3';
        const result = card.marks?.[i];
        const key = !badge && playoff && i===7 && result==='unpicked' ? 'unpicked' :
          badge && Object.hasOwn(states,result) ? result : 'unknown';
        const [sign,status] = states[key];
        const button = node('button','mini-pick mini-'+key);
        button.id = 'pick-'+card.id+'-'+i;
        hint(button,[category,badge?.[0],status].filter(Boolean).join(' · '));
        if (badge) {
          const image = new Image(28,28);
          image.src = teamMark(badge[1]);
          image.alt = '';
          button.append(image);
        }
        button.append(node('span','',sign));
        cluster.append(button);
      }
      belt.append(cluster);
    }
  }

  // Share requests across quick toggles. Only immutable badge lists are reused.
  // Scores and states always come from the latest Geral response.
  const cache = new Map();
  function load(items) {
    const needed = items.filter(x=>!cache.has(x.key));
    if (needed.length) {
      const ids = needed.map(x=>x.card.id).join(',');
      const request = fetch('/api/ranking/geral?miniaturas='+encodeURIComponent(ids),
        {cache:'no-store',signal:AbortSignal.timeout(9000)}).then(r=>r.ok?r.json():null).catch(()=>null);
      for (const {key,card,phase} of needed) {
        const promise = request.then(rows=>{
          const found = Array.isArray(rows) && rows.find(r=>r.id===card.id && r.stage===phase.id && r.revision===card.revision);
          if (!found && cache.get(key)===promise) cache.delete(key);
          return found?.badges;
        });
        cache.set(key,promise);
      }
    }
    for (const item of items) {
      if (item.belt.querySelector('.mini-group')) continue;
      const pending = cache.get(item.key);
      item.belt.textContent = 'Carregando…';
      pending.then(badges=>{if(item.belt.isConnected) paint(item,badges);});
    }
  }
  function reset(rows) {
    hide();
    const valid = new Set(rows.flatMap(row=>Object.values(row.phases).map(c=>c.id+':'+c.revision)));
    for (const key of cache.keys()) if(!valid.has(key)) cache.delete(key);
  }
  return {load,hint,reset,update:()=>{legend.hidden=!table.querySelector('tr:not([hidden]) .mini-rails');}};
}
