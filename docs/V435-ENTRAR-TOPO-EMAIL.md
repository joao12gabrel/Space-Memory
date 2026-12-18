# v435/v436 — Entrar no topo, email verificado, anti-abuso

v435 (já publicada): botão **Entrar** no topo em modo convidado; com
sessão, inicial do email abre Definições → Conta. Campos técnicos
Supabase removidos da UI (config embutida invisível).

v436 completa o pedido do Joao (14:12, 2026-12-18):
- **Email verificado obrigatório** para sync privado, feedback coletivo
  e exemplos partilhados (`emailConfirmed` da sessão Supabase Auth).
  Sem confirmação, essas funções não enviam nada; convidado completo.
- Mensagens pt-PT honestas: «Verifica o teu email…», botão
  **Reenviar confirmação** na página de login, erros anti-enumeração
  mantidos (nunca revela se o email existe/está confirmado).
- **Anti-múltiplas-contas/abuso proporcional:** cooldown local
  (login 5/10min; criar conta/reenviar/link mágico/reset 3/30min),
  bloqueio de domínios de email descartável conhecidos ao criar conta
  e no link mágico, limites de feedback/exemplos já existentes.
  Sem fingerprint, sem bloqueio por IP.
- Hook CAPTCHA pronto (`captchaBody`): token Turnstile/hCaptcha entra
  no pedido Auth quando ativado.

## Passo do Joao no dashboard Supabase (uma vez)
1. Authentication → Providers → Email: ativar **Confirm email**.
2. Authentication → URL Configuration: Site URL =
   `https://joao12gabrel.github.io/Space-Memory/` e Redirect URLs com
   o mesmo endereço.
3. (Opcional, anti-bot forte) Authentication → Bot and Abuse
   Protection: ativar CAPTCHA (Turnstile/hCaptcha) e guardar a site
   key para ligarmos na app.

## Limites honestos
- Múltiplas contas com emails diferentes e reais não são totalmente
  impedíveis sem CAPTCHA/telefone; email verificado + cooldown +
  descartáveis travam o abuso fácil, não uma pessoa determinada.
- Cooldown é no cliente (limpar dados do browser reinicia-o); o
  servidor Supabase também tem rate limits próprios.
- Se «Confirm email» estiver desligado no dashboard, o Supabase pode
  criar sessão sem confirmação — a app continua a exigir
  `emailConfirmed` para sync/feedback/exemplos.

## v437 — Recuperar conta
Botão bem visível «Esqueci a senha / Recuperar conta» na página de
login (o botão Entrar do topo abre essa página). Email → link
Supabase (expira, uso único) → volta à app com ecrã de nova senha →
sessão restaurada, dados intactos. Resposta neutra anti-enumeração e
cooldown 3/30min. Depende dos Redirect URLs no dashboard (passo 2
acima) incluírem o endereço da app; sem isso o link volta para o
Site URL configurado.
