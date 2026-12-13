# Estudo UX — Space Memory (v11)

Auditoria feita a pedido do Joao (2026-12-12, durante a noite): o que a
ferramenta tem de ter, como, e onde ficam os botões de configuração.

## Referências estudadas (padrões)
- **ChatGPT / Claude / Muse**: conversa é a casa; definições atrás de
  engrenagem/perfil no topo, nunca no meio da conversa; sugestões no estado
  vazio; ações por mensagem (copiar, feedback) discretas.
- **Midjourney / Leonardo**: prompt no topo do estúdio, biblioteca
  pesquisável com histórico de prompts, lightbox com ações, favoritos.
- **Runway / Pika**: fluxo de vídeo em passos (descrever → formato →
  gerar/fila), estado da fila visível, sem prometer geração que não existe.
- **Regra do Joao**: aprendizagem automática e invisível — sem painel de
  análise; sem respostas por regra; modelo real em texto/imagem; honesto
  quando um serviço gratuito falha.

## Decisões v11
1. **Configuração**: engrenagem fixa no canto superior direito, abre folha
   de definições organizada em Ligações (estado + testar), Modelos e chaves,
   Aprendizagem, Dados/exportar. Estado das chaves com ponto verde/cinzento,
   valores nunca mostrados. Checklist dispensável com os passos que faltam
   (colar chave NVIDIA / OpenRouter — contas e chaves são do Joao).
2. **Conversa**: sugestões clicáveis no vazio, botão copiar por mensagem,
   feedback 👍/👎 mantido, scroll automático, nada escondido pelo composer.
3. **Imagens (Estúdio)**: biblioteca limpa, favoritos ⭐ + filtro, variação
   🔀 a partir do modal, crítico de qualidade e edição por camadas (v10),
   ferramentas fora da vista principal.
4. **Vídeo**: fluxo em 3 passos visível; fila honesta para Wan 2.2/Kaggle;
   Estúdio de Reels com folha de estilo.
5. **Fiabilidade**: com chave Groq presente, Groq passa a provedor
   principal (reserva automática mantém-se); erros em português humano;
   botão Testar por provedor com resultado honesto (rede/CORS incluídos).
6. **Consistência**: alvos de toque ≥44px, identidade escura/lima/mascote,
   versão visível no cabeçalho, cache-busting por versão.

## Próximos passos sugeridos
- Worker Kaggle: transcrever/resumir referências e gerar vídeo Wan 2.2.
- Tags na biblioteca e "mais como esta" com seed controlada.
- Nossa API no Render (3 passos do Joao) para chaves no servidor.
