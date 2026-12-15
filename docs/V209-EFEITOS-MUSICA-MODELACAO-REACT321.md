# v209 — efeitos, música livre, modelação por código + fix React #321

Data: 2026-12-15

## Fix urgente React #321 (duplicado)
Causa: `web/index.html` carrega o bundle principal com `?v=208`, mas o
chunk lazy `ThreeViewport-*.js` importava `./index-*.js` sem query.
URLs diferentes = dois módulos = duas instâncias do React = invalid
hook call (#321) ao abrir o Estúdio 3D no Android.
Correção: `ThreeViewport` passa a import direto no bundle principal
(sem chunk React lazy); a biblioteca Three.js continua a carregar por
import dinâmico dentro do viewport, por isso o arranque do chat não
paga o Three.js. Build confirma: nenhum chunk importa `./index-*.js`.

## Também nesta versão
- Efeitos realistas no preview: explosão, queda/aterragem, faíscas,
  confete, tremor de cena (partículas).
- Fontes de música grátis para uso comercial/jogos (CC0/CC BY,
  BandLab como criação manual) pesquisáveis pelo chat/painel.
- Modelação 3D por código estilo Sculta: DSL cubo/esfera/cilindro/
  cone, presets (foguete/casa/árvore/carro/castelo) pelo chat/painel.

## Testes
- tsc limpo; build Vite OK sem chunk ThreeViewport.
- Tester automático com check react-321-duplicado-v209.
- Prova final no Android: abrir v209, Jogo 3D sem erro #321.
