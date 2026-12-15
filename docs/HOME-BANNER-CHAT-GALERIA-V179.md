# v179 — Banner Chat ↔ Galeria na página principal

Pedido (04:38, captura da home v175): por baixo dos quatro cartões
(Conversar · Criar código · Pesquisa com fontes · Definir uma regra),
um banner a largura total a explicar a novidade Chat ↔ Galeria.

## O que mudou (`ChatView.tsx`)

- Os quatro cartões voltam a ser exatamente os de antes (o cartão
  “Chat ↔ Galeria” da v177 saiu da grelha).
- **Banner “Novidade” a largura total** por baixo da grelha:
  “📸 Chat ↔ Galeria — controla o estúdio pelo chat”, com explicação
  simples: não é preciso saber códigos, fala-se em linguagem natural
  (“quero editar esta imagem…”) e a IA percebe e faz; os códigos são
  atalhos (`/myphotos`, `@nome`, `/search praia`, `-fundo noite`);
  resultado no chat + guardado na galeria, original intacto;
  “Usa a tua mente e sê criativo: testa agora a nossa ferramenta!”.
- **Exemplos tocáveis** no banner: 📸 /myphotos · ✨ Editar @foto ·
  🌃 -fundo noite · 🌐 /search praia · ❓ Como funciona? (/ajuda).

## Testes

- `tsc --noEmit` limpo; build Vite OK (`index-CFCoB6z9.js`, banner no bundle).
- Testador automático tudo verde, incluindo novo check
  “Banner Chat Galeria home largura total v179”.

**Teste no telemóvel:** abrir v179 → home: 4 cartões + banner por baixo →
tocar 📸 /myphotos ou ❓ Como funciona?.
