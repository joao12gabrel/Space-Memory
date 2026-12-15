# v257 — Fontes de jogos além da Wikipédia, câmara sem cache, shooter acima do chão, arma sem emoji

## Auditoria do Estúdio (o que estava mal)
- Referências de jogo dependiam sobretudo de Wikipédia/GitHub: poucas imagens, género/tags fracos.
- Câmara: preview forçava pitch ≥22 e zoom ≥1.3 e arrancava com valores antigos do projeto, ignorando o blueprint (cache visual). No Estúdio, a chave de sincronização não incluía zoom/modo/tentativa, por isso trocar de jogo podia manter câmara antiga.
- Shooter: sem rede de segurança final, corpo/câmara podiam ficar debaixo do chão com target antigo.
- Arma em 1ª pessoa era um emoji gigante sobreposto, não um viewmodel.

## Fontes novas (`gameReferenceSources.ts`)
- **FreeToGame** sem chave: catálogo free-to-play com género, plataforma, descrição e thumbnail; detalhe tem screenshots. Atribuição com link, ~10 pedidos/s. Testado ao vivo: “shooter arena” devolveu jogos com imagem.
- **Openverse** sem chave (anónimo limitado): imagens CC com licença/atribuição por resultado.
- **RAWG** opcional com chave própria nas Definições (cofre local, fora de backups): géneros/tags/screenshots de 500 mil+ jogos, com atribuição.
- GitHub continua para lógica/repos; Wikipédia passa a complemento e, em pedidos de jogo, fica depois das fontes de jogo.
- Screenshots são só referência de género/estética: nunca copiar assets, nome comercial ou arte. Fontes guardadas no blueprint e mostradas no Estúdio com imagem, link e atribuição.

## Correções
- Câmara inicial/runtime vem do blueprint (yaw/pitch/zoom/modo), sem mínimos forçados; Estúdio sincroniza por projeto+tentativa+modo+zoom.
- Física e câmara 1ª pessoa têm clamp final acima do chão.
- Arma 1ª pessoa é viewmodel SVG desenhado por tipo (pistola/espingarda, faca/espada, arco, varinha, punho), sem emoji gigante; mira e munições mantêm-se.
- Check v257 nas Definições.

## Testes
- `validateGameReferenceSources()`, `validateGameCamera()` e `validateBlueprintEcs()` verdadeiros.
- Pesquisa real FreeToGame (shooter) devolveu resultados com imagem; Subway devolveu resultados FreeToGame.
- `tsc --noEmit` limpo; build Vite OK; bundle com marcador v257.
- Prova final no Android do Joao: cabeçalho v257, criar jogo de tiros/Subway, ver fontes com imagem no Estúdio, câmara certa ao trocar de jogo, shooter acima do chão e arma desenhada sem emoji.
