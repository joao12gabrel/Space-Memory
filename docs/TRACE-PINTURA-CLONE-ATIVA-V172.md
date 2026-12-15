# v172 — Pintura local / Clone stamp ativos (não silenciosos)

Pedido (04:12): no painel Pintura IA do trace, tocar em **Pintura local** ou
**Clone stamp** não fazia nada visível no telemóvel.

## Causa
Os dois botões só faziam `setTool('paint'|'clone')`: sem aviso, sem estado
ativo no botão e com a folha longe acima do painel (scroll). A ferramenta
ficava ativa, mas nada na tela o mostrava — parecia morto. Pintura ainda
exige contorno fechado e Clone exige tocar na origem antes de arrastar,
sem essa instrução aparecer.

## Correção
- `activateTool`: aviso visível no topo com os passos, estado ativo
  (✓ … ativa — toca na folha, `aria-pressed`) e scroll suave até à folha.
- Clone arma a origem automaticamente; sem foto de referência avisa honesto.
- Painel melhorado: estado ao vivo, passos 1-2-3, cores rápidas + cor
  personalizada, intensidade da pintura, tamanho do clone, nova origem,
  atalhos Balde e Desfazer.
- Ferramentas (grelha) Pintura/Clone/Balde usam o mesmo ativar com aviso.
- Ao terminar um clone: confirmação “Textura clonada da foto”.

## Teste no telemóvel
Abrir v172 → Trace → painel 🎨 → **Pintura local**: aviso + folha sobe +
botão ✓ ativo → tocar dentro de contorno fechado pinta. **Clone stamp**:
aviso → tocar na origem (mira azul) → arrastar noutra zona copia textura.
