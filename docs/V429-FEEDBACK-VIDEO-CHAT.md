# v429 — feedback de vídeo anexado no chat

Ao anexar vídeo, o browser já extraía fotograma(s) (Mediabunny/WebCodecs
com fallback vídeo+seek) e transcrevia áudio com Groq Whisper quando há
chave Groq e ficheiro ≤24MB. Faltava a rota estruturada.

Agora, vídeo anexado + «vê/dá feedback/dicas/prompt» (ou texto curto):
modelo real com visão recebe os fotogramas e a transcrição se existir e
responde: o que acontece, ✅ bom, ⚠️ mau/a melhorar, 💡 dicas e bloco
**Prompt usado:** copiável (tocar copia, v428).

Limites honestos: não é ver/ouvir o vídeo inteiro em tempo real — são
fotogramas ao longo do vídeo + transcrição quando disponível; sem
transcrição, o som não é avaliado e isso é dito. Sem rota de visão
configurada a responder, erro honesto, sem feedback fingido.
