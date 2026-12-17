# v404 — sem OVH: só pontes Z-Image/StableDiffusion.fr + chaves

Pedido do Joao (2026-12-17): remover OVH de imagem/chat.

## StableDiffusion.fr avaliado
- Página https://stablediffusion.fr/webui: sem conta, SD1.5, 20 passos, Euler a, 512px, formatos/CFG/seed. Limites publicados: 2/min, 42/h, até 1000/dia/visitante; GPU partilhada pode pausar. Licença do modelo: CreativeML OpenRAIL-M. Conteúdo adulto/violência recusado.
- API interna encontrada na página: POST /api2/jobs/txt2img-public + GET /api2/jobs/<id> (+SSE events). Teste real 2026-12-17: de outra origem responde 403 sem CORS; exige Referer do próprio site. O browser não pode falsificar Referer. Não implementámos proxy para contornar — seria abusar da GPU deles e partilhar IP/limites.
- Ponte honesta suportada pelo site: ?prompt= preenche o prompt. Botão 🌉 em Imagens abre com o prompt; a pessoa toca Generate lá, descarrega e importa. Não volta sozinha para chat/Galeria.

## Mudanças
- Chat: OVH anónimo removido das ordens/reservas/crítico. Só chaves do Joao (Google/Gemma, Groq, OpenRouter, NVIDIA e reservas com chave) + Render/endpoint próprio se configurados. Sem chave: erro honesto, sem enlatada.
- Imagem automática: só Z-Image Turbo (HF Space, Apache 2.0, quota curta) em generateRealImageFree; Leve telemóvel removido da UI/chat a pedido do Joao; StableDiffusion.fr é ponte manual explícita. OVH/Kavel/AI Horde fora da rota (prioridades antigas migram para ['zimage']).
