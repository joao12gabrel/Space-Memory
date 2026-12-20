// Caixa de aprendizagem multimodal (v75): imagem/link/YouTube/ficheiro -> lição/estilo/memória.
import type { ChatAttachment, WebPreviewItem } from '../types/spaceMemory';
export interface InboxLesson { category:'fact'|'style'; summary:string; context:string; notice:string }
const clean=(s:string,n:number)=>s.replace(/\s+/g,' ').trim().slice(0,n);
export function buildMultimodalLesson(prompt:string, attachments:ChatAttachment[], previews:WebPreviewItem[]|undefined, response:string): InboxLesson|null {
  const parts:string[]=[]; let style=false;
  for(const a of attachments){ if(a.kind==='image'){style=true;parts.push(`imagem de referência "${a.name}"${a.width?` ${a.width}×${a.height}`:''}`)} else if(a.kind==='video'){style=true;parts.push(`vídeo "${a.name}"${a.transcriptText?`: ${clean(a.transcriptText,240)}`:''}`)} else parts.push(`ficheiro "${a.name}"${a.textContent?`: ${clean(a.textContent,240)}`:''}`); }
  for(const p of previews||[]){ if(p.kind==='youtube')style=true; parts.push(`${p.kind==='youtube'?'YouTube':'link'} "${p.title}" (${p.authorOrDomain}) ${p.url}: ${clean(p.extractedText,300)}`); }
  if(!parts.length) return null;
  const insight=clean(response.replace(/[#>*`]/g,''),420);
  return { category: style?'style':'fact', summary:`Aprendizagem multimodal: ${clean(parts.join(' · '),360)}`, context:`Pedido: ${clean(prompt,220)} | Síntese aprendida: ${insight}`, notice:'📚 Aprendi com isto e guardei como lição/estilo na memória para usar nas próximas respostas e imagens.' };
}
export const FREE_API_PRIORITY=[
 ['1 · Gemini Flash-Lite principal + Gemma fallback','Mesma chave Google AI Studio: Gemini Flash-Lite principal (funciona melhor), Gemma 4 31B/26B fallback. Quotas por projeto no painel Rate Limits (não garantidas). Sem chave Google, OpenRouter :free.'],
 ['2 · NVIDIA vários modelos trial mesma chave + OpenRouter :free','Direto opcional com chave nvapi- criada em build.nvidia.com (trial só prototipagem/teste interno, não produção; limite exato não publicado, relatos até ~40/min partilhados; via nosso Render por CORS, chave só no telemóvel). Sem chave/falha: nvidia/nemotron-3-ultra-550b-a55b:free no OpenRouter verifica/analisa (550B MoE, 1M contexto, text-only, OpenMDW-1.1; :free 20/min e 50/dia partilhados). Sem dados confidenciais: conteúdo pode ser registado/usado para melhorar produtos/modelos.'],
 ['3 · Groq','Terceira rota/reserva rápida texto/código e voz Whisper; chave grátis já guardada.'],
 ['4 · FLUX via Cloudflare (professor)','FLUX.1 schnell pela ponte Cloudflare do Joao: ≈57 imagens grátis/dia, repõe 00:00 UTC, contador nas Imagens.'],
 ['5 · A nossa SDXL no Kaggle (aluno)','SDXL na fila Kaggle via recetor Render (RENDER_TOKEN): sem quota FLUX, só gera com a sessão Kaggle ligada e volta sozinha à Galeria.'],
 ['6 · Hugging Face','Modelos/datasets/treino abertos; token opcional, verificar licenças.'],
 ['7 · Kaggle + Colab','GPU grátis para treino/lotes; resultados guardados fora.'],
 ['8 · Render','Organizador 24h da nossa API; pode dormir, não é GPU.'],
 ['9 · Gemini Flash-Lite','Reserva texto/visão grátis com a mesma chave AI Studio; imagem API não é grátis.'],
 ['10 · SambaNova + Cohere + Zro','Reservas grátis: SambaNova 20 pedidos/dia/modelo; Cohere trial 1.000 chamadas/mês uso pessoal; Zro/MoonMath DeepSeek V4.1 Flash free diário oficial (quantidade não publicada, free pode reter pedidos/logs — sem dados confidenciais).'],
 ['11 · Cloudflare Workers AI','10.000 Neurons/dia grátis partilhados; a ponte do Joao usa-os para o FLUX de imagem (≈57/dia).'],
 ['12 · Open source local','Ollama no PC, LibreChat/Mem0/InvokeAI/Excalidraw como referência; licenças verificadas.'],
] as const;
