# Auditoria galeria/desenho/editor v127

Testadas funcionalidades da galeria, desenho e editor (código, serviços e build; sem browser local para toque real).

Correções: SVG importado entra na galeria; dataset remoto convertido para data URL antes da visão; desenho guarda dimensões reais; antes/depois preserva original; apagar imagem pede confirmação; painéis secundários exclusivos; exportação remota por blob; alvos 44px nas ações do cartão; exportação do desenho sem antes/depois/guia/linhas; conta-gotas seguro com CORS; traço suavizado/ponto commit imediato; undo/limpar sem efeitos em updaters; SVG com borracha/cores; checker do editor só na prévia; recorte limpo sem deformar; histórico sem efeitos em updaters; sliders gravam valor final; edição natural reconhece remove/apaga como não suportado.

## Skills + overlap desenho (screenshots 23:16/23:25)
- Auto-skills adaptativas da conversa/projetos/correções/feedback (evidência+confiança), temas novos só com ≥3 sinais; skills personalizadas nas Definições (nome/palavras-chave/instruções, sempre ativa sem triggers); skill de desenho aprende lógica do artista (trace/temas/projetos) e assiste sem fazer tudo; skills selecionadas entram no prompt e registam uso/sucesso.
- Overlap: causa raiz painéis flex a encolher ([&>*]:shrink-0), header compacto sem scroll horizontal (Guardar sempre visível, Tela cheia só ícone <430px), body overscroll/scroll-pt, landscape 2 colunas canvas sticky limitado a 100dvh, tela cheia canvas dimensionado por altura.
