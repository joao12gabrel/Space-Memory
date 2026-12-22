# v465 — Coerência: convidado sem chaves, atributos de imagem, scroll

Teste real como convidado sem chaves na v464 (2026-12-22): texto
falhou 5/5 com «modelos das tuas chaves ocupados» a quem não tem
chaves; «gato laranja» perdeu a cor no prompt interno; a vista não
desceu para a mensagem nova; um toque no enviar falhou; placeholder
longo; «1 regras».

## Convidado sem chaves (coerencia-v465)
Não há rota conversacional verdadeiramente sem chaves no código
(OVH/Puter/Pollinations removidos — não re-adicionar). Sem chaves, a
app diz a verdade simples («ainda não consigo conversar: neste
aparelho não há nenhuma chave… não vou inventar») com caminho direto:
☰ → Definições → «Chaves API e Ligações» → chave gratuita Google AI
Studio. As chaves de cada pessoa ficam no telemóvel dela — ninguém
põe a sua API no lado de outra pessoa. Com chaves, a mensagem de
ocupação mantém-se. Primeiro resultado sem chaves e imagem explícita
continuam a funcionar sem chave.

## Atributos de imagem (prompt-atributos-v465)
Causa: «um gato laranja» (15 chars) caía no ramo genérico do
validador de prompt e a cor desaparecia. Agora cor/estilo/ambiente/
lugar pedidos em PT (laranja, anime, aguarela, praia, noite, pôr do
sol, Lisboa…) são repostos em EN no prompt final se a tradução os
perder. Teste unitário sem gastar FLUX.

## Chat
- Scroll automático para mensagem nova/resposta (imagem pronta na
  mesma bolha também desce); streaming só se já perto do fundo.
- Enviar fiável ao primeiro toque (pointerdown + guarda anti-duplo).
- Placeholder curto «Escreve aqui…»; «1 regra» com concordância.

## Bateria de coerência
Casos novos na avaliação: conta 17+25, slogan padaria, facto Ponte
Vasco da Gama, código pedido vs código não pedido — julgados por
código, sem gastar quota. Atributos de imagem verificados no
construtor de prompt (validateCoherenceV465).
