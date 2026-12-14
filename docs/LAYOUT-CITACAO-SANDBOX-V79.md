# v79 — Sem sobreposições, citação e sandbox

- Causa: compositor `fixed` por cima das mensagens/projetos; com teclado aberto (100dvh encolhe) tapava conteúdo.
- Correção permanente: Conversa e Imagens em fluxo normal flex-col h-full min-h-0; lista/galeria `flex-1 min-h-0 overflow-y-auto`; compositor `shrink-0` no fim do fluxo, acima da navegação. Sem `fixed`, sem padding de compensação (pb-36/pb-40 removidos).
- Citação: botão ↩ Responder em cada mensagem; chip no compositor (cancelável); bloco citado na bolha; excerto enviado à IA como contexto explícito, mesmo de várias mensagens atrás. Guardado na mensagem (memória da conversa).
- Sandbox (já existente v74, explicado): código gerado executa primeiro num iframe isolado sem acesso à app/dados/chaves; erro → outro modelo repara (máx. 2 voltas) e retesta antes de mostrar; segundo modelo crítico verifica factos/lógica. Ferramenta grátis usada: o próprio browser (iframe sandbox) + modelos free Groq/OpenRouter/reservas — sem Codespaces (exige conta/limites e não corre dentro da app no telemóvel).
