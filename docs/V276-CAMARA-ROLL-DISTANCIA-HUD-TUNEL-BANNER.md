# v276 — câmara roll/distância, HUD, túnel, banner

- Roll: removido `cam.rotation.z=0` após `lookAt` (distorcia Euler); `up=(0,1,0)`+lookAt já dá horizonte direito.
- Distância: Subway zoom 1.28→1.04 pitch 26, híbrido 1.32→1.08 pitch 25 (vê faixas/obstáculos).
- HUD: vida/fôlego ao lado do ⋯, mensagem/missão mais abaixo, inventário acima dos controlos, subtítulo escondido em ecrã pequeno.
- Túnel: arco segmentado com ombros inclinados em vez de viga retangular única.
- Banner: limpa quando já atualizado, botão ✕ dispensa nesta sessão, reload com cache-bust.
