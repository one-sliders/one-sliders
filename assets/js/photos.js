// Without dialog support each thumbnail remains a link to its own file.
(() => {
  'use strict';
  const dialog = document.createElement('dialog');
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"></use></svg>';
  for (const grid of document.querySelectorAll('.photo-grid')) {
    const items = [...grid.children];
    if (items.length<=6) continue;
    const pages = Math.ceil(items.length/6);
    let page = 0, start;
    const bar = document.createElement('div');
    bar.className = 'photo-pager';
    bar.innerHTML = '<button type="button" data-photo-prev aria-label="Previous photos">'+icon('back')+
      '</button><span aria-live="polite"></span><button type="button" data-photo-next aria-label="Next photos">'+icon('next')+'</button>';
    const [prev,next] = bar.querySelectorAll('button');
    for (const button of [prev,next]) button.setAttribute('aria-controls',grid.id);
    grid.closest('.card').append(bar);
    function show(index) {
      page = (index+pages)%pages;
      const first = page*6, size = Math.min(6,items.length-first);
      for (let i=0;i<items.length;i++) items[i].hidden = i<first || i>=first+size;
      grid.classList.replace('count-'+(grid.dataset.size||6),'count-'+size);
      grid.dataset.size = size;
      bar.querySelector('span').textContent = (page+1)+' / '+pages;
    }
    prev.addEventListener('click',()=>show(page-1));
    next.addEventListener('click',()=>show(page+1));
    grid.addEventListener('touchstart',e=>{
      e.stopPropagation();
      start = e.touches.length===1 ? e.touches[0] : null;
    },{passive:true});
    grid.addEventListener('touchend',e=>{
      if (!start || e.touches.length) return;
      const dx = e.changedTouches[0].clientX-start.clientX;
      const dy = e.changedTouches[0].clientY-start.clientY;
      if (Math.abs(dx)>50 && Math.abs(dx)>2*Math.abs(dy)) show(page+(dx<0?1:-1));
      start = null;
    },{passive:true});
    show(0);
  }
  window.addEventListener('hashchange',reveal);
  reveal();
  const tiles = [...document.querySelectorAll('.photo-grid .photo-tile[aria-haspopup="dialog"]')];
  if (!dialog.showModal || !tiles.length) return;
  dialog.id = 'photo-view';
  dialog.setAttribute('aria-labelledby','photo-title');
  dialog.innerHTML =
    '<header><strong></strong><span></span><button type="button" data-close aria-label="Close photos" autofocus>'+icon('close')+'</button></header>'+
    '<div class="photo-stage"><img alt=""><button type="button" data-prev aria-label="Previous photo">'+icon('back')+'</button>'+
    '<button type="button" data-next aria-label="Next photo">'+icon('next')+'</button></div>'+
    '<div class="photo-caption" aria-live="polite" aria-atomic="true"><h2 id="photo-title"></h2><p></p>'+
    '<a target="_blank" rel="noopener">'+icon('pin')+' View on map</a></div>';
  document.body.append(dialog);
  const find = selector => dialog.querySelector(selector);
  const img = find('img');
  const stage = find('.photo-stage');
  const map = find('a');
  let current = 0, group = [];
  function display(index) {
    current = (index + group.length) % group.length;
    const tile = group[current];
    const name = tile.textContent.trim();
    const thumb = tile.querySelector('img');
    find('header strong').textContent = tile.closest('.card').querySelector('h3').textContent.trim();
    if (tile.closest('.photos-drinks')) find('header strong').textContent = 'What to drink';
    find('header span').textContent = (current + 1) + ' / ' + group.length;
    for (const btn of stage.querySelectorAll('button')) btn.hidden = group.length === 1;
    img.width = Number(thumb.getAttribute('width'));
    img.height = Number(thumb.getAttribute('height'));
    img.style.height = 'auto';
    img.src = tile.href;
    img.alt = name;
    find('h2').textContent = name;
    find('p').textContent = tile.dataset.note || '';
    find('p').hidden = !tile.dataset.note;
    map.hidden = !tile.dataset.map;
    if (tile.dataset.map) map.href = tile.dataset.map;
    else map.removeAttribute('href');
    dialog.scrollTop = 0;
  }
  for (const tile of tiles) {
    tile.addEventListener('click', e => {
      if (e.button || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const panel = tile.closest('.os-slide');
      group = tiles.filter(t => panel.contains(t));
      display(group.indexOf(tile));
      dialog.showModal();
    });
  }
  find('[data-close]').addEventListener('click', () => dialog.close());
  find('[data-prev]').addEventListener('click', () => display(current - 1));
  find('[data-next]').addEventListener('click', () => display(current + 1));
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      display(current + (e.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  let start;
  stage.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { start = null; }, {passive:true});
  stage.addEventListener('touchend', e => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > 1.8*Math.abs(dy)) display(current + (dx < 0 ? 1 : -1));
  }, {passive:true});
  function reveal() {
    if (dialog.open) dialog.close();
    if (!location.hash.startsWith('#photos-')) return;
    const target = document.getElementById(location.hash.slice(1));
    if (target && matchMedia('(max-width:700px)').matches) {
      target.scrollIntoView({block:'nearest'});
    }
  }
})();
