# v203 — SceneDocument + CommandBus + GLB preflight + guarda de créditos

Pedido do Joao: usar o Google AI Studio para validar ideias e aplicar o que
encaixa na estrutura atual da Space Memory, sem partir o que já funciona.

## Ideias aplicadas (adaptadas)

### 1. SceneDocument snapshot
- Documento único e versionado da cena (`space-memory-scene-document`, schema 1):
  projeto completo, label, origem, revisão, checksum determinístico e
  estatísticas (objetos, jogador/inimigos/itens, GLB/triângulos, animações,
  keyframes, tamanho).
- Snapshot manual/automático guardado no telemóvel (máx. 10, com guarda de
  tamanho/armazenamento), restore, apagar, exportar JSON e importar validado.
- Importação saneada: objetos/tipos/papéis/transforms limitados, IDs duplicados
  corrigidos, só um jogador, GLB sem geometria removido, URLs suspeitas fora,
  checksum divergente assinalado. Aceita também a cena JSON antiga.
- Chat: `/snapshot nome`, `/snapshots`, “guarda snapshot da cena”,
  “restaura o último snapshot”, `/scene`.
- Estúdio 3D: painel **SceneDocument · snapshots · CommandBus**.

### 2. CommandBus auditável
- Comandos tipados e validados (sem código arbitrário): renomear cena/objeto,
  adicionar/remover objeto, papel, animação, transformação, regras/câmara,
  mundo, substituir cena e snapshot.
- Cada comando devolve recibo com origem (chat/estúdio/IA/import), checksum
  antes/depois, diff resumido e avisos. Recibos recentes no painel e `/commandbus`.
- Snapshot prévio opcional antes de alterações estruturais; **undo seguro**:
  “desfaz o último comando” só funciona se a cena atual ainda for exatamente
  o resultado desse comando — se houve trabalho novo depois, recusa para não apagar.
- Ligado a: painel SceneDocument, importação GLB (painel/Assets/Imagens/chat),
  feedback/animação IA e gamepad. O resto da UI continua a funcionar como antes.

### 3. GLB preflight
- Antes de parsear/importar qualquer GLB/glTF (ficheiro, Poly Haven, Gobkit,
  Sketchfab, Imagens → Jogo): cabeçalho/chunks, versão, JSON/binário,
  malhas/primitivas, triângulos/vértices estimados por accessors e instâncias,
  materiais/texturas/imagens embebidas/externas, animações, skins, morph targets,
  caixa envolvente e extensões usadas/obrigatórias.
- **Bloqueia**: corrompido/truncado, sem malha, >30 MB, >1M triângulos,
  >1,5M vértices, Draco/Meshopt/Basisu obrigatórios não suportados.
- **Avisa e pede confirmação no painel**: pesado, muitos triângulos/vértices,
  recursos externos, texturas pesadas, primitivas não-triangulares.
- Notas honestas: skinning/morph/texturas embebidas ainda não reproduzidos;
  geometria continua amostrada até 2.200 triângulos para o telemóvel.

### 4. Guarda de créditos/orçamento
- Reserva créditos internos **antes** de chamar chat/visão/imagem/voz;
  confirma quando o pedido sai e liberta se nem chegou a sair (ex.: Meta
  bloqueada pelo teto antes do pedido pago).
- Estimativa transparente: chat 1–3 conforme tokens, visão/voz 2, imagem
  grátis 3, Meta paga 10, rota local/própria/SLM/Ollama 0.
- Aviso suave diário (220), paragem dura diária local configurável (420) e
  anti-loop por minuto (36 reservas/min) para fallback/retry não comer quota.
- Definições → Uso hoje → **Guarda de créditos/orçamento**: ligar/desligar,
  limites editáveis, atualizar/repor hoje. Chat: `/creditos`.
- Não é quota oficial de nenhum fornecedor. Meta Muse Image mantém o teto
  duro separado de 200 imagens/€2 estimados e confirmação antes de gastar.

## Limites honestos
- Checksum deteta alterações; não é assinatura criptográfica.
- Snapshots/recibos/créditos vivem neste telemóvel/browser; apagar dados do
  site apaga-os. Exporta SceneDocument JSON para guardar fora.
- CommandBus cobre comandos estruturais ligados; nem todos os sliders antigos
  do estúdio passam ainda por ele.
- Preflight estima a partir de metadados; não descodifica texturas nem prova
  licença — atribuição/licença continuam a vir da fonte/importação.
- Guarda de créditos é local e estimativa interna; quotas reais continuam nos
  painéis de cada fornecedor.

## Teste no telemóvel
1. Abrir `?v=203` e confirmar **v203** no cabeçalho.
2. Chat: `/snapshot antes do teste` → `/snapshots` → `/scene` → `/creditos`.
3. Jogo 3D → SceneDocument: guardar snapshot, + bola pelo CommandBus,
   “desfaz o último comando” no chat, exportar e reimportar o JSON.
4. Game Studio AI → Importar GLB: ver relatório preflight; num GLB pesado,
   confirmar avisos ou cancelar sem alterar a cena.
5. Definições → Uso hoje: ver guarda de créditos e ajustar limites se quiseres.
