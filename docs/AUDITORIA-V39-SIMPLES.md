# v39 — Definições simples

- Principal: **Automático = Groq Llama primeiro, OpenRouter Nemotron de reserva**.
- Ollama escolhido mas não detetado (telemóvel) migra para Automático, sem tocar nas chaves e sem bloquear.
- NVIDIA sai das ligações/testes/avisos do telemóvel; fica recolhida como opcional e só poderá entrar como reserva pela nossa API no Render, com chave no servidor.
- Ollama recolhido como opcional de PC.
- Cartões repetidos escondidos; APIs extra, Cloudflare, estado de imagem e guia recolhidos.
- Testes: projeto 9/9; sintaxe JS; router simulado (Ollama→Groq; Groq falha→Nemotron; NVIDIA direto nunca chamado); DOM jsdom com localStorage tipo Joao (abas Conversa/Imagens, Definições abrir/fechar/reabrir, seletor Automático, sem opção/aviso NVIDIA, opcionais fechados).
