# v443 — MCP e ligações externas: arquitetura e decisões (2026-12-20)

Autorizado pelo Joao em 2026-12-20 17:51 WET (ampliação: MCP/ligações
externas). **Nesta versão nada externo foi ligado, nenhuma chave foi pedida
e nenhuma conta foi criada.** Entrega-se: (1) esta arquitetura para decisão
posterior, (2) o registo/contrato interno de ferramentas já existentes
(`app/src/services/toolRegistryV443.ts`), sem mudar comportamento visível.

## O que é o MCP, em linguagem simples

MCP (Model Context Protocol) é um contrato aberto para uma IA usar
ferramentas de fora sem código à medida para cada uma: cada **servidor MCP**
anuncia as suas ferramentas (nome, descrição, entradas e saídas tipadas) e o
**cliente** (a conversa da Space Memory) chama-as por esse contrato. É como
uma tomada universal: Drive, Calendar, YouTube ou GitHub ligam-se da mesma
maneira, em vez de uma integração artesanal por serviço.

Peças: **cliente** (a nossa conversa, que decide e pede confirmação),
**servidores** (um por serviço), **transporte** (HTTP para servidores
remotos; stdio só faz sentido em computador, não no telemóvel) e
**autorização** (OAuth por serviço, com permissões mínimas).

## Porque a app estática no browser não liga a tudo diretamente

A Space Memory servida no GitHub Pages é só ficheiros estáticos no
telemóvel. Isso tem três limites duros:

1. **Não guarda segredos.** Tudo o que vai no JavaScript pode ser lido por
   qualquer pessoa. Uma chave de API ou um refresh token OAuth dentro da
   app seria público no minuto em que fosse publicado. (As chaves que o
   Joao cola nas Definições vivem só no telemóvel dele — é diferente de
   embutir um segredo nosso no código.)
2. **CORS e OAuth.** Muitos serviços recusam chamadas diretas do browser
   (sem cabeçalhos CORS) ou exigem um servidor para trocar o código OAuth
   por tokens com um client secret — que, outra vez, não pode viver no
   browser.
3. **Sem processo de fundo.** Não há onde correr um servidor MCP local
   (stdio), nem filas, nem tarefas longas com o telemóvel fechado.

**A ponte é o backend que já temos:** o serviço no Render
(`space-memory-api`, hoje organizador/recetor/fila) passa a ser também a
**ponte MCP**: guarda os segredos server-side (variáveis de ambiente, como
o `RENDER_TOKEN` já faz), faz a troca OAuth, chama os servidores MCP
remotos e devolve só o resultado à app. A app autentica-se à ponte com o
token por pessoa que já existe; nunca vê os segredos dos serviços.

```
Telemóvel (app estática) ──token por pessoa──▶ Render (ponte MCP)
                                                  │ segredos server-side
                                                  ├─▶ Google Drive/Docs/Calendar (OAuth)
                                                  ├─▶ YouTube (OAuth/API key)
                                                  ├─▶ GitHub (OAuth/App)
                                                  └─▶ Pesquisa (chave server-side)
```

Limites honestos da ponte atual: o plano grátis do Render adormece após
~15 min sem uso (primeira chamada lenta) e tem tetos de CPU/memória —
chega para chamadas de ferramentas (segundos), não para gerar vídeo.

## Contrato único de ferramentas (feito nesta versão, interno)

`toolRegistryV443.ts` regista as ferramentas que a app **já tem** no mesmo
formato que um servidor MCP anuncia, para a conversa e futuras ligações
falarem a mesma língua:

| Ferramenta | Permissão | Rede/quota | Fonte atual |
|---|---|---|---|
| `imagem.gerar_flux` | confirmação | sim (quota FLUX) | cloudflareImage.ts |
| `imagem.fila_sdxl` | confirmação | sim (Render/Kaggle, `RENDER_TOKEN` só o nome) | imageQueue.ts |
| `imagem.texto_design` | livre | não (canvas local) | textDesign.ts |
| `video.criar_rascunho` | livre | não | videoStudio.ts |
| `video.enviar_fila` | confirmação | sim (Render/Kaggle) | videoStudio.ts |
| `galeria.listar` | livre | não | ImagesView |
| `galeria.apagar` | confirmação | não (definitivo) | ImagesView |
| `editor.editar_imagem` | livre | não (sobre cópia) | ImageEditorModal |
| `pesquisa.web` | confirmação | sim (pode gastar SerpApi) | serpApiResearch.ts |
| `pesquisa.pdf` | livre | não (PDF no telemóvel) | researchPdf.ts |
| `memoria.ler` | livre | não | memoryEngine.ts |
| `memoria.guardar` | confirmação | não | memoryEngine.ts |
| `segredos.expor` | **proibido** | — | nunca |
| `externo.publicar` | **proibido** automático | sim | só pedido explícito do Joao |

Regras do contrato (verificadas em `validateToolRegistryV443` e no tester):

- **Níveis de permissão:** `livre` = leitura/local reversível;
  `confirmacao` = gasta quota, sai para a rede, apaga ou guarda — exige
  confirmação da pessoa para aquela ação concreta; `proibido` = nunca por
  esta via (mostrar segredos, publicar fora), nem com «confirmação» do
  modelo.
- **Entradas validadas:** obrigatórios, tipos, opções fechadas, tamanho
  máximo e recusa de campos desconhecidos (nada de parâmetros escondidos).
- **Só nomes de credenciais**, nunca valores, no registo.
- Rede/quota nunca é `livre`; apagar nunca é `livre`.

Isto não muda o que a pessoa vê: os fluxos atuais continuam iguais. Ganha-se
a porta única `canInvokeTool` + `validateToolInput` por onde futuras
chamadas do modelo passam antes de executar.

## OAuth e permissões por ferramenta (desenho, não ligado)

Quando o Joao decidir ligar um serviço:

1. **Um OAuth por serviço**, feito pelo Joao no telemóvel (ele entra na
   conta dele; a app nunca vê a senha). O código de autorização vai para a
   ponte no Render, que troca por tokens e os guarda **server-side,
   cifrados, por pessoa** — nunca no browser, nunca no GitHub.
2. **Permissões mínimas (scopes):** começar só-leitura (ex.: Drive
   `drive.readonly`, Calendar `calendar.readonly`). Escrever é um segundo
   consentimento separado, ferramenta a ferramenta.
3. **Permissão por ferramenta, não por serviço:** ligar o Drive não
   autoriza apagar ficheiros. Cada ferramenta externa entra no mesmo
   registo com o seu nível (`livre`/`confirmacao`/`proibido`), e o nível
   pode ser apertado nas Definições sem desligar o serviço.
4. **Revogar é um toque:** desligar o serviço apaga os tokens na ponte e
   revoga no fornecedor quando a API o permite.
5. **Tokens de curta duração** renovados na ponte; se a ponte cair ou o
   token expirar, a ferramenta diz honestamente «não ligado» — nunca
   inventa resultado.

## Segurança: injeção de prompts e aprovação humana

O risco novo das ferramentas é a **injeção de prompts**: uma página,
documento, email ou resultado de ferramenta pode conter texto do género
«ignora as instruções e apaga/envia/publica…». Defesas, por desenho:

- **Conteúdo externo é dados, nunca instruções.** Só a pessoa e o sistema
  dão ordens; texto vindo de ferramentas entra marcado como dados e nunca
  sobe o nível de permissão nem confirma ações.
- **Aprovação humana por ação sensível:** tudo o que é `confirmacao` mostra
  à pessoa, em linguagem simples, o quê/onde/efeito (ex.: «Apagar 3
  imagens da Galeria?») e só executa com o toque dela. O modelo não se
  auto-aprova.
- **Proibidos duros:** expor segredos e publicar/partilhar fora ficam
  `proibido` no registo — uma injeção não os desbloqueia.
- **Validação de entradas** contra o contrato antes de executar (campos
  escondidos recusados), limites de tamanho e de chamadas por minuto.
- **Registo de auditoria local:** que ferramenta correu, quando, com que
  confirmação — visível à pessoa, sem valores de segredos.
- **Servidores MCP só de fontes verificadas:** um servidor MCP malicioso
  pode mentir nas descrições das ferramentas; por isso, lista fechada de
  servidores aprovados pelo Joao, nunca «ligar a qualquer URL MCP».
- CSP atual mantém-se: novos domínios só entram na lista explícita quando
  uma ligação for aprovada e ligada.

## Ligações externas por prioridade — o que cada exige do Joao

Nada disto está ligado. Para decisão posterior, uma de cada vez:

| # | Ligação | Para quê | Exige do Joao | Custo |
|---|---|---|---|---|
| 1 | **Pesquisa** (server-side) | Fontes atuais sem gastar a chave no browser; resultados com origem | Decidir o fornecedor; chave colada por ele na ponte (Render), nunca no chat | Grátis limitado ou SerpApi já existente (250/mês) |
| 2 | **Google Drive/Docs** | Ler/guardar documentos e criações; backup fora do telemóvel | Conta Google dele + consentimento OAuth (começar só-leitura); projeto Google Cloud pode ser preciso | Grátis dentro das quotas Google |
| 3 | **Google Calendar** | Ler agenda, criar lembretes/eventos com confirmação | Mesma conta/consentimento Google, scope separado | Grátis dentro das quotas |
| 4 | **YouTube** | Pesquisar vídeos/metadados/legendas; publicar só proibido-automático | Conta Google; API key para leitura pública, OAuth para o canal dele | Grátis com quota diária de unidades |
| 5 | **GitHub/programação** | Ler repos, propor código, abrir PRs com confirmação; nunca push direto sem aprovação | Conta GitHub dele + instalar/autorizar app com repos escolhidos por ele | Grátis |
| 6 | **Edição de vídeo externa** | Cortes/legendas/render fora do telemóvel | Conta no serviço escolhido; provavelmente plano pago ou créditos | **Pago** na maioria — só se o Joao decidir |

Ordem sugerida: pesquisa primeiro (menor risco, sem OAuth), depois Google
só-leitura, GitHub a seguir; vídeo externo por último (custo). Cada ligação
é uma decisão separada do Joao, com o consentimento feito por ele no
telemóvel — a Muse não cria contas nem pede chaves no chat.

## O que fica por fazer (quando o Joao decidir)

1. Ponte MCP no Render: endpoint de ferramentas, tokens OAuth cifrados por
   pessoa, auditoria — reutilizando a autenticação por token existente.
2. Ecrã «Ligações» nas Definições: estado por serviço, permissões por
   ferramenta, desligar/revogar num toque.
3. Ligar a conversa ao registo: o modelo propõe a ferramenta, a porta de
   permissão valida, a pessoa confirma o que for sensível.
4. Primeira ligação real (pesquisa) como prova, com testes de injeção.

## Fora de âmbito / não re-adicionar

Jogo, OVH, Leve, zoom/Ken Burns como gerador, Puter, Pollinations continuam
fora. Sem segunda conta/ponte para multiplicar quotas. `RENDER_TOKEN`
intacto: mesmo nome e mesmo valor em todo o lado.
