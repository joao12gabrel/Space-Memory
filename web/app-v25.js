/* Space Memory v25 — menu hambúrguer ☰ (pedido do Joao, mobile-first):
   - ☰ no topo abre gaveta: Nova conversa, Novo projeto + projetos guardados
     no aparelho, Conectores, Definições, Limpar conversa.
   - "Nova conversa" sai do fluxo do chat e vive no menu.
   - "O que sabes de mim?" passa para o cartão de boas-vindas, 6.º botão.
   - Projetos são locais (este aparelho): criar, listar, ativar, apagar.
     Não fingimos sincronização nem conectores novos: Conectores abre as
     Definições na zona de modelos/ligações que já existe. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  document.querySelectorAll('#statusBtn .small').forEach(function (el) {
    if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
  });

  var style = document.createElement('style');
  style.textContent = [
    '#smMenuBtn{position:fixed;top:calc(10px + env(safe-area-inset-top));left:12px;z-index:65;width:48px;height:48px;border-radius:50%;border:1px solid var(--line);background:rgba(20,20,20,.92);color:var(--lime);font-size:22px;line-height:1;cursor:pointer}',
    '#smMenuOverlay{position:fixed;inset:0;z-index:66;background:rgba(0,0,0,.62);display:none}',
    '#smMenuOverlay.open{display:block}',
    '#smDrawer{position:fixed;top:0;left:0;bottom:0;z-index:67;width:min(86vw,340px);background:#101010;border-right:1px solid var(--line);padding:calc(16px + env(safe-area-inset-top)) 14px calc(16px + env(safe-area-inset-bottom));transform:translateX(-105%);transition:transform .22s ease;overflow-y:auto;box-shadow:24px 0 48px rgba(0,0,0,.5)}',
    '#smDrawer.open{transform:translateX(0)}',
    '#smDrawer h2{margin:2px 4px 4px;font-size:19px}',
    '#smDrawer .smDrawerSub{margin:0 4px 14px;font-size:12px;color:var(--muted);line-height:1.45}',
    '.smMenuItem{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;text-align:left;background:#161616;color:#fff;border:1px solid var(--line);border-radius:16px;padding:12px 14px;margin:0 0 8px;font:inherit;font-weight:750;cursor:pointer}',
    '.smMenuItem:active{background:#101a05;border-color:var(--lime2)}',
    '#smDrawer .smMenuHead{margin:16px 4px 8px;font-size:12px;font-weight:850;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}',
    '.smProject{display:flex;align-items:center;gap:8px;margin:0 0 8px}',
    '.smProject .smMenuItem{margin:0;flex:1;min-width:0}',
    '.smProject .smMenuItem span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.smProject.active .smMenuItem{border-color:var(--lime);color:var(--lime)}',
    '.smProjectDel{flex:0 0 auto;width:48px;height:48px;border-radius:14px;border:1px solid var(--line);background:#161616;color:#ffb3a7;font-size:17px;cursor:pointer}',
    '#smDrawerClose{position:absolute;top:calc(10px + env(safe-area-inset-top));right:12px;width:48px;height:48px;border-radius:50%;border:1px solid var(--line);background:#161616;color:#fff;font-size:18px;cursor:pointer}',
    '.hero .chips .chip{min-height:48px}',
    '@media(max-width:380px){#smDrawer{width:min(88vw,320px)}}'
  ].join('\n');
  document.head.appendChild(style);

  /* ---------- gaveta ---------- */
  var overlay = document.createElement('div');
  overlay.id = 'smMenuOverlay';
  var drawer = document.createElement('aside');
  drawer.id = 'smDrawer';
  drawer.setAttribute('aria-label', 'Menu');
  drawer.innerHTML =
    '<button type="button" id="smDrawerClose" aria-label="Fechar menu">✕</button>' +
    '<h2>☰ Menu</h2>' +
    '<p class="smDrawerSub">Conversas, projetos e ligações — sem encher o chat.</p>' +
    '<div id="smMenuMain"></div>' +
    '<div class="smMenuHead">Projetos</div>' +
    '<div id="smProjectList"></div>' +
    '<div class="smMenuHead">App</div>' +
    '<div id="smMenuApp"></div>';
  document.body.appendChild(overlay);
  document.body.appendChild(drawer);

  var menuBtn = document.createElement('button');
  menuBtn.type = 'button';
  menuBtn.id = 'smMenuBtn';
  menuBtn.textContent = '☰';
  menuBtn.setAttribute('aria-label', 'Abrir menu');
  menuBtn.setAttribute('aria-expanded', 'false');
  document.body.appendChild(menuBtn);

  function openMenu() {
    renderProjects();
    overlay.classList.add('open');
    drawer.classList.add('open');
    menuBtn.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    overlay.classList.remove('open');
    drawer.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  menuBtn.onclick = openMenu;
  overlay.onclick = closeMenu;
  $('smDrawerClose').onclick = closeMenu;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  function menuItem(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'smMenuItem';
    b.textContent = label;
    b.onclick = onClick;
    return b;
  }

  /* ---------- mover botões do fluxo do chat ---------- */
  var main = $('smMenuMain');
  var newChat = $('sm-new-chat');
  if (newChat) {
    var oldRow = newChat.parentNode;
    newChat.className = 'smMenuItem';
    newChat.textContent = '🆕 Nova conversa';
    var origNewChat = newChat.onclick;
    newChat.onclick = function (ev) { closeMenu(); if (origNewChat) origNewChat.call(newChat, ev); };
    main.appendChild(newChat);
    if (oldRow && oldRow !== main && !oldRow.querySelector('#sm-what-know')) oldRow.remove();
  } else {
    main.appendChild(menuItem('🆕 Nova conversa', function () {
      closeMenu();
      try { localStorage.removeItem('sm_chat_v6'); } catch (e) {}
      var msgs = $('messages'); if (msgs) msgs.innerHTML = '';
    }));
  }

  var whatKnow = $('sm-what-know');
  var heroChips = document.querySelector('.hero .chips');
  if (whatKnow && heroChips) {
    var row = whatKnow.parentNode;
    whatKnow.className = 'chip';
    whatKnow.textContent = '🧠 O que sabes de mim?';
    heroChips.appendChild(whatKnow); /* 6.º botão do cartão */
    if (row && row !== heroChips && !row.children.length) row.remove();
  }

  /* ---------- projetos locais ---------- */
  function loadProjects() {
    try {
      var v = JSON.parse(localStorage.getItem('sm_projects_v25') || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function saveProjects(list) {
    try { localStorage.setItem('sm_projects_v25', JSON.stringify(list.slice(0, 30))); } catch (e) {}
  }
  function activeProject() {
    try { return localStorage.getItem('sm_active_project') || ''; } catch (e) { return ''; }
  }
  function renderProjects() {
    var box = $('smProjectList');
    if (!box) return;
    box.innerHTML = '';
    var list = loadProjects();
    var active = activeProject();
    if (!list.length) {
      var p = document.createElement('p');
      p.className = 'smDrawerSub';
      p.textContent = 'Ainda sem projetos. Cria o primeiro 👇';
      box.appendChild(p);
    }
    list.forEach(function (proj) {
      var wrap = document.createElement('div');
      wrap.className = 'smProject' + (proj.name === active ? ' active' : '');
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'smMenuItem';
      var span = document.createElement('span');
      span.textContent = (proj.name === active ? '● ' : '📁 ') + proj.name;
      b.appendChild(span);
      b.onclick = function () {
        try { localStorage.setItem('sm_active_project', proj.name); } catch (e) {}
        renderProjects();
      };
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'smProjectDel';
      del.textContent = '🗑️';
      del.setAttribute('aria-label', 'Apagar projeto ' + proj.name);
      del.onclick = function () {
        if (!confirm('Apagar o projeto “' + proj.name + '”? As memórias ficam.')) return;
        saveProjects(loadProjects().filter(function (x) { return x.name !== proj.name; }));
        if (activeProject() === proj.name) {
          try { localStorage.removeItem('sm_active_project'); } catch (e) {}
        }
        renderProjects();
      };
      wrap.appendChild(b);
      wrap.appendChild(del);
      box.appendChild(wrap);
    });
    box.appendChild(menuItem('➕ Novo projeto', function () {
      var name = prompt('Nome do novo projeto:');
      if (!name || !name.trim()) return;
      name = name.trim().slice(0, 60);
      var list2 = loadProjects();
      if (!list2.some(function (x) { return x.name === name; })) {
        list2.unshift({ name: name, at: new Date().toISOString() });
        saveProjects(list2);
      }
      try { localStorage.setItem('sm_active_project', name); } catch (e) {}
      renderProjects();
    }));
  }
  renderProjects();

  /* ---------- app: conectores / definições / limpar ---------- */
  var app = $('smMenuApp');
  function openSettings(scrollToConnectors) {
    closeMenu();
    var gear = $('gearBtn');
    if (gear) gear.click();
    if (scrollToConnectors) {
      setTimeout(function () {
        var cards = document.querySelectorAll('#settingsSheet .card, #settingsSheet h3');
        for (var i = 0; i < cards.length; i++) {
          if (/modelos|ligaç|conectores|chaves/i.test(cards[i].textContent || '')) {
            cards[i].scrollIntoView({ behavior: 'smooth', block: 'start' });
            break;
          }
        }
      }, 180);
    }
  }
  app.appendChild(menuItem('🔌 Conectores', function () { openSettings(true); }));
  app.appendChild(menuItem('⚙️ Definições', function () { openSettings(false); }));
  app.appendChild(menuItem('🧹 Limpar conversa', function () {
    if (!confirm('Limpar as mensagens desta conversa? As memórias ficam guardadas.')) return;
    closeMenu();
    try { localStorage.removeItem('sm_chat_v6'); } catch (e) {}
    var msgs = $('messages'); if (msgs) msgs.innerHTML = '';
  }));

  /* ensino v25: lição de organização, sem duplicar */
  try {
    if (localStorage.getItem('sm_curriculum_v25') !== '1') {
      var lesson = 'Organização: menu ☰ guarda nova conversa, projetos locais e conectores; o chat fica limpo, com poucos botões e muito espaço para conversar no telemóvel.';
      var loadArr = function (k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
      var learn = loadArr('sm_learnings');
      var harness = loadArr('sm_harness_lessons');
      if (!learn.some(function (l) { return String(l.text || l) === lesson; })) {
        learn.push({ text: lesson, at: new Date().toISOString(), source: 'currículo v25' });
      }
      if (!harness.some(function (l) { return String(l.text || l) === lesson; })) {
        harness.unshift({ text: lesson, source: 'currículo v25', at: new Date().toISOString() });
      }
      localStorage.setItem('sm_learnings', JSON.stringify(learn.slice(-60)));
      localStorage.setItem('sm_harness_lessons', JSON.stringify(harness.slice(0, 90)));
      localStorage.setItem('sm_curriculum_v25', '1');
    }
  } catch (e) { /* ensino nunca pode partir a app */ }
})();
