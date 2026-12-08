// Substitui somente connection/draw na cópia isolada. Todas as coordenadas são do próprio quadro.
function draw(board, svg, panels, state, plan, pairs) {
  const bounds = board.getBoundingClientRect();
  const boxes = {};
  for (const key of keys) {
    const el = panels[key], r = el.getBoundingClientRect();
    const rows = [...el.querySelectorAll('[data-slot]')].map(row => {
      const rect = row.getBoundingClientRect();
      return rect.top + rect.height/2 - bounds.top;
    });
    boxes[key] = { left:r.left-bounds.left, right:r.right-bounds.left, top:r.top-bounds.top,
      bottom:r.bottom-bounds.top, rows, mid:(rows[0]+rows[1])/2 };
  }
  const mobile = Math.abs(boxes.q1.left-boxes.s1.left)<1;
  const effective = plan?.next ?? state;
  const route = plan ? [...plan.steps,plan.to] : [];
  svg.replaceChildren(...edges.map(([from,to]) => {
    const a = boxes[from], b = boxes[to], warm = to === 'bronze';
    const quarter = from.startsWith('q');
    const left = (quarter ? to : from) === 's1', sign = left ? 1 : -1;
    const slot = quarter ? (Number(from[1])-1)%2 : left ? 0 : 1;
    const id = axisSeats(pairs,effective,to)[slot];
    const index = id ? axisSeats(pairs,effective,from).indexOf(id) : -1;
    const defined = index >= 0;
    const width = a.right-a.left, outer = left ? a.left : a.right;
    const start = left ? a.right : a.left, end = left ? b.left : b.right;
    let points;
    if (mobile && quarter) {
      // One exterior rail per column. The adjacent quarter takes the short gap.
      const rail = outer-sign*7, stem = outer+sign*width*.25;
      points = slot ? [[stem,a.bottom],[stem,b.top]] :
        [[outer,a.mid],[rail,a.mid],[rail,b.mid],[outer,b.mid]];
    } else if (mobile || warm) {
      // The v70 lower exits keep third place separate from the title.
      const x = mobile ? outer+sign*width*(warm ? .04 : .12) : start-sign*width*.25;
      points = [[x,a.bottom],[x,b.rows[slot]],[end,b.rows[slot]]];
    } else {
      const y = defined ? a.rows[index] : a.mid;
      const target = defined ? b.rows[slot] : b.mid+(quarter ? (slot ? 4 : -4) : 0);
      const mid = (start+end)/2, level = (y+target)/2;
      // A horizontal stroke fits inside both rows for small offsets.
      points = Math.abs(y-target)<=18 ? [[start,level],[end,level]] :
        [[start,y],[mid,y],[mid,target],[end,target]];
    }
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const active = route.includes(from) && route[route.indexOf(from)+1] === to;
    path.setAttribute('class',[warm?'pa-warm':'',defined?'pa-done':'',active?'pa-route':
      plan?.replaced.includes(from)?'pa-broken':''].join(' '));
    path.setAttribute('d','M'+points.join('L'));
    path.dataset.edge = from+'-'+to;
    return path;
  }));
}
