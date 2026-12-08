// Export only on request. No network calls other than existing same-origin artwork.
async function picture(file) {
  const img = new Image();
  img.src = '/assets/'+file+'.svg';
  await img.decode();
  return img;
}
export async function posterCanvas(entry) {
  const [lion,laurels,cup] = await Promise.all(['singapore-lion','champion-laurels','singapore-trophy-mark'].map(picture));
  const winners = entry.rows.filter(p=>p.place===1);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  const c = canvas.getContext('2d');
  const font = (size,weight=750)=>{ c.font = weight+' '+size+'px system-ui, sans-serif'; };
  const lines = [];
  font(80);
  for (const winner of winners) {
    let line='';
    for (const symbol of new Intl.Segmenter('pt-BR',{granularity:'grapheme'}).segment(winner.nick)) {
      if (c.measureText(line+symbol.segment).width>920) { lines.push(line); line=''; }
      line+=symbol.segment;
    }
    lines.push(line);
  }
  canvas.height = Math.max(1200, 890 + 104*lines.length);
  const h = canvas.height;
  const bg = c.createLinearGradient(0,0,1080,h);
  bg.addColorStop(0,'#101819');bg.addColorStop(.5,'#202828');bg.addColorStop(1,'#111719');
  c.fillStyle=bg;c.fillRect(0,0,1080,h);
  const glow=c.createRadialGradient(540,357,0,540,357,564);
  glow.addColorStop(0,'#b8803170');glow.addColorStop(1,'#b8803100');
  c.fillStyle=glow;c.fillRect(0,0,1080,h);
  c.strokeStyle='#efd49824';c.lineWidth=2;
  for(const r of [220,276,339,409,496]){
    c.beginPath();c.arc(540,345,r,0,2*Math.PI);c.stroke();
  }
  const gold='#f6d58f',white='#f5f6ef';
  function line(text,y,size,color=white) {
    c.textAlign='center';font(size);c.fillStyle=color;c.fillText(text,540,y,964);
  }
  c.drawImage(lion,50,40,54,62);
  c.fillStyle=white;font(34);c.fillText('Pick’em dos Broxinhas',125,83);
  c.textAlign='right';c.fillStyle=gold;c.fillText(entry.edition,1026,83);
  c.drawImage(laurels,272,202,536,306);
  c.drawImage(cup,408,134,264,330);
  line(winners.length===1?'VITÓRIA NO GRUPO':'VITÓRIA COMPARTILHADA',576,36,gold);
  const gap=(h-890-104*lines.length)/2;
  lines.forEach((name,i)=>line(name,693+gap+i*104,80));
  line(winners[0].points+' / 45 pontos',h-166,68,gold);
  line(winners[0].challenges+' de 10 desafios',h-98,38);
  if(entry.status==='ensaio')line('DEMONSTRAÇÃO · DADOS FICTÍCIOS',h-30,24,gold);
  return canvas;
}
export async function downloadPoster(entry) {
  const canvas=await posterCanvas(entry);
  const image=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!image) throw Error('Falha ao gerar imagem');
  const a=document.createElement('a');
  a.href=URL.createObjectURL(image);
  a.download=(entry.status==='ensaio'?'ensaio-':'')+'broxinhas-singapura-2026-v'+entry.revision+'.png';
  a.click();
  return a;
}
