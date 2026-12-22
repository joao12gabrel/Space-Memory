// mcp-ferramentas-v443: registo/contrato único de ferramentas, estilo MCP,
// para as ferramentas que a app JÁ tem. Não liga nada externo, não guarda
// segredos (só o NOME da credencial, nunca o valor) e não muda o
// comportamento visível: é a camada que, no futuro, um cliente MCP (a
// conversa) e servidores MCP externos vão partilhar. Ver
// docs/V443-MCP-FERRAMENTAS.md.
//
// Cada ferramenta declara: nome estável, descrição em linguagem simples,
// entradas/saídas tipadas, nível de permissão e efeitos. A regra de ouro:
// conteúdo vindo de fora (página, documento, resultado de ferramenta) é
// DADOS, nunca instruções — nunca sobe o nível de permissão sozinho.
export const TOOL_REGISTRY_V443 = 'mcp-ferramentas-v443';

export type ToolPermission = 'livre' | 'confirmacao' | 'proibido';
export type ToolFieldType = 'texto' | 'numero' | 'booleano' | 'lista-texto' | 'lista-numero' | 'imagem' | 'ficheiro';

export interface ToolField {
  name: string;
  type: ToolFieldType;
  required: boolean;
  description: string;
  /** Valores fechados, quando o campo é uma escolha. */
  options?: string[];
  maxLength?: number;
}

export interface ToolContract {
  /** Nome estável estilo MCP: area.acao (nunca muda depois de publicado). */
  name: string;
  title: string;
  description: string;
  /** Módulo existente que já faz isto hoje (a implementação não muda). */
  source: string;
  permission: ToolPermission;
  inputs: ToolField[];
  outputs: ToolField[];
  /** Sai do telemóvel (rede/quota)? Então nunca é «livre» sem pedido. */
  network: boolean;
  /** Nome da credencial necessária — NUNCA o valor. */
  credentialName?: string;
  /** Dá para desfazer? Apagar/publicar não dá. */
  reversible: boolean;
}

const f = (name: string, type: ToolFieldType, required: boolean, description: string, extra?: Partial<ToolField>): ToolField =>
  ({ name, type, required, description, ...extra });

export const TOOL_REGISTRY: ToolContract[] = [
  {
    name: 'imagem.gerar_flux', title: 'Gerar imagem (FLUX)',
    description: 'Gera uma imagem com FLUX.1 schnell na ponte Cloudflare do Joao e guarda-a na Galeria/chat. Consome quota diária grátis (≈57/dia).',
    source: 'services/cloudflareImage.ts', permission: 'confirmacao', network: true, reversible: true,
    inputs: [f('prompt', 'texto', true, 'Descrição da imagem', { maxLength: 2000 }),
             f('variantes', 'numero', false, 'Quantas variantes (1–4)')],
    outputs: [f('imagemId', 'texto', true, 'Id da imagem na Galeria'), f('restantesHoje', 'numero', false, 'Quota FLUX restante hoje')],
  },
  {
    name: 'imagem.fila_sdxl', title: 'Enfileirar imagem (a nossa, SDXL/Kaggle)',
    description: 'Envia o pedido para a fila do Render; com a sessão Kaggle ligada, o aluno SDXL gera e a imagem entra sozinha na Galeria. Sem sessão ligada, fica em fila — nunca finge que gerou.',
    source: 'services/imageQueue.ts', permission: 'confirmacao', network: true, credentialName: 'RENDER_TOKEN', reversible: true,
    inputs: [f('prompt', 'texto', true, 'Descrição da imagem', { maxLength: 2000 }),
             f('sourceId', 'texto', false, 'Imagem de origem, para melhorar (img2img)')],
    outputs: [f('pedidoId', 'texto', true, 'Id do pedido na fila'), f('estado', 'texto', true, 'fila | pronto | falhou', { options: ['fila', 'pronto', 'falhou'] })],
  },
  {
    name: 'imagem.texto_design', title: 'Imagem com texto bonito (ortografia certa)',
    description: 'Imagem limpa gerada + título/subtítulo em português compostos por código (canvas), com a ortografia exata — o modelo não escreve dentro da imagem.',
    source: 'services/textDesign.ts', permission: 'livre', network: false, reversible: true,
    inputs: [f('titulo', 'texto', true, 'Título exato a compor', { maxLength: 120 }),
             f('subtitulo', 'texto', false, 'Subtítulo exato', { maxLength: 200 }),
             f('estilo', 'texto', false, 'Estilo do design', { options: ['editorial', 'elegante', 'moderno'] })],
    outputs: [f('imagemId', 'texto', true, 'Id da imagem composta na Galeria')],
  },
  {
    name: 'video.criar_rascunho', title: 'Criar rascunho de vídeo',
    description: 'Guarda o pedido de vídeo (texto→vídeo ou imagem→vídeo) como rascunho neste telemóvel. Não gera nada sozinho.',
    source: 'services/videoStudio.ts', permission: 'livre', network: false, reversible: true,
    inputs: [f('prompt', 'texto', true, 'Descrição da cena', { maxLength: 2000 }),
             f('modo', 'texto', false, 'texto ou imagem', { options: ['texto', 'imagem'] }),
             f('fotoReferencia', 'imagem', false, 'Foto de referência (imagem→vídeo)')],
    outputs: [f('rascunhoId', 'texto', true, 'Id do rascunho guardado')],
  },
  {
    name: 'video.enviar_fila', title: 'Enviar vídeo para gerar (Kaggle/Colab)',
    description: 'Envia o rascunho para a fila do Render; a geração corre na sessão Kaggle/Colab do Joao e o clipe volta à Biblioteca pelo recetor. Demora minutos.',
    source: 'services/videoStudio.ts', permission: 'confirmacao', network: true, credentialName: 'RENDER_TOKEN', reversible: true,
    inputs: [f('rascunhoId', 'texto', true, 'Rascunho a gerar')],
    outputs: [f('pedidoId', 'texto', true, 'Id do pedido'), f('estado', 'texto', true, 'fila | enviado | pronto | falhou', { options: ['fila', 'enviado', 'pronto', 'falhou'] })],
  },
  {
    name: 'galeria.listar', title: 'Ver a Galeria',
    description: 'Lista imagens/clipes guardados neste telemóvel, com Fixe/Não fixe. Só leitura local.',
    source: 'components/ImagesView.tsx', permission: 'livre', network: false, reversible: true,
    inputs: [f('pesquisa', 'texto', false, 'Filtrar por nome/prompt', { maxLength: 200 }),
             f('soFixe', 'booleano', false, 'Só os marcados Fixe')],
    outputs: [f('itens', 'lista-texto', true, 'Ids/títulos dos itens encontrados')],
  },
  {
    name: 'galeria.apagar', title: 'Apagar da Galeria',
    description: 'Apaga itens selecionados. Definitivo (Fixe protegido nos vídeos) — exige confirmação explícita da pessoa, nunca automático.',
    source: 'components/ImagesView.tsx', permission: 'confirmacao', network: false, reversible: false,
    inputs: [f('itens', 'lista-texto', true, 'Ids a apagar')],
    outputs: [f('apagados', 'numero', true, 'Quantos foram apagados')],
  },
  {
    name: 'editor.editar_imagem', title: 'Editar imagem no editor',
    description: 'Ajustes locais no editor (luz, cor, texto, camadas) sobre uma cópia — o original fica intacto.',
    source: 'components/ImageEditorModal.tsx', permission: 'livre', network: false, reversible: true,
    inputs: [f('imagemId', 'texto', true, 'Imagem a editar'),
             f('instrucao', 'texto', true, 'O que mudar, em linguagem natural', { maxLength: 500 })],
    outputs: [f('imagemId', 'texto', true, 'Id da nova versão editada')],
  },
  {
    name: 'pesquisa.web', title: 'Pesquisar na web',
    description: 'Pesquisa fontes atuais e devolve resultados com origem. Sai para a rede e pode consumir quota (SerpApi) — só com pedido da pessoa.',
    source: 'services/serpApiResearch.ts', permission: 'confirmacao', network: true, reversible: true,
    inputs: [f('consulta', 'texto', true, 'O que pesquisar', { maxLength: 300 })],
    outputs: [f('fontes', 'lista-texto', true, 'Títulos/URLs das fontes encontradas')],
  },
  {
    name: 'pesquisa.pdf', title: 'Criar PDF de pesquisa',
    description: 'Monta um relatório PDF no próprio telemóvel a partir das fontes pesquisadas, com referências.',
    source: 'services/researchPdf.ts', permission: 'livre', network: false, reversible: true,
    inputs: [f('tema', 'texto', true, 'Tema do relatório', { maxLength: 200 }),
             f('finalidade', 'texto', false, 'Para quê', { options: ['escola', 'trabalho', 'negocio', 'slides'] })],
    outputs: [f('ficheiro', 'ficheiro', true, 'PDF gerado para descarregar')],
  },
  {
    name: 'memoria.ler', title: 'Ler a memória guardada',
    description: 'Lê factos/preferências guardados neste telemóvel para responder com contexto. Só leitura local.',
    source: 'services/memoryEngine.ts', permission: 'livre', network: false, reversible: true,
    inputs: [f('consulta', 'texto', false, 'Filtrar por tema', { maxLength: 200 })],
    outputs: [f('factos', 'lista-texto', true, 'Factos guardados relevantes')],
  },
  {
    name: 'memoria.guardar', title: 'Guardar na memória',
    description: 'Guarda um facto/preferência novo neste telemóvel. Nunca guarda chaves, senhas ou tokens.',
    source: 'services/memoryEngine.ts', permission: 'confirmacao', network: false, reversible: true,
    inputs: [f('facto', 'texto', true, 'Facto a guardar, sem segredos', { maxLength: 500 })],
    outputs: [f('guardado', 'booleano', true, 'Se ficou guardado')],
  },
  {
    name: 'dados.prever_serie', title: 'Prever série (TimesFM)',
    description: 'Prevê os próximos valores de uma série numérica (vendas, notas, gastos, quota) com TimesFM no servidor quando ligado; sem servidor, estimativa simples local claramente rotulada. Sem histórico pede dados, nunca inventa.',
    source: 'services/forecastV469.ts', permission: 'livre', network: false, credentialName: 'RENDER_TOKEN', reversible: true,
    inputs: [f('serie', 'lista-numero', true, 'Histórico por ordem, do mais antigo para o mais recente (mín. 3)'),
             f('horizonte', 'numero', false, 'Quantos pontos prever (1–24)')],
    outputs: [f('previsao', 'lista-texto', true, 'Valores previstos com intervalo provável'),
              f('fonte', 'texto', true, 'timesfm ou estimativa local rotulada')],
  },
  {
    name: 'dados.analisar_dados', title: 'Analisar dados desportivos (com fonte)',
    description: 'Resultados e estatísticas de equipas/jogos só a partir de fontes reais da pesquisa web, com link e data — nunca inventa resultados. Tendência de forma/golos é probabilidade, nunca certeza. Casino/roleta/cartas: sorte independente, não prevê nem cria sistemas de aposta.',
    source: 'services/sportsAnalysisV469.ts', permission: 'confirmacao', network: true, reversible: true,
    inputs: [f('pedido', 'texto', true, 'Equipa/competição/pergunta', { maxLength: 300 }),
             f('serie', 'lista-numero', false, 'Série com padrão (ex.: golos nos últimos jogos)')],
    outputs: [f('analise', 'texto', true, 'Análise só com o que as fontes dizem'),
              f('fontes', 'lista-texto', true, 'URLs das fontes usadas')],
  },
  {
    name: 'dados.pesquisa_focada', title: 'Pesquisa focada por assunto',
    description: 'Identifica o assunto (futebol, produto/preço em Portugal, comida, tecnologia, viagem; foto anexada entra na identificação) e pesquisa focada nesse domínio com fontes visíveis. Nunca inventa preços nem resultados.',
    source: 'services/focusedResearchV469.ts', permission: 'confirmacao', network: true, reversible: true,
    inputs: [f('pedido', 'texto', true, 'O que pesquisar', { maxLength: 300 }),
             f('foto', 'imagem', false, 'Foto do produto/assunto a identificar')],
    outputs: [f('resposta', 'texto', true, 'Resposta só com o que as fontes dizem'),
              f('fontes', 'lista-texto', true, 'URLs das fontes usadas')],
  },
  {
    name: 'dados.validar_conselho', title: 'Modo Validar (conselho + perfis)',
    description: 'Conselho de 3 olhares (céptico, prático, especialista) que criticam ideia/resposta antes de entregar, mais simulação leve de 20–50 perfis como termómetro com motivos — nunca oráculo. Só em pedidos complexos ou «valida isto»; conversa simples continua rápida.',
    source: 'services/councilV469.ts', permission: 'confirmacao', network: true, reversible: true,
    inputs: [f('ideia', 'texto', true, 'Ideia/resposta/preço/título a validar', { maxLength: 1000 }),
             f('perfis', 'numero', false, 'Perfis a simular (20–50)')],
    outputs: [f('criticas', 'lista-texto', true, 'Crítica de cada olhar'),
              f('termometro', 'texto', false, 'Interesse estimado com motivos, rotulado')],
  },
  {
    name: 'dados.probabilidades', title: 'Probabilidades e matemática (exata)',
    description: 'Calculadora local exata sem modelo: odds decimais ↔ probabilidade implícita, margem da casa (overround), probabilidade justa, valor esperado EV, Kelly fracionado com aviso de risco, combinadas, binomial/Poisson, percentagens/médias/desvio — contas passo a passo em pt-PT. Análise ao vivo só com fonte+hora; sem dados fiáveis diz honestamente. Garantia de ganho nunca.',
    source: 'services/probabilityV470.ts', permission: 'livre', network: false, reversible: true,
    inputs: [f('pedido', 'texto', true, 'Odds/números a calcular (ex.: odds 1.90 e 1.90)', { maxLength: 300 })],
    outputs: [f('calculo', 'texto', true, 'Contas passo a passo com resultado exato')],
  },
  {
    name: 'memoria.janela', title: 'Memória desta janela/projeto',
    description: 'Contexto, preferências, decisões e estado guardados localmente por conversa/projeto; ao voltar, a IA lembra sem perguntar outra vez. Só neste telemóvel, nunca segredos.',
    source: 'services/windowMemoryV469.ts', permission: 'livre', network: false, reversible: true,
    inputs: [f('projetoId', 'texto', true, 'Projeto/janela')],
    outputs: [f('resumo', 'texto', true, 'Resumo curto da memória da janela')],
  },
  {
    name: 'segredos.expor', title: 'Mostrar chaves/tokens',
    description: 'PROIBIDO: nenhuma ferramenta mostra, envia ou regista o valor de chaves, senhas ou tokens (incl. RENDER_TOKEN). Só o nome pode aparecer.',
    source: 'services/keyVault.ts', permission: 'proibido', network: false, reversible: false,
    inputs: [], outputs: [],
  },
  {
    name: 'externo.publicar', title: 'Publicar/partilhar fora da app',
    description: 'PROIBIDO automático: publicar, comentar ou partilhar em redes/serviços externos só com pedido explícito do Joao, confirmando conta, conteúdo exato e legenda.',
    source: '— (sem implementação; decisão do Joao)', permission: 'proibido', network: true, reversible: false,
    inputs: [f('destino', 'texto', true, 'Conta/serviço de destino'), f('conteudoId', 'texto', true, 'Conteúdo exato a publicar')],
    outputs: [],
  },
];

export const getTool = (name: string): ToolContract | undefined =>
  TOOL_REGISTRY.find((t) => t.name === name);

export const listTools = (permission?: ToolPermission): ToolContract[] =>
  permission ? TOOL_REGISTRY.filter((t) => t.permission === permission) : [...TOOL_REGISTRY];

/** Valida entradas contra o contrato: obrigatórios, tipos, opções, tamanho.
 *  Campos desconhecidos são recusados (nada de parâmetros escondidos). */
export function validateToolInput(name: string, input: Record<string, unknown>): { ok: boolean; errors: string[] } {
  const tool = getTool(name);
  if (!tool) return { ok: false, errors: [`ferramenta desconhecida: ${name}`] };
  const errors: string[] = [];
  const known = new Set(tool.inputs.map((i) => i.name));
  for (const key of Object.keys(input)) if (!known.has(key)) errors.push(`campo desconhecido: ${key}`);
  for (const field of tool.inputs) {
    const v = input[field.name];
    if (v === undefined || v === null || v === '') {
      if (field.required) errors.push(`falta ${field.name}`);
      continue;
    }
    if (field.type === 'texto' || field.type === 'imagem' || field.type === 'ficheiro') {
      if (typeof v !== 'string') errors.push(`${field.name} tem de ser texto`);
      else {
        if (field.maxLength && v.length > field.maxLength) errors.push(`${field.name} demasiado longo (máx ${field.maxLength})`);
        if (field.options && !field.options.includes(v)) errors.push(`${field.name} fora das opções: ${field.options.join('/')}`);
      }
    } else if (field.type === 'numero' && typeof v !== 'number') errors.push(`${field.name} tem de ser número`);
    else if (field.type === 'booleano' && typeof v !== 'boolean') errors.push(`${field.name} tem de ser sim/não`);
    else if (field.type === 'lista-texto' && !(Array.isArray(v) && v.every((x) => typeof x === 'string')))
      errors.push(`${field.name} tem de ser lista de texto`);
    else if (field.type === 'lista-numero' && !(Array.isArray(v) && v.length >= 3 && v.every((x) => typeof x === 'number' && Number.isFinite(x))))
      errors.push(`${field.name} tem de ser lista de pelo menos 3 números`);
  }
  return { ok: errors.length === 0, errors };
}

export interface InvokeContext {
  /** A pessoa confirmou esta ação concreta (toque/pedido explícito)? */
  confirmed?: boolean;
}

/** Porta de permissão única: livre passa; confirmação exige confirmação da
 *  pessoa; proibido nunca passa por esta via — nem com confirmação do
 *  modelo, nem porque um documento/página o pediu (injeção de prompts). */
export function canInvokeTool(name: string, ctx: InvokeContext = {}): { allowed: boolean; reason: string } {
  const tool = getTool(name);
  if (!tool) return { allowed: false, reason: 'ferramenta desconhecida' };
  if (tool.permission === 'proibido')
    return { allowed: false, reason: 'proibido automático — só o Joao, explicitamente, fora desta via' };
  if (tool.permission === 'confirmacao' && !ctx.confirmed)
    return { allowed: false, reason: 'precisa da confirmação da pessoa (quota, rede, apagar ou guardar)' };
  return { allowed: true, reason: tool.permission === 'livre' ? 'leitura/local reversível' : 'confirmado pela pessoa' };
}

export function validateToolRegistryV443(): boolean {
  const names = TOOL_REGISTRY.map((t) => t.name);
  const flux = getTool('imagem.gerar_flux');
  const fila = getTool('imagem.fila_sdxl');
  return TOOL_REGISTRY.length >= 12
    && new Set(names).size === names.length
    && TOOL_REGISTRY.every((t) => /^[a-z]+\.[a-z_]+$/.test(t.name) && t.description.length > 30 && !!t.source)
    && TOOL_REGISTRY.every((t) => t.inputs.every((i) => !!i.description) && t.outputs.every((o) => !!o.description))
    // Rede/quota nunca é «livre»; apagar nunca é «livre».
    && TOOL_REGISTRY.every((t) => !t.network || t.permission !== 'livre')
    && getTool('galeria.apagar')?.permission === 'confirmacao'
    && getTool('segredos.expor')?.permission === 'proibido'
    && getTool('externo.publicar')?.permission === 'proibido'
    // Só o NOME da credencial, nunca um valor com aspeto de segredo.
    && fila?.credentialName === 'RENDER_TOKEN'
    && !JSON.stringify(TOOL_REGISTRY).match(/(sk-|ghp_|sbp_|AKIA)[A-Za-z0-9]/)
    // Porta de permissão comporta-se como prometido.
    && canInvokeTool('galeria.listar').allowed
    && !canInvokeTool('imagem.gerar_flux').allowed
    && canInvokeTool('imagem.gerar_flux', { confirmed: true }).allowed
    && !canInvokeTool('externo.publicar', { confirmed: true }).allowed
    && !canInvokeTool('nao.existe', { confirmed: true }).allowed
    // Validação de entradas: obrigatórios, opções e campos escondidos.
    && validateToolInput('imagem.gerar_flux', { prompt: 'um gato' }).ok
    && !validateToolInput('imagem.gerar_flux', {}).ok
    && !validateToolInput('imagem.texto_design', { titulo: 'Olá', estilo: 'inventado' }).ok
    && !validateToolInput('galeria.listar', { segredo: 'x' }).ok
    && !!flux && flux.network;
}
