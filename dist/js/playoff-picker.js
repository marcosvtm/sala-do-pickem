// The native controls own the values and the change handler, including optional bronze.
// A single floating list is mounted outside the dashboard's containers while in use.
export function mountPlayoffPicker(tree, teams) {
  const menu = document.createElement('div');
  menu.id = 'po-pick-options';
  menu.setAttribute('role', 'listbox');
  const triggers = new Map();
  let current, listeners;

  function close(restoreFocus = true) {
    if (!current) return;
    const trigger = triggers.get(current);
    current = null;
    listeners.abort();
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-controls');
    menu.remove();
    if (restoreFocus && !trigger.disabled) trigger.focus({preventScroll: true});
  }

  function position() {
    if (!current) return;
    const rect = triggers.get(current).getBoundingClientRect();
    const vp = window.visualViewport;
    const x = vp?.offsetLeft ?? 0, y = vp?.offsetTop ?? 0;
    const w = vp?.width ?? document.documentElement.clientWidth;
    const h = vp?.height ?? window.innerHeight;
    if (!rect.width || rect.bottom <= y || rect.top >= y + h) return close(false);
    const gap = 6, pad = 9;
    const width = Math.min(w - 2 * pad, Math.max(rect.width, 136));
    menu.style.width = width + 'px';
    menu.style.left = Math.max(x + pad, Math.min(rect.right - width, x + w - pad - width)) + 'px';
    const above = rect.top - y - gap - pad, below = y + h - rect.bottom - gap - pad;
    const room = Math.max(above, below);
    menu.style.maxHeight = Math.min(h - 2 * pad, Math.max(58, room)) + 'px';
    const height = menu.offsetHeight;
    const top = below < height && above > below ? rect.top - height - gap : rect.bottom + gap;
    menu.style.top = Math.max(y + pad, Math.min(top, y + h - pad - height)) + 'px';
  }

  function sync(select) {
    const trigger = triggers.get(select);
    trigger.disabled = select.disabled;
    trigger.setAttribute('aria-label', select.getAttribute('aria-label') + ' · ' + select.selectedOptions[0].textContent);
    if (current === select) close(!select.disabled);
  }

  function focusOption(item) {
    item.focus({ preventScroll:true });
    const row = item.getBoundingClientRect(), box = menu.getBoundingClientRect();
    if (row.top < box.top) menu.scrollTop -= box.top - row.top + 5;
    if (row.bottom > box.bottom) menu.scrollTop += row.bottom - box.bottom + 5;
  }

  function open(select, fromEnd = false) {
    if (current === select) return close();
    close(false);
    current = select;
    const trigger = triggers.get(select);
    trigger.setAttribute('aria-expanded', 'true');
    trigger.setAttribute('aria-controls', menu.id);
    menu.setAttribute('aria-label', select.getAttribute('aria-label'));
    menu.replaceChildren();
    const choices = Array.from(select.options).filter(option => !option.disabled);
    choices.sort((a, b) => Number(!a.value) - Number(!b.value));
    for (const option of choices) {
      const team = teams.get(option.value);
      const item = document.createElement('button');
      item.type = 'button';
      item.tabIndex = -1;
      item.setAttribute('role', 'option');
      item.setAttribute('aria-label', option.textContent);
      item.setAttribute('aria-selected', String(option.selected));
      if (team) {
        const image = new Image(30, 30);
        image.alt = '';
        image.draggable = false;
        image.src = '/assets/' + encodeURIComponent(team.logo);
        item.append(image, team.short || team.name);
      } else {
        item.className = 'po-no-pick';
        item.append(option.textContent);
      }
      if (option.selected) {
        const mark = document.createElement('span');
        mark.setAttribute('aria-hidden', 'true');
        mark.textContent = '✓';
        item.append(mark);
      }
      item.onclick = () => {
        if (current !== select || select.disabled || !select.contains(option)) return;
        close();
        if (select.value === option.value) return;
        select.value = option.value;
        select.dispatchEvent(new Event('change', {bubbles:true}));
      };
      menu.append(item);
    }
    document.body.append(menu);
    listeners = new AbortController();
    const { signal } = listeners;
    const outside = e => {
      if (!menu.contains(e.target) && !trigger.contains(e.target)) close(false);
    };
    document.addEventListener('pointerdown', outside, {signal});
    document.addEventListener('focusin', outside, {signal});
    window.addEventListener('blur', () => close(false), {signal});
    for (const target of [window, window.visualViewport]) {
      target?.addEventListener('resize', position, {signal});
      target?.addEventListener('scroll', position, {signal, passive:true});
    }
    position();
    if (current) focusOption(menu.querySelector('[aria-selected=true]') ||
      (fromEnd ? menu.lastElementChild : menu.firstElementChild));
  }

  menu.onkeydown = event => {
    if (event.key === 'Tab') return close();
    if (event.key === 'Escape') {
      event.preventDefault();
      return close();
    }
    const list = Array.from(menu.children), index = list.indexOf(document.activeElement);
    const next = {
      ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1,
      Home: 0, End: list.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    focusOption(list[(next + list.length) % list.length]);
  };

  for (const select of tree.querySelectorAll('.po-slot select')) {
    const trigger = document.createElement('button');
    trigger.className = 'po-pick-trigger';
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.onclick = () => open(select);
    trigger.onkeydown = event => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        open(select, event.key === 'ArrowUp');
      }
    };
    triggers.set(select, trigger);
    sync(select);
    select.after(trigger);
    if (document.activeElement === select) trigger.focus({preventScroll:true});
    select.tabIndex = -1;
    select.setAttribute('aria-hidden','true');
  }
  return { sync, close };
}
