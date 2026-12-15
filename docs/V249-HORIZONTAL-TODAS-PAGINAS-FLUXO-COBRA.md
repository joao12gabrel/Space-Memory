# v249 — Horizontal em todas as páginas + fluxo entrada→saída

- Telemóvel deitado (paisagem baixa): navegação lateral esquerda (76px) em vez de barra inferior a roubar altura; cabeçalho fino 38px.
- Conversa: home larga em 4 colunas, compositor baixo. Imagens/galeria: ações numa linha, Internet/Minha galeria finos lado a lado, pastas baixas. Jogo 3D: viewport logo visível. Editor/desenho com margens seguras.
- Fluxo testado sem chaves (`endToEndFlow.ts`, check nas Definições): perguntas classificadas (jogo/galeria/editor/conversa), métricas horizontais 915×360 → 322px de conteúdo, item galeria→editor preservado, jogo da cobra simulado (mover/comer +10/crescer/parede), saída sem segredos, tempos por passo.
- Honesto: sem chaves do Joao nem Android aqui; respostas reais de IA, toque, FPS e som confirmam-se no telemóvel dele (cabeçalho v249, virar o telefone em cada aba).
