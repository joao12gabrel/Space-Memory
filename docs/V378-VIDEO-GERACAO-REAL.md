# v378 — Geração real, sem zoom disfarçado

Joao (2026-12-17 02:00) rejeitou o modo leve zoom/parallax: não serve,
não é gerar. Correcção:

- Secção «Modo leve» removida da frente do estúdio; zoom sobre foto já
  não é apresentado como geração (serviço fica dormente, sem UI).
- Caminho único: geração real híbrida — ideia -> nossa AI (prompt/
  variantes) -> GPU aberta Kaggle/Colab (Wan/CogVideoX/LTX) -> recetor
  Render -> Biblioteca/player, presets de 1 toque e estados claros.
- Exemplo directo: «Um gato a andar na rua…» preenche texto+preset.
- «▶ Criar vídeo real» guarda o pedido e abre logo a folha Kaggle/Colab
  (o mais automático possível a partir do telemóvel hoje).
- Honesto: cena nova não nasce só do CPU do telemóvel hoje; o
  telemóvel comanda e valida, a GPU cria a cena, demora minutos.
- Testes: `validateVideoRealGeneration` + check tester v378.
