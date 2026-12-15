// fontes-relevancia-imagem-chat-v260
// AI Studio ideas adapted to React/Three/Miniplex/Android: FPS-independent
// camera smoothing, ranked/deduped sources, token-budget context compaction,
// gallery windowing and idempotent chat task ids. Local, no API/token cost.
export const optimizationFlowVersion = 'fontes-relevancia-imagem-chat-v260';
export interface SmoothVec { x:number; y:number; z:number }
export function dampFactor(dt:number, lambda=10){ const d=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)); return 1-Math.exp(-lambda*d); }
export function smoothVec(prev:SmoothVec|null,next:SmoothVec,dt:number,lambda=10):SmoothVec{
  if(!prev) return {...next}; const k=dampFactor(dt,lambda);
  return {x:prev.x+(next.x-prev.x)*k,y:prev.y+(next.y-prev.y)*k,z:prev.z+(next.z-prev.z)*k};
}
export interface RankableSource {title?:string;url:string;snippet?:string;fullContent?:string;origin?:string;imageUrl?:string;tags?:string[];license?:string;attribution?:string}
const norm=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const SOURCE_STOP=new Set('para com uma um uns umas dos das pelo pela pelos pelas sobre como que qual quais quando onde porque por favor cria criar jogo jogos game games referencia referencias fonte fontes imagem imagens foto fotos'.split(' '));
function sourceTerms(query:string){return [...new Set((norm(query).match(/[a-z0-9]{3,}/g)||[]).filter(t=>!SOURCE_STOP.has(t)))];}
function canonicalSourceKey(raw:string){try{const u=new URL(raw);u.hostname=u.hostname.replace(/^www\./,'').toLowerCase();u.hash='';for(const k of [...u.searchParams.keys()])if(/^(utm_|fbclid|gclid|ref$|source$)/i.test(k))u.searchParams.delete(k);u.searchParams.sort();return `${u.hostname}${u.pathname.replace(/\/$/,'')}${u.search}`;}catch{return norm(raw).replace(/\/$/,'');}}
/** v260: relevância real antes de imagem/origem. Título/frase/cobertura de
 * termos mandam; bónus de jogo só em pedido de jogo; duplicados por URL
 * canónico; fontes sem relação caem quando há fontes relacionadas. */
export function rankAndDedupeSources<T extends RankableSource>(sources:T[],query:string,limit=6):T[]{
  const terms=sourceTerms(query); const phrase=terms.join(' ');
  const gameQuery=/\b(jogo|game|gameplay|subway|endless|shooter|fps|racing|corrida|pesca|fishing|platformer|plataforma|puzzle|futebol|soccer)\b/.test(norm(query));
  const scored=sources.map((s,i)=>{
    const title=norm(s.title||''); const snippet=norm(s.snippet||''); const tags=norm((s.tags||[]).join(' ')); const origin=norm(s.origin||'');
    let score=0; let hits=0;
    for(const t of terms){
      const inTitle=new RegExp(`\\b${t}`).test(title); const inTags=tags.includes(t); const inSnippet=snippet.includes(t);
      if(inTitle||inTags||inSnippet)hits++;
      score+=(inTitle?8:0)+(inTags?6:0)+(inSnippet?3:0);
    }
    if(phrase&&title.includes(phrase))score+=18;
    else if(phrase&&snippet.includes(phrase))score+=8;
    if(terms.length)score+=Math.round(12*hits/terms.length);
    if(s.imageUrl)score+=gameQuery?3:1;
    if(s.fullContent)score+=2;
    if(gameQuery&&/freetogame|rawg|openverse|wikimedia|github|poly haven|ambientcg|kenney|quaternius/.test(origin))score+=4;
    if(!gameQuery&&/freetogame|rawg/.test(origin))score-=8;
    if(/wikipedia/.test(origin))score-=gameQuery?2:0;
    if(s.license||s.attribution)score+=1;
    return {s,i,key:canonicalSourceKey(s.url),score,hits};
  }).sort((a,b)=>b.score-a.score||b.hits-a.hits||a.i-b.i);
  const seen=new Set<string>(); const deduped=scored.filter(x=>x.key&&!seen.has(x.key)&&seen.add(x.key));
  const relevant=terms.length?deduped.filter(x=>x.hits>0):deduped;
  const pool=relevant.length?relevant:deduped;
  return pool.slice(0,Math.max(1,limit)).map(x=>x.s);
}
export function compactSourceText(sources:RankableSource[],totalChars:number):string{
  if(!sources.length||totalChars<=0)return '';
  const parts:string[]=[]; let used=0;
  sources.forEach((s,i)=>{
    const header=`[${i+1}] (${s.origin||'Web'}) ${s.title||'Fonte'} — ${s.url}\n`;
    const remaining=totalChars-used-header.length-(parts.length?2:0);
    if(remaining<80)return;
    // Fontes já vêm ordenadas: as primeiras recebem mais orçamento, sem
    // cortar a última a meio do cabeçalho nem ultrapassar o total.
    const share=Math.max(160,Math.floor((totalChars/Math.max(1,sources.length))*(i===0?1.35:i===1?1.1:.8)));
    const body=(s.fullContent||s.snippet||'').replace(/\s+/g,' ').trim().slice(0,Math.min(remaining,share));
    const part=header+body; parts.push(part); used+=part.length+(parts.length>1?2:0);
  });
  return parts.join('\n\n').slice(0,totalChars);
}
export function compactHistory<T extends {role:string;content:string}>(history:T[],keep:number,summaryChars=1800){
  const recent=history.slice(-Math.max(1,keep)); const older=history.slice(0,Math.max(0,history.length-keep));
  const summary=older.slice(-40).map(m=>`${m.role==='user'?'Utilizador':'Space Memory'}: ${m.content.replace(/\s+/g,' ').slice(0,160)}`).join('\n').slice(-summaryChars);
  return {recent,summary,olderCount:older.length};
}
export function galleryWindow<T>(items:T[],visible=60){return {items:items.slice(0,Math.max(12,visible)),hidden:Math.max(0,items.length-visible)};}
export function idempotentTaskId(scope:string,text:string,bucketMs=15000,now=Date.now()){
  let h=2166136261; const raw=`${scope}:${norm(text).trim()}:${Math.floor(now/bucketMs)}`;
  for(let i=0;i<raw.length;i++){h^=raw.charCodeAt(i);h=Math.imul(h,16777619);}
  return `sm-${(h>>>0).toString(36)}`;
}
export function validateOptimizationFlow(){
  const a=smoothVec({x:0,y:0,z:0},{x:10,y:0,z:0},1/60,10);
  const b=smoothVec({x:0,y:0,z:0},{x:10,y:0,z:0},1/30,10);
  const sources=rankAndDedupeSources([
    {title:'Wikipedia jogo',url:'https://wikipedia.org/x',origin:'Wikipedia'},
    {title:'Metro runner screenshot',url:'https://example.com/a/',origin:'FreeToGame',imageUrl:'x'},
    {title:'Duplicado',url:'https://example.com/a',origin:'FreeToGame'}],'metro runner jogo');
  const hist=compactHistory(Array.from({length:30},(_,i)=>({role:i%2?'assistant':'user',content:'m'+i+' '+'x'.repeat(300)})),12,900);
  const factual=rankAndDedupeSources([
    {title:'Metro Runner screenshot',url:'https://www.example.com/game/?utm_source=x',origin:'FreeToGame',imageUrl:'x'},
    {title:'Lisboa ponte guia',url:'https://example.org/lisboa',origin:'Web',snippet:'ponte de Lisboa e rio Tejo'}],'ponte Lisboa rio');
  const dup=rankAndDedupeSources([
    {title:'Lisboa',url:'https://www.example.com/a/?utm_source=x',origin:'Web'},
    {title:'Lisboa copia',url:'https://example.com/a',origin:'Web'}],'Lisboa');
  return factual.length===1&&/example\.org/.test(factual[0].url)&&dup.length===1&&a.x>0&&b.x>a.x&&sources.length===1&&/FreeToGame/.test(sources[0].origin||'')&&hist.recent.length===12&&hist.summary.length<=900&&galleryWindow([1,2,3],2).hidden===1&&idempotentTaskId('chat','ola',15000,1000)===idempotentTaskId('chat','ola',15000,2000);
}
export const OPTIMIZATION_FLOW_KNOWLEDGE=`FONTES/IMAGEM CHAT v260 (${optimizationFlowVersion}): stack real React+Three.js+Miniplex+Android (nao Unreal). Camara centralizada com colisao, roll 0 e suavizacao exponencial independente de FPS; blueprint manda genero/camara/sistemas. Fontes deduplicadas e ordenadas por relevancia/imagem/licenca (FreeToGame/RAWG/Openverse/Wikimedia/GitHub/Poly Haven/ambientCG/Kenney/Quaternius; Wikipedia complemento), cache curta e nunca vazia. Tokens: local/sandbox primeiro, contexto recente + resumo antigo compacto, fontes com orcamento total por modo, Dual so quando util. Galeria com miniaturas lazy/async e janela de render; chat/galeria/jogo com ids idempotentes e estados claros para nao duplicar tarefas.`;
