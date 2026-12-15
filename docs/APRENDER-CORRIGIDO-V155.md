# Aprender corrigido — v155

Problema: botão 📚 Aprender parecia não funcionar.

Causas encontradas:
1. Rota principal Gemini Flash-Lite recebia só texto: no bloco de reservas,
   `visionUrls` só era preenchido para NVIDIA. A visão nunca via a imagem.
2. Crítico Dual (só-texto) podia fundir/substituir o JSON da visão e colar
   notas — parse falhava.
3. Imagens remotas da galeria (Wikimedia/OVH/blob) eram recusadas à partida.
4. Foto original grande ia crua à visão (payload/timeout) e 1250 tokens
   truncavam o JSON detalhado.
5. Sem estado visível no botão/cartão enquanto aprendia.

Correções:
- `visionJsonOnly`: só rotas com visão (Gemini/Gemma/OpenRouter/NVIDIA/
  Ollama), sistema mínimo JSON, sem Dual/notas, 2400 tokens, 90s.
- Gemini recebe `image_url` como as outras rotas de visão.
- `prepareVisionDataUrl`: cópia ≤1024px JPEG para a visão; original intacto.
- Segunda tentativa curta se a visão responder prosa sem JSON.
- Aprender aceita URL remota/blob (fetch→dataURL, erro honesto se CORS).
- Botão com ⏳ A aprender…/Reaprender, cartão `pending` imediato e
  confirmação ✓ Aprendida; Aprender também em desenhos/edições (sem SVG).

Limite honesto: precisa de uma rota de visão a responder com as chaves do
telemóvel (Google/OpenRouter/NVIDIA). Sem isso, erro visível no cartão.
