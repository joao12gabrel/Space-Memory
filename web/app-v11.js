/* Space Memory v11: auditoria UX — definições em folha (engrenagem),
   checklist de chaves, teste de ligação, favoritos/variações, polimento. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  /* Fiabilidade: se há chave Groq e nenhum provedor escolhido, Groq primeiro */
  const cfg = load('sm_providers', {});
  if (cfg.groqKey && !cfg.provider) { cfg.provider = 'groq'; save('sm_providers', cfg); }

  const css = document.createElement('style');
  css.textContent = [
    '#gearBtn{position:fixed;top:calc(10px + env(safe-area-inset-top));right:12px;z-index:9;width:46px;height:46px;border-radius:50%;border:1px solid var(--line);background:rgba(20,20,20,.92);color:var(--lime);font-size:21px;cursor:pointer}',
    '#settingsSheet{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.72);display:none;overflow:auto;padding:14px}',
    '#settingsSheet.open{display:block}',
    '#settingsSheet .sheet{max-width:640px;margin:24px auto 90px;background:#101010;border:1px solid var(--line);border-radius:22px;padding:16px}',
    '.keyRow{display:flex;align-items:center;gap:8px;margin:6px 0;font-size:14px}',
    '.keyDot{width:10px;height:10px;border-radius:50%;background:#555;flex:none}.keyDot.on{background:var(--lime)}',
    '.testBtn{margin-left:auto;padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:#1a1a1a;color:var(--text);cursor:pointer;min-height:40px}',
    '#checklist{background:rgba(166,247,80,.1);border:1px solid rgba(166,247,80,.4);border-radius:16px;padding:12px;margin-bottom:12px;line-height:1.55}',
    '.suggest{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}',
    '.suggest button{padding:11px 14px;border-radius:999px;border:1px solid var(--line);background:#161616;color:var(--text);cursor:pointer;min-height:44px}',
    '.msgCopy{margin-left:8px;background:none;border:0;color:var(--muted);cursor:pointer;font-size:15px;padding:6px}',
    '.favBtn{position:absolute;top:6px;right:6px;z-index:2;background:rgba(0,0,0,.55);border:0;border-radius:50%;width:38px;height:38px;font-size:17px;cursor:pointer}',
    '.libCard{position:relative}',
    '.steps{display:flex;gap:8px;margin:10px 0}.steps span{flex:1;text-align:center;background:#161616;border:1px solid var(--line);border-radius:14px;padding:10px 4px;font-size:13px;line-height:1.4}',
    'button,.chip,input,select,textarea{min-height:44px}'
  ].join('');
  document.head.appendChild(css);

  /* ---------- Engrenagem + folha de definições ---------- */
  const gear = document.createElement('button');
  gear.id = 'gearBtn'; gear.type = 'button'; gear.textContent = '⚙️';
  gear.setAttribute('aria-label', 'Definições');
  document.body.appendChild(gear);

  const sheet = document.createElement('div');
  sheet.id = 'settingsSheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'Definições');
  sheet.innerHTML = '<div class="sheet"><div style="display:flex;align-items:center"><h2 style="margin:4px 0">⚙️ Definições</h2>' +
    '<button class="testBtn" id="sheetClose" type="button">✕ Fechar</button></div><div id="sheetBody"></div></div>';
  document.body.appendChild(sheet);
  const body = sheet.querySelector('#sheetBody');

  function keyStatus() {
    const c = load('sm_providers', {});
    return [
      ['Groq', !!c.groqKey, 'https://api.groq.com/openai/v1/models', c.groqKey],
      ['NVIDIA NIM', !!c.nvidiaKey, 'https://integrate.api.nvidia.com/v1/models', c.nvidiaKey],
      ['OpenRouter', !!c.openrouterKey, 'https://openrouter.ai/api/v1/auth/key', c.openrouterKey],
      ['Nossa API', !!c.apiUrl, c.apiUrl ? c.apiUrl.replace(/\/$/, '') + '/health' : '', '']
    ];
  }
  function renderSheet() {
    const dismissed = load('sm_checklist_dismissed', false);
    const c = load('sm_providers', {});
    const missing = [];
    if (!c.nvidiaKey) missing.push('colar a chave <b>NVIDIA</b> (build.nvidia.com → Get API Key)');
    if (!c.openrouterKey) missing.push('colar a chave <b>OpenRouter</b> (openrouter.ai → Keys)');
    let html = '';
    if (!dismissed && missing.length) {
      html += '<div id="checklist">📌 <b>Falta só isto, Joao:</b><br>• ' + missing.join('<br>• ') +
        '<br><span class="small">As chaves ficam só neste aparelho. Nunca as envies por chat.</span>' +
        '<br><button class="testBtn" id="checkDismiss" type="button" style="margin:8px 0 0">Já tratei / esconder</button></div>';
    }
    html += '<h3>🔌 Ligações</h3>' + keyStatus().map(([name, on], i) =>
      '<div class="keyRow"><span class="keyDot' + (on ? ' on' : '') + '"></span>' + name +
      ' <span class="small">' + (on ? 'chave guardada' : 'sem chave') + '</span>' +
      '<button class="testBtn" data-test="' + i + '" type="button">Testar</button></div>').join('') +
      '<p class="small" id="testOut" aria-live="polite"></p>' +
      '<h3>🧠 Modelos e chaves</h3><div id="sheetSettingsSlot"></div>' +
      '<h3>🎓 Aprendizagem</h3><p class="small">Automática e invisível: conversas, feedback, imagens, vídeos e referências alimentam a memória e o dataset de destilação. Sem painel, como pediste.</p>' +
      '<h3>💾 Dados</h3><button class="testBtn" id="sheetExport" type="button" style="margin:0">Exportar dados de treino (JSON)</button>';
    const stash=[...body.children].filter(el=>el.id&&/^(smApiCard|v29card|v30apis|v31pair|v32meta|v33img|v34)/.test(el.id));
    const stashCard=$('settingsCard');
    body.innerHTML = html;
    stash.forEach(el=>body.appendChild(el));
    const card = stashCard || $('settingsCard');
    if (card) $('sheetSettingsSlot').appendChild(card);
    const dis = $('checkDismiss');
    if (dis) dis.onclick = () => { save('sm_checklist_dismissed', true); renderSheet(); };
    body.querySelectorAll('[data-test]').forEach(b => b.onclick = () => testProvider(+b.dataset.test));
    const ex = $('sheetExport');
    if (ex) ex.onclick = () => { const t = $('exportTraining'); if (t) t.click(); };
  }
  async function testProvider(i) {
    const [name, on, url, key] = keyStatus()[i];
    const out = $('testOut');
    if (!on || !url) { out.textContent = name + ': ainda sem chave/URL guardado.'; return; }
    out.textContent = 'A testar ' + name + '…';
    try {
      const r = await fetch(url, { headers: key ? { Authorization: 'Bearer ' + key } : {} });
      out.textContent = r.ok ? '✅ ' + name + ' respondeu bem. Ligação a funcionar.' :
        '⚠️ ' + name + ' respondeu ' + r.status + '. Confirma a chave ou tenta mais tarde.';
    } catch (e) {
      out.textContent = '⚠️ ' + name + ': sem resposta (rede ou CORS). A app usa a reserva automática.';
    }
  }
  gear.onclick = () => { renderSheet(); sheet.classList.add('open'); };
  sheet.querySelector('#sheetClose').onclick = () => sheet.classList.remove('open');
  sheet.addEventListener('click', e => { if (e.target === sheet) sheet.classList.remove('open'); });

  /* ---------- Conversa: sugestões + copiar ---------- */
  const msgs = $('messages');
  if (msgs && !msgs.children.length) {
    const box = document.createElement('div'); box.className = 'suggest';
    ['Olá! O que consegues fazer?', 'Cria uma imagem de Lisboa ao pôr do sol', 'Pesquisa quem foi Fernando Pessoa', 'Aprende com este vídeo: ']
      .forEach(t => {
        const b = document.createElement('button'); b.type = 'button'; b.textContent = t;
        b.onclick = () => { const inp = $('text'); if (inp) { inp.value = t; inp.focus(); } };
        box.appendChild(b);
      });
    msgs.parentNode.insertBefore(box, msgs);
  }
  if (msgs) new MutationObserver(() => {
    msgs.querySelectorAll('.msg:not([data-copy])').forEach(m => {
      m.dataset.copy = '1';
      const b = document.createElement('button'); b.className = 'msgCopy'; b.type = 'button';
      b.textContent = '⧉'; b.setAttribute('aria-label', 'Copiar mensagem');
      b.onclick = () => { if (navigator.clipboard) navigator.clipboard.writeText(m.innerText || ''); b.textContent = '✓'; };
      m.appendChild(b);
    });
  }).observe(msgs, { childList: true });

  /* ---------- Imagens: favoritos + variações ---------- */
  const grid = $('libGrid');
  function decorateFavs() {
    if (!grid) return;
    const items = load('sm_library', []);
    grid.querySelectorAll('.libCard').forEach((card, idx) => {
      if (card.querySelector('.favBtn')) return;
      const item = items[idx]; if (!item) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'favBtn';
      b.textContent = item.fav ? '⭐' : '☆'; b.setAttribute('aria-label', 'Favorito');
      b.onclick = ev => {
        ev.stopPropagation();
        const all = load('sm_library', []);
        const it = all.find(x => x.id === item.id);
        if (it) { it.fav = !it.fav; save('sm_library', all); b.textContent = it.fav ? '⭐' : '☆'; }
      };
      card.appendChild(b);
    });
  }
  if (grid) new MutationObserver(decorateFavs).observe(grid, { childList: true });
  const search = $('libSearch');
  if (search && !document.getElementById('favFilter')) {
    const f = document.createElement('button'); f.id = 'favFilter'; f.type = 'button';
    f.className = 'chip'; f.textContent = '⭐ Só favoritos'; f.style.margin = '8px 0';
    let on = false;
    f.onclick = () => {
      on = !on; f.style.outline = on ? '2px solid var(--lime)' : '';
      const favIds = new Set(load('sm_library', []).filter(i => i.fav).map(i => i.id));
      const items = load('sm_library', []);
      grid.querySelectorAll('.libCard').forEach((card, idx) => {
        card.style.display = (!on || (items[idx] && favIds.has(items[idx].id))) ? '' : 'none';
      });
    };
    search.parentNode.insertBefore(f, search.nextSibling);
  }
  const modalRow = document.querySelector('#imgModal .row');
  if (modalRow && !document.getElementById('modalVar')) {
    const v = document.createElement('button'); v.id = 'modalVar'; v.type = 'button';
    v.className = 'btn secondary'; v.textContent = '🔀 Variação';
    v.onclick = () => {
      const cap = ($('modalCap') || {}).textContent || '';
      const prompt = cap.replace(/^[^:]*:\s*/, '').trim() || cap;
      const inp = $('libPrompt'); const modal = $('imgModal');
      if (modal) modal.style.display = 'none';
      if (inp) { inp.value = prompt; const c = $('libCreate'); if (c) c.click(); }
    };
    modalRow.appendChild(v);
  }

  /* ---------- Vídeo: fluxo em 3 passos ---------- */
  const video = $('video');
  if (video && !video.querySelector('.steps')) {
    const s = document.createElement('div'); s.className = 'steps';
    s.innerHTML = '<span>1️⃣<br>Descreve</span><span>2️⃣<br>Formato e duração</span><span>3️⃣<br>Guardar na fila</span>';
    const first = video.querySelector('.card') || video.firstChild;
    if (first) first.insertBefore(s, first.firstChild);
  }

  /* Versão visível */
  document.querySelectorAll('.small').forEach(el => { if (/· v\d+$/.test(el.textContent.trim())) el.textContent = '· v11'; });
})();
