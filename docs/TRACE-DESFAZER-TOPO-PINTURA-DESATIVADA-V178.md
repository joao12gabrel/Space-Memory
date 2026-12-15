# v178 — Trace: Desfazer/Refazer no topo + pintura desativada até tocar

Pedido (04:36, captura do trace do telefone): pôr Desfazer e voltar
(Refazer) lá em cima no topo, fáceis de alcançar quando a pessoa se
engana; e a pintura não vir ativa — só ativar quando a pessoa tocar no
botão de pintar, para não pintar por engano ao descer/scrollar.

## O que mudou (`DrawingStudio.tsx`)

- **Desfazer ↩ e Refazer ↪ no topo**, na barra fixa do trace (ao lado de
  Tela cheia/SVG/PNG/JPG/Guardar), sempre visíveis, com estado desativado
  quando não há nada para desfazer/refazer. Também na barra da tela cheia
  vertical (antes só tinha Desfazer). Os botões antigos em Ferramentas e
  no painel de pintura continuam.
- **Nenhuma ferramenta ativa ao abrir** (`useState<ActiveTool>('none')`):
  a pintura (e caneta/pincel/etc.) vem **desativada**; só ativa ao tocar
  no botão dela. Sem ferramenta ativa, tocar/arrastar na folha não pinta
  nem desenha e a folha deixa fazer scroll (`touch-pan-y`); dois dedos
  continuam a fazer zoom/mover.
- **Tocar outra vez no botão da ferramenta ativa desativa-a** (pintura,
  clone, balde, caneta, mover, todas), com aviso visível. O conta-gotas,
  depois de apanhar a cor, também volta a desativado em vez de ligar a
  caneta sozinho.
- Estado visível na barra de zoom: “○ Nenhuma ferramenta ativa — toca
  numa para pintar/desenhar” ou “● Pintura realista ativa — toca no botão
  outra vez para desativar”. Botões do painel dizem “🎨 Pintura local
  (desativada)” / “✓ … ativa (toca aqui para desativar)”.

## Testes

- `tsc --noEmit` limpo; build Vite OK (`index-VadI5azl.js`, marcadores
  v178 no bundle); testador automático tudo verde (novo check v178).

## Limite honesto / teste no telemóvel

Sem Android aqui: abrir v178 → Trace de uma foto → confirmar no topo
↩/↪ e “○ Nenhuma ferramenta ativa” → arrastar na folha (scroll, sem
pintar) → tocar 🎨 Pintura local (ativa) → pintar → tocar outra vez
(desativa) → Desfazer no topo volta atrás e Refazer repõe.
