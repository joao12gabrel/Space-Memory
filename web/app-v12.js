/* Space Memory v12 — Harness leve (inspirado no Harness² da Google, Apache 2.0)
   Não treina pesos do modelo: melhora o "harness" à volta dele —
   instruções, memória e lições guardadas de tarefas anteriores.
   Ciclo Propose–Probe–Compose simplificado:
   tarefa -> resultado/feedback -> lição guardada -> próxima tarefa começa melhor. */
(function () {
  'use strict';
  var KEY = 'sm_harness_lessons';
  function loadLessons() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function saveLessons(l) { try { localStorage.setItem(KEY, JSON.stringify(l.slice(-60))); } catch (e) {} }
  function addLesson(text, source) {
    if (!text || text.length < 8) return;
    var l = loadLessons();
    if (l.some(function (x) { return x.text === text; })) return;
    l.push({ text: text.slice(0, 280), source: source || 'uso', at: new Date().toISOString() });
    saveLessons(l);
  }
  window.smHarness = { lessons: loadLessons, addLesson: addLesson };

  /* Injeta lições no system prompt de cada conversa */
  if (typeof window.systemPrompt === 'function' && !window.systemPrompt.__harness) {
    var orig = window.systemPrompt;
    var wrapped = function (extra) {
      var base = orig(extra);
      var l = loadLessons().slice(-12);
      if (!l.length) return base;
      return base + '\n\nLições aprendidas de tarefas anteriores (aplica-as sem as mencionar):\n' +
        l.map(function (x) { return '- ' + x.text; }).join('\n');
    };
    wrapped.__harness = true;
    window.systemPrompt = wrapped;
  }

  /* Reflector: feedback negativo/positivo vira lição automática */
  document.addEventListener('click', function (ev) {
    var t = ev.target && ev.target.textContent ? ev.target.textContent.trim() : '';
    if (t === '👎' || t.indexOf('👎') === 0) {
      setTimeout(function () {
        addLesson('Evitar respostas que o utilizador marcou com 👎; ser mais direto, concreto e confirmar o pedido antes de gerar.', 'feedback');
      }, 400);
    }
    if (t.indexOf('Melhorar') > -1) {
      addLesson('Nas imagens, aplicar a crítica de qualidade antes de entregar: composição clara, luz definida, sem texto deformado.', 'imagem');
    }
  }, true);

  /* Etiqueta de versão */
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('*').forEach(function (el) {
      if (el.children.length === 0 && /^v11$/.test(el.textContent.trim())) el.textContent = 'v12';
    });
  });
})();
