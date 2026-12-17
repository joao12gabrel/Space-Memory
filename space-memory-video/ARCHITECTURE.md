# Arquitetura — Space Memory Video

1. **Ideia** (app, telemóvel): texto ou foto; modos Texto→Vídeo /
   Imagem→Vídeo; fila honesta «ainda não gerado».
2. **Nossa AI**: melhorar prompt + variantes Harness (comparar,
   Fixe/Não fixe manda, lição guardada). Não treina o modelo.
3. **GPU aberta** (Kaggle/Colab): notebook gerado pela app corre
   Wan/Ecto, CogVideoX-2B ou LTX-Video; minutos por clipe de 3–6s
   (dezenas de imagens/frames), quota semanal grátis.
4. **Recetor** (Render `space-memory-api`, caixa temporária com
   token do Joao): notebook envia `clipe.mp4`; app importa e apaga
   da caixa. Sem token, import manual continua possível.
5. **Biblioteca/player** (app): sequência, retenção leve (Fixe
   protegido), validação Fixe/Não fixe = dados de destilação.

## Datasets
Regras/prompts/templates + política de fontes (Wikimedia/Openverse
CC, NASA; stock = referência/`trainingExcluded` salvo licença de
treino verificada). Destilação a sério precisa de centenas de
clipes/imagens reais validados — ainda a acumular.

## Limites
Sem servidor/GPU próprios não há geração instantânea nem direta;
VPS sem GPU serve recetor, não gera vídeo. Licenças dos modelos
terceiros verificam-se por versão/pesos antes de usar.
