import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Brain,
  ChevronDown,
  ChevronRight,
  Check,
  FolderKanban,
  MessageSquare,
  MessageSquarePlus,
  Pencil,
  Pin,
  Plug,
  Search,
  Plus,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import { Project } from '../types/spaceMemory';
import { isDefaultProject, PROJECT_ICON_CHOICES } from '../services/projectAuto'; // projetos-so-quando-existem-icone-v210
import { deleteSavedGame, loadSavedGames, remixSavedGame, SAVED_GAMES_EVENT, type SavedGame } from '../services/savedGames'; // v245 projetos de jogos sincronizados
import { conversationDisplayTitle, groupConversations, splitSavedGames, MENU_SECTION_DEFAULTS, type MenuSection } from '../services/menuDrawer'; // v336 menu lateral profissional
import { menuSearchSummary } from '../services/mobileUx'; // ux-telemovel-ecra-pequeno-v349

interface MenuDrawerProps {
  open: boolean;
  projects: Project[];
  activeProject: Project;
  activeConversationId: string;
  memoryFactsCount?: number;
  lessonsCount?: number;
  onClose: () => void;
  onNewConversation: (customTitle?: string) => void;
  onSelectConversation: (convId: string) => void;
  onRenameConversation: (convId: string, title: string) => void;
  onDeleteConversation: (convId: string) => void;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string) => void;
  onRenameProject: (id: string, name: string) => void;
  onUpdateProjectIcon?: (id: string, icon: string) => void;
  onDeleteProject: (id: string) => void;
  onOpenSettingsSection: (section: 'connections' | 'rules' | 'memory' | 'all') => void;
  onDeleteCurrentConversation: () => void;
  onSelectProjectConversation?: (projectId: string, convId: string) => void;
  onOpenSavedGame?: (game: SavedGame) => void; // v245
}

export const MenuDrawer: React.FC<MenuDrawerProps> = ({
  open,
  projects,
  activeProject,
  activeConversationId,
  memoryFactsCount = 0,
  lessonsCount = 0,
  onClose,
  onNewConversation,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onSelectProject,
  onCreateProject,
  onRenameProject,
  onUpdateProjectIcon,
  onDeleteProject,
  onOpenSettingsSection,
  onDeleteCurrentConversation,
  onSelectProjectConversation,
  onOpenSavedGame,
}) => {
  const [renamingProjId, setRenamingProjId] = useState<string | null>(null);
  const [iconProjId, setIconProjId] = useState<string | null>(null);
  const [customIcon, setCustomIcon] = useState('');
  const [renameProjValue, setRenameProjValue] = useState('');

  const [query, setQuery] = useState('');
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('sm_pinned_conversations') || '[]') as unknown;
      if (!Array.isArray(parsed)) return [];
      return Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string' && x.length > 0 && x.length <= 200))).slice(0, 200);
    } catch { return []; }
  });
  const [confirmDelete, setConfirmDelete] = useState<{ kind: 'conversation' | 'project' | 'game' | 'current'; id?: string; label: string } | null>(null); // v270 confirmacao visivel ao centro
  const validPinnedIds = pinnedIds.filter((id) => projects.some((pr) => (pr.conversations || []).some((c) => c.id === id)));
  const togglePin = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try { localStorage.setItem('sm_pinned_conversations', JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const [savedGames, setSavedGames] = useState<SavedGame[]>(() => loadSavedGames());
  const [creatingProj, setCreatingProj] = useState(false); const [projName, setProjName] = useState(''); // v270 criar projeto no menu
  useEffect(() => { if (!open) return; const sync = () => setSavedGames(loadSavedGames()); sync(); window.addEventListener(SAVED_GAMES_EVENT, sync); return () => window.removeEventListener(SAVED_GAMES_EVENT, sync); }, [open]); // v245 mesma fonte do Estudio
  // v336 secções recolhíveis (estado guardado) + backups fechados
  const [openSections, setOpenSections] = useState<Record<MenuSection, boolean>>(() => {
    try { return { ...MENU_SECTION_DEFAULTS, ...(JSON.parse(localStorage.getItem('sm_menu_sections_v336') || '{}') as Partial<Record<MenuSection, boolean>>) }; }
    catch { return { ...MENU_SECTION_DEFAULTS }; }
  });
  const [backupsOpen, setBackupsOpen] = useState(false);
  const toggleSection = (section: MenuSection) => setOpenSections((prev) => {
    const next = { ...prev, [section]: !prev[section] };
    try { localStorage.setItem('sm_menu_sections_v336', JSON.stringify(next)); } catch {}
    return next;
  });
  const [creatingConv, setCreatingConv] = useState(false);
  const [convName, setConvName] = useState('');
  const [renamingConvId, setRenamingConvId] = useState<string | null>(null);
  const [renameConvValue, setRenameConvValue] = useState('');

  if (!open) return null;

  const q = query.trim().toLowerCase();
  const conversations = [...(activeProject.conversations || [])]
    .filter((c) => !q || conversationDisplayTitle(c).toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)))
    .sort((a, b) => {
      const pa = validPinnedIds.includes(a.id) ? 0 : 1;
      const pb = validPinnedIds.includes(b.id) ? 0 : 1;
      return pa - pb || (b.updatedAt || 0) - (a.updatedAt || 0);
    });
  // projetos-so-quando-existem-icone-v210: "Geral" nunca aparece como projeto;
  // a secção só nasce quando há um projeto criado/aceite.
  const visibleProjects = projects.filter((pr) => !isDefaultProject(pr) && (!q || pr.name.toLowerCase().includes(q)));
  const conversationGroups = groupConversations(conversations, validPinnedIds);
  const sectionOpen = (section: MenuSection) => !!q || openSections[section]; // pesquisa filtra tudo: secções abertas
  const filteredGames = savedGames.filter((g) => !q || g.name.toLowerCase().includes(q) || (g.folder || '').toLowerCase().includes(q));
  const { main: mainGames, backups: backupGames } = splitSavedGames(filteredGames);
  const globalResults = q
    ? projects.flatMap((pr) => (pr.conversations || [])
        .filter((c) => conversationDisplayTitle(c).toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)))
        .map((c) => ({ project: pr, conv: c })))
        .slice(0, 30)
    : [];

  const handleRenameProjSubmit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const clean = renameProjValue.trim();
    if (!clean) return;
    onRenameProject(id, clean);
    setRenamingProjId(null);
    setRenameProjValue('');
  };

  const handleCreateConv = (e: React.FormEvent) => {
    e.preventDefault();
    onNewConversation(convName.trim() || undefined);
    setConvName('');
    setCreatingConv(false);
    onClose();
  };

  const handleRenameConvSubmit = (e: React.FormEvent, convId: string) => {
    e.preventDefault();
    const clean = renameConvValue.trim();
    if (!clean) return;
    onRenameConversation(convId, clean);
    setRenamingConvId(null);
    setRenameConvValue('');
  };

  // v336 cabeçalho de secção recolhível: alvo 48dp, contagem, chevron
  const SectionHeader = ({ section, label, count, action }: { section: MenuSection; label: React.ReactNode; count?: number; action?: React.ReactNode }) => (
    <div className="flex items-center gap-1 px-1">
      <button type="button" onClick={() => toggleSection(section)} aria-expanded={sectionOpen(section)}
        className="flex-1 min-w-0 min-h-[48px] flex items-center gap-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
        <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${sectionOpen(section) ? '' : '-rotate-90'}`} aria-hidden="true" />
        <span className="truncate">{label}</span>
        {typeof count === 'number' && <span className="px-1.5 py-0.5 rounded-full bg-white/6 text-[10px] font-mono text-zinc-400 shrink-0">{count}</span>}
      </button>
      {action}
    </div>
  );
  const renderGame = (g: SavedGame) => (
    <div key={g.id} className="flex items-center gap-1.5 rounded-xl bg-[#0e1512] border border-white/8 px-2 py-1.5">
      <button type="button" className="flex-1 min-w-0 min-h-[48px] text-left" onClick={()=>{onOpenSavedGame?.(g);onClose();}}>
        <span title={g.name} className="block text-xs font-bold text-zinc-100 line-clamp-2 break-words leading-snug">🎮 {g.name}{(g.version||1)>1?` · v${g.version}`:''}</span>
        <span className="block text-[11px] text-zinc-500 truncate">📁 {g.folder}{g.remixOf?` · 🔁 remix de ${g.remixOf}`:''}</span>
      </button>
      <button type="button" aria-label={`Remix do jogo ${g.name}`} title="Remix: nova versão reutilizando tudo"
        className="min-h-[48px] min-w-[48px] px-2 rounded-lg bg-violet-400/20 text-violet-200 text-xs font-black"
        onClick={()=>{const r=remixSavedGame(savedGames,g.id);if(r){setSavedGames(r.list);onOpenSavedGame?.(r.game);onClose();}}}>🔁</button>
      <button type="button" aria-label={`Apagar jogo ${g.name}`} title="Apagar jogo (Estúdio + menu + chat)"
        onPointerDown={(e)=>e.stopPropagation()} className="relative z-20 pointer-events-auto min-h-[48px] min-w-[48px] px-2 rounded-lg font-black bg-red-400/12 text-red-200"
        onClick={()=>setConfirmDelete({kind:'game',id:g.id,label:`o jogo “${g.name}” dos Projetos de jogos, do Estúdio, do menu e do chat`})}>✕</button>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="relative z-10 w-[86vw] max-w-[340px] h-full bg-[#090d0b] border-r border-white/10 flex flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl [&_button]:focus-visible:outline-none [&_button]:focus-visible:ring-2 [&_button]:focus-visible:ring-emerald-400/70">
        <div className="flex items-center justify-between pb-3 border-b border-white/8">
          <div className="min-w-0"><p className="font-display text-base font-semibold text-zinc-100 leading-tight">Menu</p>{!isDefaultProject(activeProject) && <p className="text-[11px] text-zinc-500 truncate mt-0.5">{activeProject.icon || '📁'} {activeProject.name}</p>}</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="min-h-[48px] min-w-[48px] rounded-xl bg-white/6 hover:bg-white/10 text-zinc-200 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label="Menu principal" className="flex-1 min-h-0 overflow-y-auto overscroll-contain py-4 pb-6 space-y-6 pr-0.5">
          <div className="space-y-2">
            <label className="flex items-center gap-2 min-h-[48px] px-3 rounded-xl bg-black/50 border border-white/10 focus-within:border-emerald-400/60">
              <Search className="w-4 h-4 text-zinc-500 shrink-0" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Pesquisar conversas e projetos…" aria-label="Pesquisar conversas e projetos" className="flex-1 min-w-0 bg-transparent text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-none" />
              {query && <button type="button" onClick={() => setQuery('')} aria-label="Limpar pesquisa" className="min-h-[48px] px-3 rounded-lg bg-white/8 text-zinc-100 text-xs font-bold shrink-0">Limpar</button>}
            </label>
            <p role="status" className="px-1 text-[11px] leading-snug text-zinc-500">{menuSearchSummary(query, globalResults.length)}</p>
            <button type="button" onClick={() => { onOpenSettingsSection('memory'); onClose(); }} className="w-full min-h-[48px] px-3 rounded-xl bg-emerald-500/8 border border-emerald-500/20 text-left flex items-center gap-2.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" aria-hidden="true" />
              <span className="text-xs text-zinc-300 truncate">Memória {memoryFactsCount} factos · {lessonsCount} lições · treino automático ativo</span>
            </button>
          </div>
          {q && (
            <section aria-label="Resultados em todos os projetos" className="space-y-1.5">
              <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Em todos os projetos ({globalResults.length})</p>
              {globalResults.length === 0 && <p className="px-1 text-xs text-zinc-500">Sem resultados nos títulos/mensagens.</p>}
              {globalResults.map(({ project, conv }) => (
                <button key={`${project.id}:${conv.id}`} type="button" className="w-full min-h-[48px] px-3 rounded-xl bg-[#0e1512] border border-white/8 text-left"
                  onClick={() => {
                    if (onSelectProjectConversation) onSelectProjectConversation(project.id, conv.id);
                    else { onSelectProject(project.id); onSelectConversation(conv.id); }
                    onClose();
                  }}>
                  <span className="block text-xs font-medium text-zinc-100 truncate">{conversationDisplayTitle(conv)}</span>
                  <span className="block text-[11px] text-zinc-500 truncate">{project.name} · {conv.messages.length} mensagens</span>
                </button>
              ))}
            </section>
          )}
          <section aria-label="Memória e regras" className="space-y-2">
            <SectionHeader section="memoria" label="Memória e regras" />
            {sectionOpen('memoria') && (<>
            <button
              type="button"
              onClick={() => {
                onOpenSettingsSection('rules');
                onClose();
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0e1512] border border-white/8 hover:bg-white/6 text-zinc-100 text-sm font-medium flex items-center gap-3"
            >
              <BookOpen className="w-4 h-4 text-sky-400 shrink-0" />
              Instruções e regras
              <ChevronRight className="w-4 h-4 text-zinc-500 ml-auto shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenSettingsSection('memory');
                onClose();
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0e1512] border border-white/8 hover:bg-white/6 text-zinc-100 text-sm font-medium flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-3">
                <Brain className="w-4 h-4 text-emerald-400 shrink-0" />
                Memória da IA
              </span>
              {memoryFactsCount > 0 && (
                <span className="min-w-6 px-1.5 py-0.5 rounded-full bg-emerald-500/12 border border-emerald-500/25 text-[11px] font-mono text-emerald-300 text-center">{memoryFactsCount}</span>
              )}
            </button>
            </>)}
          </section>

          {/* v245 Projetos de jogos: mesma lista do Estudio/chat; apagar aqui apaga la */}
          <section aria-label="Projetos de jogos" className="space-y-2">
            <SectionHeader section="jogos" label="🎮 Projetos de jogos" count={savedGames.length} />
            {sectionOpen('jogos') && (<>
            {savedGames.length === 0 && <p className="px-1 text-xs text-zinc-500">Ainda sem jogos guardados. No chat: “guarda o jogo chamado Aventura”.</p>}
            {q && filteredGames.length === 0 && savedGames.length > 0 && <p className="px-1 text-xs text-zinc-500">Sem jogos para a pesquisa.</p>}
            {mainGames.map(renderGame)}
            {backupGames.length > 0 && (
              <div className="space-y-1.5">
                <button type="button" onClick={() => setBackupsOpen((v) => !v)} aria-expanded={!!q || backupsOpen}
                  className="w-full min-h-[48px] px-3 rounded-xl border border-dashed border-white/12 text-left flex items-center gap-2 text-xs font-semibold text-zinc-400">
                  <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${q || backupsOpen ? '' : '-rotate-90'}`} aria-hidden="true" />
                  📁 Backups
                  <span className="px-1.5 py-0.5 rounded-full bg-white/6 text-[10px] font-mono text-zinc-400">{backupGames.length}</span>
                  <span className="ml-auto text-[11px] font-normal text-zinc-500">{q || backupsOpen ? 'esconder' : 'mostrar'}</span>
                </button>
                {(!!q || backupsOpen) && backupGames.map(renderGame)}
              </div>
            )}
            </>)}
          </section>
          {/* Gestão de Conversas do projeto ativo */}
          <div className="space-y-2">
            <SectionHeader section="conversas" count={conversations.length}
              label={<span className="flex items-center gap-1.5"><MessageSquare className="w-3.5 h-3.5 shrink-0 text-sky-400" aria-hidden="true" />Conversas</span>}
              action={(
                <button type="button" onClick={() => setCreatingConv((v) => !v)}
                  className="min-h-[48px] px-2.5 rounded-lg text-xs font-medium text-sky-300 hover:bg-sky-500/10 flex items-center gap-1 shrink-0">
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Nova conversa
                </button>
              )} />
            {sectionOpen('conversas') && (<>
            {creatingConv && (
              <form onSubmit={handleCreateConv} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={convName}
                  onChange={(e) => setConvName(e.target.value)}
                  placeholder="Nome da conversa…"
                  autoFocus
                  className="flex-1 min-h-[48px] px-3 rounded-xl bg-black/60 border border-white/10 text-base text-zinc-100 focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="min-h-[48px] px-3 rounded-xl bg-sky-400 text-zinc-950 text-xs font-semibold"
                >
                  Criar
                </button>
              </form>
            )}

            {conversations.length === 0 && <p className="px-3 py-3 rounded-xl border border-dashed border-white/10 text-xs text-zinc-500">{q ? 'Sem resultados para a pesquisa.' : 'Sem conversas neste projeto.'}</p>}
            {conversationGroups.map(({ group, items }) => (
              <div key={group} className="space-y-1.5">
                <p className="px-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-600">{group}</p>
                {items.map((conv) => {
                const isActiveConv = conv.id === activeConversationId;
                const isRenaming = renamingConvId === conv.id;
                return (
                  <div
                    key={conv.id}
                    aria-current={isActiveConv ? 'true' : undefined}
                    className={`relative flex items-center rounded-xl border overflow-hidden ${
                      isActiveConv
                        ? 'bg-sky-500/12 border-sky-400/40 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-full before:bg-sky-400'
                        : 'bg-[#0e1512] border-white/8'
                    }`}
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => handleRenameConvSubmit(e, conv.id)}
                        className="flex-1 flex items-center gap-1.5 p-1.5"
                      >
                        <input
                          type="text"
                          value={renameConvValue}
                          onChange={(e) => setRenameConvValue(e.target.value)}
                          autoFocus
                          className="flex-1 min-h-[48px] px-2.5 rounded-lg bg-black/60 border border-white/15 text-base text-zinc-100 focus:outline-none focus:border-sky-400"
                        />
                        <button
                          type="submit"
                          aria-label="Guardar nome da conversa"
                          className="min-h-[48px] min-w-[48px] rounded-lg bg-sky-400 text-zinc-950 flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectConversation(conv.id);
                            onClose();
                          }}
                          className="flex-1 min-h-[48px] py-1.5 px-3 text-left text-xs font-medium text-zinc-100 flex items-center justify-between min-w-0"
                        >
                          <span title={conversationDisplayTitle(conv)} className="min-w-0 flex-1 line-clamp-2 break-words leading-snug">{conversationDisplayTitle(conv)}</span>
                          <span className="min-w-6 px-1.5 py-0.5 rounded-full bg-white/6 text-[10px] font-mono text-zinc-400 ml-2 shrink-0 text-center">
                            {conv.messages.length}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => togglePin(conv.id)}
                          aria-label={validPinnedIds.includes(conv.id) ? `Desafixar conversa ${conversationDisplayTitle(conv)}` : `Fixar conversa ${conversationDisplayTitle(conv)}`}
                          aria-pressed={validPinnedIds.includes(conv.id)}
                          className={`min-h-[48px] min-w-[48px] ml-1 rounded-lg bg-white/5 flex items-center justify-center ${validPinnedIds.includes(conv.id) ? 'text-emerald-400' : 'text-zinc-400 hover:text-emerald-300'}`}
                        >
                          <Pin className="w-5 h-5" fill={validPinnedIds.includes(conv.id) ? 'currentColor' : 'none'} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingConvId(conv.id);
                            setRenameConvValue(conversationDisplayTitle(conv));
                          }}
                          aria-label={`Renomear conversa ${conversationDisplayTitle(conv)}`}
                          className="min-h-[48px] min-w-[48px] ml-1 rounded-lg bg-white/5 text-zinc-300 hover:text-sky-300 flex items-center justify-center"
                        >
                          <Pencil className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'conversation', id: conv.id, label: `a conversa “${conversationDisplayTitle(conv)}”` })}
                          aria-label={`Eliminar conversa ${conversationDisplayTitle(conv)}`}
                          title="Eliminar conversa"
                          className="min-h-[48px] min-w-[48px] ml-1 mr-1 rounded-lg bg-red-500/10 text-red-300 hover:text-red-200 flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                );
                })}
              </div>
            ))}
            </>)}
          </div>

          {/* v270 Projetos sempre visivel: criar aqui, X apaga tudo do projeto */}
          <div className="space-y-2">
            <SectionHeader section="projetos" count={visibleProjects.length}
              label={<span className="flex items-center gap-1.5"><FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />Projetos</span>}
              action={(
                <button type="button" onClick={()=>setCreatingProj(v=>!v)} className="min-h-[48px] px-2.5 rounded-lg text-xs font-medium text-emerald-300 hover:bg-emerald-500/10 flex items-center gap-1 shrink-0"><Plus className="w-3.5 h-3.5" aria-hidden="true" /> Novo projeto</button>
              )} />
            {sectionOpen('projetos') && (<>
            {creatingProj && (
              <form className="flex items-center gap-1.5" onSubmit={(e)=>{e.preventDefault();const n=projName.trim();if(!n)return;onCreateProject(n);setProjName('');setCreatingProj(false);onClose();}}>
                <input value={projName} onChange={(e)=>setProjName(e.target.value)} placeholder="Nome do projeto…" aria-label="Nome do novo projeto" autoFocus className="flex-1 min-w-0 min-h-[48px] px-3 rounded-xl bg-black/60 border border-white/10 text-base text-zinc-100 focus:outline-none focus:border-emerald-400" />
                <button type="submit" className="min-h-[48px] px-3 rounded-xl bg-emerald-400 text-zinc-950 text-xs font-black">Criar</button>
              </form>
            )}
            {visibleProjects.length===0 && <p className="px-1 text-xs text-zinc-500">{q?'Sem projetos para a pesquisa.':'Ainda sem projetos — toca Novo projeto.'}</p>}


            <div className="space-y-1.5">
              {visibleProjects.map((proj) => {
                const active = proj.id === activeProject.id;
                const isRenaming = renamingProjId === proj.id;
                const totalMsgs = (proj.conversations || []).reduce(
                  (acc, c) => acc + c.messages.length,
                  0
                ) || proj.messages.length;
                return (
                  <React.Fragment key={proj.id}>
                  <div
                    aria-current={active ? 'true' : undefined}
                    className={`relative flex items-center rounded-xl border overflow-hidden ${
                      active
                        ? 'bg-emerald-500/12 border-emerald-500/40 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-full before:bg-emerald-400'
                        : 'bg-[#0e1512] border-white/8'
                    }`}
                  >
                    {isRenaming ? (
                      <form
                        onSubmit={(e) => handleRenameProjSubmit(e, proj.id)}
                        className="flex-1 flex items-center gap-1.5 p-1.5"
                      >
                        <input
                          type="text"
                          value={renameProjValue}
                          onChange={(e) => setRenameProjValue(e.target.value)}
                          autoFocus
                          className="flex-1 min-h-[48px] px-2.5 rounded-lg bg-black/60 border border-white/15 text-base text-zinc-100 focus:outline-none focus:border-emerald-500"
                        />
                        <button
                          type="submit"
                          aria-label="Guardar nome"
                          className="min-h-[48px] min-w-[48px] rounded-lg bg-emerald-500 text-zinc-950 flex items-center justify-center"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(proj.id);
                            onClose();
                          }}
                          className="flex-1 min-h-[48px] py-1.5 px-3 text-left text-sm font-medium text-zinc-100 flex items-center justify-between min-w-0"
                        >
                          <span className="shrink-0 w-8 h-8 mr-2.5 rounded-lg grid place-items-center" style={{ background: `${proj.color || '#10b981'}26`, border: `1px solid ${proj.color || '#10b981'}55` }}>{proj.icon || '📁'}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate">{proj.name}</p>
                            {proj.memorySummary && (
                              <p className="text-[11px] text-zinc-400 truncate font-normal">
                                {proj.memorySummary}
                              </p>
                            )}
                          </div>
                          <span className="min-w-6 px-1.5 py-0.5 rounded-full bg-white/6 text-[10px] font-mono text-zinc-400 ml-2 shrink-0 text-center">
                            {totalMsgs}
                          </span>
                        </button>
                        <button type="button" onClick={() => { setIconProjId(iconProjId === proj.id ? null : proj.id); setCustomIcon(''); }} aria-label={`Mudar ícone do projeto ${proj.name}`} title="Mudar ícone" className="min-h-[48px] min-w-[48px] text-base flex items-center justify-center">{proj.icon || '📁'}</button>
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingProjId(proj.id);
                            setRenameProjValue(proj.name);
                          }}
                          aria-label={`Renomear projeto ${proj.name}`}
                          className="min-h-[48px] min-w-[48px] ml-1 rounded-lg bg-white/5 text-zinc-300 hover:text-sky-300 flex items-center justify-center"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete({ kind: 'project', id: proj.id, label: `o projeto “${proj.name}”, as suas conversas e as imagens desse projeto` })}
                          aria-label={`Eliminar projeto ${proj.name}`}
                          title="Eliminar projeto"
                          className="min-h-[48px] min-w-[48px] ml-1 mr-1 rounded-lg bg-red-500/10 text-red-300 hover:text-red-200 flex items-center justify-center"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                  {iconProjId === proj.id && (
                    <div className="rounded-xl border border-white/10 bg-black/40 p-2 space-y-2" aria-label={`Ícone do projeto ${proj.name}`}>
                      <div className="flex flex-wrap gap-1.5">
                        {PROJECT_ICON_CHOICES.map((ic) => (
                          <button key={ic} type="button" aria-label={`Usar ícone ${ic}`} onClick={() => { onUpdateProjectIcon?.(proj.id, ic); setIconProjId(null); }} className="min-h-[48px] min-w-[48px] rounded-lg bg-white/6 text-lg">{ic}</button>
                        ))}
                      </div>
                      <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); const v = customIcon.trim().slice(0, 8); if (v) { onUpdateProjectIcon?.(proj.id, v); setIconProjId(null); } }}>
                        <input value={customIcon} onChange={(e) => setCustomIcon(e.target.value)} placeholder="O teu ícone… ex.: 🚀" aria-label="Ícone personalizado" className="flex-1 min-w-0 min-h-[48px] px-3 rounded-lg bg-black/60 border border-white/10 text-base text-zinc-100" />
                        <button type="submit" className="min-h-[48px] px-3 rounded-lg bg-emerald-500 text-zinc-950 text-xs font-bold">Usar</button>
                      </form>
                      <p className="text-[11px] text-zinc-500">Ou diz no chat: “muda o ícone do projeto para 🚀”.</p>
                    </div>
                  )}
                  </React.Fragment>
                );
              })}
            </div>
            </>)}
          </div>

          <section aria-label="Sistema" className="space-y-2 pt-4 border-t border-white/8">
            <SectionHeader section="sistema" label="Sistema" />
            {sectionOpen('sistema') && (<>
            <button
              type="button"
              onClick={() => {
                onOpenSettingsSection('connections');
                onClose();
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0e1512] border border-white/8 hover:bg-white/6 text-zinc-100 text-sm font-medium flex items-center gap-3"
            >
              <Plug className="w-4 h-4 text-emerald-400 shrink-0" />
              Conectores
              <ChevronRight className="w-4 h-4 text-zinc-500 ml-auto shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenSettingsSection('all');
                onClose();
              }}
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-[#0e1512] border border-white/8 hover:bg-white/6 text-zinc-100 text-sm font-medium flex items-center gap-3"
            >
              <Settings className="w-4 h-4 text-zinc-300 shrink-0" />
              Definições
              <ChevronRight className="w-4 h-4 text-zinc-500 ml-auto shrink-0" />
            </button>
            </>)}
          </section>
        </nav>

        <div className="shrink-0 pt-4 mt-1 border-t border-red-500/15 space-y-2 bg-[#090d0b]">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-red-300/70">Zona de perigo</p>
          <button
            type="button"
            onClick={() => { const cur = projects.flatMap((pr) => pr.conversations || []).find((c) => c.id === activeConversationId); setConfirmDelete({ kind: 'current', label: cur ? `a conversa “${conversationDisplayTitle(cur)}”` : 'a conversa atual' }); }}
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-transparent border border-red-500/25 hover:bg-red-500/10 text-red-300 text-xs font-semibold flex items-center justify-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Apagar conversa atual
          </button>
        </div>
      </aside>
      {confirmDelete && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/70" role="alertdialog" aria-modal="true" aria-label="Confirmar eliminação" onClick={()=>setConfirmDelete(null)}>
          <div className="w-full max-w-[360px] rounded-2xl border border-red-500/40 bg-[#14100f] p-4 space-y-3 shadow-2xl" onClick={(e)=>e.stopPropagation()}>
            <p className="text-sm font-bold text-red-100">Apagar {confirmDelete.label}?</p>
            <p className="text-xs text-zinc-400">Isto não dá para desfazer.</p>
            <div className="flex gap-2">
              <button type="button" autoFocus className="flex-1 min-h-[48px] rounded-xl bg-red-500 text-white text-sm font-black" onClick={() => {
                if (confirmDelete.kind === 'conversation' && confirmDelete.id) onDeleteConversation(confirmDelete.id);
                if (confirmDelete.kind === 'project' && confirmDelete.id) onDeleteProject(confirmDelete.id);
                if (confirmDelete.kind === 'game' && confirmDelete.id) setSavedGames(deleteSavedGame(loadSavedGames(), confirmDelete.id));
                if (confirmDelete.kind === 'current') { onDeleteCurrentConversation(); onClose(); }
                setConfirmDelete(null);
              }}>Apagar de vez</button>
              <button type="button" className="flex-1 min-h-[48px] rounded-xl bg-white/10 text-zinc-100 text-sm font-bold" onClick={() => setConfirmDelete(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
