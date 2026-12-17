# v369 — Vídeos: melhorar prompt + sugestões

Joao (2026-12-17 00:19 WET): sistema que melhora o prompt/cenário, com
sugestões em baixo (ex. melhorar a descrição da imagem/cena).

## O que mudou
- Botão «✨ Melhorar prompt» no composer, por baixo da caixa do prompt.
- Com modelo disponível, melhora com IA real (Gemini Flash-Lite/crítico
  existente, com a foto no modo Imagem → Vídeo) e diz quem melhorou;
  mantém sujeito/ideia, acrescenta movimento, câmara, luz e emoção.
- Sem rota/modelo: fallback honesto de regras locais de escrita, dito
  como «não é IA», juntando só o que falta; botão desfazer a melhoria.
- Sugestões tocáveis em baixo, por categoria 🎥 Câmara, 💡 Luz,
  🏃 Movimento, ❤️ Emoção: tocam e juntam ao prompt sem duplicar;
  já incluídas ficam marcadas ✓. Alvos ≥48dp.
- Melhorar prompt só melhora o texto — não gera vídeo nem finge geração;
  a fila honesta da v368 mantém-se.

## Testes
`validateVideoPromptHelper`, tsc, build (marcador v369 no bundle),
tester completo. Prova pendente no telemóvel: cabeçalho v369, melhorar
prompt com/sem modelo, tocar sugestões, feedback dentro da app.
