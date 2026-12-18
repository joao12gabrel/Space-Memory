# v433 — Página de login à entrada

Pedido do Joao após ver a v432 no Android: página de login real no
início, como um site normal, em vez de configuração nas Definições.

- Primeira abertura (sem sessão nem escolha guardada): página fullscreen
  email + senha, Entrar / Criar conta, esqueci a senha, link mágico
  secundário e **Continuar como convidado** bem visível.
- Escolha lembrada localmente: convidado não vê a página a cada
  abertura; logout apaga a escolha e a página volta. Dados locais de
  quem já usava a app ficam intactos — convidado entra com tudo.
- Auth email+senha via Supabase Auth REST, sem SDK novo. Senha nunca é
  guardada localmente, em logs nem em export; erros honestos em pt-PT.
- Config Supabase URL+anon saiu da cara principal: Definições →
  Conta → Avançado (temporário até o projeto do Joao em Frankfurt
  existir; depois URL+anon, que é pública, vão embutidos com RLS).
- Sem backend configurado: login diz a verdade, convidado entra,
  zero pedidos de rede novos em modo convidado.
- Consentimentos continuam separados e desligados por defeito;
  login nunca é consentimento. Segurança v431/v432 intacta.

Não provado: login/criar conta reais — falta o projeto Supabase do
Joao (Frankfurt), correr SUPABASE-SCHEMA-V1.sql e configurar URL+anon.
