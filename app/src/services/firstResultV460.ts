// primeiro-resultado-sem-chaves-v460: Fase 1 do plano por fases.
// Resultado REAL sem chaves, sem contas novas e sem quota de outra pessoa:
// pesquisa com fonte (Wikipedia PT) e referências licenciadas (Openverse CC),
// ambas APIs públicas sem chave. Honestidade: isto não é um modelo de IA
// conversacional sem chaves — é pesquisa/referência real, rotulada como tal.
export const FIRST_RESULT_V460 = 'primeiro-resultado-sem-chaves-v460';

export interface FirstResultIntent { kind: 'pesquisa' | 'referencias'; topic: string }

const PREFIX = /^\s*(?:pesquisa|procura|refer[êe]ncias?)\s+sem\s+chaves?\s*[:\-]\s*(.+)$/i;
const REF_HINT = /refer[êe]ncias?/i;

export function parseFirstResultRequest(text: string): FirstResultIntent | null {
  const m = PREFIX.exec(text || '');
  if (!m) return null;
  const topic = m[1].trim().replace(/\s+/g, ' ').slice(0, 120);
  if (topic.length < 2) return null;
  return { kind: REF_HINT.test(text) ? 'referencias' : 'pesquisa', topic };
}

export const FIRST_RESULT_EXAMPLES = [
  { label: '🔎 Pesquisar um tema (com fonte)', prompt: 'Pesquisa sem chaves: Ponte Vasco da Gama' },
  { label: '🖼️ Referências de imagens CC', prompt: 'Referências sem chaves: farol ao pôr do sol' },
  { label: '🌋 Pesquisar ciência', prompt: 'Pesquisa sem chaves: como se forma um vulcão' },
] as const;

async function fetchJson(url: string, ms = 12000): Promise<unknown> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally { clearTimeout(t); }
}

interface WikiHit { title?: string; snippet?: string; pageid?: number }

export async function firstResultReply(intent: FirstResultIntent): Promise<string> {
  if (intent.kind === 'referencias') {
    const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(intent.topic)}&license_type=all&filter_dead=false&page_size=4`;
    let rows: Array<{ title?: string; creator?: string; license?: string; foreign_landing_url?: string }> = [];
    try {
      const data = await fetchJson(url) as { results?: typeof rows };
      rows = (data.results || []).slice(0, 4);
    } catch { rows = []; }
    if (!rows.length) {
      // Openverse anónimo pode limitar pedidos: reserva Wikimedia Commons,
      // também sem chave, só ficheiros com licença livre indicada na página.
      try {
        const wiki = await fetchJson(`https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(intent.topic)}%20filetype:bitmap&srnamespace=6&srlimit=4&format=json&origin=*`) as { query?: { search?: WikiHit[] } };
        const hits = wiki.query?.search || [];
        if (hits.length) {
          const lines = hits.map((h, i) => `${i + 1}. **${(h.title || '').replace(/^File:/, '').slice(0, 90)}**\n   https://commons.wikimedia.org/?curid=${h.pageid}`);
          return `🖼️ **Referências reais** para “${intent.topic}” (Wikimedia Commons, sem chave):\n\n${lines.join('\n')}\n\nConfirma a licença na página de cada imagem antes de usar. Não são imagens geradas por IA.`;
        }
      } catch { /* cai na mensagem honesta */ }
      return `Não consegui referências licenciadas para “${intent.topic}” agora (serviço ocupado ou sem resultados). Não inventei resultados — tenta outra palavra daqui a pouco.`;
    }
    const lines = rows.map((r, i) => `${i + 1}. **${(r.title || 'Sem título').slice(0, 90)}** — ${r.creator || 'autor desconhecido'}, licença ${(r.license || '?').toUpperCase()}${r.foreign_landing_url ? `\n   ${r.foreign_landing_url}` : ''}`);
    return `🖼️ **Referências reais licenciadas** para “${intent.topic}” (Openverse, sem chave):\n\n${lines.join('\n')}\n\nSão referências de outras pessoas com licença — não são imagens geradas por IA. Para gerar as tuas, cola uma chave grátis em ⚙️ Definições.`;
  }
  const search = await fetchJson(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(intent.topic)}&srlimit=3&format=json&origin=*`) as { query?: { search?: WikiHit[] } };
  const hits = search.query?.search || [];
  if (!hits.length) return `Não encontrei “${intent.topic}” na Wikipedia em português. Não vou inventar uma resposta — tenta outro tema ou cola uma chave grátis em ⚙️ Definições para conversar com IA.`;
  const top = hits[0];
  let extract = '';
  try {
    const page = await fetchJson(`https://pt.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&pageids=${top.pageid}&format=json&origin=*`) as { query?: { pages?: Record<string, { extract?: string }> } };
    extract = Object.values(page.query?.pages || {})[0]?.extract?.trim().slice(0, 900) || '';
  } catch { /* fica o snippet */ }
  const snippet = (top.snippet || '').replace(/<[^>]+>/g, '');
  const others = hits.slice(1).map((h) => `• ${h.title} — https://pt.wikipedia.org/?curid=${h.pageid}`).join('\n');
  return `🔎 **${top.title}** (Wikipedia PT, sem chave)\n\n${extract || snippet}\n\nFonte: https://pt.wikipedia.org/?curid=${top.pageid}${others ? `\n\nRelacionado:\n${others}` : ''}\n\nIsto é pesquisa real com fonte, não uma resposta inventada. Para conversar e criar com IA, cola uma chave grátis em ⚙️ Definições — 1 minuto.`;
}

export function validateFirstResultV460(): boolean {
  return parseFirstResultRequest('Pesquisa sem chaves: Ponte Vasco da Gama')?.kind === 'pesquisa'
    && parseFirstResultRequest('Referências sem chaves: farol')?.kind === 'referencias'
    && parseFirstResultRequest('olá, tudo bem?') === null
    && FIRST_RESULT_EXAMPLES.length === 3;
}
