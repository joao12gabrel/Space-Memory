# Auditoria v23 — mobile-first (2026-12-13)

Joao usa telemóvel, não computador: tudo tem de funcionar e ser amigável no telemóvel.

## Problemas encontrados (v22)
- Composer fixo a 62px sem safe-area: em telemóvel com notch/barra gestual a
  navegação é mais alta e o composer sobrepunha-se; teclado do iOS/Android
  tapava o composer e o botão enviar.
- `main` com padding inferior fixo: conteúdo final escondido atrás de
  nav+composer quando a dica quebrava em 2 linhas (320px).
- Alvos de toque pequenos: chips 40px, estilo 38px, 👍/👎 ~28px, botões das
  camadas ~30px, sliders finos.
- Linha de camada do editor (miniatura+nome+olho+opacidade+subir+apagar)
  não cabia em 320–360px: botões cortados.
- Grelha da galeria: regra tablet/desktop usava `columns` mas a grelha é
  `grid` (v14) — ficava sempre 2 colunas.
- Biblioteca: imagens editadas guardadas como data: pesadas podiam encher a
  quota do localStorage (~5MB) e partir guardados futuros em silêncio.
- Modal/definições: scroll do fundo continuava; fechar só no botão.
- Telemóvel deitado: cabeçalho comia a pouca altura.

## Correções v23 (`web/app-v23.js`)
- Alturas reais medidas (nav+composer) em variáveis CSS; safe-area em nav,
  composer, modal e definições; composer sobe acima do teclado via
  `visualViewport`; textarea cresce até 120px.
- Toque ≥44–48px em chips, feedback, camadas, sliders, engrenagem, modal.
- `.camRow` com wrap: nome flexível, opacidade em largura total na 2.ª linha.
- Antes/Depois arrastável ao toque diretamente no canvas.
- Galeria 2 colunas telemóvel / 3 tablet / 4 desktop; `content-visibility`
  para biblioteca grande não pesar no scroll.
- Proteção de quota: acima de ~3.8MB remove editadas antigas pesadas (nunca a
  mais recente) e avisa na galeria.
- Tocar fora fecha modal/definições; scroll do fundo bloqueado; Escape fecha.
- Offline: estado diz honestamente "Sem internet — modo local".
- Paisagem baixa: cabeçalho compacto, hero escondido.

## Testes
- DOM (jsdom, todos os scripts): 26/26 — arranque sem erros, v23, CSS
  safe-area/toque/wrap/grelha/16px/paisagem, engrenagem, config fora do chat,
  abas, galeria, quota, Gerar/Abrir editor, editor com imagem e 3 camadas,
  Antes/Depois, guardar/PNG, Vídeo+Voz, composer, Nova conversa, definições
  abrem/fecham fora com scroll bloqueado.
- Projeto: 9/9. Ao vivo: Pollinations imagem 200, Wikipedia PT 200.
- Larguras verificadas por CSS/aritmética: 320/360/380/390/430, paisagem,
  tablet ≥700, desktop ≥1100. Sem browser real neste ambiente: teclado e
  safe-area validados por código `visualViewport`/`env()`, a confirmar no
  telemóvel do Joao.

## Limites honestos
Camadas/remoção de texto são aproximações no aparelho (perfeito pede
Kaggle/GPU); vídeo é fila Wan/Kaggle; voz clonada corre no PC/Kaggle;
serviços gratuitos têm quotas (LLM7 anónimo pode esgotar; reservas
Groq/NVIDIA/OpenRouter/Puter mantêm-se).
