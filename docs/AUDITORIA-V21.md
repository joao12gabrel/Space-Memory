# Auditoria profunda v21 (2026-12-13)

Pedido do Joao: testar cada funcionalidade, ensinar a IA para não ficar
parada, analisar cada detalhe, letras demasiado grandes no início/meio —
reduzir tipografia e responsivo para qualquer aparelho.

## Matriz funcional testada (DOM jsdom, todos os scripts v2→v21)
Conversa (sugestões, composer, Nova conversa limpa contexto, Apagar memória
limpa lições mantendo chaves), Definições só na engrenagem, Voz dentro da aba
Vídeo com Parar, galeria limpa (pesquisa/Gerar/Abrir editor, treino fora),
pesquisa web exposta, estudo diário exposto: 23/23 PASS.
Testes do projeto: 9/9 OK.

## Ao vivo
- Wikipedia PT pesquisa: OK. Pollinations imagem: HTTP 200 (42 KB).
- LLM7 anónimo: quota esgotada neste IP (retry ~1h35) — reservas
  Groq/NVIDIA/OpenRouter/Puter/own-API mantêm-se; chaves são do Joao.

## Design/tipografia (v21)
- Mascote 128px → clamp(56–84px); título 32px → clamp(20–26px); hero/estúdio
  24px → 19px; cartões mais densos; mensagens 15px; nav compacta com alvos
  ≥48px; inputs 16px (sem zoom iOS).
- Responsivo: ≤380px (telemóvel pequeno, 1 coluna), base telemóvel,
  ≥700px tablet (galeria 3 colunas), ≥1100px desktop (4 colunas, largura
  980px). Guarda overflow-x, media max-width 100%.

## Ensino da IA
- Currículo de 14 lições gerais semeado em sm_learnings + Harness (entra no
  contexto do modelo): comunicação pt-PT, honestidade/fontes, memória,
  feedback, prompt/crítica/camadas de imagem, Reels/continuidade, marketing,
  voz, treino, limites. Sem factos pessoais inventados.
- Estudo autónomo diário: tema rotativo (8 temas) com pesquisa real e fontes
  1×/dia, ligado por omissão, desligável no botão; só APIs públicas.

## Limites honestos
Camadas/remoção = aproximações no aparelho (GPU/Kaggle para perfeito);
vídeo = fila Wan/Kaggle; voz clonada = PC/Kaggle; quotas gratuitas variam.
Passos do Joao: confirmar chave NVIDIA, buscar OpenRouter, Render opcional.

## v22 — sessão profunda de treino (mensagens/tarefas reais à IA)
Cenários multi-turno testados com modelo simulado no harness (só teste):
saudação→modelo, "lembra que…" guarda, recall entra no contexto, pesquisa com
fontes+lição, imagem no chat auto-guardada na galeria, vídeo→fila,
referência→guardada, intenções sem tema/conversa: 12/12 PASS.
Desencontros corrigidos: memória podia falhar em silêncio (store global
frágil + try/catch) → window.store robusto; pesquisa devolvia {text} mas
consumidores liam r.answer → alias; 👍 também vira lição Harness.
