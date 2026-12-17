# v393 — imagem direta: prompt validado, sem imagem antiga

Captura do Joao: prompt de gato no compositor e imagem de cão no cartão.
Causas: (1) resultado anterior ficava visível sob prompt novo (legenda dizia
"imagem nova"); (2) dupla melhoria do prompt (tradução SD + enhance dentro
de generateRealImageFree) podia trocar o sujeito; (3) negativo colado como
"Avoid: ..." dentro do prompt positivo.

Correções: validateDirectPrompt valida sujeito PT->EN (gato->cat, nunca dog;
cão->dog, nunca cat; + cavalo/pássaro/peixe/carro/elétrico/barco/casa/
mulher/homem/criança) e reconstrói se a tradução trocou/perdeu o sujeito;
skipEnhance impede segunda melhoria; negativo já não entra no prompt
positivo; lastResult limpa ao mudar prompt e ao começar a gerar, com
placeholder "A gerar imagem nova"; cartão mostra prompt exato usado
(promptUsed da rota) e layout do cabeçalho sem quebra; id único por imagem.
Chat usa a mesma validação. Galeria recebe item novo em destaque.

Várias imagens sem bloquear: fila sequencial nas Imagens (compositor limpa
logo, escreve-se a próxima enquanto gera); OVH 429 (limite anónimo 2/min)
espera 32s/62s com contagem e repete sozinho; reserva AI Horde sempre na
rota direta; importação na Galeria nunca perde imagem por aprendizagem
anterior. Botão "Enviar para o chat" no cartão do resultado: imagem entra
na conversa ativa (generatedImage) e abre o chat. Teste real OVH gato:
HTTP 200 em 17,6s, PNG 1024, gato confirmado visualmente (antes: 429).
