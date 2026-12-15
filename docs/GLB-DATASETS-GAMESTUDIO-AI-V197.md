# v197 — GLB, datasets e Game Studio AI no chat

- **Importar GLB real**: Jogo 3D → 🎮 Game Studio AI → Importar GLB (.glb até 30 MB). Parser glTF binário próprio lê malhas/materiais/nós e deteta animações internas; a geometria entra como jogador (triângulos amostrados até ~2200 para o telemóvel, cores dos materiais, normalizado). Limite honesto: esqueleto/skinning e texturas embebidas ainda não são reproduzidos — movimento usa as animações do estúdio.
- **Datasets/fontes**: painel + `/datasets jogos` listam Kenney e Quaternius (CC0), Khronos glTF Samples, OpenGameArt, Poly Pizza, Sketchfab descarregável CC e itch.io free — sempre com licença a confirmar por item. Exportar dataset JSON (fontes, regras, gamepad, feedback, objetos/GLB; sem chaves).
- **Chat = Game Studio AI**: `/gamestudio`, "importa o personagem glb", "quero ver a animação a correr" (preview fullscreen nessa animação), feedback "está boa/artificial/mais lenta/mais realista" ajusta velocidade/amplitude, guarda no dataset e vira lição; "evolui o jogo com as 3 IAs" (Gemini/Gemma cria 40–50%, OpenRouter/Nemotron critica, Groq/NVIDIA verifica) com passos visíveis.
- **Gamepad profissional**: layouts Xbox/PlayStation/Switch Pro no painel e pelo chat ("gamepad PlayStation", "usa esta gamepad @foto como referência" — layout-alvo, sem copiar a imagem).
- Testes: GLB sintético (parse/render/parser/feedback) OK, tsc limpo, build Vite OK, testador automático com check v197.
- Prova final no telemóvel: cabeçalho v197, importar um .glb de Kenney/Quaternius, ver animação, dar feedback, ligar gamepad.
