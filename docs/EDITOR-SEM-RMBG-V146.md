# Editor sem RMBG pesado — v146

- Removida por completo a ferramenta IA pesada RMBG-1.4/Transformers.js (~45MB): botão, handler, estado e serviço `removeBackgroundAi.ts` apagados.
- Ficam as rotas leves que não encravam o telemóvel: **Remover fundo leve** (visão/título/caixa + cor das bordas), **Remover fundo por cor** (branco/cor tocada + tolerância), objetos da visão em camadas, Detetar contornos e Marcar à volta.
- Feedback 👍/👎 da remoção continua guardado como lição e ajusta a tolerância.
- Fundos fotográficos complexos: usar Marcar à volta / separar objetos; já não há download de modelo pesado.
