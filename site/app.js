{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const STALE_H = 3, KEY = 'hazeswitch1';
const TAGS = { off: ['off', 'Official rule'], own: ['own', 'HazeSwitch suggestion'], none: ['none', 'No haze limit found'] };
const VENUE = { field: 'on the field', hall: 'in the hall', class: 'in the classroom' };
let S = { country: 'MY', station: { MY: 'CA16W', SG: 'SG-central' }, school: '', klass: '', manual: {}, plan: {} };
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
let mode = 'live', view = 'pe', data = null, loadErr = false, msgFor = 'all', timer = null, lastMsg = '', stationShown = '';
let demo = { story: 'normal', step: 0, plan: null, own: { MY: [186, 191, 184, 170], SG: [185, 192, 184, 134, 200, 120] } };

/* ---- time: every reading is in Malaysia / Singapore time, UTC+8 ---- */
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const hr = h => h === 0 ? '12 am' : h < 12 ? h + ' am' : h === 12 ? '12 pm' : (h - 12) + ' pm';
const local8 = t => new Date(t + 8 * 36e5).toISOString();
const today8 = () => local8(Date.now()).slice(0, 10);
const nice = d => `${+d.slice(8, 10)} ${MON[+d.slice(5, 7) - 1]}`;
const clock = iso => { const h = +iso.slice(11, 13), m = iso.slice(14, 16); return `${h % 12 || 12}:${m} ${h < 12 ? 'am' : 'pm'}`; };

/* ---- one shape for live and demo ---- */
function context() {
  const c = S.country, R = RULES[c];
  if (mode === 'demo') {
    if (demo.story === 'own') {
      const o = demo.own[c], idx = o[2], v = c === 'MY' ? o[2] : o[3];
      return { c, R, v, ago: c === 'MY' ? o[3] : o[5], index: idx, hours: [], days: [['Two days ago', o[0]], ['Yesterday', o[1]], ['Today', idx]], forecast: c === 'SG' ? o[4] : null, when: 'Sample reading set by you', time: '', place: 'Demo area', ok: true };
    }
    const d = DEMO[c][demo.story], i = demo.step, seen = (d.x || d.v).slice(0, i + 1);
    return { c, R, v: d.v[i], ago: d.v[i - 3], index: (d.x || d.v)[i], hours: d.h.map((h, n) => [hr(h), d.v[n], n === i ? 'now' : n > i ? 'later' : '']),
      days: [...d.past.map((p, n) => [['3 days ago', '2 days ago', 'Yesterday'][n], p]), ['Today', Math.max(...seen)]],
      forecast: d.forecast && d.h[i] >= d.forecastFrom ? d.forecast : null, when: `Sample reading, ${hr(d.h[i])}`, time: hr(d.h[i]), place: 'Demo area', ok: true };
  }
  const st = data && data[c].find(s => s.id === S.station[c]);
  if (!st) return { c, R, v: null, hours: [], days: [], place: '', ok: false, gone: true };
  const place = c === 'SG' ? `${st.name} Singapore` : `${st.name}, ${st.state}`;
  const m = S.manual[st.id], fresh = m && Date.now() - m.t < STALE_H * 36e5;
  const age = st.at ? (Date.now() - Date.parse(st.at + '+08:00')) / 36e5 : 1e9;
  const useM = fresh && !(age < STALE_H && Date.parse(st.at + '+08:00') > m.t);
  const t8 = today8(), have = Object.fromEntries(st.days), days = [];
  for (let i = 6; i >= 0; i--) { const d = local8(Date.now() - i * 864e5).slice(0, 10); days.push([d, have[d] ?? null]); }
  const k = days[6];
  if (useM && c === 'MY' && local8(m.t).slice(0, 10) === t8) k[1] = Math.max(k[1] ?? 0, m.v);
  return { c, R, st, place, days: days.map(([d, p]) => [d === t8 ? 'Today' : nice(d), p]),
    hours: st.hours.slice(-12).map(([t, v], i, a) => [hr(+t.slice(11, 13)), v, i === a.length - 1 && !useM ? 'now' : '']),
    ago: useM ? null : st.hours.find(h => h[0] === local8(Date.parse(st.at + '+08:00') - 3 * 36e5).slice(0, 19))?.[1],
    v: useM ? m.v : st.v, index: c === 'SG' ? st.psi : st.v, age, manual: useM, forecast: null,
    time: useM ? clock(local8(m.t)) : st.at ? `${hr(+st.at.slice(11, 13))}, ${nice(st.at)}` : '',
    when: useM ? `Entered by you at ${clock(local8(m.t))}` : st.at ? `Official reading, ${hr(+st.at.slice(11, 13))}, ${nice(st.at)}` : 'No reading saved',
    ok: useM || (st.v != null && age < STALE_H) };
}
const getPlan = x => {
  if (mode === 'demo') return demo.plan;
  const p = S.plan[S.station[x.c]]; return p && p.d === today8() ? p : null;
};
const setPlan = p => { if (mode === 'demo') demo.plan = p; else { const k = S.station[S.country]; if (p) S.plan[k] = p; else delete S.plan[k]; save(); } };

/* ---- draw ---- */
let X, E;
function render() {
  X = context(); const { c, R } = X, ok = X.ok, has = X.v != null;
  E = has ? evaluate(c, X.v, X.days, X.forecast) : null;
  const L = E && E.level; let plan = getPlan(X);
  const valid = ok && plan && (plan.close ? (L.close || E.forecastClose) : L.allow.includes(plan.venue));
  const venue = valid && plan.venue ? plan.venue : 'field';
  $('demobar').hidden = mode !== 'demo'; $('lState').hidden = mode === 'demo' || c === 'SG'; $('lStation').hidden = mode === 'demo'; $('lsName').textContent = R.areaWord;
  document.querySelectorAll('#scen button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === demo.story));
  drawScene(venue, has ? Math.min(.94, Math.max(0, (X.v - (c === 'MY' ? 45 : 25)) / (c === 'MY' ? 165 : 230))) : 0);
  // lamps run red, amber, green from the top, like a real traffic light
  const lamps = [...document.querySelectorAll('.lamps i')]; lamps.forEach(e => e.className = '');
  if (ok) lamps[2 - L.lamp].className = ['green', 'amber', 'red'][L.lamp];
  $('num').innerHTML = `${has ? X.v : '–'}<small>${R.metric}${R.unit ? ' ' + R.unit : ''}</small>`;
  $('cat').textContent = has ? catOf(c, X.v) + (c === 'SG' && !X.manual ? `, 24-hour PSI ${X.index}` : '') : 'No reading';
  $('when').textContent = (X.place && mode === 'live' ? X.place + '. ' : '') + (X.when || '');
  document.querySelectorAll('.sw button').forEach(b => {
    const v = b.dataset.v, can = ok && L.allow.includes(v);
    b.disabled = !can; b.setAttribute('aria-pressed', v === venue);
    b.querySelector('span').textContent = !ok ? '' : valid && plan.venue === v ? 'Confirmed' : !can ? 'Not advised' : v === L.pick ? 'Recommended' : '';
  });
  document.querySelector('.sw').classList.toggle('off', !!(ok && L.close)); $('strip').classList.toggle('empty0', !!(ok && L.close));
  // stale or missing
  const need = mode === 'live' && (!ok);
  $('stale').hidden = !need;
  if (need) {
    $('staleT').textContent = loadErr ? 'The saved readings did not load' : !data ? 'Loading the readings' : !has ? 'This station has no reading' : 'This reading is not current';
    $('staleP').innerHTML = !data && !loadErr ? '' : `${has ? `It is ${X.age < 48 ? Math.floor(X.age) + ' hours' : Math.floor(X.age / 24) + ' days'} old, so HazeSwitch gives no advice from it. ` : ''}Look at <a href="${R.official}" target="_blank" rel="noopener">${R.officialName}</a> and type in what it shows${data ? '' : '. You can also try again later'}.`;
    $('manual').hidden = !X.st; $('manL').textContent = `${R.metric} now${R.unit ? ' (' + R.unit + ')' : ''}`;
  }
  // three-day warning
  const warn = ok && E.warn; $('warn').hidden = !warn;
  if (warn) {
    $('warnT').textContent = `Three days above ${OWN_WARNING.above}: should school stay open?`;
    $('warnP').textContent = `The highest ${R.index} was ${X.days.slice(-3).map(d => d[1]).join(', ')} over the last three days. ` + (L.close ? 'Today has also reached the official closure level.' : E.forecastClose ? 'Tomorrow is also forecast to be hazardous.' : c === 'MY' ? 'Malaysia closes schools at 200, so school is officially still open. Ask school leaders to review it.' : 'Singapore decides from the next day\'s PSI forecast, so school is officially still open. Ask school leaders to review it.');
  }
  // decision
  const close = ok && (L.close || E.forecastClose);
  $('head').textContent = !ok ? 'Waiting for a current reading' : E.forecastClose ? 'Tomorrow, school may close' : L.head;
  $('why').textContent = !ok ? 'HazeSwitch only advises on a reading less than three hours old.' : E.forecastClose ? `The 24-hour PSI forecast for tomorrow is ${X.forecast}, which is hazardous. The Ministry of Education will consider closing schools and moving to home-based learning.` : L.why;
  const conf = valid && !plan.close && plan.venue, btn = [];
  if (ok && close) { if (!(valid && plan.close)) btn.push(['close', L.close ? 'Recommend closure to school leaders' : 'Alert school leaders', 'red']); }
  else if (ok && !conf) {
    btn.push([L.pick, L.pick === 'field' ? 'Confirm PE on the field' : L.pick === 'hall' ? 'Switch PE to the hall' : 'Switch to a classroom lesson', '']);
    if (L.pick === 'hall') btn.push(['class', 'Hall is taken, use a classroom', 'line']);
  }
  $('act').innerHTML = btn.map(b => `<button class="btn ${b[2]}" data-go="${b[0]}">${b[1]}</button>`).join('');
  const changed = ok && plan && !valid;
  $('done').hidden = !(valid || changed); $('undo').hidden = changed;
  $('doneT').textContent = changed ? 'The air has changed since you confirmed. Please choose again.' : valid ? plan.close ? (L.close ? 'Your recommendation to close is written below. The school and the ministry decide.' : 'Your alert to school leaders is written below. The ministry decides on closure.') : `You confirmed PE ${VENUE[plan.venue]}${plan.at ? ' at ' + plan.at : ''}.` : '';
  $('done').style.background = changed ? 'var(--stop2)' : '';
  $('rows').innerHTML = !ok ? '' : [['Outdoors', L.out], ['Indoors', L.ind], ['School', E.forecastClose ? ['Closure is considered for tomorrow. Wait for the ministry\'s announcement.', 'off'] : L.sch]]
    .map(([t, [x, k]]) => `<div><dt>${t}</dt><dd>${x}<br><span class="tag ${TAGS[k][0]}">${TAGS[k][1]}</span></dd></div>`).join('')
    + (c === 'SG' && mode === 'live' ? `<div><dt>Tomorrow</dt><dd>HazeSwitch cannot read the PSI forecast yet. Check <a href="${R.official}" target="_blank" rel="noopener">${R.officialName}</a> each evening.</dd></div>` : '');
  // hours
  const own = mode === 'demo' && demo.story === 'own';
  $('hours').closest('section').hidden = own || !X.hours.length; $('playRow').hidden = own;
  $('hoursT').textContent = mode === 'demo' ? `${R.metric} through the day` : `${R.metric} in the last 12 hours`;
  const f = document.activeElement?.dataset?.h;
  $('hours').innerHTML = X.hours.map(([t, v, k], i) => mode === 'demo' ? `<button data-h="${i}" class="${k}" aria-label="${t}">${t}<b>${v}</b></button>` : `<div class="${k}">${t}<b>${v ?? '–'}</b></div>`).join('');
  if (f) document.querySelector(`[data-h="${f}"]`)?.focus();
  $('hoursN').textContent = mode === 'demo' ? 'Tap an hour to jump to it.' : X.hours.some(h => h[1] == null) ? 'A dash means that the station sent no reading.' : '';
  if (mode === 'live') $('hours').scrollLeft = 9999;
  $('play').textContent = timer ? 'Pause' : 'Play the day';
  // days
  $('daysT').textContent = `Highest ${R.index} each day`;
  const top = Math.max(230, ...X.days.map(d => d[1] || 0)) * 1.04, H = 130, D = X.days;
  $('days').innerHTML = D.map(([t, p]) => `<div class="${p > OWN_WARNING.above ? 'over' : ''}"><b>${p ?? '–'}</b><i style="height:${p ? p / top * H : 0}px"></i><span>${D.length > 4 ? t.replace(/ \w+$/, '') : t}</span></div>`).join('') + `<div class="lim" style="height:0;display:block;bottom:${36 + OWN_WARNING.above / top * H}px"><em>Warning line 180</em></div>`;
  $('days').parentElement.hidden = !D.length;
  $('daysN').textContent = `Three red days in a row, today included, bring up the HazeSwitch early warning.`;
  drawMsg(valid ? plan : null, warn || close);
  if (view === 'hostel') drawHostel(X, E, { S, save, live: mode === 'live', story: demo.story, head, reading, today: today8(), now: () => clock(local8(Date.now())) });
}
function drawMsg(plan, leadOk) {
  if (msgFor === 'all' && plan?.close) msgFor = 'lead';
  document.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === msgFor));
  const t = msgFor === 'all' ? allMsg(plan) : leadOk ? leadMsg() : '';
  $('msgB').hidden = !t; $('msgE').hidden = !!t;
  $('msgE').textContent = msgFor === 'all' ? E?.level.close ? 'There is no PE to announce at this level. Use the message for school leaders.' : 'Confirm where PE will be and the message is written here.' : 'This message is for closure and the three-day warning. There is nothing to raise right now.';
  if (t !== lastMsg) { $('msg').value = t; lastMsg = t; } link();
}
const link = () => $('wa').href = 'https://wa.me/?text=' + encodeURIComponent($('msg').value);
const head = () => (mode === 'demo' ? '[DEMO, sample reading, not real]\n' : '') + `*HazeSwitch${S.school ? ' | ' + S.school : ''}*\n`;
const reading = () => `${X.R.metric} ${X.v}${X.R.unit ? ' ' + X.R.unit : ''} (${catOf(X.c, X.v)})${mode === 'live' ? `, ${X.place}` : ''}${X.time ? `, ${X.time}` : ''}`;
function allMsg(p) {
  if (!p || p.close) return '';
  const k = S.klass || 'our class', L = E.level;
  const what = p.venue === 'field' ? `PE for ${k} goes ahead on the field.` : p.venue === 'hall' ? `PE for ${k} moves to the hall. ${L.gentle ? 'Activity will be gentle.' : L.lamp ? 'Activity will be light.' : ''}`.trim() : `PE for ${k} becomes a classroom lesson.`;
  const care = L.lamp ? '\nPupils with asthma or who feel unwell should tell their teacher.' : '';
  return `${head()}Air today: ${reading()}\n\n${what}${L.lamp && p.venue !== 'field' ? ' Please do not wait on the field.' : ''}${care}`;
}
function leadMsg() {
  const R = X.R, L = E.level, close = L.close || E.forecastClose, out = [`${head()}For ${R.leaders}`, `Air today: ${reading()}`, ''];
  if (L.close) out.push('The API has reached 200, the level at which Malaysia closes schools. I recommend closing school and moving to lessons from home where suitable.');
  if (E.forecastClose) out.push(`Tomorrow's 24-hour PSI forecast is ${X.forecast} (hazardous). MOE considers school closure at this level. Please watch for its announcement and prepare for home-based learning.`);
  if (E.warn) out.push(`${close ? '\n' : ''}The highest ${R.index} has been above 180 for three days in a row (${X.days.slice(-3).map(d => d[1]).join(', ')}). This is a HazeSwitch early warning, not an official closure rule. ${close ? '' : 'Could we review whether school should stay open?'}`.trimEnd());
  out.push('', 'The decision is yours and the ministry\'s.');
  return out.join('\n');
}

/* ---- controls ---- */
const opts = (el, list, v) => { el.innerHTML = list.map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join(''); el.value = v; };
function places() {
  opts($('country'), Object.entries(RULES).map(([k, r]) => [k, r.name]), S.country);
  if (!data) return;
  const list = data[S.country]; let cur = list.find(s => s.id === S.station[S.country]) || list[0]; S.station[S.country] = cur.id;
  opts($('state'), [...new Set(list.map(s => s.state))].map(s => [s, s]), cur.state);
  opts($('station'), list.filter(s => s.state === cur.state).map(s => [s.id, s.name]), cur.id);
}
function sliders() {
  const o = demo.own[S.country], R = RULES[S.country];
  const n = S.country === 'MY' ? ['Two days ago (API)', 'Yesterday (API)', 'Now (API)'] : ['Two days ago (PSI)', 'Yesterday (PSI)', 'Today (PSI)', 'Now (PM2.5)', 'Forecast for tomorrow (PSI)'];
  if (view === 'hostel') n.push(S.country === 'MY' ? '3 hours ago (API)' : '3 hours ago (PM2.5)');
  $('sliders').hidden = demo.story !== 'own';
  $('sliders').innerHTML = n.map((t, i) => `<label>${t}: <b id="o${i}">${o[i]}</b><input type="range" id="r${i}" data-r="${i}" min="0" max="${R.max}" value="${o[i]}"></label>`).join('');
}
const stop = () => { clearInterval(timer); timer = null; };
function story(s) { stop(); demo.story = s; demo.step = 0; demo.plan = null; msgFor = 'all'; hostelReset(); sliders(); render(); }
$('scen').innerHTML = STORIES.map(([k, t]) => `<button data-s="${k}">${t}</button>`).join('');
$('scen').onclick = e => { const b = e.target.closest('[data-s]'); if (b) story(b.dataset.s); };
$('sliders').oninput = e => { const i = e.target.dataset.r; demo.own[S.country][i] = +e.target.value; $('o' + i).textContent = e.target.value; render(); };
$('hours').onclick = e => { const b = e.target.closest('[data-h]'); if (b) { stop(); if (+b.dataset.h < demo.step) { demo.plan = null; msgFor = 'all'; } demo.step = +b.dataset.h; render(); } };
$('play').onclick = () => {
  if (timer) { stop(); return render(); }
  const d = DEMO[S.country][demo.story], end = d.h.length - 1;
  if (demo.step >= end) { demo.step = 0; demo.plan = null; msgFor = 'all'; }
  const until = demo.step < d.stop ? d.stop : end;   // stops at the moment that needs a decision
  timer = setInterval(() => { demo.step++; if (demo.step >= until) stop(); render(); }, 1300); render();
};
$('reset').onclick = () => story(demo.story);
function go(v) {
  if (mode === 'demo') stop();
  setPlan(v === 'close' ? { close: true, d: today8() } : { venue: v, d: today8(), at: mode === 'demo' ? X.time : clock(local8(Date.now())) });
  msgFor = v === 'close' ? 'lead' : 'all'; render();
  if (v === 'close') toMsg();
}
const toMsg = () => $('msgSec').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
$('act').onclick = e => { const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); };
document.querySelector('.sw').onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled) go(b.dataset.v); };
$('undo').onclick = () => { setPlan(null); msgFor = 'all'; render(); };
$('warnB').onclick = () => { stop(); msgFor = 'lead'; render(); toMsg(); };
document.querySelector('.seg').onclick = e => { const b = e.target.closest('[data-m]'); if (b) { msgFor = b.dataset.m; render(); } };
$('msg').oninput = link;
document.querySelector('.loc').onclick = e => { const b = e.target.closest('[data-loc]'); if (b) { S.loc = b.dataset.loc; save(); render(); } };
$('copy').onclick = async () => { let t = 'Copied'; try { await navigator.clipboard.writeText($('msg').value); } catch (e) { $('msg').select(); t = 'Press and hold to copy'; } $('copy').textContent = t; setTimeout(() => $('copy').textContent = 'Copy message', 1800); };
$('country').onchange = e => { S.country = e.target.value; save(); places(); if (mode === 'demo') story(demo.story); else render(); };
$('state').onchange = e => { S.station[S.country] = data[S.country].find(s => s.state === e.target.value).id; save(); places(); render(); };
$('station').onchange = e => { S.station[S.country] = e.target.value; save(); render(); };
for (const k of ['school', 'klass']) { $(k).value = S[k]; $(k).oninput = e => { S[k] = e.target.value; save(); render(); }; }
$('manual').onsubmit = e => { e.preventDefault(); const v = $('manV').valueAsNumber; if (v >= 0) { S.manual[S.station[S.country]] = { v: Math.round(v), t: Date.now() }; save(); $('manV').value = ''; render(); } };
function route() {
  const h = location.hash.slice(1); stop(); mode = h === 'demo' || h === 'hostel-demo' ? 'demo' : 'live'; view = h.startsWith('hostel') ? 'hostel' : 'pe'; const r = h === 'rules', ho = view === 'hostel';
  $('app').hidden = r; $('rules').hidden = !r; $('scene').hidden = $('peCol').hidden = $('lKlass').hidden = ho; $('hostel').hidden = $('hoCol').hidden = $('hoSrc').hidden = !ho; msgFor = 'all';
  document.querySelectorAll('nav a').forEach(a => a.getAttribute('href') === '#' + (r ? 'rules' : ho ? view : mode) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  document.querySelectorAll('#hoSrc a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  if (mode === 'demo') sliders(); if (!r) render(); scrollTo(0, 0);
}
addEventListener('hashchange', route);
async function load() {
  try { const r = await fetch('readings.json', { cache: 'no-store' }); if (!r.ok) throw 0; data = await r.json(); loadErr = false; } catch (e) { loadErr = !data; }
  places(); if (mode === 'live' && $('rules').hidden) render();
}
places(); route(); load(); setInterval(load, 10 * 60e3);
}
