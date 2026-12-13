// v18 — Voz (inspirado no Reel Kaggle/VoiceStudio): ouvir respostas já no browser
// (speechSynthesis pt-PT, grátis) + fila de narração para VoiceStudio/Kaggle
// (clonagem local gratuita, alternativa ao ElevenLabs). Sem fingir: clonagem
// corre no PC/Kaggle, não no browser.
(function(){
  function speak(text){
    try{
      const u=new SpeechSynthesisUtterance(String(text).slice(0,1200));
      u.lang='pt-PT'; u.rate=0.98;
      const vs=speechSynthesis.getVoices().filter(v=>/^pt/i.test(v.lang));
      if(vs.length) u.voice=vs.find(v=>/pt-PT/i.test(v.lang))||vs[0];
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    }catch(e){}
  }
  window.smSpeak=speak;
  // Botão 🔊 em cada resposta do assistente
  function addBtn(msg){
    if(!msg||msg.dataset.smVoice)return; msg.dataset.smVoice='1';
    const b=document.createElement('button'); b.type='button'; b.className='chip';
    b.textContent='🔊 Ouvir'; b.style.marginTop='6px';
    b.onclick=()=>speak(msg.innerText.replace(/🔊 Ouvir|👍|👎/g,''));
    msg.appendChild(document.createElement('br')); msg.appendChild(b);
  }
  const chat=document.getElementById('chat')||document.body;
  new MutationObserver(()=>document.querySelectorAll('.msg.bot,.msg.assistant').forEach(addBtn))
    .observe(chat,{childList:true,subtree:true});
  document.querySelectorAll('.msg.bot,.msg.assistant').forEach(addBtn);

  // Cartão Voz na aba Vídeo: narração + fila VoiceStudio/Kaggle
  const video=document.getElementById('tab-video')||document.querySelector('[data-tab="video"]');
  if(video && !document.getElementById('smVoiceCard')){
    const card=document.createElement('section'); card.id='smVoiceCard'; card.className='card';
    card.innerHTML='<h3>🎙️ Voz — narração grátis</h3>'+
      '<p class="small">Ouvir já, no aparelho. Clonagem de voz (VoiceStudio, alternativa gratuita ao ElevenLabs) corre no PC ou no Kaggle — exporta a fila e gera lá.</p>'+
      '<textarea id="smVoiceText" rows="3" placeholder="Texto para narrar…" style="width:100%"></textarea>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">'+
      '<button type="button" class="chip" id="smVoicePlay">🔊 Ouvir agora</button>'+
      '<button type="button" class="chip" id="smVoiceQueue">⬇️ Fila VoiceStudio/Kaggle (JSON)</button></div>';
    video.appendChild(card);
    card.querySelector('#smVoicePlay').onclick=()=>speak(card.querySelector('#smVoiceText').value||'Escreve um texto para eu narrar.');
    card.querySelector('#smVoiceQueue').onclick=()=>{
      const data={tipo:'narracao',motor:'VoiceStudio (AGPL-3.0) / Qwen3-TTS ou CosyVoice Apache-2.0 — evitar pesos OmniVoice CC-BY-NC em uso comercial',
        texto:card.querySelector('#smVoiceText').value,lingua:'pt-PT',criado:new Date().toISOString()};
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      a.download='space-memory-voz-fila.json'; a.click();
    };
  }
})();
