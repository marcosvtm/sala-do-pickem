import { personalSettings } from './state.js';

// Compare the fields accepted for competition. Scenario locks belong to the local simulation.
export function cardSignature(nick, state) {
  if (state.stage === 'sg26-playoffs')
    return JSON.stringify([nick.normalize('NFKC').trim().replace(/\s+/g, ' '), state.stage,
      state.editionVersion, state.rulesVersion, state.acceptedRulesVersion, state.model, state.modelVersion ?? null,
      ...(state.model === 'custom' ? [state.configuration] : []),
      ...['q1','q2','q3','q4','s1','s2','final','bronze'].map(key => state.picks?.[key] ?? null)]);
  return JSON.stringify([nick.normalize('NFKC').trim().replace(/\s+/g, ' '), state.stage, state.card, state.model,
    personalSettings(state), !state.weights && !state.base ? state.description?.trim() || '' : '']);
}

export const tabDraftKey = (stage, id) => 'card-tab-draft:' + stage.id + ':' + id;
export function readTabDraft(stage, id) {
  try { return id && JSON.parse(sessionStorage.getItem(tabDraftKey(stage, id))); } catch { return null; }
}

// The public card ID is shareable. Only the separate, browser-local key authorizes changes.
const storageKey = (stage, id) => 'card-edit:' + stage.id + ':' + id;

export function editKey(stage, id) {
  try {
    return localStorage.getItem(storageKey(stage, id));
  } catch {
    return null;
  }
}
export function prepareEditKey(stage, id) {
  const existing = editKey(stage, id);
  if (existing) return existing;
  const key = crypto.randomUUID();
  try {
    localStorage.setItem(storageKey(stage, id), key);
  } catch {
    throw Error(
      'Permita o armazenamento neste navegador para guardar a chave do seu cartão.'
    );
  }
  return key;
}
export function forgetCard(stage, id) {
  try {
    localStorage.removeItem(storageKey(stage, id));
    const receiptKey = 'public-card:' + stage.id;
    const receipt = JSON.parse(localStorage.getItem(receiptKey));
    if (receipt?.token === id) localStorage.removeItem(receiptKey);
  } catch {
    /* The server has already removed the card. */
  }
}

export function readReceipt(stage) {
  try {
    return JSON.parse(localStorage.getItem('public-card:' + stage.id));
  } catch {
    return null;
  }
}
