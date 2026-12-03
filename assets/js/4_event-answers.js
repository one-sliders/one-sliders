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
})();
