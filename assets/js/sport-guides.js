(() => {
  'use strict';
  const dialog = document.getElementById('finder');
  if (!dialog?.showModal) return;
  const input = dialog.querySelector('input');
  const results = dialog.querySelector('.results');
  const status = dialog.querySelector('[role=status]');
  const aliases = {football:'soccer', 'american-football':'NFL', 'formula-1':'f1 grand prix',
    cycling:'bike bicycle', 'aussie-rules':'AFL', 'ice-hockey':'NHL', 'motogp':'motorcycle'};
  const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const sports = Array.from(document.querySelectorAll('.entry[data-topic]'));
  const questions = Array.from(document.querySelectorAll('.event-tab-panel [data-group]'));
  const matches = [];

  // Reuse the visible HTML, including the full answers, even when a slide is inactive.
  function add(link, searchText) {
    matches.push({link, text:normalize(searchText)});
    results.append(link);
  }
  for (const source of sports.sort((a,b) => a.dataset.topic.localeCompare(b.dataset.topic,'en'))) {
    const link = source.cloneNode(true);
    link.removeAttribute('data-topic');
    add(link, source.textContent+' '+(aliases[source.dataset.key] || ''));
  }
  for (const answer of questions) {
    const panel = answer.closest('.event-tab-panel');
    const detail = answer.closest('details');
    const title = detail?.dataset.title || answer.querySelector('h3').textContent.trim();
    const link = document.createElement('a');
    link.href = '#' + answer.id;
    const group = document.createElement('small');
    group.textContent = answer.dataset.group;
    link.append(title, group);
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      dialog.close();
      document.getElementById('tab-'+panel.id).click();
      if (detail) {
        const summary = detail.querySelector('summary');
        summary.focus({preventScroll:true});
        summary.click();
      } else {
        answer.focus({preventScroll:true});
        answer.scrollIntoView({block:'nearest'});
      }
    });
    add(link, [title,group.textContent,answer.textContent].join(' '));
  }
  function filter() {
    const words = normalize(input.value).split(/\s+/);
    let count = 0;
    for (const item of matches) {
      item.link.hidden = !words.every(word => item.text.includes(word));
      if (!item.link.hidden) count++;
    }
    status.textContent = count ? count + (count===1 ? ' result' : ' results') : 'No matches. Try another word.';
    results.scrollTop = 0;
  }
  for (const button of document.querySelectorAll('[data-finder]')) {
    button.setAttribute('aria-haspopup','dialog');
    button.setAttribute('aria-controls','finder');
    button.addEventListener('click', e => {
      e.preventDefault();
      input.value = '';
      filter();
      dialog.showModal();
    });
  }
  // Open the existing answer over the calendar. Its close button returns to the
  // original race list. A shared URL still opens the question on its own slide.
  for (const link of document.querySelectorAll('.watching .guide-link')) {
    const summary = document.getElementById(link.hash.slice(1))?.closest('details')?.querySelector('summary');
    if (!summary) continue;
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      summary.click();
    });
  }
  input.addEventListener('input',filter);
  input.addEventListener('keydown', e => {
    const first = results.querySelector('a:not([hidden])');
    if (e.key==='Enter') first?.click();
    if (e.key==='ArrowDown') {
      e.preventDefault();
      first?.focus();
    }
  });
  results.addEventListener('keydown', e => {
    if (e.key!=='ArrowDown' && e.key!=='ArrowUp') return;
    e.preventDefault();
    const options = Array.from(results.querySelectorAll('a:not([hidden])'));
    const next = options.indexOf(e.target) + (e.key==='ArrowDown' ? 1 : -1);
    if (next<0) input.focus();
    else options[next]?.focus();
  });
  window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });
})();
