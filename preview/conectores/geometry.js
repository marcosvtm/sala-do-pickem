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
  const paths = edges.map(([from,to]) => {
    const a = boxes[from], b = boxes[to], warm = to === 'bronze';
    const quarter = from.startsWith('q');
    const left = (quarter ? to : from) === 's1', sign = left ? 1 : -1;
    const slot = quarter ? (Number(from[1])-1)%2 : left ? 0 : 1;
    const id = axisSeats(pairs,effective,to)[slot];
    const index = id ? axisSeats(pairs,effective,from).indexOf(id) : -1;
    const defined = index >= 0;
    // Neutral ports straddle the row divider where two edges share a side.
    const offset = quarter ? 0 : (warm !== mobile ? 4 : -4);
    const y = defined ? a.rows[index] : a.mid+offset;
    const endY = defined ? b.rows[slot] : b.mid+(quarter ? (slot ? 4 : -4) : 0);
    const side = (box,outer) => left === outer ? box.left : box.right;
    const x = side(a,mobile), end = side(b,!(mobile && quarter));
    let points;
    if (!mobile) {
      const gap = Math.abs(side(boxes.final,true)-x);
      const rail = quarter ? (x+end)/2 : x+sign*gap*(warm ? .32 : .68);
      points = [[x,y],[rail,y],[rail,endY],[end,endY]];
    } else {
      const outer = Math.min(20,left ? x : bounds.width-x);
      if (quarter) {
        // Nested turns in the gap above the semi. The two inputs enter from
        // the centre, leaving the outside edge free for the two outputs.
        const lower = boxes[left?'q2':'q4'];
        const rail = x-sign*outer*(slot ? .32 : .72);
        const gutter = Math.min(18,Math.abs(bounds.width/2-end));
        const inner = end+sign*gutter*(slot ? .76 : .26);
        const cross = lower.bottom+(b.top-lower.bottom)*(slot ? .21 : .42);
        points = [[x,y],[rail,y],[rail,cross],[inner,cross],[inner,endY],[end,endY]];
      } else {
        const otherY = warm ? axisSeats(pairs,effective,'final')[slot] : axisSeats(pairs,effective,'bronze')[slot];
        const otherIndex = otherY ? axisSeats(pairs,effective,from).indexOf(otherY) : -1;
        const upper = defined ? index===0 : otherIndex>=0 ? otherIndex===1 : warm;
        const rail = x-sign*outer*(upper ? .73 : .30);
        points = [[x,y],[rail,y],[rail,endY],[end,endY]];
      }
    }
    return {from,to,warm,defined,points};
  });
  // The order can be reversed on one or both sides. Interrupt only the
  // dashed bronze underpass at the actual intersection, keeping title solid.
  svg.replaceChildren(...paths.map(({from,to,warm,defined,points}) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    const active = route.includes(from) && route[route.indexOf(from)+1] === to;
    let d = 'M'+points.join('L');
    if (warm) {
      const title = paths.find(p=>p.from===from && !p.warm).points;
      const [start,[x,y],[,bottom],end] = points;
      for (const i of [0,2]) {
        const [ax,cy] = title[i], [bx] = title[i+1];
        if (cy>y && cy<bottom && x>Math.min(ax,bx) && x<Math.max(ax,bx)) {
          d = 'M'+start+'L'+[x,y]+'V'+(cy-5)+'M'+[x,cy+5]+'V'+bottom+'L'+end;
        }
      }
    }
    path.setAttribute('class',[warm?'pa-warm':'',defined?'pa-done':'',active?'pa-route':
      plan?.replaced.includes(from)?'pa-broken':''].join(' '));
    path.setAttribute('d',d);
    path.dataset.edge = from+'-'+to;
    return path;
  }));
}
