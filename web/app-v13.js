/* Space Memory v13: correções UX do Joao — configurações SÓ na engrenagem,
   menos texto, editor usa imagem da biblioteca, limpar histórico/canvas. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const load = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (e) { return fb; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

/* 1) Configuração fora da página de conversa: cartão estacionado escondido,
      só aparece dentro da folha da engrenagem ⚙️ */
const card = $('settingsCard');
if (card) {
  const park = document.createElement('div');
  park.id = 'settingsPark'; park.style.display = 'none';
  document.body.appendChild(park);
  park.appendChild(card);
  card.style.display = 'none';
  const gear = $('gearBtn');
  if (gear) gear.addEventListener('click', () => {
    setTimeout(() => { const c = $('settingsCard'); if (c) c.style.display = ''; }, 0);
  });
}

/* 2) Menos texto: cortar parágrafos explicativos restantes nas abas */
document.querySelectorAll('#images .card > p.small, #video .card > p.small').forEach(p => {
  if (p.textContent.length > 90) p.remove();
});

/* 3) Editor de camadas: imagem da biblioteca como base + limpar */
const smed = document.querySelector('.smed');
if (smed && !$('smed-lib-row')) {
  const row = document.createElement('div');
  row.className = 'row'; row.id = 'smed-lib-row';
  row.innerHTML =
    '<select id="smed-lib-sel" aria-label="Imagem da biblioteca" style="flex:2;min-width:160px"></select>' +
    '<button type="button" id="smed-lib-use">🖼️ Usar como base</button>' +
    '<button type="button" id="smed-clear-canvas">🧹 Limpar canvas</button>' +
    '<button type="button" id="smed-clear-history">🗑️ Limpar histórico</button>' +
    '<span id="smed-lib-msg" style="font-size:13px;color:#9db48f"></span>';
  const canvas = $('smed-canvas');
  if (canvas) smed.insertBefore(row, canvas); else smed.appendChild(row);

  const sel = $('smed-lib-sel'), msg = $('smed-lib-msg');
  function fillSel() {
    const items = load('sm_library', []);
    sel.innerHTML = items.length
      ? items.map((i, n) => '<option value="' + n + '">' + String(i.prompt || 'imagem').slice(0, 42).replace(/</g, '') + '</option>').join('')
      : '<option value="">Biblioteca vazia</option>';
  }
  fillSel();
  new MutationObserver(fillSel).observe($('libGrid') || smed, { childList: true });

  $('smed-lib-use').onclick = () => {
    const items = load('sm_library', []);
    const item = items[+sel.value];
    if (!item) { msg.textContent = 'Sem imagens na biblioteca ainda.'; return; }
    /* Reutiliza o fluxo de referência do editor: camada com a imagem */
    fetch(item.url).then(r => r.blob()).then(b => {
      const f = new File([b], 'biblioteca.jpg', { type: b.type || 'image/jpeg' });
      const input = $('smed-ref-file');
      const dt = new DataTransfer(); dt.items.add(f);
      input.files = dt.files;
      input.dispatchEvent(new Event('change'));
      msg.textContent = 'Imagem da biblioteca no canvas ✅ Edita por camadas.';
    }).catch(() => { msg.textContent = 'Não consegui carregar essa imagem. Tenta outra.'; });
  };
  $('smed-clear-canvas').onclick = () => {
    if (!confirm('Limpar o canvas e repor o editor?')) return;
    const r = $('smed-reset'); if (r) r.click();
    msg.textContent = 'Canvas limpo 🧹';
  };
  $('smed-clear-history').onclick = () => {
    const n = load('sm_library', []).length;
    if (!n) { msg.textContent = 'Histórico já vazio.'; return; }
    if (!confirm('Apagar as ' + n + ' imagens anteriores da biblioteca? Não dá para anular.')) return;
    save('sm_library', []);
    if (window.__smRenderLibrary) window.__smRenderLibrary();
    fillSel();
    msg.textContent = 'Histórico limpo 🗑️';
  };
}

/* Limpar histórico também junto à biblioteca */
const libHead = document.querySelector('#images .studioHead');
if (libHead && !$('libClear')) {
  const b = document.createElement('button');
  b.id = 'libClear'; b.type = 'button'; b.className = 'chip';
  b.textContent = '🧹 Limpar histórico';
  b.onclick = () => {
    const n = load('sm_library', []).length;
    if (!n) return;
    if (!confirm('Apagar as ' + n + ' imagens da biblioteca? Não dá para anular.')) return;
    save('sm_library', []);
    if (window.__smRenderLibrary) window.__smRenderLibrary();
  };
  libHead.appendChild(b);
}

/* Versão visível */
document.querySelectorAll('.small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});
})();
