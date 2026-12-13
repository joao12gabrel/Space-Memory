/* Space Memory v32 — Meta e imagem, verdade verificada 2026-12-13:
   Meta TEM API de imagem p/ programadores (Muse Image na Meta Model API),
   mas é PAGA (~$0,01/imagem, método de pagamento obrigatório, sem free
   tier). Joao definiu só grátis -> NÃO é o gerador principal.
   Principal grátis continua FLUX.1 schnell (Apache-2.0).
   Meta grátis/open útil: Llama (pesos), SAM 2 (Apache-2.0, segmentação,
   rota Kaggle), DINOv2 (Apache-2.0). Movie Gen nunca foi lançado. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
new MutationObserver(()=>{
  const sheet=$('settingsSheet');if(!sheet||$('v32meta'))return;
  const card=document.createElement('div');card.id='v32meta';card.className='card';
  card.innerHTML='<h3>🔵 Meta e criação de imagens</h3>'+
   '<p class="small">O Llama em si não cria imagens. A Meta tem API de imagem para programadores (<b>Muse Image</b>, na Meta Model API), mas é <b>paga</b> (~1 cêntimo por imagem, cartão obrigatório, sem plano grátis). Como definiste só grátis, <b>não</b> é o nosso gerador principal.</p>'+
   '<p class="small"><b>Gerador principal grátis: FLUX.1 schnell</b> (open-source Apache-2.0), com Turbo rápido e Puter de reserva.</p>'+
   '<p class="small">Da Meta aproveitamos o grátis/open: <b>Llama</b> no chat, <b>SAM 2</b> (segmentação de objetos, Apache-2.0, rota Kaggle) e <b>DINOv2</b> para visão. O Movie Gen da Meta nunca foi lançado para programadores.</p>'+
   '<p class="small">Se um dia quiseres pagar cêntimos por imagem Meta, a conta faz-se em developer.meta.com — a decisão é tua, não ligo nada pago sozinho.</p>';
  sheet.appendChild(card);
}).observe(document.body,{childList:true,subtree:true});
const lessons=load('sm_lessons',[]);
if(!lessons.some(l=>l.src==='v32')){
  lessons.push({t:'Meta Muse Image API existe mas é paga sem free tier; gerador principal grátis FLUX schnell Apache. SAM2/DINOv2 Meta open p/ visão.',at:Date.now(),src:'v32'});
  save('sm_lessons',lessons.slice(-80));
}
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v32';});
})();
