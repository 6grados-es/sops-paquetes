// Uso (fuera del sandbox, Chrome no arranca dentro): node imprimir.js <entrada.html> <salida.pdf>
const {chromium}=require('./pw.js');
const path=require('path'),cp=require('child_process');
(async()=>{
  const [inp,out]=process.argv.slice(2);
  // la marca de hoy (marca.json) antes de imprimir
  const m=cp.spawnSync(process.platform==='win32'?'python':'python3',[path.join(__dirname,'marca.py'),path.dirname(path.resolve(inp))],{stdio:'inherit'});
  if(m.status)process.exit(1);
  const b=await chromium.launch({channel:'chrome'});
  const p=await b.newPage();
  await p.goto(require('url').pathToFileURL(path.resolve(inp)).href,{waitUntil:'networkidle'});
  await p.evaluate(()=>document.fonts.ready);
  await p.waitForTimeout(600);
  // avisos de desbordamiento: contenido que se sale de su página
  const rotas=await p.evaluate(()=>[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.getAttribute('src')));
  if(rotas.length){console.log('IMAGENES ROTAS: '+rotas.join(', '));process.exitCode=1;}
  const avisos=await p.evaluate(()=>[...document.querySelectorAll('.pag')].map((pg,i)=>{if(pg.classList.contains('sin-chequeo'))return null;
    const r=pg.getBoundingClientRect();let peor=0;
    pg.querySelectorAll('*').forEach(e=>{if(e.closest('.pie'))return;const q=e.getBoundingClientRect();if(q.height&&q.bottom>r.bottom-11*3.78)peor=Math.max(peor,Math.round(q.bottom-(r.bottom-11*3.78)));});
    return peor>2?`pag ${i+1}: se sale ${peor}px`:null}).filter(Boolean));
  // nada pisa la franja del logo
  avisos.push(...await p.evaluate(()=>[...document.querySelectorAll('.pag')].map((pg,i)=>{
    if(getComputedStyle(pg,'::after').backgroundImage==='none')return null;
    const r=pg.getBoundingClientRect(),mm=r.width/210,x0=r.right-47*mm,x1=r.right-13*mm,y0=r.top+7*mm,y1=r.top+14*mm;
    const t=document.createTreeWalker(pg,NodeFilter.SHOW_TEXT);let n;const g=document.createRange();
    while((n=t.nextNode())){if(!n.textContent.trim())continue;g.selectNodeContents(n);
      for(const q of g.getClientRects())if(q.right>x0+1&&q.left<x1-1&&q.bottom>y0+1&&q.top<y1-1)return `pag ${i+1}: «${n.textContent.trim().slice(0,30)}» pisa el logo`}
    return null}).filter(Boolean)));
  await p.pdf({path:out,format:'A4',printBackground:true,preferCSSPageSize:true});
  await b.close();
  console.log(avisos.length?avisos.join('\n'):'sin desbordes');
})();
