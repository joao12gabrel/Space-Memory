# v403 — Z-Image Turbo via HF Space público (reserva honesta)

Pedido do Joao (2026-12-17): encontrou https://huggingface.co/spaces/mrfakename/Z-Image-Turbo
e perguntou se dá para fazer um sistema que manda o prompt e devolve a
imagem, já que não precisa de verificar a pessoa/login.

## Verificado
- API Gradio pública: `GET /gradio_api/info` expõe `/generate_image`
  (prompt, height, width, num_inference_steps=9, seed, randomize_seed)
  → imagem + seed. Sem token.
- Chamada real anónima daqui (2026-12-17): POST
  `/gradio_api/call/v2/generate_image` 200 com CORS a devolver a origem
  da app; GET SSE devolveu erro honesto: "You have exceeded your
  ZeroGPU runs limit" — o IP partilhado daqui já tinha a quota gasta.
  Ou seja: a ligação funciona, a quota é o limite.
- Modelo Tongyi-MAI/Z-Image-Turbo: Apache 2.0, 6B, 8–9 passos,
  qualidade alta, precisa GPU ~16GB — não cabe no telemóvel.
- ZeroGPU sem login: ~2 min GPU/dia por IP, prioridade baixa/fila;
  conta grátis HF ~5 min/dia. Poucas imagens/dia. Não é ilimitado,
  não é o nosso sistema, é o Space de outra pessoa (pode fechar/mudar).

## Implementado
- `app/src/services/zImageTurbo.ts`: cliente Gradio (POST + SSE),
  1024×1024, 9 passos, timeout 150s, erro de quota em português,
  imagem copiada para data URL (o URL do Space é temporário) p/ Galeria.
- Imagens: nova rota explícita **✨ Z-Image qualidade — sem login ·
  poucas/dia**, ao lado de Leve (base, sem limite) e Direto.
- Direto reserva: OVH → Z-Image → Kavel/AI Horde (falha/quota cai
  para a seguinte, sem esconder).
- Leve continua a nunca cair escondido para nuvem (v399 intacto).

## Por provar
- Geração Z-Image com sucesso a partir do IP/telemóvel do Joao
  (aqui a quota anónima já estava esgotada) e header v403 servido.
