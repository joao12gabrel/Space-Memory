# Fix imagem v68 (2026-12-14)

## Causas (capturas do Joao, v67)
1. Desenho por código "um gato astronauta": renderizava no painel escondido
   `#v56code` e nunca guardava/mostrava na galeria (galeria vazia). Alerta
   "Não consegui desenhar" vinha do interceptor antigo v14
   (`sm_gen_provider=programmed/stickman`).
2. Imagem real: router v53 falhava e caía para o gerador antigo v47, que
   tentava Cloudflare (quota 10.000 neurons esgotada) e Hugging Face SD3
   (402 crédito esgotado) com as chaves do aparelho.
3. OVH 429 (rate limit do IP partilhado do Render) e Kavel `anon_ip_daily`
   (quota diária do IP do Render esgotada) — erros exatos confirmados ao vivo
   em `POST /image` (502, 13s e 61s).

## Correção v68
- Compositor direto (`web/app-v68.js`): captura antes de v59/v64/v14.
- Código local: `__smCodeArt.buildSVG` → PNG → guarda comprimida na galeria
  → mostra/destaca. Nunca alerta, nunca painel escondido.
  "gato astronauta" = fato + capacete + fundo espaço (parser v56).
- Real: `POST /image {ovh,kavel,freeOnly:true}` sem chaves
  Cloudflare/HF/Meta. Servidor: OVH → Kavel → AI Horde anónimo grátis
  (chave pública 0000000000, SD leve 512px p/ orçamento anónimo) e para.
  Sem Pollinations/Puter/FLUX/NVIDIA. Erro exato + Tentar outra vez.
- `sm_gen_provider=auto` neutraliza o alerta v14.
- Guarda com compressão/poda e verificação em localStorage; galeria vazia
  deixa de ficar vazia após gerar.

## Provas
- Testador automático: tudo verde (inclui gato astronauta e fluxo v68).
- Kavel real gerou imagem a partir da VM (57s, webp) — o bloqueio é o IP
  do Render, não a rota.
- AI Horde: 403 kudos em SDXL 768/512; reduzido para SD leve 512/20.
