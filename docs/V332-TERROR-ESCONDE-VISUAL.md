# v332 — Terror/esconde-esconde visual (teste v317)

Causas: ramo genérico de terror em `presentationFor` vinha antes das
variantes (câmaras/casa inalcançáveis) e o céu escuro `#05070f` não era
reconhecido como noite em `applyBlueprintToProject` — nascia diurno
céu azul. HUD não nomeava Flash/Bateria/Lanterna nem Tempo+Estado.
Casa tinha monstro a vaguear no meio; monitores/objetos sem etiqueta
visível; feedback da loja caía em fps pelo título herdado.

Correções: variantes mandam; terror/esconde sempre interior
escuro/noite; monitores `CAM 1–5 · sala` com etiqueta; HUD
`📹 CAM n · sala · ⚡ Flash · 🔋 Bateria`, `🔦 Lanterna · 🔋 Bateria ·
🚪 SAÍDA`, `⏱️ Tempo · Estado: Escondido/À vista`; monstro só
escondido na parede com olhos brilhantes (salto só perto sem luz) e
placa SAÍDA iluminada; objetos de esconde-esconde com parte
reconhecível (encosto/gargalo/tampa/abajur/folhas/aro) e etiqueta;
títulos sincronizados; `guessResearchGenre` pelo contexto do projeto
(loja/skins nunca fps herdado, hide reconhecido). Dessincronia v321 e
escala/personagem v327 sem regressão nos validadores.

Prova pendente: cabeçalho v332 servido e abertura visual no telemóvel.
