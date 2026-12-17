# Aluno SDXL Kaggle a ouvir a fila (v426)

FLUX (professor, Cloudflare) continua intacto. Este ouvinte é só
«A nossa»: SDXL base aberto no Kaggle, sem gastar quota FLUX.

1. Kaggle → novo notebook → importar `aluno-fila.ipynb`.
2. Settings: GPU grátis (T4) + Internet on.
3. Add-ons → Secrets: Label `RENDER_TOKEN`, mesmo valor da app/Render.
4. Run All. Fica a ouvir a fila: cada pedido «A nossa»/«Ambas» da app
   gera aqui com SDXL e entra sozinho na Galeria pelo recetor Render,
   com título/prompt/modelo do próprio pedido.
5. Para poupar quota GPU (~30h/semana), para a sessão quando não usares.

Modelo: `stabilityai/stable-diffusion-xl-base-1.0`, licença CreativeML
OpenRAIL++-M (uso com as restrições da licença). fp16 na T4,
1024×1024 (retrato 768×1024, paisagem 1024×768), 28 passos DPM++ Karras,
CFG limitado a 3–10, negative prompt do pedido ou padrão, seed do pedido.

Tempo honesto: a 1ª vez descarrega ~7GB de pesos (minutos); depois cada
imagem costuma levar ~1–3 min na T4. Não é instantâneo.

Honesto: a app não arranca o Kaggle sozinha; esta sessão ligada uma
vez é o que torna gerar/enviar/importar automático. Sem sessão ligada,
o pedido fica na fila à espera.
