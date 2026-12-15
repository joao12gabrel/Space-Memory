# Estúdio 3D estilo Blender + SLM API v184 (2026-12-15)

Pedido do João: faltava o campo para colocar a API do SLM; o estúdio estava
simples e ele queria 3D estilo Blender, com camadas/configurações, e criar
personagens/animações pelo chat para passar para a ferramenta.

- **Nova aba 3D** (telemóvel e desktop), painel estilo Blender leve:
  **Outliner** por coleções/camadas (mostrar/ocultar, bloquear), **viewport**
  orbitável com arrastar/pinça/zoom, grelha, vistas Perspetiva/Frente/Lado/
  Topo, sólido/wireframe, **Propriedades** (nome, posição XYZ, rotação XYZ,
  escala XYZ, cor/material, rugosidade, metálico) e **Timeline** com
  reproduzir/pausar, frames/FPS editáveis e keyframes ◆ interpolados.
- **Objetos/personagens**: personagem articulada (cabeça/corpo/braços/pernas),
  cubo, esfera, cilindro, cone, anel/torus, cápsula, plano/chão e imagens da
  galeria como personagem 3D animada. Animações prontas: respirar, saltitar,
  girar, acenar, andar no lugar, saltar alto e dançar, com velocidade/amplitude.
- **Pelo chat, linguagem simples**: `/3d` abre; “cria uma personagem 3D
  chamada Robo azul a dançar”; “cria um cubo 3D vermelho a girar”;
  “adiciona @gato ao 3D”; “anima o Robo a acenar”. Conversa normal não é roubada.
- **Exportar**: cena JSON, OBJ (primitivas/personagens) e HTML 3D animado
  autónomo para abrir no telemóvel.
- **SLM API nas Definições → Chaves API**: interruptor + URL + chave API +
  modelo (predefinido SLM4ALL-v1) + **Testar SLM**. Formato OpenAI-compatível
  servido pelo João (PC/servidor); ligado, pedidos simples vão primeiro ao
  SLM e complexos continuam nos cérebros maiores. Chave só neste telemóvel e
  fora dos backups; nunca no chat.

Limite honesto: não é o Blender nem descarrega o SLM (~257 MB) para o
telemóvel — é um estúdio 3D leve em canvas no browser, rápido no Android, e o
SLM liga-se pelo endpoint que o João servir. Prova final no telemóvel dele:
abrir v184 → aba 3D → arrastar viewport → timeline ▶; no chat criar o Robo;
Definições → colar URL/chave/modelo SLM → Testar SLM.
