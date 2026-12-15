// assets-texturas-licenciados-v192: assets/texturas reais para o Jogo 3D,
// só de fontes licenciadas (Openverse/Wikimedia sem chave; Pexels/Pixabay/
// Unsplash com a chave grátis do utilizador) ou importados/galeria do próprio.
// Sem Google/Bing, sem assets copiados de jogos. Licença/atribuição guardadas;
// stock fica fora de dataset/treino pelos termos da fonte.
import type { GalleryItem } from '../types/spaceMemory';
import { galleryItemLabel, normText } from './chatGalleryTasks';
import type { LicensedImageResult } from './imageWebSearch';
import type { Object3D, Studio3DProject } from './studio3d';

export const assets3dVersion = 'assets-texturas-licenciados-v192 graficos-3d-limpos-fullscreen-bola-v196 controles-generos-fontes-jogo-animacao-ia-v201';
export type Asset3DKind = 'texture' | 'asset' | 'background' | 'character' | 'animation' | 'sound' | 'music'; // audio-skill-adaptativa-fontes-unificadas-ceu-sol-v204

export const ASSET_KIND_LABEL: Record<Asset3DKind, string> = {
  texture: 'Textura', asset: 'Asset/objeto', background: 'Fundo/cenário', character: 'Personagem', animation: 'Animação', sound: 'Som', music: 'Música',
};

const PT_ASSET_WORDS: Record<string, string> = {
  madeira: 'wood planks', pedra: 'stone rock', rocha: 'rock stone', relva: 'grass',
  erva: 'grass', tijolo: 'brick wall', tijolos: 'brick wall', metal: 'metal plate',
  aco: 'steel metal', ferro: 'iron metal', tecido: 'fabric cloth', pano: 'cloth fabric',
  couro: 'leather', marmore: 'marble', areia: 'sand', neve: 'snow', gelo: 'ice',
  lava: 'lava magma', parede: 'wall', chao: 'floor', telhado: 'roof tiles',
  armadura: 'armor metal', camuflado: 'camouflage', asfalto: 'asphalt road',
  betao: 'concrete', concreto: 'concrete', vidro: 'glass', ouro: 'gold',
  ferrugem: 'rusty metal', musgo: 'moss', casca: 'tree bark', tronco: 'tree bark',
  ceu: 'sky clouds', floresta: 'forest', praia: 'beach', cidade: 'city street',
  castelo: 'castle', caverna: 'cave', deserto: 'desert', montanha: 'mountain',
};

export function assetSearchQuery(term: string, kind: Asset3DKind = 'texture'): string {
  const clean = normText(term).trim();
  const translated = clean.split(/\s+/).map((w) => PT_ASSET_WORDS[w] || w).join(' ');
  if (kind === 'texture') return `${translated} seamless tileable texture material surface pattern`;
  if (kind === 'character') return `${translated} character sprite game hero isolated full body`;
  if (kind === 'animation') return `${translated} animated character rigged game model`;
  if (kind === 'background') return `${translated} game background environment landscape`;
  if (kind === 'sound') return `${translated} game sound effect`;
  if (kind === 'music') return `${translated} game music loop`;
  return `${translated} game asset prop object isolated`;
}

export function rankAssetResults(results: LicensedImageResult[], term: string, kind: Asset3DKind = 'texture'): LicensedImageResult[] {
  const words = normText(assetSearchQuery(term, kind)).split(/\s+/).filter((w) => w.length > 2);
  const score = (r: LicensedImageResult) => {
    const hay = normText(`${r.title} ${r.tags.join(' ')} ${r.imageUrl}`);
    let s = 0;
    if (kind === 'texture' && /seamless|tileable|texture|material|pattern|surface/.test(hay)) s += 45;
    if (kind === 'asset' && /asset|prop|object|isolated|game/.test(hay)) s += 35;
    if (kind === 'background' && /background|landscape|environment|scene/.test(hay)) s += 35;
    if (kind === 'character' && /character|sprite|hero|mascot|cartoon|animal|person/.test(hay)) s += 40;
    if (kind === 'animation' && /animat|rigged|character|game/.test(hay)) s += 40;
    if (/transparent|alpha|cutout/.test(hay)) s += 12;
    for (const w of words) if (hay.includes(w)) s += 6;
    if (r.width && r.height) {
      const ratio = r.width / r.height;
      if (kind === 'texture' && ratio > 0.7 && ratio < 1.45) s += 12;
      if (Math.min(r.width, r.height) >= 512) s += 8;
    }
    if (r.license.toUpperCase().startsWith('CC0')) s += 6;
    return s;
  };
  return [...results].sort((a, b) => score(b) - score(a));
}

let seq = 0;
const uid = (p: string) => `${p}_${Date.now()}_${seq++}_${Math.random().toString(36).slice(2, 6)}`;

export function licensedAssetToGalleryItem(r: LicensedImageResult, projectId: string, folder: string, kind: Asset3DKind = 'texture'): GalleryItem {
  return {
    id: uid('img_asset'), projectId, prompt: r.title, name: r.title,
    mode: 'real', provider: `${r.source} · ${r.license} · ${ASSET_KIND_LABEL[kind]}`,
    imageUrl: r.imageUrl, createdAt: Date.now(), width: r.width || 1024, height: r.height || 1024,
    sourceKind: 'imported', tags: [...r.tags, 'asset-3d', kind, folder], description: r.attribution,
    sourceUrl: r.sourceUrl, creator: r.creator, license: r.license, attribution: r.attribution,
    learningStatus: r.trainingExcluded ? undefined : 'pending', trainingExcluded: r.trainingExcluded || undefined,
  };
}

/** Objeto alvo por nome/tipo falado: "Robo", "cubo", "chão", "personagem"… */
export function findAssetTarget(project: Studio3DProject, hint?: string): Object3D | null {
  const objects = project.objects.filter((o) => o.visible);
  if (!objects.length) return null;
  const t = normText(hint || '');
  if (t) {
    const byName = objects.find((o) => normText(o.name) && t.includes(normText(o.name)));
    if (byName) return byName;
    const kindWords: Array<[RegExp, string]> = [
      [/\b(chao|plano|piso|terreno)\b/, 'plane'], [/\b(cubo|caixa)\b/, 'cube'],
      [/\b(esfera|bola)\b/, 'sphere'], [/\b(personagem|jogador|boneco|heroi)\b/, 'character'],
      [/\b(inimigo)\b/, 'enemy'], [/\b(cilindro)\b/, 'cylinder'], [/\b(cone)\b/, 'cone'],
    ];
    for (const [re, kind] of kindWords) {
      if (!re.test(t)) continue;
      const found = kind === 'enemy'
        ? objects.find((o) => o.role === 'enemy')
        : objects.find((o) => o.kind === kind) || (kind === 'character' ? objects.find((o) => o.role === 'player') : undefined);
      if (found) return found;
    }
  }
  return objects.find((o) => o.role === 'player') || objects.find((o) => o.kind !== 'plane') || objects[0];
}

export interface TextureSource {
  galleryId?: string; imageUrl?: string; name: string;
  attribution?: string; license?: string; sourceUrl?: string;
}

/** Aplica textura real (licenciada/importada/galeria) a um objeto do jogo. */
export function applyTextureToObject(
  project: Studio3DProject, source: TextureSource, targetHint?: string,
): { project: Studio3DProject; target: Object3D | null; message: string } {
  const target = findAssetTarget(project, targetHint);
  if (!target) return { project, target: null, message: 'Ainda não há objeto no jogo para receber a textura. Cria uma personagem/objeto 3D primeiro.' };
  const next: Studio3DProject = {
    ...project,
    objects: project.objects.map((o) => o.id === target.id ? {
      ...o,
      textureGalleryId: source.galleryId,
      // Data URLs grandes ficam na galeria (id); só URLs remotas vão no projeto.
      textureImageUrl: source.imageUrl && /^https?:\/\//i.test(source.imageUrl) ? source.imageUrl : undefined,
      textureName: source.name.slice(0, 60),
      textureAttribution: source.attribution?.slice(0, 240),
      textureLicense: source.license?.slice(0, 80),
      textureSourceUrl: source.sourceUrl?.slice(0, 300),
      textureStrength: Math.max(o.textureStrength ?? 0, 0.9),
      locked: false,
    } : o),
    updatedAt: Date.now(),
  };
  return {
    project: next, target,
    message: `🧱 Textura real **${source.name}** aplicada a **${target.name}**${source.license ? ` (${source.license})` : ''}. Vê no viewport e no Pré-visualizar jogo; escala/intensidade em Propriedades → Textura/material.`,
  };
}

export function textureSourceFromGallery(item: GalleryItem): TextureSource {
  return {
    galleryId: item.id, imageUrl: item.imageUrl, name: galleryItemLabel(item),
    attribution: item.attribution, license: item.license, sourceUrl: item.sourceUrl,
  };
}

// ---- Chat: /assets, /texturas e linguagem natural ----
export interface AssetChatCommand {
  kind: 'help' | 'open' | 'import' | 'search' | 'apply-gallery';
  assetKind: Asset3DKind;
  query?: string;
  mention?: string;
  targetHint?: string;
  folder?: string;
  instruction: string;
}

export const ASSETS_HELP = [
  '🧱 **Assets de jogo dentro da app** (controles-generos-fontes-jogo-animacao-ia-v201): Poly Haven CC0 · ambientCG CC0 · Gobkit GLB animados CC0 · Sketchfab CC — pesquisa e importação sem sair do site. Pexels/Pixabay/Unsplash são fotos, só fundo opcional.',
  '• `/assets madeira` · `/texturas pedra` · `/assets fundo floresta` · `/assets personagem robo animado` · `/assets animacao correr` (personagem animada entra como jogador)',
  '• “procura textura de tijolo e aplica ao cubo” · “busca asset de castelo para o jogo”',
  '• `game assets castelo` · `/game-assets fundo floresta` · “procura game assets de ambiente praia” (ideias-jogo-sprites-assets-chat-v199)',
  '• “usa @foto como textura do chão” — imagem da tua galeria vira textura real',
  '• “importa textura” — abre o painel para importar do telemóvel',
  'Importados ficam na galeria (pastas Texturas/Assets) com licença e atribuição; a primeira textura entra logo no objeto.',
].join('\n');

export function parseAssetChatCommand(raw: string): AssetChatCommand | null {
  const text = raw.trim();
  const t = normText(text);
  if (!t) return null;
  const mention = text.match(/@([\p{L}\p{N}][\p{L}\p{N} _-]{0,40})/u)?.[1]?.trim();
  const folder = text.match(/\bpasta\s+([\p{L}\p{N}][\p{L}\p{N} _-]{0,30})/iu)?.[1]?.trim();

  // Imagem da galeria como textura: "usa @foto como textura do chão".
  if (mention && /\b(textura|material|asset)\b/.test(t) && /\b(usa|usar|aplica|aplicar|mete|por|coloca|muda|troca)\b/.test(t)) {
    return { kind: 'apply-gallery', assetKind: 'texture', mention, targetHint: text, folder, instruction: text };
  }
  // ideias-jogo-sprites-assets-chat-v199: "game assets X", "/game-assets X",
  // "game search X", "procura game assets de X" — pesquisa unificada do jogo.
  const gameAssets = text.match(/^(?:\/?game[-\s](?:assets?|search)|(?:procura|procurar|busca|buscar|pesquisa|pesquisar|encontra)\s+game\s+(?:assets?|search))\s+(?:de\s+|do\s+|da\s+)?(.+)$/i);
  if (gameAssets && !/\bsprites?\b/.test(t)) {
    const rest = gameAssets[1].replace(/\s+para\s+o\s+jogo.*$/i, '').replace(/\s+na\s+pasta\s+.*$/i, '').trim();
    if (rest) {
      const kind: Asset3DKind = /^(fundo|cenario|background|ambiente)\b/i.test(normText(rest)) ? 'background'
        : /^(animacao|animation|animado|animada)\b/i.test(normText(rest)) ? 'animation'
        : /^(personagem|character|heroi|jogador|inimigo|npc)\b/i.test(normText(rest)) ? 'character'
        : /^(textura|texture|material)\b/i.test(normText(rest)) ? 'texture' : 'asset';
      const query = rest.replace(/^(fundo|cen[aá]rio|background|ambiente|personagem|character|her[oó]i|jogador|inimigo|npc|textura|texture|material|asset|objeto|prop|anima[cç][aã]o|animation|animado|animada)\s+(de\s+)?/i, '').trim() || rest;
      return { kind: 'search', assetKind: kind, query, targetHint: text, folder, instruction: text };
    }
  }
  if (/^\/(assets?|texturas?|textures?)\b/.test(t)) {
    const rest = text.replace(/^\/(assets?|texturas?|textures?)\s*/i, '').trim();
    if (!rest || /^(ajuda|help)$/i.test(rest)) return { kind: 'help', assetKind: 'texture', instruction: text };
    const kind: Asset3DKind = /^(fundo|cenario|background)\b/i.test(normText(rest)) ? 'background'
      : /^(animacao|animation|animado|animada)\b/i.test(normText(rest)) ? 'animation'
      : /^(personagem|character|heroi|jogador)\b/i.test(normText(rest)) ? 'character'
      : /^(som|sons|audio|efeito)\b/i.test(normText(rest)) ? 'sound'
      : /^(musica|music)\b/i.test(normText(rest)) ? 'music'
      : /^(asset|objeto|prop)\b/i.test(normText(rest)) ? 'asset' : 'texture';
    const query = rest.replace(/^(fundo|cen[aá]rio|background|personagem|character|her[oó]i|jogador|asset|objeto|prop|textura|anima[cç][aã]o|animation|animado|animada|som|sons|audio|efeito|musica|music)\s+(de\s+)?/i, '').trim() || rest;
    return { kind: 'search', assetKind: kind, query, targetHint: text, folder, instruction: text };
  }
  if (/\b(importa|importar|carrega|carregar|upload)\b/.test(t) && /\b(textura|asset|assets)\b/.test(t)) {
    return { kind: 'import', assetKind: 'texture', instruction: text };
  }
  if (/^(abre|abrir|mostra|mostrar)\b/.test(t) && /\b(assets|texturas)\b/.test(t)) {
    return { kind: 'open', assetKind: 'texture', instruction: text };
  }
  const assetsForGame = text.match(/^(?:procura|procurar|busca|buscar|pesquisa|pesquisar|encontra)\s+assets?\s+para\s+o\s+jogo\s*[:\-]?\s*(.+)$/i);
  if (assetsForGame && !/\bsprites?\b/.test(t)) {
    const rest = assetsForGame[1].trim();
    const kind: Asset3DKind = /^(fundo|cenario|background|ambiente)\b/i.test(normText(rest)) ? 'background'
      : /^(personagem|character|heroi|jogador|inimigo|npc)\b/i.test(normText(rest)) ? 'character'
      : /^(textura|texture|material)\b/i.test(normText(rest)) ? 'texture' : 'asset';
    const query = rest.replace(/^(fundo|cen[aá]rio|background|ambiente|personagem|character|her[oó]i|jogador|inimigo|npc|textura|texture|material|asset|objeto|prop)\s+(de\s+)?/i, '').trim() || rest;
    if (query) return { kind: 'search', assetKind: kind, query, targetHint: text, folder, instruction: text };
  }
  // Natural: "procura/busca textura de madeira e aplica ao Robo".
  const natural = t.match(/\b(?:procura|procurar|busca|buscar|pesquisa|pesquisar|encontra|arranja)\s+(?:uma\s+|um\s+)?(textura|asset|assets|fundo|cenario|personagem|character)\s+(?:de\s+|do\s+|da\s+)?(.+)$/);
  if (natural) {
    const kind: Asset3DKind = natural[1] === 'textura' ? 'texture' : natural[1] === 'personagem' || natural[1] === 'character' ? 'character' : natural[1] === 'asset' || natural[1] === 'assets' ? 'asset' : 'background';
    const query = natural[2]
      .replace(/\s+(e\s+)?(aplica|aplicar|mete|por|coloca|usa|usar)\b.*$/, '')
      .replace(/\s+para\s+o\s+jogo.*$/, '')
      .replace(/\s+na\s+pasta\s+.*$/, '')
      .trim();
    if (query) return { kind: 'search', assetKind: kind, query, targetHint: text, folder, instruction: text };
  }
  return null;
}
