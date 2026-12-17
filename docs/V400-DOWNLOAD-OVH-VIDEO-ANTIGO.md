# v400 — download NanoDiffuser, OVH 403, estado vídeo antigo

- NanoDiffuser: cache só conta como guardado com os 6 ficheiros completos;
  parcial mostra X/6 e confirma continuar só o que falta. Download
  incompleto não entra em cache. Cancelar confirmação é estado próprio:
  não descarrega, prompt fica guardado para repetir/Direto.
- Chat OVH anónimo: causa do 403 era `Authorization: Bearer anonymous`.
  Sem header Authorization é anónimo (teste real: 429 limite, não 403);
  403/429 roda os 3 modelos em vez de parar como erro de chave.
- Vídeo antigo: notebook descarregado há >45 min já não diz «a gerar»
  confirmado; diz geração não confirmada. Pedido reconcilia para pronto
  quando o clipe já está na Biblioteca (requestId/prompt).
