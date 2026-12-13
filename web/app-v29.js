/* Space Memory v29 — Reel do Joao: NVIDIA Nemotron 3 Ultra + OpenCode.
   Nemotron 3 Ultra free via OpenRouter (verificado na API pública:
   nvidia/nemotron-3-ultra-550b-a55b:free) como rota nomeada nas Definições
   (precisa da chave OpenRouter grátis do Joao; sem chave, Llama via Groq
   continua principal). OpenCode = agente de código open-source p/ PC,
   registado como rota de programação, não corre no telemóvel.
   Imagem open-source melhor: SD3.5 Large (Apache-2.0) é a rota de
   qualidade; SDXL/SD3.5 com CFG a sério na fila ComfyUI/Kaggle. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const load=(k,f)=>{try{const v=JSON.parse(localStorage.getItem(k)||'null');return v==null?f:v}catch(e){return f}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};

/* Imagem: SD3.5 qualidade por omissão no painel avançado */
const p=load('sm_gen_params',{});
if(!p.model){p.model='sd35';save('sm_gen_params',p);}
new MutationObserver(()=>{
  const sel=$('v28model');
  if(sel&&!sel.dataset.v29){sel.dataset.v29='1';
    sel.innerHTML='<option value="sd35">SD3.5 schnell — qualidade (Apache-2.0)</option><option value="nano">Nano Banana — qualidade</option>';
    sel.value=load('sm_gen_params',{}).model||'sd35';}
  const adv=$('v28adv');
  if(adv&&!$('v29sdxl')){
    const b=document.createElement('button');b.id='v29sdxl';b.className='btn secondary';
    b.style.cssText='width:100%;min-height:48px;margin-top:8px';
    b.textContent='🖥️ Fila Kaggle: SD3.5 schnell / SDXL com CFG a sério';
    adv.appendChild(b);
    b.onclick=()=>{
      const prompt=($('libPrompt')||{}).value||'imagem';
      const q=load('sm_kaggle_queue',[]);
      q.push({prompt,at:new Date().toISOString(),kind:'image-sd35-schnell-sdxl',
        cfg:load('sm_gen_params',{}).cfg||7,steps:load('sm_gen_params',{}).steps||28,
        seed:load('sm_gen_params',{}).seed||''});
      save('sm_kaggle_queue',q);
      const m=$('v28advmsg');if(m)m.textContent='🖥️ Na fila Kaggle com CFG/passos/seed guardados. Exporta em Vídeo → fila Kaggle.';
    };
  }
  /* Definições: cartão Nemotron + Llama + OpenCode */
  const sheet=$('settingsSheet');
  if(sheet&&!$('v29card')){
    const card=document.createElement('div');card.id='v29card';card.className='card';
    card.innerHTML='<h3>🦙 Llama + 🟢 Nemotron 3 Ultra</h3>'+
     '<p class="small"><b>Llama 3.3 70B via Groq</b> é o motor principal do chat (chave já guardada). '+
     '<b>Nemotron 3 Ultra</b> (NVIDIA, modelo aberto, contexto gigante) entra como rota gratuita via OpenRouter: '+
     'cola a chave OpenRouter grátis e escolhe “NVIDIA Nemotron 3 Ultra free” no seletor de modelos. '+
     'Também há <b>Ollama local</b> (Llama no PC) e NVIDIA NIM.</p>'+
     '<p class="small"><b>OpenCode</b> (agente de código open-source do Reel) corre no PC ligado a estes modelos — '+
     'no telemóvel fica a rota de programação: pede código ao Nemotron/Llama aqui e cola no OpenCode no PC.</p>'+
     '<p class="small"><b>Imagem open-source:</b> SD3.5 Large (Apache-2.0) é a melhor rota grátis de qualidade; '+
     'Turbo é a rápida; SDXL/SD3.5 com CFG a sério vai para a fila ComfyUI no Kaggle.</p>';
    sheet.appendChild(card);
  }
}).observe(document.body,{childList:true,subtree:true});

const lessons=load('sm_lessons',[]);
if(!lessons.some(l=>l.src==='v29')){
  lessons.push({t:'Nemotron 3 Ultra (NVIDIA, aberto) via OpenRouter free para raciocínio/código longo; Llama 3.3 70B Groq para chat rápido. OpenCode é agente de código no PC.',at:Date.now(),src:'v29'});
  lessons.push({t:'Imagem open-source: SD3.5 Large Apache-2.0 qualidade; SDXL alternativa; CFG/passos reais só ComfyUI/Kaggle.',at:Date.now(),src:'v29'});
  save('sm_lessons',lessons.slice(-80));
}
document.querySelectorAll('.small').forEach(el=>{if(/· v\d+$/.test(el.textContent.trim()))el.textContent='· v29';});
})();
