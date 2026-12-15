# Editor v168 — Contornos criam camadas + auditoria das abas (Canva/Photoshop)

Pedido do João (2026-12-15 03:57): "Detetar contornos" e "Marcar à volta"
não faziam nada nem adicionavam camada; o que é "Contorno ligado"; e se cada
aba está completa ao estilo Canva/Photoshop ou falta alguma coisa.

## Causas encontradas
1. **Detetar contornos**: em foto fotográfica (Audi/paisagem) o flood das
   bordas vazava pelos gradientes e o "objeto" detetado era a imagem quase
   inteira → a camada nova era visualmente igual ao original ("não faz
   nada"). Corria ainda à resolução total (1536px + inpainting de 34
   passagens), por isso parecia travado/morto, e o botão nem mostrava estado.
2. **Marcar à volta**: ao ativar, a folha de ferramentas recolhia; depois de
   desenhar a volta, os botões "Criar camada / Só isto" estavam dentro da
   folha recolhida — escondidos. O João desenhava e não tinha onde confirmar.
3. **Contorno ligado**: é só a silhueta verde de prévia da camada de objeto
   selecionada. Não seleciona nem apaga nada — mas a UI não o dizia.

## Correções
- **Detetar contornos → camadas**: se a visão já identificou objetos
  (carro/copo/roda), separa-os em camadas com esses nomes. Senão, deteção
  local a ≤1024px com coordenadas escaladas de volta; componentes gigantes
  (>72% da imagem) e ruído são rejeitados (`contourLayers.ts`, puro e
  testado). Sucesso mostra os nomes das camadas e abre a folha; sem
  separação segura, explica honestamente e ativa logo Marcar à volta.
  Botão mostra "A detetar…" e fica desativado enquanto trabalha.
- **Marcar à volta → camada**: barra azul sempre visível fora da folha
  recolhida — instrução enquanto desenha; depois campo de nome da camada
  (ex.: carro, copo, roda; o nome do João manda, senão o da visão) +
  "✓ Criar camada do objeto" / "Só isto · apagar resto" / Cancelar.
  Volta muito pequena ou quase a imagem toda é recusada com explicação.
  Ao criar, a folha abre e o estado confirma nome e % da imagem.
- Ajuda curta na aba Objetos a explicar as três funções; toggle passa a
  "Contorno ligado · só prévia".

## Auditoria das abas vs Canva/Photoshop
| Aba | Já tinha | Faltava → v168 | Ainda falta (honesto) |
|---|---|---|---|
| Objetos | remover fundo IA leve/por cor, objetos da visão, fundo/frente, ocultar fundo | contornos/marcar a criarem camadas visíveis + ajuda | segmentação IA pixel-perfect por objeto (SAM/pago ou Kaggle) |
| Limpar | inpainting (apagar texto/logo), remover fundo por toque | — | clone/healing brush no editor (existe no trace) |
| Camadas | +Imagens, nome, reordenar, duplicar, bloquear, espelhar, centrar, rodar, opacidade, mistura, pintar só esta camada, juntar visíveis | — | máscaras de camada / estilos (sombra já parcial) |
| Texto | adicionar, cor, posição Y, tamanho | editar texto existente, fonte (4), contorno liga/desliga, cor do selecionado | fontes descarregadas, alinhamento/espaçamento |
| Luz | linguagem natural + chips, luz/contraste/saturação | temperatura frio/quente, repor luz/cor | curvas/níveis, nitidez real, sombras/realces separados |
| Efeitos | 13 filtros | — | intensidade do filtro |
| Rodar/Cortar | rodar 90°, espelhar, recorte 1:1/4:3/16:9 | recortes 4:5, 3:4, 9:16 (Instagram/Reels), endireitar fino ±15° | recorte livre arrastando cantos |

Trace/desenho: já tem pincel/lápis/caneta/borracha/conta-gotas/balde/formas/
marcador/spray/texto/pintura realista/clone/recolorir/SVG IA/feedback — não é
a aba Pincel removida do editor (v167) nem a máscara removida (v166); ambas
continuam fora.

## Testes
- Unitário `contourLayers`: componente gigante rejeitado, carro mantido,
  ruído rejeitado, área/bounds/veredito do lasso, nome da camada — OK.
- `tsc --noEmit` limpo; build Vite OK; testador automático com novo check v168.
- Sem Android/chaves aqui: prova final no telemóvel do João.
