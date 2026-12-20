# v444 — Correções (primeira tranche, preparada localmente, NÃO publicada)

Autorização do Joao (2026-12-20): rever, comparar com concorrentes,
melhorar/corrigir e adicionar o que falta para ficar mais profissional.
Ordem ouvida às 18:05: interruptor de imagem contraditório e
RENDER_TOKEN duplicado primeiro; depois variantes, fila honesta,
galeria pesquisa/lixo. Esta v444 é só a primeira tranche segura —
sem gastar quota FLUX, sem contas/chaves, sem publicar. Fica local
para o Joao aprovar a publicação.

## 1. Interruptor de imagem contraditório — corrigido

O interruptor «Geração de imagem por IA» dizia «Desligada por agora:
pedidos buscam referências licenciadas» (defeito `false` desde a
v342), mas os caminhos principais ignoravam-no e geravam FLUX na
mesma: o caminho SD do chat (`chatSd` em `App.tsx`), o estúdio de
imagem (`ImageStudioSd`, FLUX + fila SDXL) e o «melhorar com SDXL»
da Galeria. Só dois caminhos o respeitavam (intenção de imagem
genérica no chat e `handleGenerateImage`).

Correção (o comportamento real manda, sem partir o que o Joao usa
todos os dias):

- Geração **ligada por defeito**, como já funcionava na prática.
  Migração: o `false` antigo era um defeito nunca escolhido, por
  isso passa a `true`; só um desligar explícito na v444+
  (`imageGenerationChoiceMade`) é guardado e respeitado.
- Desligado passa a mandar em **todos** os caminhos: chat SD busca
  referências licenciadas e guarda-as na Galeria (sem gerar, sem
  gastar quota); estúdio mostra aviso e não gera/enfileira (nem
  fila antiga); «melhorar com SDXL» avisa e não enfileira; capa
  combinada e sprite desenhado também respeitam.
- Texto do interruptor dinâmico e honesto (ligada: FLUX · a nossa ·
  Ambas; desligada: nenhum caminho gera, referências licenciadas).
- A identidade do chat (`appIdentity`) já recebia o estado mas
  ignorava-o: agora afirma o estado real. O validador dela estava
  desatualizado (esperava textos de versões antigas) e foi alinhado.
- Modos FLUX/A nossa/Ambas e teto de fila de 3 intactos.

## 2. RENDER_TOKEN duplicado — removido

Havia dois campos para o mesmo `draft.renderToken`: o do topo
(«📥 Recetor de Vídeo / Render», o que funciona — screenshot do
Joao «Servidor ativo e token aceite») e um segundo no cofre
(«Token do recetor — também está no topo»). Removido o do cofre,
com nota a apontar para o campo único. Valores guardados e lógica
de verificação intactos; token admin e tokens por pessoa ficam.

## 3. «Guardado ✓» nas Definições

Mudar uma definição já guardava de imediato neste telemóvel
(`updateDraft` → App persiste), mas nada o dizia. Agora aparece
«Guardado ✓» no topo das Definições por ~2,5s (também em
acessibilidade e consentimentos). Leve, sem clutter.

## 4. Resíduos visíveis corrigidos

- Lista «Melhores APIs grátis» nas Definições ainda anunciava
  Z-Image/StableDiffusion.fr (rotas removidas) e dizia que o
  Cloudflare era só texto via Render: substituído por FLUX
  professor / a nossa SDXL / Neurons partilhados com a ponte.
- Service worker abria `./?v=432` ao tocar numa notificação: v444.
- Check interno v342 e comentários «geração desligada por defeito»
  alinhados com a realidade v444.

### Resíduos duvidosos — listados, sem mexer

- Descrições históricas no testador interno (v326/v392/v401 etc.)
  mencionam OVH/Leve/jogo como registo da época; são histórico de
  testes, não texto de produto — reescrever apagaria o registo.
- `aiRouter` continua a passar `imageGenerationEnabled=false` por
  defeito em chamadas internas sem settings (a identidade passa a
  dizer «desligada» nesses casos raros) — verificar se algum
  caminho real cai aí antes de mexer.

## Testes

- `tsc --noEmit`, build Vite e tester completo: ver relatório da
  entrega (números reais da corrida).
- Checks novos no tester: interruptor v444 (caminhos guardados),
  RENDER_TOKEN campo único (contagem = 1), «Guardado ✓», sem
  Z-Image/SD.fr nas Definições. Check v342 atualizado (o defeito
  `false` foi substituído pela migração v444).
- Servido localmente: `version.json`=444 e bundle 200 confirmados.
- Prova Android do Joao: pendente (como sempre, é a prova final).

## Pendente — não começado nesta tranche

Variantes 2–4 com escolha (gasta quota FLUX: precisa da decisão/
teto visível), fila honesta com ETA/custo, galeria com
pesquisa/lixo-restaurar. Publicação: só com aprovação do Joao.
