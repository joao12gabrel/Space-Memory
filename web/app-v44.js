/* Space Memory v44 — abas de projeto (pedido do Joao):
   - Barra de abas no topo da Conversa: Geral + projetos + ➕ Novo.
   - Cada projeto tem as SUAS mensagens (histórico isolado).
   - Memória, regras, lições e pesquisa são PARTILHADAS entre projetos:
     o que ela aprende numa aba alimenta todas as outras.
   - Novo / renomear / apagar projeto; pesquisa internet com fontes (🔎)
     guarda lição global. Online a sério: Wikipedia + DuckDuckGo. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var load = function (k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
  var save = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var CHATS = 'sm_project_chats_v44';

  document.querySelectorAll('#statusBtn .small').forEach(function (el) {
    if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
  });

  var css = document.createElement('style');
  css.textContent = [
    '#smProjBar{display:flex;gap:8px;align-items:center;overflow-x:auto;padding:4px 2px 10px;scrollbar-width:none;-webkit-overflow-scrolling:touch}',
    '#smProjBar::-webkit-scrollbar{display:none}',
    '.smProjTab{flex:0 0 auto;min-height:44px;border-radius:999px;border:1px solid var(--line);background:#161616;color:#fff;padding:10px 16px;font:inherit;font-weight:750;cursor:pointer;max-width:46vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.smProjTab.active{border-color:var(--lime);color:#000;background:var(--lime)}',
    '.smProjTab.new{color:var(--lime);border-style:dashed}',
    '.smProjTool{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:#161616;color:#fff;font-size:16px;cursor:pointer}',
    '#smProjNote{font-size:12px;color:var(--muted);margin:0 2px 10px;line-height:1.45}'
  ].join('\n');
  document.head.appendChild(css);

  function projects() { var v = load('sm_projects_v25', []); return Array.isArray(v) ? v : []; }
  function saveProjects(l) { save('sm_projects_v25', l.slice(0, 30)); }
  function active() { try { return localStorage.getItem('sm_active_project') || ''; } catch (e) { return ''; } }
  function chats() { var v = load(CHATS, {}); return (v && typeof v === 'object') ? v : {}; }

  function renderMessages(hist) {
    var box = $('messages'); if (!box) return;
    box.innerHTML = '';
    (hist || []).forEach(function (m) {
      var d = document.createElement('div');
      d.className = 'msg ' + (m.role === 'user' ? 'user' : 'assistant');
      d.textContent = m.content || '';
      box.appendChild(d);
    });
    box.scrollTop = box.scrollHeight;
    window.scrollTo(0, document.body.scrollHeight);
  }

  function switchTo(name) {
    var cur = active();
    if (cur === name) return;
    var map = chats();
    map[cur] = load('sm_chat_v6', []);           /* guarda a aba atual */
    save(CHATS, map);
    try {
      if (name) localStorage.setItem('sm_active_project', name);
      else localStorage.removeItem('sm_active_project');
    } catch (e) {}
    var hist = map[name] || [];
    save('sm_chat_v6', hist);                    /* histórico só deste projeto */
    renderMessages(hist);
    renderBar();
    var st = $('status');
    if (st) st.textContent = name ? ('📁 Projeto “' + name + '” · memória partilhada ligada') : '💬 Conversa geral · memória partilhada ligada';
  }

  var bar = document.createElement('div');
  bar.id = 'smProjBar';
  bar.setAttribute('role', 'tablist');
  bar.setAttribute('aria-label', 'Projetos');
  var note = document.createElement('p');
  note.id = 'smProjNote';
  note.textContent = 'Cada projeto tem as suas mensagens. A memória, as regras e o que ela aprende são partilhados entre todos.';
  var chatSec = $('chat');
  if (chatSec) { chatSec.insertBefore(note, chatSec.firstChild); chatSec.insertBefore(bar, chatSec.firstChild); }

  function tab(label, name, cls) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'smProjTab' + (cls ? ' ' + cls : '') + (active() === name && cls !== 'new' ? ' active' : '');
    b.textContent = label;
    b.setAttribute('role', 'tab');
    b.onclick = function () { switchTo(name); };
    return b;
  }
  function tool(label, title, fn) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'smProjTool'; b.textContent = label; b.title = title;
    b.setAttribute('aria-label', title); b.onclick = fn;
    return b;
  }

  function renderBar() {
    bar.innerHTML = '';
    bar.appendChild(tab('💬 Geral', ''));
    projects().forEach(function (p) { bar.appendChild(tab('📁 ' + p.name, p.name)); });
    var add = tab('➕ Novo projeto', '__new__', 'new');
    add.onclick = function () {
      var name = prompt('Nome do novo projeto (ex.: Projeto A):');
      if (!name || !name.trim()) return;
      name = name.trim().slice(0, 60);
      var list = projects();
      if (!list.some(function (x) { return x.name === name; })) {
        list.unshift({ name: name, at: new Date().toISOString() });
        saveProjects(list);
      }
      switchTo(name);
    };
    bar.appendChild(add);
    if (active()) {
      bar.appendChild(tool('✏️', 'Renomear projeto', function () {
        var old = active();
        var name = prompt('Novo nome do projeto:', old);
        if (!name || !name.trim() || name.trim() === old) return;
        name = name.trim().slice(0, 60);
        saveProjects(projects().map(function (p) { return p.name === old ? { name: name, at: p.at } : p; }));
        var map = chats(); map[name] = map[old] || load('sm_chat_v6', []); delete map[old]; save(CHATS, map);
        try { localStorage.setItem('sm_active_project', name); } catch (e) {}
        renderBar();
      }));
      bar.appendChild(tool('🗑️', 'Apagar projeto', function () {
        var old = active();
        if (!confirm('Apagar o projeto “' + old + '” e as mensagens dele? A memória partilhada fica.')) return;
        saveProjects(projects().filter(function (p) { return p.name !== old; }));
        var map = chats(); delete map[old]; save(CHATS, map);
        try { localStorage.removeItem('sm_active_project'); } catch (e) {}
        save('sm_chat_v6', map[''] || []);
        renderMessages(map[''] || []);
        renderBar();
      }));
    }
    bar.appendChild(tool('🔎', 'Pesquisar na internet', research));
  }

  /* pesquisa online com fontes -> lição partilhada por todos os projetos */
  async function research() {
    var q = prompt('Pesquisar na internet o quê?');
    if (!q || !q.trim()) return;
    q = q.trim();
    var box = $('messages');
    var u = document.createElement('div'); u.className = 'msg user'; u.textContent = '🔎 Pesquisa: ' + q; box.appendChild(u);
    var a = document.createElement('div'); a.className = 'msg assistant'; a.textContent = 'A pesquisar na internet…'; box.appendChild(a);
    window.scrollTo(0, document.body.scrollHeight);
    try {
      if (typeof window.__smSearchWeb !== 'function') throw new Error('pesquisa indisponível');
      var r = await window.__smSearchWeb(q);
      a.textContent = r.text;
      var hist = load('sm_chat_v6', []);
      hist.push({ role: 'user', content: '🔎 Pesquisa: ' + q }, { role: 'assistant', content: r.text });
      save('sm_chat_v6', hist.slice(-30));
      var map = chats(); map[active()] = hist.slice(-30); save(CHATS, map);
    } catch (e) {
      a.textContent = 'Não consegui pesquisar agora (sem internet ou fonte indisponível). Tenta outra vez daqui a pouco — não vou inventar factos.';
    }
    window.scrollTo(0, document.body.scrollHeight);
  }

  /* Nova conversa / Limpar: só limpa a aba atual */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && (t.id === 'sm-new-chat' || /Limpar conversa/.test(t.textContent || ''))) {
      setTimeout(function () {
        var map = chats(); map[active()] = []; save(CHATS, map);
      }, 60);
    }
    /* sincronizar barra quando o menu ☰ mexe nos projetos */
    if (t && t.closest && t.closest('#smDrawer')) setTimeout(renderBar, 80);
  }, true);

  /* ao abrir: mostrar o histórico do projeto ativo */
  var startHist = chats()[active()];
  if (Array.isArray(startHist)) { save('sm_chat_v6', startHist); renderMessages(startHist); }
  renderBar();

  /* ensino v44 */
  try {
    if (localStorage.getItem('sm_curriculum_v44') !== '1') {
      var lesson = 'Projetos em abas: cada projeto (Projeto A, B…) tem mensagens próprias e isoladas, mas memória, regras, lições e pesquisa internet com fontes são partilhadas — o que aprendo num projeto uso em todos. Estou online: pesquiso factos reais com fontes e guardo lições, nunca invento.';
      ['sm_learnings', 'sm_harness_lessons'].forEach(function (k) {
        var arr = load(k, []);
        if (!arr.some(function (l) { return String(l.text || l) === lesson; })) {
          arr.unshift({ text: lesson, source: 'currículo v44', at: new Date().toISOString() });
          save(k, arr.slice(0, 90));
        }
      });
      localStorage.setItem('sm_curriculum_v44', '1');
    }
  } catch (e) {}
})();
