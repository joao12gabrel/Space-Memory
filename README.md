# Space Memory — base do projeto

Base guardada em 2026-12-12 para melhorar noutra IA (ex.: Google AI Studio gratuito) e depois voltar a importar para o Muse.

## O que é
Assistente híbrido de criação de conteúdo do João: foco vídeo/imagem (stickman, animação, consistência de personagens), mas versátil — quer cobrir quase tudo, chat para programação e conversa do dia a dia. Cerca de 70% ferramenta própria + open source/auxiliares. Aprende de referências públicas legais (YouTube/web/GitHub) — nunca copiar obras. Destilação: IA grande ensina a pequena (QLoRA Kaggle/Colab grátis) para baixar custo de tokens.

## App atual
- Espaço Muse: Space Memory (slug ia-criacao-de-conteudo), 3 abas: Conversa, Análise IA, Imagens.
- Mascote: robô branco pequeno, boné verde virado para trás, lenço laranja, com portátil.
- Dados exportados: 11 skills, 5 memórias, 8 regras, 22 referências/datasets, 40 tarefas, 3 imagens, 8 registos, 1 conversa.
- Export completo: ação exportvpspack gera space-memory-dados-vps-2026-12-12.json.

## Problemas conhecidos (telemóvel real do João, 2026-12-12)
1. Ligação página→servidor falha no telemóvel (código 0 — "The app could not confirm the result"), mesmo com Wi-Fi e dados móveis; no teste do builder funciona.
2. Chat responde a mesma saudação a tudo; mensagens seguintes ficam "guardadas aqui — respondo sozinho quando a ligação voltar" e não avançam.
3. Análise IA/Imagens ficavam presas em "A carregar...".
4. Layout com teclado cortava o campo de escrita.

## Regras de correção
- Poucos pedidos, pequenos, um de cada vez; nunca pedidos simultâneos.
- Simples (olá) responde logo; complexo (código/imagem/vídeo) com verificação e qualidade.
- Nunca mostrar erros técnicos nem zeros inventados; sincronizar em silêncio.
- Não mudar a estética: 3 abas; mascote centrada no topo.
- Só gratuito; nada pago. VPS desligada a poupar horas; treino Colab/Kaggle.
- Feedback do João em cada tarefa (bom/mau) para aprender tipo machine learning.

## Infra
- Colab grátis GPU T4 testado; Kaggle ~30h GPU/semana intactas.
- VPS AppOnFly Windows 1 CPU/2GB/50GB, 66h restantes registadas, desligada.
- Drive limpo: só Coinbase, Colab Notebooks, Google AI Studio (~4,37GB/15GB).

## Atualização 2026-12-12 14:12 WET — estado real, ainda NÃO corrigido no telemóvel
- João retestou no telemóvel real (4G) e continua igual: servidor não responde a tempo / não consegue chegar ao servidor, cai em resposta local de fallback ("respondo-te aqui no telemóvel", "envia outra vez quando a ligação voltar"). Não considerar corrigido só por testes do builder.
- Também reportado: mensagens duplicadas/repetidas e microfone a perceber mal as palavras (tem de falar alto). Correções de duplicação/microfone foram publicadas, mas sem confirmação no aparelho.
- Outra base que funciona (Google AI Studio, feita pelo João): https://github.com/joaogabrieljoao2022-rgb/MEM-RIA-DO-ESPA-O- — usar as partes que respondem/funcionam dessa base, mantendo o tema/estética nossos (não copiar a estética de lá). Chaves NVIDIA/HF/Groq são secretas/opcionais, nunca no chat nem no repositório.
- Decisão do João: recomeçar do zero o servidor/dados problemáticos, tirar excesso de APIs/informação, reiniciar a parte de estudos no Drive, pôr primeiro as mensagens de texto a funcionar e só depois adicionar o resto aos poucos, mantendo a estética.
- VPS AppOnFly: ligação web ficou presa em "Connecting...", teste não concluído; VPS foi desligada (Stopped, 66h restantes) para não gastar horas. Dados de acesso remoto captados nas configurações, senha mascarada/não revelada. RDP direto pode ser bloqueado pelo IP permitido.
- Este ficheiro fica hospedado/atualizado aqui à espera, para corrigir noutra IA e depois trazer de volta.
