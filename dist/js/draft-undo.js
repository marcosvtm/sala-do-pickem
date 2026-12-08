// One reversible replacement, scoped to this tab, this phase and this assessment.
export function draftUndo(trigger, stageId, current, restore) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'text-btn undo-suggestion';
  button.textContent = 'Desfazer sugestão';
  button.hidden = true;
  trigger.after(button);
  let snapshot;
  function clear() {
    snapshot = null;
    button.hidden = true;
  }
  function check() {
    if (snapshot && snapshot.after !== JSON.stringify(current())) clear();
  }
  button.onclick = () => {
    check();
    if (!snapshot) return;
    const { before } = snapshot;
    clear();
    restore(before);
    trigger.focus();
  };
  window.addEventListener('storage', event => {
    if (!event.key || event.key.includes(stageId)) clear();
  });
  window.addEventListener('pagehide', clear);
  return {clear, check, offer(before) {
    snapshot = { before: structuredClone(before), after: JSON.stringify(current()) };
    button.hidden = false;
    button.focus();
  }};
}
