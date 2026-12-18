# v435 — Botão Entrar no topo, sem campos técnicos

Correção do Joao (screenshots Android v434): campos técnicos do servidor
de contas nas Definições não fazem sentido para quem usa a app.

- Removidos da UI: URL do projeto, chave anon, botão guardar servidor,
  textos de região/override. Configuração continua embutida e invisível;
  override antigo guardado é limpo/ignorado, login não parte.
- Topo da página principal: botão **Entrar** sem sessão (abre login/criar
  conta); com sessão, inicial do email abre Definições → Conta.
- Definições → Conta limpa: estado, entrar/sair, link mágico, consentimentos,
  Os meus dados, Visitas só admin.
