# v434 — Backend real + visitas admin

Projeto Supabase do Joao: space-memory, Frankfurt (eu-central-1), Healthy.
SQL aplicado: profiles, private_items, feedback_events, shared_examples,
admins, visit_days (RLS em tudo), buckets privados, increment_visit.
Site URL e redirect configurados; Email ON; Confirm email ON;
anonymous sign-ins OFF; leaked-password protection é Pro (não ligado).

App: URL + publishable key embutidos (públicos; RLS protege), override
avançado nas Definições, service role/secret recusados sempre.
Login: erros genéricos anti-enumeração, senha mínima 8, autocomplete
email/current-password/new-password, senha nunca guardada/exportada.

Visitas: increment_visit 1x por sessão do browser, agregado
dia/página/tipo, sem IP/fingerprint/dados pessoais. Painel só aparece
para admin (RLS); contador indicativo, pode ser inflado por bots.
Para o Joao ver visitas: criar conta na app, confirmar email, e ser
adicionado à tabela admins (dashboard SQL) — depois o painel aparece
em Definições → Conta → Os meus dados.

Não provado: login completo com conta confirmada no Android do Joao.
