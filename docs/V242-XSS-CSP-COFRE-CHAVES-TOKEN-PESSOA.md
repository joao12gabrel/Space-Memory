# v242 — XSS/CSP, cofre de chaves, token Render por pessoa

Sem lançamento público nem partilha.

## CSP/XSS
- `unsafe-eval` removido; scripts só `self`, inline necessário às sandboxes srcdoc, blob de workers e jsdelivr fixo (ONNX/Draco/KTX2).
- `wasm-unsafe-eval` só para WASM (Rapier/Recast/ONNX), não JavaScript eval.
- Código do utilizador/IA deixou de usar `new Function` na página: parse/execução no Worker/iframe sandbox isolado.
- Estilos/fontes fechados; `form-action 'self'`, `object-src 'none'`, `base-uri 'self'`.
- Residual honesto: `unsafe-inline` continua por causa das sandboxes srcdoc; markdown continua escapado e sem `dangerouslySetInnerHTML`. Extensão maliciosa com acesso à página continua risco.

## Cofre de chaves
- Segredos das Definições cifrados AES-GCM; chave WebCrypto não extraível em IndexedDB.
- `localStorage` guarda só preferências, campos de chave vazios.
- Migração automática de chaves antigas em texto simples para o cofre ao guardar/abrir.
- Antes de desbloquear, save vazio nunca apaga o cofre.
- Backups continuam sem chaves/endpoints.
- Residual: XSS na mesma origem poderia pedir à app para usar chaves; cofre protege cópia do armazenamento, não página comprometida.

## Token Render por pessoa
- Definições: token pessoal mascarado, token admin só do dono, criar/listar/revogar.
- Servidor guarda só SHA-256, máscara, escopos, expiração e estado revogado; token cru só aparece uma vez na criação.
- Escopos chat/image/search/learn, expiração 1–365 dias, limite por pessoa.
- Atacar/abuso de um token afeta só essa pessoa; revogar corta só ela.
- Todos os pedidos Render da app enviam `X-Space-Token` quando definido.
- Render: definir `SPACE_MEMORY_ADMIN_TOKEN`; opcional `SPACE_MEMORY_PERSON_TOKEN_HASHES` para tokens duráveis fora do disco efémero. Sem admin, criação bloqueada honestamente.
- Health mostra `authConfigured` sem revelar segredos.

## Testes
- TypeScript limpo, build Vite OK, tester completo verde com check v242.
- API Python: mint mascarado, hash sem token cru, escopo search sem chat, revogação corta acesso.
