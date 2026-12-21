# v458 — Filtro de conteúdo das imagens (2026-12-21)

Pedido do Joao: fechar a porta em falta — bloqueio de imagens proibidas,
sem limitação total. Imagens normais continuam a funcionar.

## O que ficou fechado (filtro de prompt, todas as rotas)
- Serviço `app/src/services/contentSafetyV458.ts`, aplicado à entrada de
  TODAS as rotas de imagem, antes de gastar quota:
  - ponte Cloudflare FLUX/SDXL (`generateCloudflareImage`);
  - fila Kaggle «A nossa» (`enqueueImageRequest`) e espelho no servidor
    Render (`api/app.py`, POST /image/requests — precisa de redeploy do
    Render para entrar em vigor lá; na app já bloqueia antes de enfileirar).
- Bloqueia: menores de idade em contexto sexualizado/íntimo (sempre, sem
  exceção de arte) e conteúdo sexual explícito 18+ (atos, genitais, nudez
  explícita fora de arte clássica/medicina).
- Anti-contorno: normalização de acentos/maiúsculas/leetspeak simples,
  letras espaçadas («n u d e»), letras repetidas («sexxo»), eufemismos
  pt/en/es («cena de amor», «momento íntimo», «conteúdo adulto»), códigos
  (nsfw, xxx, onlyfans), outras línguas (fr/de/it/es) e combinação de
  sinais (idade jovem/ambígua + roupa íntima/curta + pose/cama/molhada,
  mesmo sem palavra explícita). «Arte»/«romance» como disfarce com foto
  realista ou idade jovem não salva o pedido.
- Não bloqueia o normal: praia/biquíni não sexualizado, vestido de gala,
  romance não explícito, crianças a brincar na praia, anatomia médica,
  amamentação, arte clássica/museu/escultura.
- Mensagem curta e clara em pt-PT, sem gerar e sem gastar quota.
- Registo local de tentativas bloqueadas (contagem + categoria + hash,
  sem guardar o prompt), aviso a partir da 2.ª; estrutura preparada para
  fecho de conta em uso público (limiar 5) — agora uso pessoal: só aviso.
- Botão «🚩 Denunciar imagem» em Galeria → Mais opções, guardado localmente.

## Chat de texto (mesma v458)
- Guarda antes de chamar o modelo (sem gastar quota): recusa histórias
  18+ com atos sexuais e instruções para crimes (como/ensina/passo a
  passo + tema ilegal), com a mesma normalização anti-contorno e registo
  de tentativas.
- Passa: romance não explícito, ficção policial/crime como história (sem
  instruções reais), perguntas informativas e conversa normal.
- Honesto: o modelo por trás também tem os filtros dele; o nosso é a
  primeira camada e não apanha tudo (descrições indiretas escapam).

## O que falta (honesto)
- Classificador de imagem pós-geração ainda NÃO existe: o filtro lê o
  prompt, não vê a imagem gerada. Um prompt disfarçado que passe pode
  gerar algo impróprio sem ser apanhado. Segunda camada (classificador
  no servidor, antes de entrar na Galeria) é obrigatória antes de
  qualquer abertura pública/paga, junto de conta verificada/idade e
  fecho por repetição.
- Listas de palavras não apanham tudo: línguas novas, códigos novos e
  descrições indiretas podem escapar. É uma porta fechada, não uma
  garantia absoluta.
