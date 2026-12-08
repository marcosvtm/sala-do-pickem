import { confirmReview } from './config-review.js';
import { phasePath } from './major-phases.js';
import { modelAvailable } from './models.js';
import { shareButton } from './share.js';
import { bindParticipantChoice, rememberParticipant } from './participation.js';
import { cardSignature, editKey, prepareEditKey, readReceipt, tabDraftKey } from './card-access.js';

export { readReceipt } from './card-access.js';

export function bindSaving(current, stage, receipt, onOwner, editing, onDeadline, $ = id => document.getElementById(id), draftRevision, options = {}) {
  const hasPicks = options.hasPicks ?? (draft => draft.card.some(team => team >= 0));
  const complete = options.complete ?? (draft => !draft.card.includes(-1));
  const availableModel = options.availableModel ?? ((key, draft) => modelAvailable(stage.teams, key, draft, stage.modelStatus));
  const studyAvailable = options.studyAvailable ?? (draft => availableModel('study', draft));
  const form = $('saveCard'),
    input = form.elements.nick;
  const submit = $('saveButton'),
    message = $('saveMessage');
  const key = 'public-card:' + stage.id;
  form.querySelector('a').href = phasePath('/ranking', stage.id);
  let token = crypto.randomUUID(),
    saved,
    participantId = receipt?.participantId,
    pending = false,
    closeAt = stage.closesAt ?? Date.parse(stage.startsAt) - 3600000;
  // Also close an already-open tab. The authoritative check is inside the database insert.
  let offset = Number.isFinite(stage.serverTime) ? stage.serverTime - Date.now() : 0,
    timer, wasClosed, outstandingAtClose = false;
  let record, conflict = false, checking = false, checkRequired = false, problem = '', readGeneration = 0;
  let baseRevision = editing?.revision ?? draftRevision ?? receipt?.revision;
  if (editing) {
    token = editing.id;
    input.value = saved = editing.nick;
  } else if (receipt?.token) {
    token = receipt.token;
    input.value = receipt.nick || '';
    saved = receipt.saved;
  }
  const share = $('savedShare');
  const timerText = $('countdown');
  const closedLock = $('closedLock');
  const closeLabel = $('closingTime');
  const dialog = $('confirmCard');
  const confirm = $('confirmSave');
  if (options.consent) options.consent.onchange = () => { confirm.disabled = !options.consent.checked; };
  const existing = $('existingCard');
  const check = $('checkCardReceipt');
  checkRequired = !!saved || Boolean(receipt?.token && editKey(stage, token));
  let confirmedChoice = null, writesPaused = Boolean(stage.writesPaused), serverLocked = false;
  document.addEventListener('phase-card-writes', ({ detail }) => {
    if (detail.id === stage.id && writesPaused !== Boolean(detail.writesPaused)) {
      writesPaused = Boolean(detail.writesPaused);
      if (writesPaused && dialog.open) dialog.close();
      refresh();
    }
  });
  const picker = bindParticipantChoice(stage, editing, receipt, () => {
    existingCard(null);
    delete existing.dataset.card;
    refresh();
  }, $);
  const dateOptions = { timeZone: 'America/Cuiaba' };
  const closeDay = new Intl.DateTimeFormat('pt-BR', { ...dateOptions, day: '2-digit', month: '2-digit' });
  const closeHour = new Intl.DateTimeFormat('pt-BR', { ...dateOptions, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function ownerChanged() {
    share.hidden = !record;
    share.replaceChildren();
    if (record)
      share.append(
        shareButton(phasePath('/ranking#' + token, stage.id), 'Compartilhar cartão de ' + saved)
      );
    onOwner(editing?.nick || saved);
  }
  function countdown() {
    const seconds = Math.max(
      0,
      Math.ceil((closeAt - Date.now() - offset) / 1000)
    );
    const parts = [
      Math.floor(seconds / 3600),
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ];
    timerText.hidden = seconds === 0;
    closedLock.toggleAttribute('hidden', seconds > 0);
    if (seconds) timerText.textContent = parts.map((n) => String(n).padStart(2, '0')).join(':');
    const day = closeDay.format(closeAt), hour = closeHour.format(closeAt);
    closeLabel.textContent = seconds
      ? `Fechamento em ${day}, ${hour} (Cuiabá)`
      : `Fechado ${day} às ${hour} (UTC-4)`;
  }
  ownerChanged();
  countdown();
  setInterval(() => {
    if (!document.hidden) countdown();
  }, 1000);
  function remember() {
    const prior = readReceipt(stage);
    if (editing && prior?.token !== token) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({ token, nick: saved || input.value, saved, participantId,
          revision: record?.revision ?? baseRevision })
      );
    } catch {}
  }
  function feedback(text, link = false) {
    if (message.dataset.text === text && Boolean(message.querySelector('a')) === link) return;
    message.dataset.text = text;
    message.textContent = text;
    if (link) {
      const anchor = document.createElement('a');
      anchor.href = phasePath('/ranking#' + token, stage.id);
      anchor.textContent = 'Ver meu cartão';
      message.append(' ', anchor);
    }
  }
  const recordUrl = () => phasePath('/api/cards/' + encodeURIComponent(token), stage.id);
  function choice() {
    if (editing) return picker.choice();
    if (saved) return { nick: saved, id: participantId };
    return picker.choice();
  }
  async function readRecord() {
    const secret = editKey(stage, token);
    if (!secret) throw Error('Este navegador não tem a chave deste cartão. Confira o cartão no ranking.');
    const response = await fetch(recordUrl(), { cache: 'no-store', signal: AbortSignal.timeout(20000), headers: { 'X-Card-Key': secret } });
    if (response.status === 404) return null;
    if (response.status === 403) throw Error('A chave deste navegador não corresponde a este cartão. Use o navegador em que salvou.');
    if (!response.ok) throw Error('Leitura do cartão indisponível.');
    const result = await response.json();
    if (result.id !== token || result.settings?.stage !== stage.id || !Number.isSafeInteger(result.revision) || result.revision < 1)
      throw Error('A resposta não identifica a revisão deste cartão.');
    if (!result.owner) throw Error('A chave deste navegador não corresponde a este cartão.');
    return { nick: result.nick, revision: result.revision, signature: cardSignature(result.nick, result.settings) };
  }
  function accept(next, wrote = false) {
    const draft = current();
    const name = editing ? choice()?.nick : next.nick;
    const same = next.signature === cardSignature(name || '', draft);
    conflict = !wrote && !!baseRevision && next.revision !== baseRevision && !same;
    if (!conflict) baseRevision = next.revision;
    if (record?.revision !== next.revision) options.onInvalidate?.();
    record = next;
    saved = next.nick;
    participantId ||= token;
    checkRequired = false;
    if (!conflict && (readReceipt(stage)?.token === token || wrote)) remember();
    ownerChanged();
    return same;
  }
  async function verify() {
    if (pending) return;
    const read = ++readGeneration;
    checking = true;
    refresh();
    try {
      const next = await readRecord();
      if (read !== readGeneration) return;
      if (!next && saved) throw Error('O cartão deste recibo não foi encontrado no servidor.');
      if (next) accept(next);
      checkRequired = false;
      problem = '';
    } catch (err) {
      if (read !== readGeneration) return;
      checkRequired = true;
      problem = 'Registro não confirmado. ' + (err instanceof TypeError ? 'Confira a conexão e tente novamente.' : err.message);
    } finally {
      if (read === readGeneration) { checking = false; refresh(); }
    }
  }
  function existingCard(id) {
    existing.replaceChildren();
    existing.hidden = !id;
    if (!id) return;
    const view = document.createElement('a');
    view.href = phasePath('/ranking#' + id, stage.id);
    view.textContent = 'Ver cartão';
    existing.append('Já existe um cartão deste participante. ', view);
    if (editKey(stage, id) && Date.now() + offset < closeAt) {
      const edit = document.createElement('a');
      edit.href = phasePath('/?editar=' + id, stage.id);
      edit.textContent = 'Editar';
      existing.append(' · ', edit);
    }
  }
  function refresh() {
    clearTimeout(timer);
    const remaining = closeAt - (Date.now() + offset);
    const closed = remaining <= 0 || serverLocked;
    if (closed !== wasClosed) {
      if (closed) {
        const draft = current();
        const nick = choice()?.nick || '';
        outstandingAtClose = hasPicks(draft) &&
          (!record || record.signature !== cardSignature(nick, draft));
      }
      wasClosed = closed;
      form.hidden = closed;
      onDeadline(closed);
      if (closed && dialog.open) dialog.close();
    }
    const who = choice();
    const occupied = !saved && who?.cardId;
    if (existing.dataset.card !== (occupied || '')) {
      existing.dataset.card = occupied || '';
      existingCard(occupied);
    }
    const draft = current();
    const same = record && record.signature === cardSignature(who?.nick || '', draft);
    // Keep each tab's unsent draft against its own baseline when another tab confirms a newer revision.
    if (record && !closed && !editing && !checkRequired) {
      const draftKey = tabDraftKey(stage, token);
      try {
        if (same) sessionStorage.removeItem(draftKey);
        else sessionStorage.setItem(draftKey, JSON.stringify({ revision: baseRevision, settings: draft }));
      } catch {}
    }
    const available = availableModel(draft.model, draft);
    if (dialog.open) $('confirmCardStudy').hidden = studyAvailable(draft);
    $('saveModelUnavailable').hidden = available || closed;
    submit.disabled = closed || writesPaused || checking || checkRequired || conflict || pending ||
      same || Boolean(occupied) || !who?.nick || !complete(draft) || !available;
    submit.textContent = writesPaused ? 'Envio pausado' : pending ? 'Salvando…' :
      checking ? 'Conferindo…' : same && !checkRequired ? 'Cartão salvo' : saved ? 'Salvar alterações' : 'Salvar cartão';
    picker.setDisabled((!!saved && !editing) || pending || closed);
    $('anotherNick').hidden = !!editing || !saved || pending || checking || closed;
    check.hidden = !checkRequired || pending || checking;
    $('saveDeadline').textContent =
      (closed ? 'Salvamento encerrado em ' : 'Prazo: ') +
      new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: 'America/Cuiaba',
      }).format(closeAt) +
      ' (Cuiabá).';
    if (!closed)
      timer = setTimeout(refresh, Math.min(remaining + 20, 3600000));
    if (pending) feedback('Envio em andamento. Aguardando confirmação do servidor.');
    else if (checking) feedback('Conferindo a versão registrada…');
    else if (checkRequired) feedback((closed ? 'Prazo encerrado. ' : '') + (problem || 'Aguardando conferência do registro.'));
    else if (closed) {
      const accepted = record ? ' Vale o cartão de ' + saved + ' registrado na revisão ' + record.revision + '.' : '';
      const draft = outstandingAtClose ? ' O rascunho local não substitui o registro do grupo.' : '';
      feedback(record || outstandingAtClose ? 'Prazo encerrado.' + accepted + draft : '', !!record);
    }
    else if (conflict) {
      feedback('Outra aba atualizou o cartão para a revisão ' + record.revision + '. Seu rascunho foi mantido. Abra a edição atual para revisar antes de enviar.');
      if (!message.querySelector('a')) {
        const edit = document.createElement('a');
        edit.href = phasePath('/?editar=' + token, stage.id);
        edit.textContent = 'Abrir a revisão atual';
        message.append(' ', edit);
      }
    }
    else if (problem) feedback(problem);
    else if (same) feedback('Cartão de ' + saved + ' salvo. Revisão ' + record.revision + ' confirmada no servidor.', true);
    else if (record) feedback('Rascunho com alterações não registradas. A revisão ' + record.revision + ' continua valendo.', true);
    else feedback(hasPicks(draft) ? 'Rascunho local. Confirme o envio para registrar seu cartão.' : '');
  }
  input.oninput = () => {
    if (!saved) remember();
    if (!checkRequired) problem = '';
    refresh();
  };
  check.onclick = verify;
  $('anotherNick').onclick = () => {
    options.onInvalidate?.();
    ++readGeneration;
    saved = null;
    record = null;
    baseRevision = null;
    conflict = checkRequired = checking = false;
    problem = '';
    token = crypto.randomUUID();
    participantId = null;
    input.value = '';
    remember();
    ownerChanged();
    refresh();
    picker.reset();
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (submit.disabled || dialog.open || !form.reportValidity()) return;
    const who = choice();
    if (!who?.nick) return;
    const draft = current();
    confirmedChoice = { ...who, revision: record?.revision, signature: cardSignature(who.nick,draft) };
    dialog.querySelector('.confirm-review')?.remove();
    $('confirmNickHint').before(confirmReview(draft, stage.teams, form.querySelector('[data-reveal-note]')?.textContent));
    $('confirmNick').textContent = "Deseja realmente Salvar como '" + who.nick + "'?";
    $('confirmCardStudy').hidden = studyAvailable(current());
    confirm.textContent = 'Sim, salvar como ' + who.nick;
    if (options.consent) { options.consent.checked = false; confirm.disabled = true; }
    dialog.showModal();
    $('correctNick').focus({preventScroll:true});
    dialog.scrollTop = 0;
  });
  dialog.addEventListener('close', () => {
    confirmedChoice = null;
    if (dialog.returnValue === 'correct' && !wasClosed) {
      if (saved && !editing) $('anotherNick').focus();
      else picker.choose();
    }
    dialog.returnValue = '';
  });
  $('correctNick').onclick = () => dialog.close('correct');
  confirm.onclick = async () => {
    if (!dialog.open || !confirmedChoice || pending || (options.consent && !options.consent.checked)) return;
    const { nick, id: selectedId, revision } = confirmedChoice;
    dialog.close();
    if (checking || checkRequired || conflict || revision !== record?.revision ||
        writesPaused || serverLocked || Date.now() + offset >= closeAt ||
        !complete(current()) || !availableModel(current().model, current())) { refresh(); return; }
    const state = structuredClone(current());
    const submitted = cardSignature(nick, state);
    if (submitted !== confirmedChoice.signature) {
      feedback('O rascunho mudou. Confira as escolhas e confirme novamente.');
      return;
    }
    let secret;
    try {
      secret = revision ? editKey(stage, token) : prepareEditKey(stage, token);
      if (!secret) throw Error('Use o navegador em que você salvou o cartão.');
    } catch (err) {
      problem = 'Envio não realizado. ' + err.message;
      refresh();
      return;
    }
    options.onInvalidate?.();
    ++readGeneration;
    pending = true;
    problem = '';
    refresh();
    let writeError;
    try {
      const headers = { 'Content-Type': 'application/json', 'X-Card-Key': secret };
      if (!revision) {
        participantId = selectedId || token;
        remember();
      }
      const response = await fetch(
        revision ? recordUrl() : phasePath('/api/cards', stage.id),
        {
          method: revision ? 'PUT' : 'POST',
          signal: AbortSignal.timeout(20000),
          headers,
          body: JSON.stringify({
            id: token,
            nick,
            state,
            ...(!revision && { participantId: selectedId }), revision,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        if (data.cardId) picker.markExisting(data.cardId);
        if (data.refreshParticipants) picker.offerRefresh();
        if (data.message?.includes('prazo de salvamento desta fase terminou')) serverLocked = true;
        if (data.message?.includes('envio de cartões está pausado')) writesPaused = true;
        throw new Error(data.message);
      }
    } catch (err) {
      writeError = err instanceof TypeError ? 'Falha de conexão durante o envio.' : err.message;
    }
    try {
      const next = await readRecord();
      if (next?.signature === submitted) {
        const same = accept(next, true);
        rememberParticipant(participantId);
        document.dispatchEvent(new Event('card-receipt-changed'));
        if (editing && same) {
          if (readReceipt(stage)?.token === token) {
            try {
              sessionStorage.removeItem(tabDraftKey(stage, token));
              const shared = JSON.parse(localStorage.getItem(stage.id));
              if (!shared || cardSignature(nick, shared) === cardSignature(nick, editing.settings))
                localStorage.setItem(stage.id, JSON.stringify(state));
            } catch {}
          }
          if (new URL(location.href).searchParams.get('editar') === token)
            location.assign(phasePath('/ranking#' + token, stage.id));
        }
      } else {
        if (next) accept(next);
        problem = 'Envio não confirmado para estas escolhas. ' + (writeError || 'Confira o registro e tente novamente.');
      }
    } catch (err) {
      checkRequired = true;
      problem = 'Envio sem confirmação. ' + (writeError || 'Não foi possível conferir a revisão recebida.') + ' Confira o registro antes de reenviar.';
    } finally {
      pending = false;
      refresh();
    }
  };
  refresh();
  if (!wasClosed) picker.load();
  if (checkRequired) verify();
  fetch(phasePath('/api/stage', stage.id))
    .then((r) => (r.ok ? r.json() : null))
    .then((info) => {
      if (info) {
        writesPaused = Boolean(info.writesPaused);
        closeAt = info.closesAt;
        offset = info.serverTime - Date.now();
        refresh();
        countdown();
      }
    })
    .catch(() => {});
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && (record || checkRequired)) verify();
    else if (!document.hidden) refresh();
  });
  window.addEventListener('storage', event => {
    if (event.key === key && (readReceipt(stage)?.token === token || record)) verify();
  });
  return refresh;
}
