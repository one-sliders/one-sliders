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
;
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
;
(() => {
'use strict';
const $ = (sel, root = document) => root.querySelector(sel);
const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
// Resolve both preview and release markup before optional UI enhancements.
// A fixed CJ text link (Super Bowl) has a separate target, not a url= field.
const live = ['one-sliders.com', 'www.one-sliders.com'].includes(location.hostname.toLowerCase());
const flexibleDates = document.body.dataset.osPageType === 'city';
const partners = [];
function today() {
const now = new Date();
return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
function validStay(start, end) {
const valid = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(Date.parse(date))
&& new Date(date).toISOString().slice(0, 10) === date;
return valid(start) && valid(end) && start >= today() && end > start;
}
function routePartner(a, edit) {
let redirect, dest;
try {
redirect = new URL(a.dataset.cj);
dest = new URL(redirect.searchParams.get('url') || a.dataset.direct);
} catch {
a.removeAttribute('href');
return;
}
if (redirect.protocol !== 'https:' || !/^\/click-\d+-\d+$/.test(redirect.pathname) || dest.protocol !== 'https:') {
a.removeAttribute('href');
return;
}
if (a.dataset.osAffiliate === 'booking' && /^(www\.)?booking\.com$/.test(dest.hostname)) {
const query = dest.searchParams;
// Event links deliberately offered without dates stay independent of the
// stay dialog. Remember the original choice before expiring old dates.
if (!edit && (flexibleDates || query.has('checkin')) && !a.closest('.source-block, [data-hotel-search]')) {
partners.push(a);
}
if (edit) edit(query);
if ((query.has('checkin') || query.has('checkout')) && !validStay(query.get('checkin'), query.get('checkout'))) {
query.delete('checkin');
query.delete('checkout');
}
if (dest.href !== redirect.searchParams.get('url')) {
redirect.searchParams.set('url', dest.href);
a.dataset.cj = redirect.href;
}
}
a.href = live ? a.dataset.cj : dest.href;
if (!live) a.dataset.affiliateNeutralised = 'local';
}
for (const a of all('a[data-cj]')) routePartner(a);
for (const pixel of all('img[data-cj-pixel]')) {
if (live) pixel.src = pixel.dataset.cjPixel;
else pixel.removeAttribute('src');
}
function setupStayFields(root) {
const from = $('input[name="checkin"]', root);
const to = $('input[name="checkout"]', root);
if (!from || !to) return;
from.min = to.min = today();
if (!validStay(from.defaultValue, to.defaultValue)) {
from.defaultValue = to.defaultValue = '';
from.required = to.required = false;
if (!validStay(from.value, to.value)) from.value = to.value = '';
}
}
// A reader can contain an airport link and an independent hotel picker.
// Bind each picker to its own search button even when a dialog moves it.
const scope = '[data-hotel-search], .event-stay-block, .source-block';
for (const button of all('a.hotel-search__go[data-cj]')) {
const block = button.closest(scope);
if (!block) continue;
setupStayFields(block);
const fields = all('input[name],select[name]', block).filter(el => el.closest(scope) === block);
const update = e => {
if (!fields.includes(e.target)) return;
routePartner(button, query => {
for (const field of fields) {
if (field === e.target && field.type === 'radio' && field.checked && field.name.startsWith('hotel-area')) {
query.set('ss', field.value);
}
const key = ({adults:'group_adults',rooms:'no_rooms'})[field.name] || field.name;
if (!['checkin','checkout','group_adults','no_rooms'].includes(key)) continue;
if (field.value) query.set(key, field.value);
else query.delete(key);
}
});
};
block.addEventListener('input', update);
block.addEventListener('change', update);
}
const { event: slug, edition, name } = document.body.dataset;
const savedKey = slug + ':saved';
const clock = $('time[data-zone]');
if (clock) {
const fmt = new Intl.DateTimeFormat('en-GB',{timeZone:clock.dataset.zone,hour:'2-digit',minute:'2-digit'});
const updateClock = () => { clock.textContent = fmt.format(new Date()); };
updateClock();
setInterval(updateClock, 15000);
}
const stayKey = slug + ':' + edition + ':stay';
const tabs = all('.event-tablist a');
const panels = all('.event-tab-panel');
const counter = $('.counter');
const number = value => String(value).padStart(2, '0');
if (counter) counter.replaceChildren(document.createElement('b'), ' / ' + number(tabs.length));
if (tabs.length < 2 && $('.slider')) $('.slider').hidden = true;
const reader = $('#reader');
const readerBody = $('#reader-body');
const status = $('#status');
let active = 0, toastTimer;
function announce(message) {
clearTimeout(toastTimer);
status.textContent = message;
toastTimer = setTimeout(() => { status.textContent = ''; }, 2800);
}
const booking = $('#booking');
const form = $('#booking form');
const editStay = $('.stay-dates');
let savedSearch = {};
function applyStay() {
const data = new FormData(form);
for (const a of partners) routePartner(a, query => {
for (const [key, value] of data) {
if (!['checkin','checkout','group_adults','no_rooms'].includes(key)) continue;
if (value) query.set(key, value);
else query.delete(key);
}
});
const from = form.elements.checkin.valueAsDate;
const to = form.elements.checkout.valueAsDate;
const fmt = new Intl.DateTimeFormat('en-AU', { month:'short', day:'numeric', year:'numeric', timeZone:'UTC' });
const range = !from || !to ? 'Choose dates' : fmt.formatRange ? fmt.formatRange(from, to) : fmt.format(from) + ' – ' + fmt.format(to);
$('#dates').textContent = range.replace(/\s*–\s*/g, '–');
const adults = Number(data.get('group_adults'));
const rooms = Number(data.get('no_rooms'));
$('#party').textContent = adults + (adults === 1 ? ' adult' : ' adults') + (rooms > 1 ? ' · ' + rooms + ' rooms' : '');
editStay.setAttribute('aria-label', 'Edit stay, ' + range + ', ' + adults + (adults === 1 ? ' adult, ' : ' adults, ') + rooms + (rooms === 1 ? ' room' : ' rooms'));
}
function validate() {
const { checkin, checkout, group_adults, no_rooms } = form.elements;
checkin.setCustomValidity(!checkin.value && checkout.value ? 'Choose a check-in date too.' : '');
checkout.setCustomValidity(checkin.value && checkout.value <= checkin.value ? 'Choose a check-out after check-in.' : '');
no_rooms.setCustomValidity(+no_rooms.value > +group_adults.value ? 'Include at least one adult per room.' : '');
}
function restoreStay() {
if (!form || !editStay) return;
setupStayFields(form);
form.reset();
try { savedSearch = JSON.parse(sessionStorage.getItem(stayKey)) || {}; } catch {}
for (const field of form.querySelectorAll('input')) {
if (savedSearch[field.name]) field.value = savedSearch[field.name];
}
validate();
if (!form.checkValidity()) { form.reset(); validate(); }
if (form.checkValidity()) applyStay();
}
if (form && editStay) {
restoreStay();
editStay.addEventListener('click', () => { restoreStay(); booking.showModal(); });
form.addEventListener('input', validate);
form.addEventListener('reset', () => queueMicrotask(validate));
form.addEventListener('submit', e => {
e.preventDefault();
savedSearch = Object.fromEntries(new FormData(form));
try { sessionStorage.setItem(stayKey, JSON.stringify(savedSearch)); } catch {}
applyStay();
booking.close();
announce('Hotel searches updated');
});
}
// The optional city forecast uses the destination coordinates, never device location.
const weather = $('[data-forecast]');
weather?.addEventListener('click', async () => {
const result = weather.nextElementSibling;
result.textContent = 'Loading forecast…';
weather.disabled = true;
const params = new URLSearchParams({
latitude:weather.dataset.lat, longitude:weather.dataset.lon, timezone:'auto', forecast_days:'4',
daily:'temperature_2m_min,temperature_2m_max,precipitation_probability_max'
});
try {
const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params,
{signal:AbortSignal.timeout(7500), referrerPolicy:'no-referrer'});
if (!response.ok) throw Error('Forecast unavailable');
const {daily} = await response.json();
const rows = daily.time.map((day,i) => {
const line = document.createElement('p');
const label = new Date(day+'T12:00:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'});
const rain = daily.precipitation_probability_max[i];
line.textContent = label+' · '+daily.temperature_2m_min[i]+'–'+daily.temperature_2m_max[i]+' °C'+(rain == null ? '' : ' · Rain '+rain+'%');
return line;
});
result.replaceChildren(...rows);
weather.hidden = true;
} catch {
result.textContent = 'The forecast is unavailable. You can still check the climate guide below.';
weather.disabled = false;
}
});
// Move instead of cloning so answers (and their anchor IDs) only exist once.
const moved = new Map();
let origin = null;
function moveToReader(node) {
const marker = document.createComment('reader');
node.replaceWith(marker);
moved.set(node, marker);
readerBody.append(node);
}
function restoreReader() {
for (const [node, marker] of moved) marker.replaceWith(node);
moved.clear();
reader.classList.remove('with-photo', 'with-map');
readerBody.replaceChildren();
origin = null;
}
function read(details, target) {
if (reader.open) return;
// Native fragment navigation can expand a details element before hashchange.
// While the dialog owns the answer, keep the original row closed.
details.open = false;
origin = details;
$('#reader-title').textContent = details.dataset.title;
const map = $('summary .map', details);
if (map) {
moveToReader(map);
reader.classList.add('with-map');
}
moveToReader($('.detail', details));
reader.showModal();
reader.scrollTop = 0;
if (target && readerBody.contains(target) && target !== $('.detail [id]', readerBody)) {
reader.scrollTop = target.getBoundingClientRect().top - readerBody.getBoundingClientRect().top;
}
}
reader.addEventListener('close', () => {
// A close event can arrive after Back/Forward has already opened a new answer.
if (reader.open) return;
const panel = origin?.closest('.event-tab-panel');
restoreReader();
if (!panel) return;
if (history.state?.osDetail === location.hash) history.back();
else history.replaceState(null, '', '#' + panel.id); // Direct visit, no prior slide.
});
all('details[data-title]').forEach((el, index) => {
if (!reader.showModal || !$('.detail', el)) return;
const summary = $('summary', el);
summary.setAttribute('aria-haspopup', 'dialog');
const answer = $('.detail [id]', el);
if (!answer && !el.id) el.id = 'detail-' + (index + 1);
summary.addEventListener('click', e => {
if (e.target.closest('a,button')) return;
e.preventDefault();
const hash = '#' + encodeURIComponent(answer?.id || el.id);
if (location.hash !== hash) history.pushState({osDetail:hash}, '', hash);
read(el);
});
});
$('.zoom')?.addEventListener('click', () => {
const img = $('.hero-img').cloneNode();
img.className = 'large-photo';
img.sizes = '100vw';
reader.classList.add('with-photo');
$('#reader-title').textContent = img.alt || name;
readerBody.append(img);
reader.showModal();
});
all('dialog').forEach(dialog => {
const close = () => dialog.close();
$('[data-close]', dialog)?.addEventListener('click', close);
dialog.addEventListener('click', e => {
if (e.target !== dialog) return;
const r = dialog.getBoundingClientRect();
if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
});
});
function showPanel() {
// Restore synchronously before resolving an anchor that was inside the dialog.
if (reader.open) reader.close();
restoreReader();
const fragment = location.hash.slice(1);
let target = document.getElementById(fragment);
if (!target && fragment.includes('%')) {
try { target = document.getElementById(decodeURIComponent(fragment)); } catch {}
}
const panel = target?.closest('.event-tab-panel') || panels[0];
if (!panel) return;
panels.forEach(p => { p.hidden = p !== panel; });
tabs.forEach((a, i) => {
if (a.hash === '#' + panel.id) {
a.setAttribute('aria-current', 'location');
active = i;
} else a.removeAttribute('aria-current');
});
if (counter) $('b', counter).textContent = number(active + 1);
const detail = target?.closest('details[data-title]');
if (detail && reader.showModal && $('.detail', detail)) read(detail, target);
}
function goto(index) {
if (tabs.length < 2) return;
const tab = tabs[(index + tabs.length) % tabs.length];
tab.click();
}
tabs.forEach((a, index) => {
a.addEventListener('click', e => {
if (a.origin !== location.origin || a.pathname !== location.pathname || !a.hash || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
e.preventDefault();
if (a.hash !== location.hash) history.pushState(null, '', a.hash);
showPanel();
});
a.addEventListener('keydown', e => {
if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
e.preventDefault();
const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length-1 : index + (e.key === 'ArrowRight' ? 1 : -1);
tabs[(next + tabs.length) % tabs.length].focus();
});
});
all('[data-step]').forEach(b => b.addEventListener('click', () => goto(active + Number(b.dataset.step))));
window.addEventListener('hashchange', showPanel);
window.addEventListener('pageshow', e => { if (e.persisted) { restoreStay(); syncSaved(); showPanel(); } });
const surface = $('.event-tab-panels');
let start;
surface?.addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, {passive:true});
surface?.addEventListener('touchcancel', () => { start = null; }, {passive:true});
surface?.addEventListener('touchend', e => {
if (!start || e.touches.length || window.getSelection()?.toString()) return;
const dx = e.changedTouches[0].clientX - start.clientX;
const dy = e.changedTouches[0].clientY - start.clientY;
if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) goto(active + (dx < 0 ? 1 : -1));
start = null;
}, {passive:true});
const info = $('.partner button');
const menu = $('#menu');
const expanded = b => b?.getAttribute('aria-expanded') === 'true';
function toggle(button, state) {
if (!button) return;
button.setAttribute('aria-expanded', String(state));
if (button === menu) {
$('#site-links').classList.toggle('visible', state);
if (state) $('#site-links a').focus({preventScroll:true});
}
else button.parentElement.classList.toggle('dismissed', !state);
}
for (const button of [info, menu].filter(Boolean)) {
button.addEventListener('click', () => toggle(button, !expanded(button)));
document.addEventListener('click', e => {
if (!button.contains(e.target) && expanded(button)) toggle(button, false);
});
}
info?.addEventListener('pointerleave', () => info.parentElement.classList.remove('dismissed'));
document.addEventListener('focusin', e => {
if (expanded(menu) && e.target !== menu && !$('#site-links').contains(e.target)) toggle(menu, false);
if (expanded(info) && e.target !== info) toggle(info, false);
});
document.addEventListener('keydown', e => {
if (e.key === 'Escape') {
if (expanded(menu)) menu.focus();
toggle(menu, false);
toggle(info, false);
}
});
const save = $('#save');
function syncSaved() {
let saved = false;
try { saved = localStorage.getItem(savedKey) === 'true'; } catch {}
save.setAttribute('aria-pressed', String(saved));
$('span', save).textContent = saved ? 'Saved' : 'Save';
}
syncSaved();
save.addEventListener('click', () => {
const saved = save.getAttribute('aria-pressed') !== 'true';
try {
localStorage.setItem(savedKey, String(saved));
syncSaved();
announce(name + (saved ? ' saved on this device' : ' removed from saved items'));
} catch { announce('Saving is unavailable in this browser'); }
});
const share = $('#share-box');
const link = $('input', share);
$('#share').addEventListener('click', async () => {
if (navigator.share && matchMedia('(pointer:coarse)').matches) {
try { await navigator.share({title:document.title, url:location.href}); return; }
catch (error) { if (error.name === 'AbortError') return; }
}
link.value = location.href;
$('p', share).textContent = '';
share.showModal();
link.select();
});
$('.primary', share).addEventListener('click', async () => {
try { await navigator.clipboard.writeText(link.value); share.close(); announce('Link copied'); }
catch { link.select(); $('p', share).textContent = 'Select and copy the link above.'; }
});
showPanel();
document.documentElement.classList.add('ready');
})();
