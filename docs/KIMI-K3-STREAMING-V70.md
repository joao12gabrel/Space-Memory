# Kimi K3 / kimi-k3-in-c — estudo (Reel lucasvalente.ia, 2026-12-14)

## O que é
- Kimi K3 (Moonshot AI): modelo MoE open-weight, 2,78 biliões de parâmetros
  totais, ~104 mil milhões ativos por token (16 de 896 especialistas por camada).
- `kimi-k3-in-c` (FareedKhan-dev, GitHub): motor de inferência em C99 portátil,
  ~176 KB, sem GPU/framework. Código Apache-2.0.
- Truque: não carrega o modelo todo na RAM. Mantém o checkpoint de 1,56 TB no
  SSD e faz streaming só dos especialistas necessários por token.
  Pico reportado: 8,24 GB de RAM.

## Limites honestos (o Reel omite)
- Precisa de ~1,7 TB livres em SSD rápido (1,56 TB pesos + ~109 GB trunk).
- Velocidade reportada: 26,5 s/token no preset 8 GB; 5,6 s/token a 128 GB+.
  Uma resposta curta demora horas. Medições do autor num servidor de
  124 cores com RAM limitada por cgroup — não é um portátil comum provado.
- Pesos sob licença Kimi K3 própria (não Apache/MIT): uso amplo, mas
  model-as-a-service com receita de grupo >20 M USD/12 meses exige acordo
  separado; produtos >100 M utilizadores/mês ou >20 M USD/mês têm de mostrar
  “Kimi K3” na interface. Uso pessoal do Joao não cai nestes limites.
- Não cabe no telemóvel, no browser, no Render grátis nem no Kaggle/Colab
  grátis (disco/sessões). Não é rota de chat para a Space Memory.

## O que aproveitamos (v70)
Princípio MoE/streaming aplicado à nossa escala:
1. Carregar só o necessário: lições/memória relevantes por tema
   (`window.__smExpertCache`), em vez de despejar tudo no contexto.
2. Cache de especialistas: lições recentes/relevantes primeiro, resto em disco.
3. Presets por memória e testes determinísticos antes de anunciar velocidade.
4. Rota futura PC: se um dia houver PC com SSD 2 TB, kimi-k3-in-c é estudo
   offline; para uso diário continuam Groq/OpenRouter/Ember + OVH/Kavel.

Fontes: Reel instagram.com/reel/Dg3icn4vNEl; github.com/FareedKhan-dev/kimi-k3-in-c;
modelo moonshotai/Kimi-K3 no Hugging Face (licença Kimi K3).
