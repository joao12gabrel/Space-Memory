// ai-studio-react-three-miniplex-otimizacao-v259
// AI Studio ideas adapted to React/Three/Miniplex/Android: FPS-independent
// camera smoothing, ranked/deduped sources, token-budget context compaction,
// gallery windowing and idempotent chat task ids. Local, no API/token cost.
export const optimizationFlowVersion = 'ai-studio-react-three-miniplex-otimizacao-v259';
export interface SmoothVec { x:number; y:number; z:number }
export function dampFactor(dt:number, lambda=10){ const d=Math.max(0,Math.min(.1,Number.isFinite(dt)?dt:0)); return 1-Math.exp(-lambda*d); }
export function smoothVec(prev:SmoothVec|null,next:SmoothVec,dt:number,lambda=10):SmoothVec{
  if(!prev) return {...next}; const k=dampFactor(dt,lambda);
  return {x:prev.x+(next.x-prev.x)*k,y:prev.y+(next.y-prev.y)*k,z:prev.z+(next.z-prev.z)*k};
}
export interface RankableSource {title?:string;url:string;snippet?:string;fullContent?:string;origin?:string;imageUrl?:string}
const norm=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function rankAndDedupeSources<T extends RankableSource>(sources:T[],query:string,limit=6):T[]{
  const terms=[...new Set(norm(query).match(/[a-z0-9]{3,}/g)||[])]; const seen=new Set<string>();
  return sources.map((s,i)=>{let key='';try{const u=new URL(s.url);key=(u.hostname+u.pathname).replace(/\/$/,'').toLowerCase();}catch{key=norm(s.url);}
    const hay=norm(`${s.title||''} ${s.snippet||''} ${s.origin||''}`);
    let score=terms.reduce((n,t)=>n+(hay.includes(t)?3:0),0)+(s.imageUrl?4:0)+(s.fullContent?2:0);
    if(/freetogame|rawg|openverse|wikimedia|github|poly haven|ambientcg|kenney|quaternius/i.test(s.origin||''))score+=3;
    if(/wikipedia/i.test(s.origin||''))score-=2;
    return {s,i,key,score};})
   .sort((a,b)=>b.score-a.score||a.i-b.i)
   .filter(x=>x.key&&!seen.has(x.key)&&seen.add(x.key))
   .slice(0,Math.max(1,limit)).map(x=>x.s);
}
export function compactSourceText(sources:RankableSource[],totalChars:number):string{
  if(!sources.length||totalChars<=0)return '';
  const per=Math.max(240,Math.floor(totalChars/sources.length));
  return sources.map((s,i)=>`[${i+1}] (${s.origin||'Web'}) ${s.title||'Fonte'} — ${s.url}\n${(s.fullContent||s.snippet||'').replace(/\s+/g,' ').trim().slice(0,per)}`).join('\n\n').slice(0,totalChars);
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
  return a.x>0&&b.x>a.x&&sources.length===2&&/FreeToGame/.test(sources[0].origin||'')&&hist.recent.length===12&&hist.summary.length<=900&&galleryWindow([1,2,3],2).hidden===1&&idempotentTaskId('chat','ola',15000,1000)===idempotentTaskId('chat','ola',15000,2000);
}
export const OPTIMIZATION_FLOW_KNOWLEDGE=`OTIMIZACAO AI STUDIO v259 (${optimizationFlowVersion}): stack real React+Three.js+Miniplex+Android (nao Unreal). Camara centralizada com colisao, roll 0 e suavizacao exponencial independente de FPS; blueprint manda genero/camara/sistemas. Fontes deduplicadas e ordenadas por relevancia/imagem/licenca (FreeToGame/RAWG/Openverse/Wikimedia/GitHub/Poly Haven/ambientCG/Kenney/Quaternius; Wikipedia complemento), cache curta e nunca vazia. Tokens: local/sandbox primeiro, contexto recente + resumo antigo compacto, fontes com orcamento total por modo, Dual so quando util. Galeria com miniaturas lazy/async e janela de render; chat/galeria/jogo com ids idempotentes e estados claros para nao duplicar tarefas.`;
