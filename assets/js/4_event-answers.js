// 4_event-answers.js — POC (TASK-0257, issue 13).
// En knapp med data-os-open="<id>" oppnar det utfallbara avsnittet pa plats,
// rullar fram det och satter fokus i dess forsta falt. Utan JavaScript ar
// knappen en vanlig lank till faltet i avsnittet.
(function () {
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-os-open]') : null;
    if (!a) return;
    var d = document.getElementById(a.getAttribute('data-os-open'));
    if (!d) return;
    e.preventDefault();
    d.open = true;
    if (d.scrollIntoView) d.scrollIntoView({ block: 'start' });
    // Fokus i faltet som lanken pekar pa (href=#id); omradesvaljarens radioknappar ar dolda.
    var f = document.getElementById((a.getAttribute('href') || '').slice(1));
    if (f && f.focus) f.focus({ preventScroll: true });
  });

  // Avsnitt markta data-os-collapse-mobile ar oppna i HTML:en och stangs i
  // mobil vid laddning, sa att knapparna ovanfor syns forst.
  function collapseOnMobile() {
    if (!window.matchMedia || !window.matchMedia('(max-width: 960px)').matches) return;
    var list = document.querySelectorAll('details[data-os-collapse-mobile]');
    for (var i = 0; i < list.length; i++) list[i].open = false;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', collapseOnMobile);
  else collapseOnMobile();

  // Bred skarm: nar en grupp oppnas rullas den till svarsytans topp. Sidhuvudet
  // andras aldrig ("ALLTID samma HERO") och inget annat avsnitt stangs. toggle
  // bubblar inte, darfor fangas den i capture-fasen.
  document.addEventListener('toggle', function (e) {
    var g = e.target;
    if (!g || !g.classList || !g.classList.contains('event-answers__group') || g.classList.contains('event-answers__stay')) return;
    if (!g.open) return;
    if (!window.matchMedia || !window.matchMedia('(min-width: 961px)').matches) return;
    var panel = g.closest ? g.closest('.event-tab-panel') : null;
    if (!panel) return;
    var align = function () {
      panel.scrollTop += g.getBoundingClientRect().top - panel.getBoundingClientRect().top - 6;
    };
    if (window.requestAnimationFrame) window.requestAnimationFrame(function () { window.requestAnimationFrame(align); });
    else align();
  }, true);

  // "Partner links" i heron (event.md §6.1.4): i-knappen oppnar rutan pa tryck och med tangentbordet
  // (Enter/Mellanslag ar ett klick); Escape och tryck utanfor stanger. Hover sköts i CSS.
  function closeTips(except) {
    var open = document.querySelectorAll('.event-next__partners.is-open');
    for (var i = 0; i < open.length; i++) {
      if (open[i] === except) continue;
      open[i].classList.remove('is-open');
      var b = open[i].querySelector('.event-next__info');
      if (b) b.setAttribute('aria-expanded', 'false');
    }
  }
  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.event-next__info') : null;
    var wrap = btn ? btn.closest('.event-next__partners') : null;
    closeTips(wrap);
    if (!wrap) return;
    var open = !wrap.classList.contains('is-open');
    wrap.classList.toggle('is-open', open);
    wrap.classList.remove('is-dismissed');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = document.querySelectorAll('.event-next__partners.is-open, .event-next__partners:hover');
    for (var i = 0; i < open.length; i++) open[i].classList.add('is-dismissed');
    closeTips(null);
  });
  document.addEventListener('mouseout', function (e) {
    var w = e.target.closest ? e.target.closest('.event-next__partners.is-dismissed') : null;
    if (w && !w.contains(e.relatedTarget)) w.classList.remove('is-dismissed');
  });
})();
