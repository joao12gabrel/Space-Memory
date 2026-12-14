# Pesquisa open-source ilustração/editor — licenças e integração legal (2026-12-14)

Licenças verificadas via API do GitHub (spdx_id) nesta data:

| Projeto | Licença | Uso no Space Memory |
|---|---|---|
| Krita (KDE/krita) | GPL-3.0 | Só princípios: estabilizador de traço, simetria, assistentes/guias, camadas. Sem copiar código (GPL obrigaria a licenciar derivado). |
| MyPaint | GPL-2.0 | Só princípio: canvas limpo sem distrações, pincel configurável. Sem código. |
| Inkscape | GPL (sem spdx na API) | Só princípio: exportar vetor SVG. Exportador próprio. |
| Excalidraw | MIT | Princípio: formas rápidas/formas perfeitas, exportar PNG/SVG. Código próprio; MIT permitiria reutilizar com atribuição, não foi preciso. |
| Penpot | MPL-2.0 | Princípio: painéis organizados/camadas. Sem código. |
| Filerobot Image Editor (Scaleflex) | MIT | Princípio: finetune/filtros/anotação organizados por separadores. Editor próprio já tinha; sem dependência nova. |
| TOAST UI Image Editor | MIT (arquivado) | Referência histórica apenas; não integrar dependência arquivada. |
| Cropper.js / Fabric.js / perfect-freehand / rough | MIT | Referências de recorte/canvas/traço suave; implementações próprias leves, sem dependências. |
| Pinta | MIT | Princípio: simplicidade + conta-gotas. |
| tldraw | NOASSERTION/source-available | NÃO usar: produção exige licença/chave. Evitado. |
| Photopea / Pintura | Proprietário/comercial | Não usar código nem SDK; só referência de mercado. |

Regra legal aplicada: ideias/princípios de UX não são copiáveis por copyright, mas código é. GPL = não copiar; MIT/MPL = reutilizar só com atribuição/licença, preferimos código próprio para manter bundle leve e sem obrigações. Nenhuma dependência nova foi adicionada.

Integrado na v120 (código próprio): suavizar traço (Chaikin), simetria vertical, grelha guia (só visual, não exporta), conta-gotas, exportar SVG vetorial dos traços, painéis organizados, assistente opcional que sugere sem desenhar sozinho.
