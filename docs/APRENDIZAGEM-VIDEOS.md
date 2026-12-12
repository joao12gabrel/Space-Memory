# Aprendizagem com vídeos de referência

Visão do Joao: a IA do Space Memory não aprende só com factos de pesquisa.
Ela deve **ver vídeos públicos** (YouTube e afins), perceber o contexto —
o que o vídeo quer dizer, o ritmo, o estilo, o que funciona — e guardar
**referências por tema** para aprender com elas e melhorar o que cria.

## O que já funciona na app (browser, sem servidor)

- **Fila de referências na Conversa**: colar um link de vídeo, ou dizer
  `aprende com este vídeo: <URL> tema: <tema>`, guarda a referência.
- **Metadados públicos sem chave**: título, autor e miniatura via oEmbed
  (YouTube/Vimeo, CORS aberto; fallback `noembed.com` e miniatura direta
  `i.ytimg.com`). Sem API paga, sem chave no código.
- **Coleções por tema** na aba Vídeo: referências agrupadas, com link direto.
- **Descoberta assistida**: `procura referências de <tema>` mostra o que já
  está guardado nesse tema e abre a pesquisa do YouTube para escolher vídeos;
  os links escolhidos colam-se na conversa e entram na fila.
- **Exportação para destilação**: referências + memórias + feedback + factos
  aprendidos da web num JSON único (`Exportar referências + treino`).

Limite honesto do browser: a app **não vê o vídeo** — guarda metadados,
miniatura e o contexto que o utilizador dá. Ver/estudar o conteúdo é o
trabalho do worker abaixo.

## Pipeline completo de estudo (worker backend / Kaggle)

1. **Descoberta** — pesquisas por tema (YouTube search), listas curadas pelo
   utilizador, canais de referência. Cada candidato entra na fila com tema.
2. **Metadados** — oEmbed/API oficial: título, autor, duração, descrição,
   tags, miniatura. (Já feito na app.)
3. **Legendas/transcrição** — legendas públicas quando existem; senão,
   transcrição do áudio com Whisper (grátis, corre no Kaggle).
4. **Frames-chave** — miniaturas e frames representativos para contexto
   visual (composição, cores, legendas no ecrã, ritmo de cortes).
5. **Resumo de contexto** — modelo aberto (Llama/Nemotron) resume: tema,
   estrutura (gancho → desenvolvimento → fecho), tom, técnicas que prendem,
   o que evitar. É isto que a IA "aprende" do vídeo.
6. **Índice/embeddings** — resumos e transcrições indexados por tema para
   a IA consultar quando cria (ex.: folha de estilo de um tema).
7. **Feedback** — 👍/👎 do utilizador nas criações liga referências boas a
   resultados bons; referências que não resultam perdem peso.
8. **Destilação** — dataset exportado (referências estudadas + feedback +
   memórias) afina a camada própria (~30% nosso, ver
   `ARQUITETURA-HIBRIDA.md`) sem depender de APIs pagas.

Onde corre: notebook Kaggle (GPU grátis ~30 h/semana) para transcrição e
resumos em lote; servidor Python do projeto (`server/`) para a fila e o
índice quando houver alojamento permanente.

## Fronteiras legais e de plataforma

- **OK**: metadados públicos (oEmbed/API oficial), legendas públicas,
  miniaturas para referência, links e resumos próprios, aprender
  **estilo, estrutura e contexto**.
- **Não OK**: descarregar em massa vídeos de plataformas contra os termos
  de serviço, contornar proteções, republicar ou copiar conteúdo alheio,
  treinar para imitar criadores específicos. Direitos de autor respeitados:
  a IA aprende *como se faz*, não copia *o que foi feito*.
- Redes sociais fechadas (Instagram/TikTok) só com o que o utilizador cola
  manualmente ou via APIs oficiais com as suas próprias credenciais.

## Próximos passos

1. Worker Kaggle: ler a fila exportada, transcrever (Whisper), resumir,
   devolver JSON de estudo para importar na app.
2. Importar estudo na app: cada referência ganha resumo/contexto visível
   na coleção do tema.
3. Folha de estilo por tema gerada das referências estudadas, usada na
   criação de imagens/vídeos.
