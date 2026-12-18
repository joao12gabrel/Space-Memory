# v432 — Contas opcionais dormentes + feedback coletivo

Joao aprovou 2026-12-18 ("faça isso", "da melhor maneira e segurança
também", "Avança e implementa a v432 apesar do aviso"). Desenho completo em
`DESENHO-FEEDBACK-COLETIVO.md` (goal) e schema em `SUPABASE-SCHEMA-V1.sql`.

## O que entrou
- **Modo convidado intacto:** sem URL+anon key configurados nas Definições,
  zero pedidos ao Supabase e a app comporta-se como a v431. Conta nunca
  bloqueia nem degrada funções — só acrescenta continuidade: galeria
  (metadados), lições e histórico do que a pessoa fez, em qualquer
  telemóvel, e backup.
- **Serviço `account.ts`** (`contas-opcionais-feedback-coletivo-v432`):
  config validada (só `https://*.supabase.co`; anon key pública com
  role=anon ou publishable; **service role recusada sempre**), link mágico
  por email via REST Supabase Auth (sem SDK, zero dependência nova),
  captura de sessão do hash com limpeza do URL, refresh, logout.
- **Definições → Conta:** estado convidado/conta, benefícios reais sem
  promessas enquanto o backend não estiver configurado/provado,
  interruptores separados desligados por defeito (sync privado, feedback
  coletivo, exemplos, maior de idade). **Login não é consentimento.**
- **Painel "Os meus dados":** estado, consentimentos atuais, export
  existente (backup sem chaves), apagar sessão/config/consentimentos
  locais. Apagar no servidor é pedido RGPD ao admin — dito na UI.
- **Feedback nível 1 ligado** aos botões existentes (chat Fixe/Mais ou
  menos/Não fixe, vídeo, swipe galeria): só envia com conta+consentimento+
  maioridade, allowlist sem conteúdo (tarefa/modo/veredito/versão).
- **Sync privado:** botão "Sincronizar agora" envia lições, preferências e
  `gallery_meta` para `private_items` (RLS, só a pessoa vê).
- **Nível 2 exemplos:** cliente `shareExample` pronto (quarentena), **UI de
  partilha fora desta versão** para não arriscar fluxos.
- **CSP:** só `https://*.supabase.co` acrescentado ao `connect-src`;
  aperto da v431 mantido, sem `unsafe-inline` novo em script-src.
- **Export:** nomes de campos de conta/sessão acrescentados à lista
  proibida de `validateExportNoSecrets`.
- Versão 432 coerente: `APP_VERSION`, `version.json`, `update-check.js`
  CURRENT=432, SW `sm-static-v432`.

## Limites honestos / não provado
- **Backend ainda não existe:** a conta Supabase é criada pelo Joao.
  Login, sync e feedback reais ficam **não provados** até haver projeto,
  SQL corrido e prova no Android dele.
- Upload de **originais de galeria não entra** (quota 1 GB grátis para
  todos): fase seguinte, com quota por conta.
- Privado = RLS + buckets privados + HTTPS; operador da plataforma
  consegue tecnicamente ler a BD. Encriptação ponta-a-ponta é fase
  posterior.
- **Geração sem chave / quota nossa / créditos NÃO entra nesta versão.**
  Problema nomeado para a fase seguinte: pedir chave API mata adoção;
  primeiro resultado em <1 min é prioridade de produto — mas quem paga a
  geração é decisão de custo e backend separada do Joao.

## Passos do Joao para ligar
1. Criar conta em supabase.com e projeto novo em **Frankfurt
   (eu-central-1)**.
2. SQL Editor → colar e correr `SUPABASE-SCHEMA-V1.sql`.
3. Authentication → ativar Email (link mágico); Site URL = URL da app.
4. Project Settings → API: copiar **Project URL** e **anon public key**
   (nunca a service_role) para Definições → Conta na app.
5. Pedir link mágico, entrar, ligar interruptores e provar sync/feedback
   no Android. Só depois publicar para outras pessoas.
