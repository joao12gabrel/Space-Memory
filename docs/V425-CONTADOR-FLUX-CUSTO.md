# v425 — Contador FLUX restantes + custo por imagem

Pedido do Joao (2026-12-17 20:02): ao gerar imagem, saber quantas FLUX
restam; e quanto custa cada imagem se pagar.

## Contador (conforme a ponte real)
- `contador-flux-restantes-v425` em `app/src/services/cloudflareImage.ts`:
  conta **cada imagem que a ponte Cloudflare devolveu com sucesso** neste
  browser/telemóvel, guardado em localStorage por **dia UTC** (repõe 00:00
  UTC, como a quota Cloudflare). Falhas não contam.
- Total grátis: 10.000 Neurons/dia ÷ 172,8 Neurons/imagem (1024×1024,
  4 passos: 4 tiles × (4,8 + 4×9,6)) = **57 imagens/dia**.
- Visível em Imagens → Criar imagem: «☁️ FLUX hoje: X/57 restantes» no
  cabeçalho + cartão com barra, usadas/restantes e Neurons. No chat, o
  seletor FLUX/A nossa/Ambas mostra as restantes ao tocar/hover.
- Honesto: é contador local desta app/browser. Uso da mesma conta
  Cloudflare fora daqui (outro aparelho/browser) não entra; a conta
  Cloudflare é a fonte oficial. Começa do zero na v425 (uso anterior de
  hoje não é retrocontado).

## Custo se pagar (verificado 2026-12-17, docs Cloudflare Workers AI)
- Excedente: US$0,011 por 1.000 Neurons, só no plano Workers Paid
  (US$5/mês mínimo); os 10.000 Neurons/dia grátis mantêm-se.
- Por imagem FLUX 1024×1024/4 passos: 172,8 × 0,011/1.000 ≈ **US$0,0019**
  (≈0,19 cêntimos de dólar). 100 imagens ≈ US$0,19; 1.000 ≈ US$1,90;
  US$1 ≈ 526 imagens extra. No plano grátis atual: US$0 até 57/dia,
  depois para até repor — nunca cobra sozinho.

Testes: `validateFluxQuotaV425` (57 total, restantes, custo 0,0019008),
tsc limpo, build Vite, testador completo.
