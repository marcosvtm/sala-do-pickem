import { editKey } from './card-access.js';
import { phasePath } from './major-phases.js';

export const revealNote = 'Cartão registrado. Palpites disponíveis após o fechamento das inscrições.';
export function lockIcon() {
  const icon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  for (const [key,value] of Object.entries({width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':2,'aria-hidden':true}))
    icon.setAttribute(key,value);
  icon.innerHTML = '<rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0110 0v3M12 14v4"/>';
  return icon;
}

export function lockedRow(card) {
  const row = document.createElement('details');
  row.id = card.id;
  row.className = 'sealed-entry';
  const summary = document.createElement('summary');
  const nick = document.createElement('strong');
  nick.textContent = card.nick;
  summary.setAttribute('aria-label',card.nick + ' · ' + revealNote);
  summary.append(nick,lockIcon());
  const note = document.createElement('p');
  note.className = 'hint';
  note.textContent = revealNote + ' Para consultar o seu, use o navegador em que salvou.';
  row.append(summary,note);
  return row;
}

// A list is always public. Only hydrate this device's entries from separate,
// authorized reads. Never add a credential to the URL, shared link or list.
export async function ownEntries(phase,data,signal) {
  if (!data.sealed) return;
  await Promise.all(data.cards.map(async card => {
    const key = editKey(phase,card.id);
    if (!key) return;
    try {
      const res = await fetch(phasePath('/api/cards/'+encodeURIComponent(card.id),phase.id),{
        cache:'no-store',redirect:'error',signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(8500)]) : AbortSignal.timeout(8500),
        headers:{'X-Card-Key':key}
      });
      if (!res.ok) return;
      const own = await res.json();
      if (own.owner && own.id === card.id && own.settings?.stage === phase.id && editKey(phase,card.id) === key)
        Object.assign(card,own,{sealed:false,hasEditKey:true,place:null,hits:0});
    } catch { /* Keep the entry sealed until a successful refresh. */ }
  }));
}

export function nextRead(data) {
  return data.sealed ? Math.max(1500,Math.min(60000,data.closesAt-data.serverTime+100)) : 60000;
}
