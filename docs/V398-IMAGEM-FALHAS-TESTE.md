# v398 — Imagem: falhas do teste corrigidas

- Chat: bolha pendente imediata com skeleton, estado gerando/pronta/erro e miniatura quadrada; sucesso/erro atualizam a mesma bolha, sem duplicar. Erro mantém prompt para Gerar outra/Repetir.
- Imagens: Enter captura rota Leve/Direto e seed no momento do pedido; trocar o seletor depois não muda jobs em fila. Fila deduplica prompt+rota (sem loop), mostra skeleton, Repetir prompt após falha e Cancelar fila descarta resultado atual.
- Layout mobile: compositor no topo do modo Gerar, cabeçalho flexível sem cortes, contagens a mostrar/total/pasta coerentes, pasta com contagem própria, skeleton/pulse nas miniaturas da Galeria.
- Versão/cache: APP_VERSION/version.json/CURRENT v398 com hash novo; assets publicados com ?v=398.

Honesto: geração real no Android do Joao (WebGPU/download/tempo) continua por provar no telemóvel dele.
