/* Progressive enhancements for the POC site. */
(() => {
  'use strict';
  const lookup = document.querySelector('#lookup');
  if (lookup?.showModal) {
    const text = lookup.querySelector('input');
    const list = lookup.querySelector('.results');
    const status = lookup.querySelector('[role=status]');
    const normal = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
    let data;
    function filter() {
      if (!data) return;
      const q = normal(text.value).trim().split(/\s+/);
      const hits = data.filter(x => q.every(w=>x.match.includes(w)));
      const rows = hits.slice(0,60).map(x => {
        const a = document.createElement('a');
        const sub = document.createElement('small');
        sub.textContent = x.d || '';
        a.append(x.n,sub);
        a.href = x.u;
        return a;
      });
      list.replaceChildren(...rows);
      list.scrollTop = 0;
      status.textContent = hits.length>60 ? 'Showing 60 of '+hits.length+' guides. Type to narrow your search.' :
        hits.length ? hits.length+(hits.length===1?' matching guide':' matching guides') : 'No matches. Try another word.';
    }
    document.querySelector('[data-site-search]').addEventListener('click',async e=>{
      e.preventDefault();
      lookup.showModal();
      text.select();
      if (data) return filter();
      status.textContent='Loading guides…';
      try {
        const res=await fetch('/search-index.json');
        if (!res.ok) throw Error('Index unavailable');
        data=(await res.json()).filter(x => /^\/(?!\/)/.test(x.u)).map(x=>({...x,match:normal([x.n,x.d].join(' '))}));
        filter();
      } catch {
        status.textContent='Search is unavailable. Browse the event calendar instead.';
      }
    });
    text.addEventListener('input',filter);
    text.addEventListener('keydown',e=>{
      if (e.key==='Enter') list.querySelector('a')?.click();
      if (e.key==='ArrowDown') list.querySelector('a')?.focus();
    });
  }

  for (const finder of document.querySelectorAll('[data-city-finder]')) {
    const grid=finder.parentElement.querySelector('[data-city-grid]');
    const query=finder.querySelector('[data-city-search]');
    if (!grid || !query) continue;
    let category='all';
    function filterCities() {
      for (const row of grid.children) {
        const tags=row.dataset.cityTags||'';
        row.hidden=(category!=='all' && !tags.split(' ').includes(category)) ||
          !(row.textContent+' '+tags).toLowerCase().includes(query.value.trim().toLowerCase());
      }
    }
    query.addEventListener('input',filterCities);
    finder.addEventListener('click',e=>{
      const item=e.target.closest('[data-city-filter]');
      if (!item) return;
      category=item.dataset.cityFilter;
      finder.querySelectorAll('[data-city-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===item)));
      filterCities();
    });
  }
  const more=document.querySelector('.more-guides');
  if (more) {
    document.addEventListener('click',e=>{ if (!more.contains(e.target)) more.open=false; });
    document.addEventListener('keydown',e=>{ if (e.key==='Escape') more.open=false; });
  }
})();
