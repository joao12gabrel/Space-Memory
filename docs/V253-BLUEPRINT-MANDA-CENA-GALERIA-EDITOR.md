# v253 — Blueprint manda na cena + galeria/editor

Correção dos erros do teste browser v252:

- **Subway/endless**: blueprint reconstrói a cena — 3 vias com balastro, carris e travessas, 2 comboios compridos (frente+janelas) numa faixa, barreira para saltar, barra baixa para agachar, moedas pequenas (0.34, também no runtime). Decoração/prédios nunca dentro do corredor das vias (`|x|<5.2` excluído no endless).
- **Só sistemas do jogo**: blueprint define `relevant` por género/cena; armas/munições/inventário/loja/GPS/minimapa/espectador/equipas/kill-feed/chat/cheats/missões/stamina/cobertura só quando o jogo os pede. Botão trocar arma, chuva e perspetiva condicionados no preview; perfil de controlos vem do projeto/blueprint, não de localStorage antigo.
- **Pesca**: cena própria ilha/cais/barco/cana/bóia/balde + 5 peixes visíveis; substitui comboios/floresta do jogo anterior; variáveis `peixes` (sobe ao interagir) e `oxigenio` (desce com o tempo) visíveis como chips no HUD.
- **Câmara/paleta/layout**: blueprint traz câmara (modo/yaw/pitch/zoom), paleta e layout por cena; Estúdio e preview sincronizam; menu/HUD/morte/contagem seguem o género. Fontes pesquisadas informam, mas não injetam mecânicas de outro jogo (só o prompt decide sistemas).
- **Galeria**: título importado maioritariamente não-latino (ex.: árabe) mostra «Imagem importada · fonte» em PT; original fica nos metadados. Exportação exata com sucesso/falha visíveis (nunca abrir separador em silêncio).
- **Editor não abre preto**: ajustes guardados extremos limitados, camada base sempre visível/opaca/source-over, xadrez de transparência claro, fallback desenha a imagem original ou mostra erro legível.
- **Chat sem modelo**: mensagem honesta com o passo exato (⚙️ Definições → colar chave grátis própria só no telemóvel); comandos locais claros continuam sem chave; nunca resposta enlatada.

Testes locais: `validateBlueprintEcs()` (Subway→pesca sem restos), `validateGalleryTitle()`, simulação Subway/pesca/corrida noite, decor fora das vias, TypeScript limpo, build Vite limpo. Prova final Android/toque/chaves: telemóvel do Joao.
