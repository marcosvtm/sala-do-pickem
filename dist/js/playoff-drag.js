// Pointer gestures share a single commit path. Taps, scrolling outside logos and keyboard clicks stay native.
export function bindPlayoffDrag(tree, {enabled, routes, drop}) {
  let gesture, frame, ghost, hovered, suppressClick = false;
  const selector = '[data-destination]';
  function targetAt(x, y) {
    const target = document.elementFromPoint(x, y)?.closest(selector);
    return target && tree.contains(target) && gesture.routes.get(target.dataset.destination) ? target : null;
  }
  function track() {
    if (!gesture?.dragging) return;
    if (!enabled()) { cancel(); return; }
    const { x, y } = gesture;
    const edge = Math.min(72, innerHeight / 8);
    const speed = y < edge ? -Math.ceil((edge - y) / 5) :
      y > innerHeight - edge ? Math.ceil((y - innerHeight + edge) / 5) : 0;
    if (speed) window.scrollBy({top: speed, behavior:'instant'});
    ghost.style.transform = 'translate(' + (x + 10) + 'px,' + (y - 25) + 'px)';
    const target = targetAt(x, y);
    if (target !== hovered) {
      hovered?.classList.remove('po-over');
      target?.classList.add('po-over');
      hovered = target;
    }
    frame = requestAnimationFrame(track);
  }
  function cancel() {
    if (!gesture) return;
    const { id, listeners, dragging } = gesture;
    gesture = null;
    listeners.abort();
    cancelAnimationFrame(frame);
    if (tree.hasPointerCapture(id)) tree.releasePointerCapture(id);
    if (dragging) {
      ghost.remove();
      tree.querySelectorAll('.po-target,.po-over').forEach(el => el.classList.remove('po-target','po-over'));
      tree.classList.remove('po-dragging');
      hovered = null;
    }
  }
  // A synthesized click may follow pointerup even if the drop did not commit.
  tree.addEventListener('click', e => {
    if (suppressClick && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  tree.addEventListener('pointerdown', start => {
    if (gesture || !start.isPrimary || start.button !== 0) return;
    suppressClick = false;
    const row = start.target.closest('.po-team[data-team]');
    if (!row || row.disabled || !enabled()) return;
    const touch = start.pointerType === 'touch';
    const canDrag = !touch || Boolean(start.target.closest('img'));
    const listeners = new AbortController(), options = {signal:listeners.signal};
    const id = start.pointerId, team = row.dataset.team;
    gesture = { id, listeners, x:start.clientX, y:start.clientY, dragging:false };
    window.addEventListener('pointermove', e => {
      if (e.pointerId !== id) return;
      if (!gesture.dragging) {
        if (Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY) < 7) return;
        if (!canDrag) { cancel(); return; }
        if (!enabled()) { cancel(); return; }
        gesture.dragging = true;
        suppressClick = true;
        gesture.routes = routes(team);
        tree.setPointerCapture(id);
        tree.classList.add('po-dragging');
        tree.querySelectorAll(selector).forEach(el =>
          el.classList.toggle('po-target', Boolean(gesture.routes.get(el.dataset.destination))));
        ghost = row.querySelector('img').cloneNode();
        ghost.className = 'po-drag-logo'; document.body.append(ghost);
        frame = requestAnimationFrame(track);
      }
      e.preventDefault();
      gesture.x = e.clientX; gesture.y = e.clientY;
    }, {...options, passive:false});
    window.addEventListener('pointerup', e => {
      if (e.pointerId !== id) return;
      const tap = touch && !gesture.dragging && enabled() && row.isConnected &&
        Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY) < 7;
      const target = gesture.dragging && enabled() && targetAt(e.clientX,e.clientY);
      cancel();
      if (target) drop(team,target.dataset.destination);
      // Some touch browsers suppress the next synthesized mouse click after a drag.
      // Dispatch the same button action once for an actual stationary tap.
      else if (tap) { suppressClick = true; row.click(); }
    }, options);
    window.addEventListener('pointercancel', e => { if (e.pointerId === id) cancel(); }, options);
    tree.addEventListener('lostpointercapture', e => { if (e.target === tree && e.pointerId === id) cancel(); }, options);
    window.addEventListener('blur',cancel,options);
    window.addEventListener('keydown',e => { if (e.key === 'Escape') cancel(); },options);
    document.addEventListener('visibilitychange',() => { if (document.hidden) cancel(); },options);
  });
  return cancel;
}
