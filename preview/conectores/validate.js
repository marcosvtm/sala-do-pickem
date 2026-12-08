// Independent DOM/SVG oracle. Does not consult the routing implementation.
export function verify() {
  const board = document.querySelector('.pa-board');
  const bounds = board.getBoundingClientRect();
  const assert = (ok,reason)=>{if(!ok)throw Error(innerWidth+'px '+reason)};
  const near=(a,b)=>Math.abs(a-b)<.12;
  const local = el=>{
    const r=el.getBoundingClientRect();
    return {l:r.left-bounds.left,r:r.right-bounds.left,t:r.top-bounds.top,b:r.bottom-bounds.top,
      y:r.top-bounds.top+r.height/2};
  };
  const obstacles = [...board.querySelectorAll('.pa-node:not(.pa-award),.pa-podium,.pa-step,.pa-note')]
    .filter(el=>el.getClientRects().length).map(local);
  const lines=[],points={};
  const all=[...board.querySelectorAll('.pa-links path')];
  let defined=0,bridges=0;
  assert(all.length===8 && new Set(all.map(p=>p.dataset.edge)).size===8,'arestas');
  assert(document.documentElement.scrollWidth<=innerWidth,'rolagem');
  for(const path of all) {
    const edge=path.dataset.edge,[from,to]=edge.split('-');
    const dest=board.querySelector('.pa-'+to),src=board.querySelector('.pa-'+from);
    const a=local(src),b=local(dest);
    const rows=[...src.querySelectorAll('[data-slot]')], targets=[...dest.querySelectorAll('[data-slot]')];
    const target=targets[+(from==='q2'||from==='q4'||from==='s2')];
    const chosen=rows.find(r=>r.dataset.team && r.dataset.team===target.dataset.team);
    const bronze=to==='bronze',style=getComputedStyle(path);
    assert((style.strokeDasharray!=='none')===bronze && style.stroke!=='none',edge+' traço');
    const start=path.getPointAtLength(0),end=path.getPointAtLength(path.getTotalLength());
    assert((near(a.l,start.x)||near(a.r,start.x)) && (near(b.l,end.x)||near(b.r,end.x)),edge+' borda');
    assert(Boolean(chosen)===path.classList.contains('pa-done'),edge+' estado');
    assert(style.stroke===(bronze?(chosen?'rgb(225, 173, 131)':'rgb(136, 110, 89)'):
      (chosen?'rgb(159, 185, 107)':'rgb(98, 112, 120)')),edge+' cor '+style.stroke);
    if(chosen){
      defined++;
      assert(near(start.y,local(chosen).y)&&near(end.y,local(target).y),edge+' centro da equipe');
      if(!bronze || rows.some(r=>r.ariaPressed==='true'))
        assert(chosen.ariaPressed===(bronze?'false':'true'),edge+' equipe');
    } else {
      const center=rs=>(local(rs[0]).y+local(rs[1]).y)/2;
      assert(Math.abs(start.y-center(rows))<=4.1 && Math.abs(end.y-center(targets))<=4.1,edge+' centro neutro');
    }
    let prev;
    points[edge]=[];
    for(const [,op,x,y] of path.getAttribute('d').matchAll(/([MLV])([\d.]+)(?:,([\d.]+))?/g)){
      const pos=op==='V'?[prev[0],+x]:[+x,+y];
      points[edge].push(pos);
      if(op==='M' && prev) {
        assert(bronze && near(pos[1]-prev[1],10),'passagem inferior');
        bridges++;
      }
      if(op!=='M'){
        const [l,r]=[pos[0],prev[0]].sort((a,b)=>a-b),[t,b]=[pos[1],prev[1]].sort((a,b)=>a-b);
        assert(near(l,r)||near(t,b),'ortogonal');
        assert(l>=1 && r<=bounds.width-1 && t>=1 && b<=bounds.height-1,'corte');
        for(const o of obstacles)assert(!(l<o.r-.1 && r>o.l+.1 && t<o.b-.1 && b>o.t+.1),edge+' cartão/texto');
        for(const v of lines)if(v.edge!==edge)
          assert(l>v.r+.1 || r<v.l-.1 || t>v.b+.1 || b<v.t-.1,edge+' interseção com '+v.edge);
        lines.push({edge,l,r,t,b});
      }
      prev=pos;
    }
  }
  if(!defined)for(const [a,b] of [['q1-s1','q3-s2'],['q2-s1','q4-s2'],['s1-final','s2-final'],['s1-bronze','s2-bronze']])
    points[a].forEach(([x,y],i)=>assert(near(x+points[b][i][0],bounds.width)&&near(y,points[b][i][1]),'simetria '+a));
  return {defined,bridges};
}
