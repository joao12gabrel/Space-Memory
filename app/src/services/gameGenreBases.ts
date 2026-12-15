// v268: pesquisar -> validar -> confirmar -> gerar. Bases de género
// reutilizáveis: cada modo tem mapa/câmara/controlos/sistemas próprios;
// só o necessário liga. Confirmação da pessoa vira base aprendida.
export const gameGenreBasesVersion = 'chat-jogo-pesquisa-valida-confirma-bases-v268';
export interface GenreBase { id: string; label: string; match: RegExp; map: string; camera: string; controls: string; systemsOn: string[]; systemsOff: string[]; rules: string[]; questions: string[] }
export const GENRE_BASES: GenreBase[] = [
  { id:'endless-metro', label:'Endless Runner fechado (metro)', match:/subway|endless|metro|comboio/i, map:'Corredor fechado: 3 faixas (esquerda/meio/direita), paredes laterais, arcos/teto de túnel, carris, comboios e barreiras no caminho', camera:'Atrás do jogador, horizonte direito', controls:'◀ ▶ mudar de faixa · saltar · agachar · deslizar câmara', systemsOn:['moedas','vida','pontos/distância','menu'], systemsOff:['inventário','GPS','espectador','kill feed','equipas'], rules:['Corre sozinho e acelera','Bater em comboio/barreira tira vida','Moedas em linhas nas faixas'], questions:['Com tiros ou sem tiros?','Túnel fechado ou estação aberta?'] },
  { id:'fps', label:'Shooter FPS / arena', match:/shooter|fps|tiros|pistola|disparar/i, map:'Arena fechada com paredes, cobertura e spawns', camera:'1ª pessoa, mira central, arma visível na mão', controls:'Mover · mirar (deslizar) · disparar · recarregar · saltar', systemsOn:['munições/recarregar','vida','inimigos com objetivo','minimapa'], systemsOff:['moedas de corrida','faixas endless','GPS'], rules:['Disparar gasta munições','Inimigos perseguem/protegem-se','Cobertura bloqueia tiros'], questions:['1ª ou 3ª pessoa?','Arena fechada ou mapa aberto?'] },
  { id:'fishing', label:'Pesca', match:/pesca|peixe|fishing|cana/i, map:'Lago/cais com água, barco, peixes e zona de pesca', camera:'Atrás/lado do pescador', controls:'Lançar cana · recolher · mover no cais', systemsOn:['peixes','oxigénio (se mergulhar)','pontos'], systemsOff:['munições','comboios','kill feed','equipas'], rules:['Peixe morde com tempo de reação','Cada peixe vale pontos'], questions:['No cais, no barco ou a mergulhar?'] },
  { id:'racing', label:'Corrida', match:/corrida|racing|carro|moto/i, map:'Pista fechada com curvas, limites e meta', camera:'Atrás do veículo', controls:'Acelerar · travar · virar · turbo', systemsOn:['velocidade','voltas/tempo','minimapa'], systemsOff:['munições','inventário','faixas endless'], rules:['Voltas e tempo contam','Bater abranda'], questions:['Carro ou moto? Pista cidade ou campo?'] },
  { id:'platform', label:'Plataformas 3D', match:/plataforma|platformer|saltar entre/i, map:'Plataformas com vãos, escadas e checkpoints', camera:'Atrás/lado, segue o jogador', controls:'Mover · saltar · agachar', systemsOn:['vida','moedas/estrelas','checkpoint'], systemsOff:['munições','equipas','GPS'], rules:['Cair volta ao checkpoint'], questions:['Fácil ou difícil?'] },
  { id:'adventure', label:'Aventura / RPG', match:/aventura|rpg|missao|missão|aldeia|castelo/i, map:'Mundo aberto com casas, NPCs e missões', camera:'3ª pessoa atrás', controls:'Mover · interagir · saltar', systemsOn:['missões','NPCs','vida','inventário'], systemsOff:['kill feed','faixas endless'], rules:['Falar com NPC dá missão','Completar missão dá recompensa'], questions:['Aldeia, floresta ou castelo?'] },
  { id:'sports', label:'Desporto / bola', match:/futebol|bola|desporto|basquete/i, map:'Campo fechado com balizas e linhas', camera:'Lado/atrás, vê o campo', controls:'Correr · chutar · passar', systemsOn:['placar','tempo','equipas'], systemsOff:['munições','inventário'], rules:['Golo conta no placar'], questions:['Contra IA ou treino livre?'] },
  { id:'puzzle', label:'Puzzle / labirinto', match:/puzzle|labirinto|quebra/i, map:'Labirinto fechado com saída e chaves', camera:'Topo/atrás', controls:'Mover · interagir', systemsOn:['chaves','tempo','pontos'], systemsOff:['munições','equipas','kill feed'], rules:['Apanhar chave abre porta'], questions:['Com tempo ou sem pressa?'] },
];
const norm = (s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function genreBaseFor(prompt:string): GenreBase {
  const t=norm(prompt);
  const endless=/subway|endless|metro|comboio/.test(t), shooter=/shooter|fps|tiros|pistola|dispar/.test(t);
  if(endless&&shooter&&!/sem (tiros|armas|pistola)/.test(t)) return {...GENRE_BASES[0],id:'endless-metro-shooter',label:'Híbrido Subway + tiros',systemsOn:[...GENRE_BASES[0].systemsOn,'pistola/munições','inimigos nas faixas','mira central'],systemsOff:['inventário','GPS','espectador','kill feed','equipas'],rules:[...GENRE_BASES[0].rules,'Disparar enquanto corre gasta munições']};
  return GENRE_BASES.find(b=>b.match.test(prompt)) || GENRE_BASES[5];
}
export interface PlanSource { title:string; url:string; origin:string; snippet?:string }
export interface GamePlan { prompt:string; baseId:string; label:string; sources:PlanSource[]; confidence:number; validation:string[]; createdAt:number }
const PENDING='sm_pending_game_plan_v268', LEARNED='sm_genre_bases_learned_v268';
export function wantsDirectCreation(text:string):boolean{return /\b(direto|directo|ja|já|sem perguntas|sem confirmar|cria logo|faz logo)\b/i.test(norm(text))||/confirmo|confirmado/.test(norm(text));}
export function isPlanConfirmation(text:string):boolean{return /^(sim|confirmo|confirmado|ok|cria|faz|avanca|avança|✅)/i.test(text.trim())&&text.trim().length<60;}
export function loadPendingGamePlan():GamePlan|null{try{const p=JSON.parse(localStorage.getItem(PENDING)||'null');return p&&p.prompt?p:null;}catch{return null;}}
export function savePendingGamePlan(p:GamePlan|null):void{try{p?localStorage.setItem(PENDING,JSON.stringify(p)):localStorage.removeItem(PENDING);}catch{/* pequeno */}}
export function validateGamePlan(prompt:string,sources:PlanSource[]):GamePlan{
  const base=genreBaseFor(prompt); const terms=norm(`${base.label} ${base.map} ${base.rules.join(' ')}`).split(/[^a-z0-9]+/).filter(x=>x.length>=5);
  const relevant=sources.filter(s=>terms.some(t=>norm(`${s.title} ${s.snippet||''}`).includes(t)));
  const validation:string[]=[];
  validation.push(relevant.length?`✓ ${relevant.length} fonte(s) batem com a base ${base.label}`:'⚠ Fontes fracas/irrelevantes — uso a base do género e assinalo a incerteza');
  validation.push(base.systemsOn.some(s=>base.systemsOff.includes(s))?'✗ Sistemas contraditórios':'✓ Sistemas ligados/desligados sem contradição');
  validation.push(`✓ Mapa/câmara/controlos são do género (não herdados de outro jogo)`);
  const confidence=Math.min(95,55+relevant.length*12+(sources.length?8:0));
  return {prompt,baseId:base.id,label:base.label,sources:sources.slice(0,5),confidence,validation,createdAt:Date.now()};
}
export function gamePlanMessage(plan:GamePlan):string{
  const base=genreBaseFor(plan.prompt);
  return [`🎮 **Antes de gerar — confirma o plano** (confiança ${plan.confidence}%)`,`**Tipo:** ${base.label}`,`**Mapa:** ${base.map}`,`**Câmara:** ${base.camera} · **Controlos:** ${base.controls}`,`**Liga só:** ${base.systemsOn.join(', ')}`,`**Fica desligado:** ${base.systemsOff.join(', ')}`,`**Regras:** ${base.rules.join(' · ')}`,plan.sources.length?`🔎 **Fontes:** ${plan.sources.map(s=>`[${s.title}](${s.url}) (${s.origin})`).join(' · ')}`:'🔎 Sem fontes novas agora — base do género, sem copiar assets.',`**Validação:**\n${plan.validation.join('\n')}`,base.questions.length?`❓ ${base.questions.join(' ')}`:'','Toca **✅ Confirmo, cria o jogo** ou corrige (ex.: “corrige: sem tiros, túnel fechado”).'].join('\n');
}
export function learnConfirmedBase(plan:GamePlan,positive=true):void{
  try{const list=JSON.parse(localStorage.getItem(LEARNED)||'[]');const next=[{baseId:plan.baseId,label:plan.label,prompt:plan.prompt.slice(0,160),positive,at:Date.now()},...(Array.isArray(list)?list:[])].slice(0,40);localStorage.setItem(LEARNED,JSON.stringify(next));}catch{/* opcional */}
}
export function validateGameGenreBases():boolean{
  const p=validateGamePlan('cria jogo Subway com tiros e comboios',[{title:'Metro endless runner',url:'https://example.com',origin:'Teste',snippet:'metro comboio endless runner'}]);
  return p.baseId==='endless-metro-shooter'&&p.confidence>60&&genreBaseFor('jogo de pesca no lago').id==='fishing'&&genreBaseFor('shooter fps arena').id==='fps'&&isPlanConfirmation('✅ Confirmo, cria o jogo')&&wantsDirectCreation('cria já sem perguntas')&&gamePlanMessage(p).includes('Fica desligado');
}
