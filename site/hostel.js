/* The Hostel screen. app.js works out the reading (X) and the rule level (E);
   rules.js turns them into a mode; this file only shows it. */
{
const $ = id => document.getElementById(id);
const TAG = { off: ['off', 'Official rule'], own: ['own', 'HazeSwitch suggestion'], none: ['none', 'No haze limit found'],
  min: ['off', 'Education Minister\'s advice, 12 Oct 2026'], moh: ['off', 'Health Ministry advice'] };
/* What the student does, and what the parent is told. MY and SG differ only where a rule does. */
const STUDENT = {
  normal:  { home: ['Carry on as normal.', 'own'], hostel: ['Follow the normal hostel routine.', 'own'] },
  watch:   { home: ['Plan indoor activities for later today.', 'own'], hostel: ['Plan evening sports for an indoor space.', 'own'] },
  indoor:  { home: ['Stay indoors as much as possible.', 'own'], hostel: ['Stay inside the hostel block after class. Keep windows closed if the rooms stay cool enough.', 'own'] },
  prepare: { home: ['Get books and devices ready in case lessons move home.', 'own'], hostel: ['Stay inside the hostel block. Wardens check masks, medicine and drinking water.', 'own'] },
  stay:    { home: ['Stay home and indoors. Wait for the school\'s notice.', 'own'], hostel: ['Stay in the hostel if school closes, as long as it is safe there.', 'min'] }
};
const PARENT = {
  normal:  { home: 'No haze limits are needed now. Your child can carry on as normal.', hostel: 'No haze limits are needed now. Your child is following the normal hostel routine.' },
  watch:   { home: 'The air may get worse today. Please plan indoor activities for your child.', hostel: 'The air may get worse today. Evening sports at the hostel may move indoors.' },
  indoor:  { home: 'Please keep your child indoors as much as possible.', hostel: 'Your child will stay inside the hostel block after class.' },
  prepare: { home: 'The haze has not closed school. Please have books and devices ready in case lessons move home.', hostel: 'The haze has not closed school. Your child will stay inside the hostel block while we get ready in case it does.' },
  stay:    { home: 'The API is in the closure range, 200 and above. Please keep your child home and indoors, and wait for the school\'s notice.',
             hostel: 'The API is in the closure range, 200 and above. If school closes, the Education Minister\'s advice is that hostel students stay in the hostel as long as it is safe. Please check with the hostel before you travel to collect your child.' }
};
const TREND = { rising: 'Rising', falling: 'Falling', steady: 'Steady', unknown: 'Not known yet' };
const win = (x, y) => `<rect x="${x}" y="${y}" width="26" height="30" rx="2" fill="#ffd98a"/><path d="M${x + 13} ${y}v30" stroke="#8a4b32" stroke-width="3"/>`;
const PIC = {
  hostel: `<path d="M50 96h320v204H50z" fill="#fff6e4"/><path d="M36 98l174-46 174 46z" fill="#c4553d"/>${[0,1,2].map(f => [0,1,2,3,4,5].map(i => win(76 + i * 48, 114 + f * 58)).join('') + `<path d="M50 ${152 + f * 58}h320" stroke="#d9c7a3" stroke-width="5"/>`).join('')}<path d="M192 262h36v38h-36z" fill="#8a4b32"/>`,
  home: `<path d="M100 160h220v140H100z" fill="#fff6e4"/><path d="M74 164L210 74l136 90z" fill="#c4553d"/>${win(130, 192)}${win(264, 192)}<path d="M190 222h42v78h-42z" fill="#8a4b32"/>`
};
let demoAck = null, c = null;   // c: what is on screen now
const wa = t => 'https://wa.me/?text=' + encodeURIComponent(t);

function drawHostel(X, E, o) {
  const loc = o.S.loc === 'home' ? 'home' : 'hostel', H = X.ok ? hostelMode(X.c, X.v, X.ago, E) : null, m = H && H.mode, t = H ? H.t : trendOf(X.c, null);
  document.querySelectorAll('[data-loc]').forEach(b => b.setAttribute('aria-pressed', b.dataset.loc === loc));
  $('locKnob').style.transform = `translateX(${loc === 'home' ? 0 : 100}%)`;
  $('hostel').dataset.mode = m || 'none';
  // aria-live reads out every write, so only write when the words change
  const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
  put('hoMode', m ? MODES[m][loc] : 'No mode yet');
  put('hoWhy', m ? H.why : 'HazeSwitch needs a reading less than three hours old.');
  const span = t.dir === 'unknown' ? 'Needs readings 3 hours apart' : t.by ? `${t.by > 0 ? 'Up' : 'Down'} ${Math.abs(t.by)} in 3 hours` : 'No change in 3 hours';
  $('hoIn').innerHTML = `<div><dt>${X.R.metric} now</dt><dd>${X.v ?? '–'}${X.v != null && X.R.unit ? ' ' + X.R.unit : ''}<small id="hoWhen"></small></dd></div><div><dt>Trend</dt><dd>${TREND[t.dir]}<small>${span}</small></dd></div>`;
  $('hoWhen').textContent = [X.v != null && catOf(X.c, X.v), o.live && X.place, X.when].filter(Boolean).join('. ');
  const haze = m ? { normal: 0, watch: .25, indoor: .5, prepare: .62, stay: .75 }[m] : .2;
  $('hoPic').innerHTML = `<svg viewBox="0 0 420 300">${PIC[loc]}<rect width="420" height="300" fill="var(--bg)" opacity="${haze}"/></svg>`;
  $('hoMsgB').hidden = !m; $('hoNone').hidden = !!m; $('hoRows').hidden = $('hoNote').hidden = !m;
  c = null; if (!m) return;

  const L = E.level, lines = [PARENT[m][loc]];
  if (L.lamp && m !== 'stay') lines.unshift(X.c === 'MY' ? 'Outdoor activities are stopped.' : `Outdoor activities: ${L.out[0].charAt(0).toLowerCase() + L.out[0].slice(1)}`);
  if (m !== 'normal') lines.push('If your child has asthma or feels unwell, please tell the ' + (loc === 'home' ? 'school.' : 'warden.'));
  const text = `${o.head()}${loc === 'home' ? 'For parents of students at home' : 'For parents of hostel students'}\n\n*${MODES[m][loc]}*\nAir: ${o.reading()}${t.dir === 'unknown' ? '' : `, ${TREND[t.dir].toLowerCase()}`}\n\n${lines.join('\n')}\n\nPlease reply "Saya Faham" (I understand).`;
  $('hoMsg').textContent = text.replace(/\*/g, '');
  $('hoWa').href = wa(text);
  const rows = [['Outdoors', L.out], ['School', E.forecastClose ? ['Closure is considered for tomorrow. Wait for the ministry\'s announcement.', 'off'] : L.sch], ['Student', STUDENT[m][loc]]];
  if (L.lamp && X.c === 'MY') rows.push(['Mask', ['Wear an N95 mask if you have to go outside.', 'moh']]);
  $('hoRows').innerHTML = rows.map(([k, [x, g]]) => `<div><dt>${k}</dt><dd>${x}<br><span class="tag ${TAG[g][0]}">${TAG[g][1]}</span></dd></div>`).join('');
  $('hoNote').textContent = 'The modes are HazeSwitch\'s own, not an official system. The school and the ministry decide.';

  // An acknowledgement belongs to one message: a new mode, place, day or location asks again.
  const key = [o.live ? o.S.station[X.c] + o.today : o.story, X.c, m, loc].join('|');
  c = { key, o, text, label: MODES[m][loc], redraw: () => drawHostel(X, E, o) };
  const a = o.live ? o.S.ack : demoAck, yes = a && a.key === key;
  $('faham').hidden = !!yes; $('fahamDone').hidden = !yes;
  if (yes) {
    $('fahamDone').innerHTML = `<b>Saya Faham</b>, pressed at ${a.at}.<div class="act"><a class="btn" target="_blank" rel="noopener">Send reply to the school</a><button class="btn line">Undo</button></div>`;
    $('fahamDone').querySelector('a').href = wa(`${o.head()}Saya Faham (I understand).\nMessage: ${c.label}, ${o.reading()}`);
  } else $('fahamDone').innerHTML = '';
}
function hostelReset() { demoAck = null; }
const setAck = a => { if (!c) return; if (c.o.live) { c.o.S.ack = a; c.o.save(); } else demoAck = a; c.redraw(); };
$('faham').onclick = () => { setAck({ key: c.key, at: c.o.now() }); $('fahamDone').querySelector('a').focus(); };
$('fahamDone').onclick = e => { if (e.target.closest('button')) { setAck(null); $('faham').focus(); } };
$('hoCopy').onclick = async () => {
  let t = 'Copied'; try { await navigator.clipboard.writeText(c.text); } catch (e) { t = 'Could not copy'; }
  $('hoCopy').textContent = t; setTimeout(() => $('hoCopy').textContent = 'Copy message', 1800);
};
}
