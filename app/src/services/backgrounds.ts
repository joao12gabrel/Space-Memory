// fundos-biblioteca-v171: fundos próprios (cor/gradiente), molduras de cor,
// biblioteca pessoal importável/exportável e fundos web licenciados.
// Nada aqui gera objetos programados: são só fundos/molduras atrás da foto.
export interface BackgroundPreset { id: string; name: string; colors: string[]; angle?: number }
export interface FramePreset { id: string; name: string; color: string; inner?: string; style: 'classic'|'neon'|'gold'|'soft'|'double' }
export interface BackgroundLibraryItem { id: string; name: string; dataUrl: string; attribution?: string; createdAt: number }

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  { id:'branco', name:'Branco limpo', colors:['#ffffff'] },
  { id:'preto', name:'Preto estúdio', colors:['#050505'] },
  { id:'esmeralda', name:'Esmeralda', colors:['#022c22','#10b981'], angle:135 },
  { id:'ceu', name:'Céu', colors:['#7dd3fc','#e0f2fe'], angle:180 },
  { id:'por-do-sol', name:'Pôr do sol', colors:['#7c2d12','#f97316','#facc15'], angle:135 },
  { id:'oceano', name:'Oceano', colors:['#082f49','#0284c7','#22d3ee'], angle:160 },
  { id:'rosa', name:'Rosa suave', colors:['#fdf2f8','#f9a8d4'], angle:135 },
  { id:'roxo', name:'Roxo neon', colors:['#2e1065','#7c3aed','#ec4899'], angle:135 },
  { id:'areia', name:'Areia', colors:['#fef3c7','#d6a35c'], angle:160 },
  { id:'cinzento', name:'Cinzento foto', colors:['#f4f4f5','#a1a1aa'], angle:180 },
  { id:'vermelho', name:'Vermelho impacto', colors:['#450a0a','#dc2626'], angle:135 },
  { id:'floresta', name:'Floresta', colors:['#052e16','#166534','#84cc16'], angle:150 },
];
export const FRAME_PRESETS: FramePreset[] = [
  { id:'classica', name:'Clássica branca', color:'#ffffff', style:'classic' },
  { id:'preta', name:'Preta fina', color:'#111111', style:'classic' },
  { id:'ouro', name:'Ouro', color:'#d4af37', inner:'#fff2b0', style:'gold' },
  { id:'neon', name:'Neon verde', color:'#10b981', style:'neon' },
  { id:'azul', name:'Azul céu', color:'#38bdf8', style:'soft' },
  { id:'dupla', name:'Dupla elegante', color:'#f8fafc', inner:'#334155', style:'double' },
];
export const BACKGROUND_LIBRARY_KEY='sm_background_library_v171';
export const isLibraryBackgroundName=(name:string)=>/^Fundo biblioteca:/i.test(name||'');
export const isFrameLayerName=(name:string)=>/^Moldura:/i.test(name||'');

/** Tamanho cover: preenche a tela sem esticar (corta o excesso). */
export function coverSize(srcW:number,srcH:number,dstW:number,dstH:number){
  const scale=Math.max(dstW/Math.max(1,srcW),dstH/Math.max(1,srcH));
  return {width:Math.round(srcW*scale),height:Math.round(srcH*scale)};
}
/** Encolher foto para a moldura de fundo aparecer à volta (uma só vez). */
export function framedScale(hasLibraryBackground:boolean,frameMode:boolean){return frameMode&&!hasLibraryBackground?0.88:1;}

export function parseBackgroundLibrary(raw:unknown):BackgroundLibraryItem[]{
  const arr=Array.isArray(raw)?raw:(raw as {items?:unknown})?.items;
  if(!Array.isArray(arr)) return [];
  const out:BackgroundLibraryItem[]=[];
  for(const x of arr.slice(0,24)){
    const o=x as Partial<BackgroundLibraryItem>;
    if(typeof o?.dataUrl==='string'&&/^data:image\/(png|jpeg|webp);base64,/.test(o.dataUrl)&&o.dataUrl.length<3_500_000){
      out.push({id:String(o.id||`bg_${out.length}_${Date.now()}`),name:String(o.name||'Fundo').slice(0,60),dataUrl:o.dataUrl,attribution:o.attribution?String(o.attribution).slice(0,300):undefined,createdAt:Number(o.createdAt)||Date.now()});
    }
  }
  return out;
}
export function serializeBackgroundLibrary(items:BackgroundLibraryItem[]){
  return JSON.stringify({app:'Space Memory',kind:'background-library',version:171,exportedAt:new Date().toISOString(),items:parseBackgroundLibrary(items)},null,2);
}
export function loadBackgroundLibrary():BackgroundLibraryItem[]{
  try{return parseBackgroundLibrary(JSON.parse(localStorage.getItem(BACKGROUND_LIBRARY_KEY)||'[]'));}catch{return[];}
}
export function saveBackgroundLibrary(items:BackgroundLibraryItem[]):boolean{
  try{localStorage.setItem(BACKGROUND_LIBRARY_KEY,JSON.stringify(parseBackgroundLibrary(items).slice(0,12)));return true;}catch{return false;}
}

function canvas(w:number,h:number){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;}
export function makeBackgroundDataUrl(preset:BackgroundPreset,w:number,h:number):string{
  const c=canvas(w,h),ctx=c.getContext('2d')!;const colors=preset.colors.length?preset.colors:['#ffffff'];
  if(colors.length===1){ctx.fillStyle=colors[0];}
  else{const a=((preset.angle??135)*Math.PI)/180;const x=Math.cos(a)*w,y=Math.sin(a)*h;const g=ctx.createLinearGradient(w/2-x/2,h/2-y/2,w/2+x/2,h/2+y/2);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));ctx.fillStyle=g;}
  ctx.fillRect(0,0,c.width,c.height);return c.toDataURL('image/png');
}
export function makeFrameDataUrl(preset:FramePreset,thicknessPct:number,w:number,h:number):string{
  const c=canvas(w,h),ctx=c.getContext('2d')!;const t=Math.max(2,Math.round(Math.min(w,h)*Math.max(0.5,Math.min(12,thicknessPct))/100));
  ctx.clearRect(0,0,w,h);
  if(preset.style==='neon'){ctx.shadowColor=preset.color;ctx.shadowBlur=t*1.4;}
  ctx.strokeStyle=preset.color;ctx.lineWidth=t;ctx.strokeRect(t/2,t/2,w-t,h-t);
  if(preset.style==='gold'||preset.style==='double'){ctx.shadowBlur=0;ctx.strokeStyle=preset.inner||'#ffffff';ctx.lineWidth=Math.max(1,t/3);const o=t*1.25;ctx.strokeRect(o,o,w-o*2,h-o*2);}
  if(preset.style==='soft'){ctx.shadowBlur=0;ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=Math.max(1,t/4);const o=t*1.15;ctx.strokeRect(o,o,w-o*2,h-o*2);}
  return c.toDataURL('image/png');
}
/** Importa imagem web licenciada e reduz; CORS/erro = null honesto. */
export async function imageUrlToBackgroundDataUrl(url:string,maxSide=1280):Promise<string|null>{
  try{
    const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),20000);
    const res=await fetch(url,{signal:ctrl.signal});clearTimeout(timer);if(!res.ok)return null;
    const blob=await res.blob();if(!blob.type.startsWith('image/'))return null;
    const objectUrl=URL.createObjectURL(blob);
    try{
      const img=await new Promise<HTMLImageElement>((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=reject;i.src=objectUrl;});
      const scale=Math.min(1,maxSide/Math.max(1,img.naturalWidth,img.naturalHeight));
      const c=canvas(img.naturalWidth*scale,img.naturalHeight*scale);const ctx=c.getContext('2d')!;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height);
      let out=c.toDataURL('image/webp',0.88);if(!out.startsWith('data:image/webp'))out=c.toDataURL('image/jpeg',0.9);return out;
    }finally{URL.revokeObjectURL(objectUrl);}
  }catch{return null;}
}
