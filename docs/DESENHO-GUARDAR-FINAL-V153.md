# v153 — Desenho: guardar final exato e verificado

Problema (capturas 02:40–02:42): guardar no estúdio de desenho ficava
branco no painel / como estava antes. A captura ainda mostrava a barra
antiga sem botão JPG (separador aberto desde versão anterior).

Correções:
- Exportação em canvas próprio, nunca o canvas da folha a meio de render.
- Foto de trace confirmada pela origem (nunca uma foto antiga em memória),
  prova anti-CORS e recurso a fetch→blob para fotos remotas sem CORS.
- Verificação do ficheiro final descodificado (dimensões + conteúdo não
  branco) antes de guardar/descarregar; se falhar, não guarda e diz porquê.
- Guardar na galeria em JPG leve (fundo opaco) e sem duplicar a foto
  original no item: PNG de foto + original duplicado era pesado demais
  para o armazenamento do telemóvel e o antes/depois confundia o final.
  Descarregar continua PNG ou JPG, como escolhido.
- Depois de guardar: limpa a pesquisa, aviso de confirmação e o desenho
  final aparece no topo da galeria.
- CURRENT da fonte corrigido para 153 e banner "Nova versão pronta" em
  separadores abertos há muito tempo (nunca recarrega a meio de desenho).

Teste com imagem real (gato da captura): folha 1024×1024 + foto + traço,
PNG 602091 bytes vs JPG 129470 bytes, conteúdo não-branco 97,3%,
descodificação final 1024×1024 confirmada. Testador automático verde,
tsc limpo, build Vite OK. Prova final de toque no telemóvel do João:
abrir v153, Trace do gato, desenhar, Guardar, ver no topo da galeria;
descarregar PNG e JPG e abrir os dois.
