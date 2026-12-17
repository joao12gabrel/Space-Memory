# 🎬 Space Memory Video

O nosso gerador de vídeo (e base de imagem) da Space Memory — módulo
próprio, organizado, em vez de tudo num documento confuso.

**Honesto:** não é um modelo próprio já treinado nem gera instantâneo
no telemóvel. A nossa AI melhora a ideia/prompt e variantes; um modelo
aberto (Wan/Ecto, CogVideoX-2B, LTX-Video) gera na GPU grátis do
Kaggle/Colab; o recetor Render devolve o clipe; a Biblioteca/player da
app mostra e o Fixe/Não fixe ensina a próxima. Gerar demora minutos,
dentro da quota semanal grátis.

## Estrutura
- `CONCORRENCIA.md` — pesquisa concorrentes mobile + vantagem nossa (v376).
- `ARCHITECTURE.md` — como as peças ligam (app, notebook, recetor).
- `datasets/` — regras/prompts vídeo (602) + imagem (240), com
  política de fontes licenciadas; sem média de terceiros copiada.
- `notebooks/README.md` — como o notebook Kaggle/Colab é gerado pela app.
- `LICENSE` — licença do nosso código/textos deste módulo.
- Código vivo na app: `app/src/services/videoStudio.ts`,
  `videoInbox.ts`, `harnessLoop.ts`, `chatVideoRequest.ts` e
  `app/src/components/VideosView.tsx` (integração mantida).

## Estado
Uso pessoal do Joao. Publicar/abrir este módulo ao público só com
decisão dele. Upload Kaggle só com login dele (dataset privado
`joao12gabrel/space-memory-training`); pacote pronto em
`training/space-memory-video-v375/`.
