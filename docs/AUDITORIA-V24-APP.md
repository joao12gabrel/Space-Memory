# Auditoria v24 — app no telemóvel / PWA (2026-12-13)

Continuação autónoma autorizada pelo Joao ("teste mais… estou a usar
telemóvel, não computador… eu autorizo", 15:26–15:30 WET).

## Lacuna encontrada (v23)
- O site não era instalável como app: sem manifest, sem ícone de app, sem
  service worker. No telemóvel abria sempre como página de browser, sem
  ícone no ecrã principal e sem arranque rápido/offline.
- Scripts carregavam a bloquear o primeiro ecrã.
- Risco conhecido do Joao: ficar preso numa versão antiga em cache.

## Correções v24
- `web/manifest.webmanifest` + `web/icon.svg` (mascote): instalar no ecrã
  principal, ecrã inteiro (`standalone`), tema preto, pt-PT.
- `web/sw.js`: navegação rede-primeiro (nunca versão antiga com internet;
  cache só offline), ficheiros da app em cache com atualização em segundo
  plano, caches antigas apagadas ao ativar. Nunca guarda APIs nem pedidos
  a outros sites (chaves/modelos/imagens fora da cache).
- `web/app-v24.js`: regista o service worker; aviso "Versão nova pronta"
  com toque para atualizar; cartão "📱 App no telemóvel" nas Definições
  (botão Instalar quando o browser oferece, instruções iPhone/Android
  quando não oferece, estado "já instalada"); aviso único de instalação.
- Scripts com `defer` (ordem preservada): primeiro ecrã aparece sem esperar
  pelos 19 ficheiros JS nem pelo Puter.
- Ensino: 2 lições novas no currículo (mobile-first; app/offline honesto),
  sem duplicar, entram no contexto e no Harness.

## Testes
- DOM (jsdom, todos os scripts v2–v24): 17/17 — arranque sem erros, v24
  visível, manifest/ícone, SW rede-primeiro e sem cross-origin, cartão de
  instalação nas definições, lições v24 semeadas, abas Imagens/Vídeo+Voz/
  Conversa e composer.
- Projeto: 9/9 (`python3 -m unittest`).
- Sem browser real neste ambiente: o convite de instalação e o offline
  reais confirmam-se no telemóvel do Joao (Definições ⚙️ → App no telemóvel).

## Limites honestos
- Ícone em SVG (o envio para o GitHub só aceita ficheiros de texto); alguns
  browsers podem não mostrar o convite automático — nesse caso o cartão nas
  Definições explica o caminho manual (menu ⋮ / Partilhar → ecrã principal).
- Offline: a app abre e mostra o guardado no aparelho; modelo, pesquisa e
  geração de imagem precisam de internet.
- Camadas/remoção de texto continuam aproximações no aparelho; vídeo é fila
  Wan/Kaggle; voz clonada corre no PC/Kaggle.
