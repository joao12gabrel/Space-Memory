# v181 — Estilos favoritos / receitas guardadas

Pedido (04:42): memória de como o João gosta de trabalhar — avaliar uma
edição, guardar o estilo nos favoritos e reutilizar depois, no editor
ou pelo chat; a ferramenta aprende o gosto dele.

## O que mudou

- **Nova receita de estilo** (`favoriteStyles.ts`, `sm_favorite_styles_v181`,
  máx. 24 no telemóvel): nome, efeito, intensidade, opções avançadas
  (luz/contraste/cor/calor/divisão), ajustes de luz/curvas/nitidez,
  origem (editor/chat/trace), avaliação 👍, nº de utilizações.
  Receita igual não duplica (atualiza); 👎 nunca entra como favorito.
- **Editor → Efeitos → ⭐ Os meus favoritos**: aplicar com um toque,
  remover, e depois de aplicar um efeito: 👍 Ficou bom · guardar
  favorito / 👎 Não gostei / nome próprio + ⭐ Guardar estilo.
  Guardar/usar vira **lição** (memória do gosto) para a IA sugerir.
- **Trace → Efeitos → ⭐ Os meus favoritos**: mesmos favoritos
  partilhados; 👍 guardar o último efeito como favorito.
- **Chat**: `/favoritos` lista; “aplica o meu favorito Flash suave a
  @carro” reutiliza a receita (cópia nova, original intacto);
  “guarda o efeito Flash como favorito chamado Flash suave” e
  “ficou bom, guarda este estilo como favorito” guardam. Ajuda
  (`/ajuda`) e sugestões de tarefa mencionam favoritos.

## Testes

- Unitário: guardar/deduplicar/renomear, 👎 bloqueado, registo de uso,
  encontrar por nome, resumo de preferência, parser do chat
  (/favoritos, aplicar, guardar, conversa normal não roubada), clamp.
- `tsc --noEmit` limpo; build Vite OK; testador automático tudo verde
  (novo check v181).

**Teste no telemóvel:** abrir v181 → Editar foto → Efeitos → aplicar
Flash → 👍 guardar favorito → aplicar noutra foto pelo ⭐; depois no
chat `/favoritos` e “aplica o meu favorito … a @foto”.
