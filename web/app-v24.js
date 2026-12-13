/* Space Memory v24 — app no telemóvel (PWA):
   - Instalar no ecrã principal, abre como app (sem barra do browser).
   - Arranque rápido com cache; HTML sempre da rede quando há internet,
     por isso nunca fica preso numa versão antiga.
   - Aviso quando uma versão nova está pronta, com toque para atualizar.
   - Honesto offline: a app abre e mostra o que está guardado no aparelho;
     conversa com modelo, pesquisa e geração precisam de internet.
   - Ensino: duas lições novas (mobile-first e limites offline). */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  /* versão visível */
  document.querySelectorAll('#statusBtn .small').forEach(function (el) {
    if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
  });

  var style = document.createElement('style');
  style.textContent = [
    '#smToast{position:fixed;left:12px;right:12px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:60;background:#101a05;border:1px solid #84cc16;color:#fff;border-radius:16px;padding:12px 14px;display:none;align-items:center;gap:10px;box-shadow:0 12px 32px rgba(0,0,0,.55);font-size:14px;line-height:1.4}',
    '#smToast.show{display:flex}',
    '#smToast button{flex:0 0 auto;min-height:44px;border:0;border-radius:12px;padding:10px 14px;font-weight:800;cursor:pointer;background:#a6f750;color:#0a1400}',
    '#smToast .smToastX{background:transparent;color:#d2d2d2;font-size:18px;padding:10px}',
    '#smInstallCard button{min-height:48px}'
  ].join('\n');
  document.head.appendChild(style);

  var toast = document.createElement('div');
  toast.id = 'smToast';
  toast.setAttribute('role', 'status');
  document.body.appendChild(toast);
  function showToast(text, actionLabel, action) {
    toast.innerHTML = '';
    var span = document.createElement('span');
    span.textContent = text;
    span.style.flex = '1';
    toast.appendChild(span);
    if (actionLabel) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = actionLabel;
      b.onclick = function () { hideToast(); if (action) action(); };
      toast.appendChild(b);
    }
    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'smToastX';
    x.textContent = '✕';
    x.setAttribute('aria-label', 'Fechar aviso');
    x.onclick = hideToast;
    toast.appendChild(x);
    toast.classList.add('show');
  }
  function hideToast() { toast.classList.remove('show'); }

  var isStandalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || '');
  var deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
    refreshInstallCard();
    if (!isStandalone && localStorage.getItem('sm_install_hint_v24') !== '1') {
      localStorage.setItem('sm_install_hint_v24', '1');
      showToast('Podes instalar o Space Memory como app no telemóvel.', 'Instalar', installApp);
    }
  });
  window.addEventListener('appinstalled', function () {
    deferredPrompt = null;
    refreshInstallCard();
    showToast('Space Memory instalado. Abre pelo ícone no ecrã principal. 🎉');
  });

  function installApp() {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    if (deferredPrompt.userChoice) {
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; refreshInstallCard(); });
    }
  }

  function refreshInstallCard() {
    var card = $('smInstallCard');
    if (!card) return;
    var btn = $('smInstallBtn');
    var note = $('smInstallNote');
    if (isStandalone) {
      if (btn) btn.hidden = true;
      if (note) note.textContent = 'Já estás a usar o Space Memory como app instalada. ✅';
    } else if (deferredPrompt) {
      if (btn) { btn.hidden = false; btn.textContent = '📱 Instalar como app'; }
      if (note) note.textContent = 'Fica com ícone no ecrã principal, abre em ecrã inteiro e arranca mais rápido.';
    } else if (isIOS) {
      if (btn) btn.hidden = true;
      if (note) note.textContent = 'No iPhone: toca em Partilhar ⬆️ e depois em “Adicionar ao ecrã principal”.';
    } else {
      if (btn) btn.hidden = true;
      if (note) note.textContent = 'No menu do browser (⋮), escolhe “Instalar app” ou “Adicionar ao ecrã principal”.';
    }
  }

  function addInstallCard() {
    if ($('smInstallCard')) { refreshInstallCard(); return; }
    var sheet = document.querySelector('#settingsSheet .sheet');
    if (!sheet) return;
    var card = document.createElement('div');
    card.id = 'smInstallCard';
    card.className = 'card';
    var h = document.createElement('h3');
    h.textContent = '📱 App no telemóvel';
    var p = document.createElement('p');
    p.className = 'small';
    p.id = 'smInstallNote';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'smInstallBtn';
    btn.className = 'btn';
    btn.hidden = true;
    btn.onclick = installApp;
    card.appendChild(h);
    card.appendChild(p);
    card.appendChild(btn);
    sheet.appendChild(card);
    refreshInstallCard();
  }
  addInstallCard();
  var gear = $('gearBtn');
  if (gear) gear.addEventListener('click', function () { setTimeout(addInstallCard, 50); });

  /* service worker: cache rápida + aviso de versão nova */
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(function (reg) {
      if (reg && reg.update) reg.update().catch(function () {});
    }).catch(function () { /* sem SW a app funciona na mesma */ });
    var refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || refreshing) return;
      refreshing = true;
      showToast('Versão nova do Space Memory pronta.', 'Atualizar', function () { location.reload(); });
    });
  }

  /* ensino v24: lições novas entram no contexto, sem duplicar */
  try {
    if (localStorage.getItem('sm_curriculum_v24') !== '1') {
      var lessons = [
        'Mobile-first: o utilizador usa telemóvel, não computador — respostas e criações pensadas para ecrã pequeno, toque fácil e pouco texto.',
        'App/offline: o Space Memory pode ser instalado como app; offline abre e mostra o guardado no aparelho, mas modelo, pesquisa e geração precisam de internet — dizer isto com honestidade.'
      ];
      var loadArr = function (k) { try { var v = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
      var learn = loadArr('sm_learnings');
      var harness = loadArr('sm_harness_lessons');
      lessons.forEach(function (t) {
        if (!learn.some(function (l) { return String(l.text || l) === t; })) {
          learn.push({ text: t, at: new Date().toISOString(), source: 'currículo v24' });
        }
        if (!harness.some(function (l) { return String(l.text || l) === t; })) {
          harness.unshift({ text: t, source: 'currículo v24', at: new Date().toISOString() });
        }
      });
      localStorage.setItem('sm_learnings', JSON.stringify(learn.slice(-60)));
      localStorage.setItem('sm_harness_lessons', JSON.stringify(harness.slice(0, 90)));
      localStorage.setItem('sm_curriculum_v24', '1');
    }
  } catch (e) { /* ensino nunca pode partir a app */ }
})();
