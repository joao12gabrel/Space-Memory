# v26 — bugs do teste no telemóvel (Joao, 2026-12-13)

1. **☰ sobreposto ao Fechar do modal**: hamburger z65 > modal z40. Agora modal/definições z90, gaveta z95, e ☰/⚙️ escondem-se com qualquer overlay aberto.
2. **Placeholder "Free limit reached" guardado como sucesso**: geração passa por fila com espaçamento de 45s (limite do serviço grátis), validação da resposta (estado/content-type/tamanho), contagem honesta, 1 nova tentativa automática, falha nunca entra na galeria e entradas falsas são limpas. Verificado ao vivo: Pollinations responde 402 JSON com Retry-After quando no limite — agora detetado.
3. **Feedback uma só vez + texto livre**: 👍/👎 bloqueiam após o toque, abrem caixa "o que ficou bem/mal?" e o texto vira lição (sm_lessons + Harness) que entra nas conversas seguintes.
4. **API ativa**: motor Space Memory sempre ativo no aparelho (`window.SpaceMemoryAPI`: router, memória, lições, pesquisa, fila de imagens), cartão de estado nas Definições e guia Render de 3 passos para servidor 24h opcional com deteção automática do URL. Sem contas criadas nem servidor fingido: hosting grátis sem conta do Joao não existe para `api/app.py`.
