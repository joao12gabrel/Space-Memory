// v127: Skills adaptativas. Auto-skills nascem da conversa/projetos/feedback
// (evidência contada, sem inventar), skills personalizadas são do utilizador
// nas Definições, e a skill de desenho aprende a lógica do artista para
// ASSISTIR (sugerir), nunca fazer tudo por ele.
import type { GalleryItem, LearnedLesson, Project, UserRule } from '../types/spaceMemory';

export interface SpaceSkill {
  id: string;
  name: string;
  description: string;
  instructions: string;
  triggers: string[]; // palavras-chave; vazio = sempre ativa (custom)
  source: 'auto' | 'custom' | 'drawing';
  active: boolean;
  confidence: number; // 0..100, por evidência
  evidence: number;
  uses: number;
  successes: number;
  createdAt: number;
  updatedAt: number;
}

const KEY = 'sm_skills_v127';
const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export const DRAWING_SKILL_ID = 'skill_drawing_artist';
export const GAME3D_SKILL_ID = 'skill_3d_game_intelligent'; // skill-3d-inteligente-v188
export const GAME_AUDIO_SKILL_ID = 'skill_game_audio_adaptive'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204

export function defaultSkills(): SpaceSkill[] {
  const now = Date.now();
  const base = { active: true, uses: 0, successes: 0, createdAt: now, updatedAt: now };
  return [
    { ...base, id: 'skill_code_mobile', name: 'Código mobile testado', source: 'auto', confidence: 60, evidence: 0,
      description: 'Código HTML/JS pensado para telemóvel, testado em sandbox.',
      triggers: ['codigo', 'html', 'javascript', 'python', 'jogo', 'app', 'site', 'bug', 'erro'],
      instructions: '3 TEMPLATES ESCOLHA v269 (chat-jogo-3-templates-escolha-v269): plano mostra 3 templates (1 fiel ao genero, 2 visual forte neon, 3 leve rapido), pessoa escolhe 1/2/3 ou numero por extenso, gera esse template e refinamos com mais prompts; feedback da escolha vira licao. CHAT JOGO PESQUISA-VALIDA-CONFIRMA v268 (chat-jogo-pesquisa-valida-confirma-bases-v268): criar jogo primeiro pesquisa genero/referencias, valida fontes contra base do genero (mapa/camara/controlos/regras, sistemas liga so o necessario e desliga o resto), mostra plano com perguntas e so gera apos confirmacao; corrige refaz plano, cria ja salta; confirmacao/feedback viram base aprendida reutilizavel. Conversas completas IndexedDB. SISTEMAS GENERO/PAINEL SINCRONIZADO v267 (sistemas-genero-painel-sincronizado-v267): espectador/municoes/inventario/killfeed/equipas/powerups/loja/GPS/minimapa/moedas DESLIGADOS por omissao; so genero/blueprint ou pedido explicito liga. Blueprint sincroniza controlos+skill/referencia+sistemas+HUD (fps/city nunca com skill Tower defense nem tudo ON); manual depois persiste. Inimigo/NPC com comportamento+objetivo, jogador em pe proporcoes humanas, seletor mapa aberto/fechado tunel/arena FPS/lago pesca no Estudio. Pedido multi-parte (tunel fechado+pesca+imagem) faz cada genero com blueprint proprio, guarda na Biblioteca, imagem a seguir, uma confirmacao. Feedback 👍/👎 continua a virar licao. MAPA SUBWAY FECHADO/COMBINADO/NEGACOES v266 (mapa-subway-fechado-combinado-negacoes-v266): «cria um mapa fechado tipo Subway/tunel/3 faixas» e criar o JOGO endless fechado com paredes/arcos/comboios, nunca mapa generico aberto; mapa de aldeia/floresta continua mapa. Negacoes mandam em todo o fluxo: sem pistola/nao quero tiros = Subway puro sem armas, tiros sem metro/comboios = FPS, sem imagem/nao mostres imagem = sem capa, sem casas/moedas/aberto nao cria isso. Combinado jogo+imagem aceita mapa Subway e «+ imagem». MAPA FECHADO SUBWAY v265 (mapa-fechado-subway-paredes-tunel-v265): Subway/endless nunca e mapa aberto/cidade: so 3 lugares esquerda/meio/direita, paredes laterais junto a 1a e 3a faixa, arcos/teto de tunel, plataformas/luzes/sinais, carris e comboios no meio do caminho; preview recicla paredes/arcos/carris com a distancia e nao mostra predios/decoracao a volta. COMBINADO RESPOSTA/NEON GLOW/SHOOTER v264 (combinado-resposta-neon-glow-shooter-v264): jogo+imagem responde ja com o jogo e imagem chega depois em mensagem propria nas duas rotas; neon glow/brilho neon e efeito real na foto pelo chat/editor; shooter câmara first pitch 0. COMBINADO JOGO+IMAGEM/GALERIA/VERSAO v263 (combinado-jogo-imagem-galeria-versao-v263): pedido jogo E imagem/capa faz os dois — jogo direto no Estudio e imagem real guardada em Capas de jogos com preview no chat, falha da imagem nao perde o jogo; pasta vazia nao esconde galeria, imagem partida mostra placeholder honesto; versao central com banner quando ha nova. MIRA/ETIQUETA HIBRIDO/FONTES/IMAGEM PASTA CHAT v262 (mira-etiqueta-hibrido-fontes-imagem-pasta-chat-v262): hibrido Subway+tiros mostra mira central em 1a e 3a pessoa, etiqueta Metro Infinito: Tiros e arma/municoes; fontes sem termos relevantes do pedido caem mesmo com imagem; imagem gerada/editada no chat mostra preview clicavel com nome real da pasta, abre na galeria/editor e guarda sem esticar. HIBRIDO SUBWAY+TIROS/FEEDBACK PAUSA/SEM DUPLICADOS/FONTES v261 (hibrido-subway-tiros-feedback-pausa-sem-duplicados-fontes-v261): pedido Subway/endless COM tiros/pistola/inimigos e hibrido endless-metro-shooter — loop 3 faixas comboios moedas E pistola municoes recarregar inimigos nas faixas, sem inventario/GPS/espectador/cobertura; sem armas = Subway puro. Feedback no preview pausa o jogo e Fechar retoma so se foi ele a pausar. Menu aberto esconde botoes topo/secundarios duplicados; hotbar esconde Trocar arma; Encostar so com cobertura relevante. Fontes hibridas pesquisam endless runner shooter metro, deduplicadas por URL/titulo/imagem e ordenadas por relevancia. IMAGEM CHAT/PASTA/STORAGE/FONTES v260 (imagem-chat-intencao-pasta-v260): gerar imagem em linguagem natural («podes criar uma imagem...», «faz-me uma foto...») vai para galeria/pasta pedida sem roubar jogo, edicao de foto existente, pesquisa ou pergunta; pasta por nome exato, substring so inequivoca, nome nao inclui a acao seguinte; edicao/efeito/favorito guardam copia nova na pasta sem deslocar original; IndexedDB serializado e merge preserva camadas/original/pixeis da copia completa contra copia rapida compacta; fontes web e imagens licenciadas ordenadas por titulo/tags/cobertura de termos, imagem/origem so desempate, duplicados canonicos fora, irrelevantes caem quando ha relevantes. OTIMIZACAO AI STUDIO v259 (ai-studio-react-three-miniplex-otimizacao-v259): stack React+Three+Miniplex+Android, nao Unreal; camara centralizada colisao+roll0+suavizacao independente FPS, blueprint manda; fontes deduplicadas/ordenadas relevancia-imagem-licenca, Wikipedia complemento; tokens local primeiro, historico recente+resumo compacto, fontes orcamento total, Dual so util; galeria lazy/async/janela, chat ids idempotentes sem duplicar. FONTES/ASSETS/FEEDBACK/CAMARA v258 (fontes-assets-feedback-storage-camara-voxel-v258): query curta EN por genero, detalhe FreeToGame com screenshots, Openverse CC com fallback Wikimedia Commons, assets com imagem primeiro no routing e cache nunca vazia/antiga; feedback de teste encolhe listas em quota e confirma se guardou; voxel/canvas 1a pessoa pitch 0/zoom focal (nunca 0.22 do Three), shooter acima do chao. FONTES JOGOS/CAMARA/ARMA v257 (fontes-jogos-alem-wikipedia-v257): referencias de jogo pesquisam FreeToGame sem chave (genero/plataforma/descricao/thumbnail/screenshots detalhe, atribuicao link) + Openverse CC imagens + RAWG opcional com chave propria nas Definicoes (generos/tags/screenshots, atribuicao) + GitHub; Wikipedia so complemento. Screenshots sao referencia de genero/estetica, nunca copiar assets/nome/arte. Camara vem do blueprint sem cache antiga; shooter nunca debaixo do chao; arma 1a pessoa e viewmodel 3D/SVG, nunca emoji gigante. CAMARA/SHOOTER/FEEDBACK v256 (camara-sem-tunel-shooter-direito-arma-visivel-feedback-teste-v256): camara com colisao para antes de parede/tunel/comboio, nunca dentro da geometria nem inclinada; shooter 1a pessoa olhos na cabeca, pistola visivel+mira central, 3 inimigos visiveis a frente; cada teste pede feedback no preview e guarda licao. IMAGEM/EFEITO ANTES 3D v255 (imagem-efeito-antes-3d-v255): foto/imagem/@foto/efeito novo/Help vao para galeria/editor antes das rotas 3D; so pedido claro de jogo/cena/personagem 3D vai ao Estudio. Galeria completa em IndexedDB sem aviso falso de armazenamento cheio; botao Camara com etiqueta visivel; editor sem Cancelar duplicado. CHAT CRIA EFEITOS NOVOS/HELP v254 (chat-cria-efeitos-novos-help-v254): /help e -help e botao Help no editor explicam @foto /myphotos /search -fundo; chat nao esta limitado aos efeitos prontos: «cria um efeito novo chamado X com neon quente...» inventa receita composta de operacoes reais, aplica a foto, guarda copia e favorito reutilizavel. Jogo de tiros=shooter/fps; intencao destrutiva vence preview; popup/menu nao bloqueia camara; X apagar projeto clicavel 44px. BLUEPRINT MANDA CENA v253 (blueprint-manda-cena-v253): blueprint reconstroi mapa/objetos/camara/paleta e liga so sistemas relevantes; Subway 3 vias carris comboios moedas pequenas sem armas/inventario/GPS, predios fora das vias; pesca ilha/cais/barco/peixes sem comboios/floresta antiga, peixes/oxigenio no HUD; galeria titulo PT e exportacao visivel, editor nao abre preto. ECS BLUEPRINT FONTES v252 (ecs-blueprint-fontes-sistemas-em-falta-v252): criar jogo pesquisa referencias/fontes internet, blueprint Miniplex ECS entidades/sistemas/variaveis simulado sandbox e aplicado direto; mecanica inexistente no Estudio criada do zero como variavel/sistema seguro visivel e vivo no preview; tentativas locais aprendem sistemas em falta para segunda vez. ROTA CRIACAO JOGO v251 (rota-criacao-jogo-genero-ambiente-controlos-v251): criar jogo tem precedencia sobre logica/moedas/mapa/audio/ideias; genero define controlos, ambiente/noite aplicados, cena substituida com backup, direto na aba sem copiar codigo. SUBWAY ENDLESS v250 (subway-endless-comboios-faixas-moedas-v250): prompt Subway/endless/metro ativa loop cidade 3 faixas comboios/barreiras/moedas controlos endless passos visiveis sandbox. HORIZONTAL TODAS PAGINAS + FLUXO COBRA v249 (horizontal-todas-paginas-fluxo-cobra-v249): deitado usa navegacao lateral e barras compactas em Conversa/Imagens/Jogo 3D/editores/definicoes; fluxo entrada->saida e jogo da cobra testados na sandbox com tempos. MEDIABUNNY WEBCODECS v248 (mediabunny-webcodecs-fotogramas-v248): video local extrai ate 4 fotogramas leves no aparelho com Mediabunny lazy + WebCodecs (descodificador do browser/telemovel), sem ffmpeg.wasm pesado e sem enviar/guardar o video; sem WebCodecs/codec suportado cai para fallback video+seek+canvas. YouTube continua miniatura/fotogramas publicos+legendas, sem descarregar. VIDEO REFERENCIA/CAPTURA ERRO v247 (video-referencia-fotogramas-captura-erro-v247): YouTube/video local = metadados+legendas publicas+ate 3-4 fotogramas leves, sem guardar video pesado/servidor; visao extrai bases/regras e constroi versao propria sem copiar assets, dizendo limites. Captura/foto de erro: ver imagem, ligar projeto/aba/conversa, diagnosticar visivel e corrigir causa (sandbox antes de aplicar). CHEATS SEQUENCIA/MEMORIA ABA/TEMPO v246 (cheats-sequencia-memoria-aba-tempo-v246): pessoa programa sequencia no chat («cheat vida infinita: cima baixo triangulo triangulo») ou IA gera cheats/musica/fisica para o jogo e layout dela (PlayStation/Xbox/Switch/teclado/toque); sequencia entra no preview por toque/teclado/gamepad. Cada aba Conversa/Imagens/Jogo 3D tem memoria propria ligada ao projeto (cheats/musica/fisica/ajustes). Jogo de referencia citado (Wikipedia/loja): pesquisar regras/genero com fontes, perguntas enquanto constroi primeira versao jogavel, sem copiar assets. Tarefas mostram temporizador total+tempo por passo e registam eficiencia para cruzar com feedback. HORIZONTAL/CHEATS/PROJETOS/REMIX v245 (horizontal-cheats-projetos-remix-v245): telemovel deitado compacto (chat/estudio sem ecra vazio, viewport visivel). Cheats OPCIONAIS por jogo desligados por omissao («mete cheats vida infinita e carro», «sem cheats»): vida infinita/cheia, dinheiro, carro, municoes, turbo, salto, codigos personalizaveis. Projetos de jogos: mesma lista no Estudio, menu do chat e chat — guardar/abrir/apagar sincronizado (apagar num lado apaga em todos). Remix: «remix do jogo X» cria v2/v3 reutilizando mapa/regras/tiro/cheats/musica, original intacto; «reutiliza o tiro/mapa do jogo X» copia so essa parte. Jogo novo substitui a cena mas avisa/backup; guardar fica nos Projetos de jogos. Código: explicação curta + cartão de código + passos. Mobile-first: botões ≥44px, Pointer Events + pointercancel, touch-action, DPR≤2, sem depender só de teclado. Corrige sem repetir a resposta anterior e varia nome/paleta/layout.' },
    { ...base, id: 'skill_research_sources', name: 'Pesquisa com fontes', source: 'auto', confidence: 60, evidence: 0,
      description: 'Factos atuais com fontes citadas, sem inventar.',
      triggers: ['pesquisa', 'fontes', 'internet', 'atual', 'preco', 'noticia', 'verifica', 'compara'],
      instructions: 'Pesquisa primeiro, cita [1][2], separa factos de suposições; se não houver fontes, diz que a pesquisa não devolveu fontes e assinala incerteza — nunca inventes.' },
    { ...base, id: 'skill_image_prompt', name: 'Imagem e prompt', source: 'auto', confidence: 55, evidence: 0,
      description: 'Prompts de imagem consistentes com o gosto aprendido.',
      triggers: ['imagem', 'foto', 'desenho', 'prompt', 'personagem', 'cartaz', 'logo'],
      instructions: 'Imagem: prompt claro com sujeito, estilo, luz, composição e o que evitar; mantém consistência de personagem/estilo dos projetos aprovados e evita os erros marcados como MAU.' },
    { ...base, id: GAME3D_SKILL_ID, name: 'Jogo 3D inteligente', source: 'auto', confidence: 70, evidence: 0,
      description: 'Cria jogos completos do zero pelo chat (texto/imagem): estrutura, fontes, datasets, sandbox e auto-evolução.',
      triggers: ['jogo 3d','minecraft','voxel','plataforma','corrida','fps','rpg','puzzle','tower defense','sprite','camera do jogo','estudio 3d','personagem bola','assets','textura','terreno','mundo infinito','glb','gamestudio','game studio','datasets jogos','gamepad','espectador','respawn','municoes','inventario','kill feed','placar','power-ups','checkpoint','chat no jogo','chat do jogo','multiplayer','policia no jogo','todos os glb','cara do heroi','hud','barra de vida','soco','murro','sem atravessar','fisica do jogo','glb npc','bracos do heroi','deslizar camara','swipe camara','touchscreen camara','lava mortal','vulcao mata','agua funda','deslize opcional','animais no jogo','cao no jogo','semaforo','semaforos','som espacial','som pela distancia','faca no jogo','espada animacao'],
      instructions: 'CASAS/ESCADAS/FOLEGO/MISSOES/PROJETO v237 (casas-portas-escadas-subterraneo-folego-missoes-projeto-v237): casa entravel porta abre ao aproximar/Y paredes solidas interior mesa/cama/luz (chat «mete uma casa»); escadas/buraco descem para baixo da terra com pes a seguir degraus/rampa; correr/subir gasta folego barra+som uff+abranda cansado, recupera parado (chat «sem folego»); inimigo perto avisa «esta ali!» nome/distancia uma vez sem spam; missoes por prompt «missao: apanha 5 moedas/fala com o Aldeao/derrota 2 inimigos/entra na casa/desce as escadas» com progresso HUD e recompensa, ou geradas da ideia do jogo. Consistencia: prompts seguintes editam o MESMO projeto sem apagar casas/NPC/missoes; jogo novo/do zero avisa para guardar e faz backup automatico do anterior na Biblioteca; apagar so quando a pessoa abandona/apaga de proposito (confirmacao). VIDA DO MUNDO v236 (swipe-animais-semaforos-som-espacial-v236): deslizar o dedo roda a camara em TODOS os jogos por omissao com inercia (so desliga a pedido «sem deslize»); soco/espada/faca com antecipacao->impacto->recuperacao desde o ataque, braco alterna, tronco/anca rodam, faca arma propria. Animais vivos cao/gato/cavalo/coelho/raposa/passaro vagueiam/voam/interagem (chat «mete um cao»). Semaforos de cruzamento com logica real verde/amarelo/vermelho eixos opostos; NPC/animais param no vermelho (chat «mete semaforos»). Sons variados por ambiente/ocorrencia e espaciais por distancia/lado/abafamento: tiro longe baixo/abafado, perto alto/nitido; nunca o mesmo som classico repetido. Se um jogo precisar de um sistema que nao existe, cria a logica do zero em JS 3D e implementa — nao fiques limitado as mecanicas prontas. PES/PERSONAGENS/EXPORT v234 (imagem-personagem-nome-vida-primeira-terceira-cover-preview-feedback-v235+pes-chao-personagens-variados-export-pwa-apk-v234): sola dos pes exatamente no chao (nunca atravessa terreno, studio+preview+export). Cada personagem tem cara/idade/cabelo/roupa proprios; NPC/inimigos nascem diferentes, nunca clones. Personalizar: homem/mulher/crianca/idoso/alien/peixe/anime/robo/gato, idade, cabelo comprido/curto/rabo/coque/espetado/careca+cor, roupa/calcas/sapatos+cor — chat ou Skins. Exportar jogo em Jogo 3D > Exportar: HTML jogavel offline, ZIP PWA instalavel offline, ZIP projeto Capacitor para compilar APK Android no Android Studio/CI (navegador nao compila APK assinado sozinho; dizer honestamente). RAPIER/KAYKIT/KENNEY v233 (rapier-kaykit-kenney-v233): fisica Rapier Rust/WASM lazy no preview — props dinamicos caem/tombam/rolam/empurram e colidem com terreno/arvores/paredes; ataque e andar contra empurram. KayKit CC0 personagens animados GLB diretos + Kenney CC0 catalogo 1883 GLB pesquisavel/importavel na app sem chave (GLB=NPC/inimigo/prop). MORTE/MENSAGENS/CONTAGEM/PUBLICO v232 (morte-mensagens-ambiente-contagem-publico-v232): cada jogo tem estilo de morte proprio — WASTED estilo GTA por omissao, classico, neon GAME OVER, fantasia, corrida, minimal, texto personalizavel; aparece ao morrer e sai sozinho (~2,8s), nunca tapa o ecra. Mensagens raras do ambiente (frio/calor/escuro/afogar/lava/chuva/agua/alto) uma vez e sai, cooldown 45s, mensagens proprias configuraveis por ambiente; obstaculos sem mensagem nenhuma. Entrada 3-2-1 automatica em luta (LUTA!), corrida (START!), desporto e ritmo, desligada nos outros salvo pedido. Sons de publico sintetizados gritos/palmas/euforia/vaia. Chat: «morte estilo neon» «texto de morte: CAISTE» «mensagem de frio: que gelo!» «liga a contagem 3 2 1» «sem sons de publico». SEM MENSAGEM/AFOGAR/TECLADO/HEROI/RAMPAS v231 (sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231): bater em arvore/parede/obstaculo NAO mostra mensagem nenhuma — para ou desliza em silencio. Agua por altura: pes/joelhos anda, cintura abranda, PEITO afoga-se (animacao drown bracos a bater, aviso sai da agua, perde vida apos graca; nao nada). Teclado/gamepad/D-pad: frente=frente, tras=tras, direita=direita, esquerda=esquerda em todos os modos de camara; setas/WASD so mover, salto botao separado A/Espaco. Heroi com casaco/gola/fecho/bolsos/cinto, bracos fora do corpo e pernas/calcado com volume. Rampas/caminhos sobem-se a andar/correr mais lento sem saltar; encosta quase vertical trava/desliza. SWIPE/LAVA/AGUA v230 (swipe-opcional-lava-mortal-agua-aviso-v230): deslizar o dedo para rodar a camara e OPCIONAL por jogo — nao e regra para todos; automatico liga em tiro/aventura/corrida/desporto/sobrevivencia/furtivo/luta/simulacao e desliga em plataformas/puzzle/endless/tower/ritmo/estrategia; pessoa pede «liga o deslize da camara»/«sem deslize» ou interruptor no Estudio. Tocar na lava do vulcao (cratera/escoamento) mata na hora; perto so avisa, longe nada. Agua: aviso e perda de vida SO dentro de agua funda apos segundos submerso; margem/areia seca nunca avisa nem tira vida. SKINS/VEICULOS/FONTES v229 (skins-acessorios-armas-veiculos-fontes-glb-v229): menu de skins no workspace Skins veste o heroi articulado que anda (ninja/policia/futebolista/pirata/astronauta/cavaleiro/motoqueiro/praia/robo/rei/explorador) + acessorios bone/chapeu/capacete/coroa/oculos/mochila/capa/escudo/auscultadores; armas com pega real na mao direita (espingarda/arco duas maos), sem objeto flutuante nem atravessar o corpo. Veiculos conduziveis carro/carro de policia/helicoptero/barco/mota/bicicleta/camiao no cenario (Y entra/sai, D-pad conduz, rodas/rotor giram, heli voa, barco flutua, fisica sem atravessar). Barra de vida estilo GTA segmentada 0..100% que baixa com dano + fantasma branco + percentagem, cor personalizavel. Mais fontes GLB licenciadas pesquisaveis/importaveis dentro da app: Khronos glTF Sample Assets e three.js examples (Robot/Xbot/Michelle/Soldier/animais/ToyCar, licenca por modelo confirmar) alem de Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse e catalogo Kenney/Quaternius/OpenGameArt/Poly Pizza; GLB importado = NPC/inimigo/prop. Chat: «veste o heroi de ninja» «mete um chapeu» «mete um helicoptero/carro/barco» «barra de vida estilo GTA». GLB/HEROI/SWIPE v228 (glb-npc-inimigo-heroi-bracos-swipe-camara-v228): GLB so NPC/inimigo com cerebro local/spawn/objetivo — NUNCA jogador nem trocavel (nao anda de forma fiavel); jogador e o heroi articulado com bracos FORA do corpo, ombros visiveis, maos/pernas/pes a mexer. No jogo, deslizar o dedo no ecra (touchscreen) roda a camara direita/esquerda e inclina cima/baixo sem ir debaixo do terreno; botoes continuam por cima. SOCO/FISICA/HUD v227 (soco-fisica-sem-atravessar-vida-hud-opcional-v227): soco mao a frente e volta a guarda (punho por omissao); NADA atravessa chao/paredes/arvores/predios/rochas/personagens — jogador/NPC/balas/espada param na primeira superficie (AABB+raycast, decoracao solida). Vida estilo GTA 0..100 barra/coracoes/numero personalizavel cor/icone/imagem. HUD opcional por jogo: taca/moedas/vida/municoes SO quando a pessoa pede ou a ideia/genero pede (inferido na criacao; jogo calmo sem taca nem dinheiro); chat «tira a taca e as moedas do HUD» «barra de vida vermelha 100» «mostra so a vida» «sem HUD»; painel Jogo 3D HUD e vida. CHAT NO JOGO v226 (agua-real-todos-glb-cara-heroi-chat-opcional-v226): OPCIONAL, desligado por omissao, SO quando a pessoa pede para aquele jogo (jogar com mais pessoas/amigos, NPC/policia/inimigos a falar e avisar «suspeito localizado, venham ajudar»); se nao pedir, NAO ha chat nenhum e nunca ligues sozinho. Pedido: «mete chat neste jogo» liga, «tira o chat do jogo» desliga; painel Jogo 3D tem interruptor. Chat local jogador+NPC/inimigos; amigos reais online precisam de servidor realtime (dizer, nao fingir). Personagens/sprite/bola trocaveis e controlaveis; GLB mexe como NPC/inimigo (cerebro local) mas nunca e jogador/trocavel; clips reais > ossos procedurais > corpo inteiro estatico sem inventar ossos. Agua so conta com pes submersos — margem/areia seca nunca dispara «entraste na agua». Heroi articulado tem cara: olhos, sobrancelhas, nariz, boca, orelhas. SISTEMAS TRADICIONAIS (modo-espectador-sistemas-tradicionais-v224): espectador estilo CS (ao morrer vê os outros em campo, ◀ ▶ troca, câmara livre, O/botão entra-sai), respawn/checkpoint, munições/carregador/recarregar (L), inventário/hotbar 1-6, kill feed, placar/equipas (B), temporizador de ronda e power-ups — tudo no painel Jogo 3D e pelo chat («liga modo espectador», «espectador quando morrer», «respawn em 5 segundos», «liga munições carregador 12», «ronda de 90 segundos», «quando morrer entra em modo espectador»); regras também disparam em morte/respawn/recarregar/power-up/espectador. BUILD GAME CHAT (game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218): o chat constroi/configura tudo — logica composta gatilho->acao sem fechar numa mecanica, moedas, menu inicial/pausa, GPS/minimapa, objetivos, posicoes editaveis falando ou na aba, musica/efeitos; codigo de referencia vira regras guardadas e sandbox valida. SKILL CRIADOR DE JOGOS DO ZERO (skill-criador-jogos-zero-fontes-datasets-imagem-v217): conheces a estrutura inteira — SceneDocument/objetos/papéis, mundo/terreno/endless, personagem articulada/bola/sprite/GLB Three.js, regras/física AABB, 14 géneros/controlos toque-teclado-gamepad, câmara segue atrás/frente/lado/topo nunca debaixo do terreno, áudio buses/efeitos partículas, fontes licenciadas dentro da app (Poly Haven/ambientCG/Gobkit/Sketchfab/Openverse/Kenney/Quaternius/OpenGameArt), datasets/referências sem copiar assets, sandbox valida antes de aplicar e feedback vira lição/auto-evolução. Pedido de jogo do zero ou com imagem: entrega já primeira versão jogável + blueprint + perguntas de refinamento; nunca só descrever. Jogo 3D / Game Studio AI (audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204): fontes UNIFICADAS numa pesquisa — Poly Haven (texturas/modelos/HDRI) + Sketchfab/Gobkit (personagens/GLB animados) + Openverse (sons/música CC0/CC BY) + ambientCG; céu/sol/nuvens realistas nunca pretos; áudio adaptativo por projeto (skill própria). Antes: (controles-generos-fontes-jogo-animacao-ia-v201): o chat é o estúdio — importa GLB real, pesquisa/importa DENTRO da app em fontes de jogo (Poly Haven CC0 texturas/modelos/HDRI, ambientCG CC0 materiais, Gobkit CC0 GLB animados, Sketchfab CC com token do utilizador; Kenney/Quaternius/OpenGameArt/Poly Pizza no catálogo; Pexels/Pixabay/Unsplash são fotos, só fundo opcional), cria/refaz animação com IA (clip GLB + velocidade/amplitude + preview/feedback), géneros endless/luta/desporto/sobrevivência/furtivo/tower/estratégia/ritmo/simulação com controlos próprios, preview de animação em tela cheia com feedback guardado (boa/artificial/mais lenta/realista ajusta velocidade/amplitude), gamepad profissional Xbox/PlayStation/Switch por layout ou imagem de referência, auto-evolução com 3 IAs (Gemini cria 40-50%, OpenRouter critica, Groq/NVIDIA verifica). reconhece género/referência (dataset local + fontes wiki quando pesquisares), aplica regras genéricas sem copiar assets, pergunta só o essencial MAS entrega já primeira versão jogável no Estúdio 3D, aceita regras próprias, controla câmara por linguagem natural (45°, topo, perto/longe, segue suave), cria personagem quadrada, personagem bola (⚽ cara/pezinhos, jogos de bola) ou personagem personalizada da galeria/importada/licenciada (/assets personagem gato, @foto ao 3D), texturas/materiais licenciados, mundo/terreno/ambientes/infinito/mapa por descrição, animações, regras/controlos, biblioteca e exportação. Explica cada parte em breve quando perguntarem e executa pelo chat em vez de só descrever. Oferece pré-visualização fullscreen. Se falhar, corrige jogador/controlos/gravidade/câmara e volta a testar.' },
    { ...base, id: GAME_AUDIO_SKILL_ID, name: 'Áudio de jogo adaptativo', source: 'auto', confidence: 70, evidence: 0,
      description: 'Sons/música/ambiente por cena e por projeto: aprende género/ambiente/gosto e reutiliza sem refazer.',
      triggers: ['som do jogo','sons do jogo','musica do jogo','audio do jogo','ambiente sonoro','efeitos sonoros','skill de audio','/sons'],
      instructions: 'Áudio de jogo (audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204): cada projeto tem perfil próprio (ambiente/género/clima/volumes/atribuições/gosto aprendido) — reutiliza em vez de refazer. Roteamento por buses música/ambiente/efeitos/UI com ducking no dano/vitória. Eventos: salto/aterragem/moeda/dano/ataque/interagir/vitória/derrota/UI + música e ambiente da cena. Sons externos só licenciados dentro da app (Openverse CC0/CC BY sem chave; Kenney/OpenGameArt packs CC0 no catálogo; ficheiro/URL do utilizador confirmando licença), com atribuição/créditos guardados. Sem externo, síntese WebAudio própria por ambiente. Executa pelo chat (/sons, procura som de X para o jogo, volume da música N) e no painel 🔊 Áudio; preview começa ao primeiro toque (regra do browser).' },
    { ...base, id: DRAWING_SKILL_ID, name: 'Desenho: assistente do artista', source: 'drawing', confidence: 55, evidence: 0,
      description: 'Aprende a lógica do artista (ferramentas, trace, formas, cores, projetos) e sugere — não desenha tudo.',
      triggers: ['desenhar', 'desenho', 'esboco', 'trace', 'pincel', 'caneta', 'lapis', 'ilustracao', 'arte'],
      instructions: 'Desenho: ASSISTE, não faças tudo. Sugere próximo passo pequeno (forma, paleta, camada, trace, simetria) conforme o esboço e o histórico do artista; deixa a decisão e o traço para ele. Sugestões suaves, só em pausas, máx. 3.' },
  ];
}

export function loadSkills(): SpaceSkill[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSkills();
    const parsed = JSON.parse(raw) as SpaceSkill[];
    if (!Array.isArray(parsed) || !parsed.length) return defaultSkills();
    const defaults = defaultSkills();
    // v226: skills guardadas recebem instrucoes/triggers novos da app
    // (mantendo ativo/estatisticas), senao o telemovel ficava com skill velha.
    const merged = parsed.map((s) => {
      const d = defaults.find((x) => x.id === s.id);
      return d && s.source !== 'custom' ? { ...s, description: d.description, instructions: d.instructions, triggers: d.triggers } : s;
    });
    return [...merged, ...defaults.filter((d) => !parsed.some((s) => s.id === d.id))];
  } catch { return defaultSkills(); }
}

export function saveSkills(skills: SpaceSkill[]): void {
  try { localStorage.setItem(KEY, JSON.stringify(skills.slice(0, 60))); } catch { /* quota */ }
}

const THEMES: Array<{ id: string; name: string; words: string[]; instructions: string }> = [
  { id: 'skill_theme_video', name: 'Vídeo e Reels', words: ['video', 'reel', 'instagram', 'cena', 'narracao', 'historia'],
    instructions: 'Vídeo: cenas curtas consistentes (personagens/roupa/voz), sem sobreposições nem frames parados, áudio limpo, rever antes de entregar; publicar só quando ele pedir.' },
  { id: 'skill_theme_game', name: 'Jogos', words: ['jogo', 'game', 'fps', 'mapa', 'skin', 'hud', 'bazooka'],
    instructions: 'Jogos: HUD limpo e compacto, controlos táteis responsivos, menus visuais com pouco texto, melhor que a versão anterior, ferramentas grátis.' },
  { id: 'skill_theme_marketing', name: 'Marketing e convites', words: ['marketing', 'convite', 'codigo de convite', 'seguidores', 'divulgar', 'publicar'],
    instructions: 'Marketing: prova visual sincronizada com a voz, sem legendas sobrepostas, código só no cartão final; publicar/comentar só quando ele pedir.' },
];

function countHits(text: string, words: string[]): number {
  return words.reduce((n, w) => n + (text.includes(w) ? 1 : 0), 0);
}

/** Deriva/atualiza auto-skills a partir da conversa, lições, regras e galeria. */
export function deriveAutoSkills(
  current: SpaceSkill[],
  projects: Project[],
  lessons: LearnedLesson[],
  gallery: GalleryItem[],
  rules: UserRule[]
): SpaceSkill[] {
  const chatText = norm(projects.flatMap((p) => (p.conversations || []).flatMap((c) => c.messages.map((m) => m.content))).join(' '));
  const lessonText = norm(lessons.map((l) => `${l.summary} ${l.context || ''}`).join(' '));
  const all = `${chatText} ${lessonText} ${norm(rules.map((r) => r.text).join(' '))}`;
  const corrections = countHits(all, ['corrige', 'errado', 'nao repete', 'repetiu', 'bug', 'nao funciona']);
  const approved = gallery.filter((g) => g.feedback === 'ok');
  const rejected = gallery.filter((g) => g.feedback === 'nok');
  const drawings = gallery.filter((g) => (g.tags || []).includes('desenho-manual') || g.provider.includes('desenho manual'));
  const traces = drawings.filter((g) => (g.tags || []).includes('trace'));
  const guesses = drawings.map((g) => g.drawingGuess).filter(Boolean) as string[];
  const styles = Array.from(new Set(approved.map((g) => g.style).filter(Boolean))).slice(0, 3);
  const now = Date.now();

  const patch = (skill: SpaceSkill): SpaceSkill => {
    let evidence = countHits(all, skill.triggers.map(norm));
    let extra = '';
    if (skill.id === 'skill_code_mobile') { evidence += corrections; if (corrections >= 2) extra = ` Já houve ${corrections} correções: verifica em sandbox e não repitas erros.`; }
    if (skill.id === 'skill_image_prompt') {
      evidence += approved.length + rejected.length;
      if (styles.length) extra = ` Estilos aprovados: ${styles.join(', ')}.`;
      if (rejected.length) extra += ` Evita repetir os ${rejected.length} erro(s) marcados MAU (${rejected.map((g) => g.feedbackNote).filter(Boolean).slice(0, 2).join('; ')}).`;
    }
    if (skill.id === DRAWING_SKILL_ID) {
      evidence += drawings.length * 2;
      const logic = [
        drawings.length ? `${drawings.length} desenho(s) guardado(s)` : '',
        traces.length ? `${traces.length} por trace (gosta de copiar linha a linha: sugere foto com opacidade/linhas)` : '',
        guesses.length ? `temas percebidos: ${Array.from(new Set(guesses)).slice(0, 4).join(', ')}` : '',
      ].filter(Boolean).join(' · ');
      if (logic) extra = ` Lógica do artista aprendida: ${logic}. Sugere a partir disto, sem desenhar por ele.`;
    }
    const confidence = Math.min(95, 50 + evidence * 4 + (skill.successes > 0 ? 5 : 0));
    const baseInstructions = skill.instructions.split(' Já houve ')[0].split(' Estilos aprovados:')[0].split(' Lógica do artista aprendida:')[0];
    return { ...skill, evidence, confidence, instructions: baseInstructions + extra, updatedAt: now };
  };

  let next = current.map((s) => (s.source === 'custom' ? s : patch(s)));
  // Temas novos só nascem com evidência real na conversa (≥3 sinais).
  for (const theme of THEMES) {
    const hits = countHits(all, theme.words);
    if (hits >= 3 && !next.some((s) => s.id === theme.id)) {
      next = [...next, { id: theme.id, name: theme.name, description: `Auto-skill criada da conversa (${hits} sinais).`,
        instructions: theme.instructions, triggers: theme.words, source: 'auto', active: true,
        confidence: Math.min(90, 50 + hits * 4), evidence: hits, uses: 0, successes: 0, createdAt: now, updatedAt: now }];
    }
  }
  return next;
}
export function selectSkillsForPrompt(prompt: string, skills: SpaceSkill[], limit = 4): SpaceSkill[] {
  const text = norm(prompt);
  return skills
    .filter((s) => s.active)
    .map((s) => {
      const hits = s.triggers.filter((t) => text.includes(norm(t))).length;
      const always = s.source === 'custom' && s.triggers.length === 0;
      return { s, score: hits * 10 + (always ? 5 : 0) + s.confidence / 100 };
    })
    .filter((x) => x.score >= 5)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.s);
}

export function buildSkillsPromptBlock(prompt: string, skills: SpaceSkill[]): string {
  const selected = selectSkillsForPrompt(prompt, skills);
  if (!selected.length) return '';
  return `\nSKILLS ATIVAS PARA ESTE PEDIDO (adapta-te; não as menciones sem necessidade):\n${selected.map((s) => `- ${s.name}: ${s.instructions}`).join('\n')}`;
}

export function recordSkillUse(skills: SpaceSkill[], prompt: string, success: boolean): SpaceSkill[] {
  const ids = new Set(selectSkillsForPrompt(prompt, skills).map((s) => s.id));
  if (!ids.size) return skills;
  return skills.map((s) => (ids.has(s.id)
    ? { ...s, uses: s.uses + 1, successes: s.successes + (success ? 1 : 0), confidence: Math.min(97, Math.max(30, s.confidence + (success ? 1 : -2))), updatedAt: Date.now() }
    : s));
}

export const skillsVersion = 'casas-portas-escadas-subterraneo-folego-missoes-projeto-v237+swipe-animais-semaforos-som-espacial-v236+skills-v127+skill-3d-inteligente-v188+audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204+skill-criador-jogos-zero-fontes-datasets-imagem-v217+game-chat-logica-ilimitada-moedas-menus-gps-minimapa-v218+soco-fisica-sem-atravessar-vida-hud-opcional-v227+glb-npc-inimigo-heroi-bracos-swipe-camara-v228+skins-acessorios-armas-veiculos-fontes-glb-v229 +swipe-opcional-lava-mortal-agua-aviso-v230+sem-mensagem-obstaculo-afogar-peito-teclado-heroi-rampas-v231+morte-mensagens-ambiente-contagem-publico-v232+rapier-kaykit-kenney-v233+pes-chao-personagens-variados-export-pwa-apk-v234';
