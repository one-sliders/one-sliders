// Keep the guide index off the critical path. No query leaves the browser.
(() => {
  'use strict';
  const trigger = document.getElementById('guide-search');
  if (!trigger || !window.HTMLDialogElement) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'guide-finder';
  dialog.setAttribute('aria-labelledby','guide-finder-title');
  const shapes = {
    event:'M4 5h16v16H4z M4 10h16 M8 3v4 M16 3v4',
    city:'M3 21h18 M5 21V5l9-2v18 M14 10h5v11 M9 9h1 M9 13h1 M9 17h1',
    country:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3c-5 4-5 14 0 18 5-4 5-14 0-18',
    topic:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    next:'M9 6l6 6-6 6', close:'M6 6l12 12M6 18 18 6',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6'
  };
  const svg = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[name]+'"/></svg>';
  const filters = {all:'All',event:'Events',city:'Cities',country:'Countries',topic:'Topics'};
  const labels = {event:'Event',edition:'Event',city:'City',country:'Country',topic:'Topic',category:'Category',
                  resort:'Ski resort',sight:'Sight',continent:'Continent'};
  const groups = {edition:'event',category:'topic',resort:'city'};
  dialog.innerHTML =
    '<div class="finder-top"><h2 id="guide-finder-title">Search OneSliders</h2>'+
    '<button data-close type="button" aria-label="Close search">'+svg('close')+'</button></div>'+
    '<div role="search"><label>'+svg('search')+
    '<input autofocus type="search" enterkeyhint="search" aria-label="Search for an event, city, country or topic" placeholder="Event, city, country or topic" autocomplete="off" spellcheck="false"></label>'+
    '<div class="finder-tabs" role="group" aria-label="Filter results">'+
    Object.entries(filters).map(([kind,name])=>'<button type="button" data-kind="'+kind+'">'+name+'</button>').join('')+
    '</div></div><p role="status"></p><div class="finder-results"></div>';
  document.body.append(dialog);
  const field = dialog.querySelector('input');
  const list = dialog.querySelector('.finder-results');
  const status = dialog.querySelector('[role=status]');
  const tabs = [...dialog.querySelectorAll('[data-kind]')];
  const normal = value => value.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/ø/g,'o').replace(/ł/g,'l').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/ß/g,'ss')
    .replace(/ð/g,'d').replace(/þ/g,'th').replace(/['’]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const aliases = {
    'united states':'usa','united states of america':'usa','u s a':'usa',us:'usa',
    uk:'united kingdom','u k':'united kingdom',britain:'united kingdom','great britain':'united kingdom',
    uae:'united arab emirates','czech republic':'czechia',nyc:'new york city',f1:'formula 1',
    'formula one':'formula 1','ivory coast':'cote divoire',sverige:'sweden',norge:'norway',
    danmark:'denmark',tyskland:'germany',spanien:'spain',italien:'italy',frankrike:'france',
    storbritannien:'united kingdom',osterrike:'austria',schweiz:'switzerland',
    nederlanderna:'netherlands',grekland:'greece',kopenhamn:'copenhagen',
    goteborg:'gothenburg',helsingfors:'helsinki',wien:'vienna',munchen:'munich',
    cykling:'cycling',lopning:'running',fotboll:'football',nationaldag:'national day',
    nationaldagar:'national day',musik:'music',kultur:'culture',skidakning:'skiing'
  };
  const canonical = value => {
    const text = normal(value);
    return Object.hasOwn(aliases,text) ? aliases[text] : text;
  };
  function prepare(row) {
    const group = groups[row.kind] || row.kind;
    const name = canonical(row.n);
    const detail = row.k==='e' ? row.d.split(', ').at(-1).replace(/^Food Drink$/,'Food & drink') : row.d;
    const context = [detail,row.place].filter(Boolean).join(' · ');
    const terms = normal([row.n,row.u.split('/').slice(3).join(' ').replace('.html','').replace(/\bindex$/,''),
                           row.d,row.place,row.x].filter(Boolean).join(' '));
    return {...row,group,name,context,terms,compact:name.replaceAll(' ',''),aliases:
      normal((row.place||row.d).split(', ').map(canonical).join(' '))};
  }
  let data, loading, kind = 'all', hits = [], shown = 0;
  function rowLink(row) {
    const a = document.createElement('a');
    a.href = row.u;
    a.className = 'finder-'+row.group;
    a.innerHTML = '<i>'+svg(shapes[row.group] ? row.group : 'country')+'</i><span><b></b><small></small></span><em></em>'+svg('next');
    a.querySelector('b').textContent = row.n;
    a.querySelector('small').textContent = row.context;
    a.querySelector('em').textContent = labels[row.kind];
    return a;
  }
  function more() {
    const next = hits.slice(shown,shown+24);
    const prev = list.querySelector('button');
    prev?.remove();
    const links = next.map(rowLink);
    list.append(...links);
    shown += links.length;
    if (prev) links[0]?.focus({preventScroll:true});
    if (shown < hits.length) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Show more results';
      button.addEventListener('click',more);
      list.append(button);
    }
  }
  function render() {
    for (const tab of tabs) tab.setAttribute('aria-pressed',String(tab.dataset.kind===kind));
    if (!data) return;
    const query = canonical(field.value);
    const parts = query.split(' ').map(canonical);
    const compact = query.replaceAll(' ','');
    const examples = ['Wimbledon','Singapore','Norway','Cycling','City2Surf Sydney','Tokyo'];
    const initial = !query && kind==='all';
    const ranked = [];
    for (const row of data) {
      if (kind!=='all' && row.group!==kind) continue;
      if (row.y && !parts.includes(row.y)) continue;
      let score;
      if (initial) {
        score = examples.indexOf(row.n);
        if (score<0 || row.kind==='country' && row.n==='Singapore') continue;
      } else if (!query) score = 0;
      else if (row.name===query || row.compact===compact) score = 0;
      else if (row.name.startsWith(query) || row.compact.startsWith(compact)) score = 1;
      else if (row.name.includes(' '+query)) score = 2;
      else if (parts.every(w=>row.name.includes(w))) score = 3;
      else if (parts.every(w=>row.terms.includes(w)||row.aliases.includes(w)||row.name.includes(w))) score = 4;
      else continue;
      ranked.push({row,score});
    }
    ranked.sort((a,b)=>a.score-b.score || (a.row.kind==='city'?-1:0)-(b.row.kind==='city'?-1:0) ||
                        a.row.n.localeCompare(b.row.n,'en'));
    hits = ranked.map(r=>r.row);
    list.replaceChildren();
    list.scrollTop = shown = 0;
    status.textContent = initial ? 'Explore guides' : hits.length ? hits.length+(hits.length===1?' result':' results') : 'No matches';
    if (!hits.length) {
      const hint = document.createElement('p');
      hint.textContent = kind==='all' ? 'Try a shorter name or a different spelling.' : 'Try another name or search all guides.';
      list.append(hint);
      if (kind!=='all') {
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.textContent = 'Search all guides';
        reset.onclick = () => { kind='all'; render(); field.focus(); };
        list.append(reset);
      }
    } else more();
  }
  async function load() {
    if (data || loading) return;
    loading = true;
    status.textContent = 'Loading guides…';
    try {
      const response = await fetch('/search-index.json',{cache:'no-cache'});
      if (!response.ok) throw Error('Index unavailable');
      const rows = await response.json();
      data = rows.filter(r=>r.kind && /^\/content\/[^\\?#]+\.html$/.test(r.u)).map(prepare);
      if (!data.length) throw Error('Empty index');
      render();
    } catch {
      data = null;
      status.textContent = 'Search is unavailable';
      list.innerHTML = '<p>Please try again or browse the site.</p><a href="/content/events/index.html">Events</a>'+
        '<a href="/content/locations/index.html">Locations</a><a href="/content/categories/index.html">Categories</a>';
    } finally { loading = false; }
  }
  function open() {
    if (!dialog.isConnected) document.body.append(dialog);
    if (dialog.open) return;
    field.value = '';
    kind = 'all';
    dialog.showModal();
    field.focus({preventScroll:true});
    render();
    load();
  }
  trigger.addEventListener('click',open);
  document.querySelector('[data-site-search]')?.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    open();
  });
  dialog.querySelector('[data-close]').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if (e.target!==dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
  });
  field.addEventListener('input',render);
  for (const tab of tabs) tab.addEventListener('click',()=>{
    kind = tab.dataset.kind;
    render();
    field.focus({preventScroll:true});
  });
  dialog.addEventListener('keydown',e=>{
    if (e.isComposing) return;
    if (e.key==='Escape') {
      e.preventDefault();
      dialog.close();
    } else if (e.target===field && e.key==='Enter') {
      e.preventDefault();
      if (data) list.querySelector('a')?.click();
    } else if ((e.target===field || list.contains(e.target)) && ['ArrowDown','ArrowUp'].includes(e.key)) {
      e.preventDefault();
      const current = document.activeElement;
      const next = current===field ? list.firstElementChild : e.key==='ArrowUp' ? current.previousElementSibling : current.nextElementSibling;
      if (next?.matches('a,button')) next.focus();
      else if (e.key==='ArrowUp') field.focus();
    }
  });
  document.addEventListener('keydown',e=>{
    if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]') ||
        e.target.isContentEditable || e.target.closest('input,textarea,select')) return;
    if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase()==='k') ||
        (e.key==='/' && !e.metaKey && !e.ctrlKey && !e.altKey)) {
      e.preventDefault();
      open();
    }
  });
})();
