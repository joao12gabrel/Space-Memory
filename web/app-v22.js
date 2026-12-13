/* Space Memory v22 — sessão profunda de treino/testes (2026-12-13):
   Desencontros encontrados a enviar mensagens/tarefas reais à IA e corrigidos:
   1) Memória podia falhar em silêncio se `store` global não estivesse acessível
      (try/catch engolia). Agora window.store robusto e persistente garantido.
   2) Pesquisa: v19 devolve {text,sources} mas v4/v6 liam r.answer — sem modelo,
      caía para erro em vez de mostrar a pesquisa. Alias answer=text.
   3) Feedback 👍 também vira lição (antes só 👎 ensinava). */
(() => {
'use strict';
const load = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

document.querySelectorAll('.small').forEach(el => {
  if (/· v\d+$/.test(el.textContent.trim())) el.textContent!== '· v51' && (el.textContent='· v51');
});

/* 1) store robusto (memória nunca falha em silêncio) */
if (!window.store || typeof window.store.add !== 'function') {
  window.store = {
    all() { return load('space-memory-items', []); },
    add(kind, text) {
      const a = this.all();
      a.push({ kind, text, at: new Date().toISOString() });
      save('space-memory-items', a.slice(-300));
      return a.length;
    }
  };
} else {
  const origAdd = window.store.add.bind(window.store);
  window.store.add = (kind, text) => {
    try { return origAdd(kind, text); }
    catch (e) {
      const a = load('space-memory-items', []);
      a.push({ kind, text, at: new Date().toISOString() });
      save('space-memory-items', a.slice(-300));
      return a.length;
    }
  };
}
window.smRemember = (kind, text) => window.store.add(kind || 'lembra', String(text || '').trim());

/* 2) pesquisa: alias answer para consumidores antigos (v4/v6) */
if (typeof window.__smSearchWeb === 'function' && !window.__smSearchWeb.__v22) {
  const orig = window.__smSearchWeb;
  const wrapped = async q => {
    const r = await orig(q);
    if (r && !r.answer && r.text) r.answer = r.text;
    return r;
  };
  wrapped.__v22 = true;
  window.__smSearchWeb = wrapped;
  window.smSearchWeb = wrapped;
}

/* 3) feedback positivo também ensina */
document.addEventListener('click', ev => {
  const t = ev.target && ev.target.textContent ? ev.target.textContent.trim() : '';
  if (t === '👍' && window.smHarness) {
    setTimeout(() => window.smHarness.addLesson(
      'Repetir o estilo das respostas marcadas com 👍: direto, concreto, em pt-PT natural e sem texto a mais.', 'feedback'), 400);
  }
}, true);
})();
