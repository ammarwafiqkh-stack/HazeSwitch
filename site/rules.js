/* Each country's rules live here as data, so another country can be added
   without touching the rest of the app. "off" = official rule, "own" = HazeSwitch
   suggestion, "none" = no rule found. Checked 30 December 2026. */
const OWN_WARNING = { above: 180, days: 3 };
const RULES = {
  MY: {
    name: 'Malaysia', metric: 'API', unit: '', index: 'API', areaWord: 'Nearest station',
    official: 'https://eqms.doe.gov.my/APIMS/main', officialName: 'the MyEQMS page',
    leaders: 'the school head and the district education office (PPD)',
    closeLine: 200, max: 320,
    cats: [[0, 'Good'], [51, 'Moderate'], [101, 'Unhealthy'], [201, 'Very unhealthy'], [301, 'Hazardous']],
    levels: [
      { from: 0, lamp: 0, allow: ['field', 'hall', 'class'], pick: 'field',
        head: 'PE can stay on the field',
        why: 'Malaysia stops outdoor activities when the API goes above 100.',
        out: ['Can go ahead.', 'off'], ind: ['Can go ahead.', 'none'], sch: ['Open.', 'off'] },
      { from: 101, lamp: 1, allow: ['hall', 'class'], pick: 'hall',
        head: 'Move PE off the field',
        why: 'The API is above 100, so outdoor activities must stop.',
        out: ['Stop all outdoor activities.', 'off'],
        ind: ['Light activity in the hall, or a classroom lesson if the hall is taken. Let pupils with asthma rest.', 'own'],
        sch: ['Open. Closure starts at 200.', 'off'] },
      { from: 200, lamp: 2, allow: [], close: true,
        head: 'Recommend closing school',
        why: 'The API has reached 200, the level at which Malaysia closes schools. The school and the ministry decide.',
        out: ['Stop all outdoor activities.', 'off'],
        ind: ['No PE. Keep pupils inside until the school decides.', 'own'],
        sch: ['Close, with lessons from home where suitable.', 'off'] }
    ]
  },
  SG: {
    name: 'Singapore', metric: 'PM2.5', unit: 'µg/m³', index: 'PSI', areaWord: 'Region',
    official: 'https://www.haze.gov.sg', officialName: 'haze.gov.sg',
    leaders: 'the principal',
    closeLine: 301, max: 380,
    cats: [[0, 'Normal'], [56, 'Elevated'], [151, 'High'], [251, 'Very high']],
    levels: [
      { from: 0, lamp: 0, allow: ['field', 'hall', 'class'], pick: 'field',
        head: 'PE can stay on the field',
        why: 'Singapore starts limiting outdoor activity when one-hour PM2.5 reaches 56.',
        out: ['Can go ahead.', 'none'], ind: ['Can go ahead.', 'none'], sch: ['Open.', 'off'] },
      { from: 56, lamp: 1, allow: ['field', 'hall', 'class'], pick: 'hall',
        head: 'Move PE to the hall',
        why: 'PM2.5 is elevated, so long or strenuous outdoor activity should be avoided. Moving to the hall is the HazeSwitch suggestion.',
        out: ['Avoid long or strenuous activity.', 'off'],
        ind: ['Light exercise may continue. Excuse pupils who are unwell.', 'off'], sch: ['Open.', 'off'] },
      { from: 151, lamp: 1, allow: ['hall', 'class'], pick: 'hall', gentle: true,
        head: 'Move PE indoors and keep it gentle',
        why: 'PM2.5 is high, so pupils should stay indoors and avoid strenuous activity.',
        out: ['Avoid. Move it indoors, cancel or postpone.', 'off'],
        ind: ['No strenuous activity.', 'off'], sch: ['Open.', 'off'] },
      { from: 251, lamp: 2, allow: ['class'], pick: 'class',
        head: 'Stop PE and use a classroom',
        why: 'PM2.5 is very high, so all physical activity is suspended.',
        out: ['Suspended.', 'off'], ind: ['All physical activity is suspended.', 'off'],
        sch: ['Open, with lessons scaled down.', 'off'] }
    ],
    forecastAt: 301
  }
};
/* Demo stories: sample numbers only. h = hours, v = reading by hour,
   x = PSI by hour (Singapore), past = highest reading on earlier days. */
const DEMO = {
  MY: {
    normal: { h: [7,8,9,10,11,12,13], v: [42,44,47,52,55,54,51], past: [48,55,46], stop: 3 },
    switch: { h: [7,8,9,10,11,12,13], v: [78,84,92,98,128,156,149], past: [62,81,97], stop: 5 },
    three:  { h: [7,8,9,10,11,12,13], v: [172,176,179,183,188,190,187], past: [96,186,191], stop: 3 },
    close:  { h: [7,8,9,10,11,12,13], v: [178,185,192,197,204,212,218], past: [118,152,176], stop: 4 }
  },
  SG: {
    normal: { h: [7,8,9,10,11,12,13], v: [9,11,14,16,15,12,11], x: [38,38,39,40,41,41,40], past: [42,45,40], stop: 3 },
    switch: { h: [7,8,9,10,11,12,13], v: [28,36,44,52,71,96,90], x: [64,66,69,73,78,84,88], past: [55,61,70], stop: 5 },
    three:  { h: [7,8,9,10,11,12,13], v: [112,121,128,134,139,136,130], x: [174,177,179,183,186,188,189], past: [98,185,192], stop: 3 },
    close:  { h: [12,13,14,15,16,17,18], v: [172,188,201,216,228,236,242], x: [212,219,228,236,245,252,258], past: [120,158,177], stop: 6, forecast: 318, forecastFrom: 18 }
  }
};
const STORIES = [['normal','Normal day'],['switch','PE switch'],['three','Three-day warning'],['close','School closure'],['own','Set your own readings']];

function catOf(country, v) { let c = ''; for (const [n, t] of RULES[country].cats) if (v >= n) c = t; return c; }
/* The one place where a reading becomes advice. */
function evaluate(country, value, days, forecast) {
  const R = RULES[country]; let i = 0;
  R.levels.forEach((l, n) => { if (value >= l.from) i = n; });
  const last = days.slice(-OWN_WARNING.days);
  const warn = last.length === OWN_WARNING.days && last.every(d => d[1] != null && d[1] > OWN_WARNING.above);
  return { i, level: R.levels[i], warn, forecastClose: !!R.forecastAt && forecast >= R.forecastAt };
}

/* ---- Hostel screen: reading + trend + where the student is = one mode ----
   warnLine: where outdoor limits start. step: smallest change over 3 hours that
   counts as rising or falling. near: how close to a line counts as close. The
   modes and the trend estimate are HazeSwitch's own, not an official system. */
const HOSTEL = { near: 10, MY: { warnLine: 101, closeLine: 200, step: 5 }, SG: { warnLine: 56, closeLine: null, step: 10 } };
const MODES = {
  normal:  { home: 'Normal mode', hostel: 'Normal mode' },
  watch:   { home: 'Watch mode', hostel: 'Watch mode' },
  indoor:  { home: 'Indoor mode', hostel: 'Indoor mode' },
  prepare: { home: 'Get ready mode', hostel: 'Get ready mode' },
  stay:    { home: 'Stay home mode', hostel: 'Stay in hostel mode' }
};
function trendOf(country, v, ago) {
  if (v == null || ago == null) return { dir: 'unknown', by: 0 };
  const by = v - ago, step = HOSTEL[country].step;
  return { dir: by >= step ? 'rising' : by <= -step ? 'falling' : 'steady', by };
}
function hostelMode(country, v, ago, E) {
  const H = HOSTEL[country], m = RULES[country].metric, t = trendOf(country, v, ago);
  const heading = line => t.dir === 'rising' && v + t.by >= line, near = line => v >= line - HOSTEL.near;
  const soon = (line, what) => (heading(line) ? `If it keeps rising like this, it could reach ${line} in about 3 hours. ` : `The ${m} is close to ${line}. `) + what;
  if (E.level.close) return { mode: 'stay', t, why: 'The API is in the closure range, 200 and above. The school and the ministry decide.' };
  if (E.forecastClose) return { mode: 'prepare', t, why: 'Tomorrow\'s PSI forecast is hazardous. The ministry considers closing schools at that level.' };
  if (!E.level.lamp) return heading(H.warnLine) || near(H.warnLine)
    ? { mode: 'watch', t, why: soon(H.warnLine, 'Outdoor limits start there.') }
    : { mode: 'normal', t, why: `The ${m} is below ${H.warnLine}, where outdoor limits start.` };
  if (H.closeLine && (heading(H.closeLine) || near(H.closeLine))) return { mode: 'prepare', t, why: soon(H.closeLine, 'Schools close at 200 and above.') };
  if (E.warn) return { mode: 'prepare', t, why: `The highest ${RULES[country].index} has been above ${OWN_WARNING.above} for three days in a row.` };
  return { mode: 'indoor', t, why: `The ${m} is ${H.warnLine} or above, where outdoor limits start.` };
}
if (typeof module !== 'undefined') module.exports = { RULES, DEMO, evaluate, catOf, trendOf, hostelMode };
