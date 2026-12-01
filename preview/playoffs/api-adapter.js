// Installed only by the explicit loopback rehearsal. The portable preview
// continues to use localStorage receipts and sends no HTTP requests.
export async function installPreviewRepository() {
  if (location.hostname !== '127.0.0.1') throw Error('Utilize o ensaio local.');
  const stage = 'sg26-playoffs';
  const credentialName = 'rehearsal:playoffs:owner';
  async function request(url, options = {}) {
    const response = await fetch(url, { cache: 'no-store', ...options });
    const payload = await response.json();
    if (!response.ok)
      throw Error(payload.message || 'Falha ao conferir o cartão.');
    return payload;
  }
  const edition = await request('/api/playoffs/edition');
  if (!edition.rosterConfirmed || !Array.isArray(edition.quarters))
    throw Error('Chave isolada indisponível.');
  function owned() {
    return JSON.parse(localStorage.getItem(credentialName));
  }
  const cardUrl = (id) =>
    '/api/cards' + (id ? '/' + encodeURIComponent(id) : '') + '?stage=' + stage;
  const link = (id) => '/?cartao=' + encodeURIComponent(id) + '#recibo';
  async function read(id) {
    const owner = owned();
    const saved = await request(
      cardUrl(id),
      owner?.id === id ? { headers: { 'X-Card-Key': owner.key } } : {},
    );
    if (saved.settings.stage !== stage) throw Error('Outra fase.');
    return {
      id: saved.id,
      revision: saved.revision,
      nick: saved.nick,
      owner: saved.owner === true,
      picks: saved.settings.picks,
      at: saved.serverTime,
      rulesVersion: saved.settings.rulesVersion,
    };
  }
  async function save({ nick, picks }, original) {
    let owner = owned();
    if (original && (!original.owner || owner?.id !== original.id))
      throw Error('Este link permite apenas consultar o cartão.');
    if (!owner) {
      owner = { id: crypto.randomUUID(), key: crypto.randomUUID() };
      localStorage.setItem(credentialName, JSON.stringify(owner));
    }
    const state = {
      stage,
      picks,
      model: 'manual',
      editionVersion: edition.editionVersion,
      rulesVersion: edition.rulesVersion,
      acceptedRulesVersion: edition.rulesVersion,
    };
    const body = {
      id: owner.id,
      nick,
      participantId: null,
      state,
      ...(original && { revision: original.revision }),
    };
    await request(cardUrl(original?.id), {
      method: original ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Card-Key': owner.key },
      body: JSON.stringify(body),
    });
    const saved = await read(owner.id);
    if (
      !saved.owner ||
      saved.nick !== nick ||
      !Object.keys(picks).every((k) => saved.picks[k] === picks[k])
    )
      throw Error('A API não confirmou os mesmos picks.');
    return saved;
  }
  const [a, , c, , e, , g] = edition.quarters.flat();
  const selected = new URL(location.href).searchParams.get('cartao');
  window.previewPlayoffRepository = {
    edition,
    read,
    save,
    link,
    initialReceipt: selected ? await read(selected) : null,
    teamById: Object.fromEntries(
      edition.teams.map((t) => [t.id, [t.id, t.name, t.logo]]),
    ),
    sample: { q1: a, q2: c, q3: e, q4: g, s1: a, s2: e, final: a, bronze: g },
  };
}
