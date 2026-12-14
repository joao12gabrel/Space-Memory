# Sessão noturna v62 — 2026-12-14

## Testado
- Testador automático: 21/21 (sintaxe, chat, galeria, editor, desenho, Ember, Recraft).
- Desenho por código: 8 frases novas OK (gato+cão campo, cavalos+borboleta, robô+menina cidade noite, peixes+tartaruga, leão+raposa, foguete+estrela, casa+árvore+flor, carro+bicicleta praia).
- Pesquisa: Wikipedia PT respondeu (Gato).
- Chat Render sem chaves: LLM7 429 (quota anónima partilhada) — honesto, sem resposta inventada. Com chaves do Joao no telemóvel (Groq/OpenRouter/Ember) o chat usa essas rotas.
- Imagem real: OVH 429 (limite partilhado), Kavel gerou imagem real gato+cão OK. Cloudflare não foi chamado.

## Correção router imagem
Ordem verdadeira agora: **OVH grátis sem chave → Kavel grátis sem chave (reserva, marca de água) → Cloudflare eco → restantes**.
Antes Cloudflare vinha primeiro e a quota esgotada bloqueava/mostrava erro mesmo com OVH disponível.
Kavel: submit+poll com provider devolvido, User-Agent no fetch da imagem CDN.

## Projetos GitHub abertos estudados (inspirar/integrar legalmente)
- LibreChat (MIT): chat multi-modelo, projetos, memória, artifacts — inspiração UX; pesado para telemóvel, não embutir.
- Mem0 (Apache-2.0) e Letta (Apache-2.0): memória de agentes — ideias para lições/regras; Kaggle/servidor, não browser.
- InvokeAI (Apache-2.0): estúdio imagem/canvas/camadas — referência editor; GPU local/Kaggle.
- ComfyUI (GPL-3.0): workflows imagem — usar como ferramenta externa Kaggle, não copiar código para a app.
- Excalidraw (MIT) / tldraw (Apache-2.0, verificar termos atuais): canvas/SVG — ideias desenho por código.
- Penpot (MPL-2.0): design/camadas — referência visual.
- Open WebUI: licença com cláusula de branding — evitar embutir.
Regra: MIT/Apache inspirar/integrar com atribuição; GPL só ferramenta externa; licenças com branding evitar.

## YouTube estudado: Google Colab
Vídeo "Build Anything with Google Colab, Here's How" (David Ondrej, youtu.be/JsCU1V7Hjpc).
Útil: Colab grátis dá GPU T4 ~16GB no browser, sessões temporárias (inatividade ~90min, máx ~12h), ficheiros desaparecem sem Drive/GitHub.
Integração Space Memory: segunda fila GPU ao lado do Kaggle — notebook exportado corre no Colab ou Kaggle, imagens importadas para galeria; checkpoints/resultados sempre guardados fora (GitHub/Drive/telemóvel). Não é servidor permanente.
