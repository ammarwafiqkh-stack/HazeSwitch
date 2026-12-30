/* The three drawings: field, hall, classroom. Haze is one opacity value. */
{
const skin = ['#8d5a3b','#c98f63','#a87048','#e0ad82'];
/* a: arms, l: legs, each [x,y] pairs from shoulder / hip */
const kid = (x, y, s, o = {}) => {
  const c = skin[(o.k || 0) % 4], shirt = o.shirt || '#fff', p = o.pose || 0;
  const arms = [['-17,24','17,24'],['-24,-16','22,-20'],['-22,14','26,-12']][p], legs = [['-7,40','7,40'],['-20,32','17,36'],['-12,40','19,31']][p];
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round" fill="none">
  <g stroke="${o.legs || '#1d3a63'}" stroke-width="10"><path d="M-5 26l${legs[0]}M5 26l${legs[1]}"/></g>
  <g stroke="${c}" stroke-width="7"><path d="M-9 -6l${arms[0]}M9 -6l${arms[1]}"/></g>
  <rect x="-13" y="-14" width="26" height="44" rx="10" fill="${shirt}"/>
  <circle cy="-29" r="13" fill="${c}"/>${o.veil ? `<path d="M-15 -27a15 16 0 0 1 30 0q3 20-2 23h-26q-5-3-2-23zM-9 -28a9 11 0 0 0 18 0a9 8 0 0 0-18 0z" fill="${o.veil}" fill-rule="evenodd"/>` : `<path d="M-14 -29a14 14 0 0 1 28 0q-6-8-14-7t-14 7z" fill="#22201f"/>`}</g>`;
};
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-7" y="-40" width="14" height="44" fill="#6b4a33"/><circle cy="-72" r="42" fill="#2f8f57"/><circle cx="-30" cy="-52" r="27" fill="#3aa266"/><circle cx="28" cy="-50" r="29" fill="#277a4a"/></g>`;
const svg = (b) => `<svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMax slice">${b}</svg>`;
const win = (x, y, w, h) => `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#a9dcf5"/><path d="M${x} ${y+h}v-${h*.3}q${w*.25}-${h*.25} ${w*.5} 0t${w*.5} 0v${h*.3}z" fill="#3aa266"/><rect class="hz" x="${x}" y="${y}" width="${w}" height="${h}" fill="#c08f55"/><path d="M${x+w/2} ${y}v${h}M${x} ${y+h/2}h${w}" stroke="#fff" stroke-width="6"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="10"/></g>`;
let blds = '';
for (let f = 0; f < 3; f++) for (let i = 0; i < 9; i++) blds += `<rect x="${668+i*46}" y="${196+f*44}" width="28" height="24" fill="#4c7ea8"/>`;
const field = svg(`<rect width="1200" height="560" fill="#a9dcf5"/><circle cx="905" cy="84" r="42" fill="#ffd45e"/>
 <path d="M0 330q120-90 270-40t300-20 300 20 330-30v120H0z" fill="#7cc496"/>
 <rect x="650" y="178" width="430" height="152" fill="#fff6e4"/><path d="M636 180l229-46 229 46z" fill="#c4553d"/>${blds}
 <rect x="848" y="284" width="42" height="46" fill="#8a4b32"/><path d="M620 330V130" stroke="#5b6b7f" stroke-width="5"/><path d="M620 132h52v30h-52z" fill="#1f56a8"/><path d="M620 142h52M620 152h52" stroke="#fff" stroke-width="4"/>
 ${tree(1140,340,1.15)}${tree(575,338,.8)}${tree(60,345,1.1)}
 <rect class="hz" width="1200" height="345" fill="#c79a63"/>
 <path d="M0 328h1200v232H0z" fill="#46a55f"/><path d="M0 356h1200v30H0zM0 420h1200v42H0z" fill="#52b36b"/>
 <path d="M20 372h1160M600 330v230" stroke="#fff" stroke-width="4" opacity=".8"/><ellipse cx="600" cy="420" rx="120" ry="34" fill="none" stroke="#fff" stroke-width="4" opacity=".8"/>
 <path d="M960 412V322h170v90" fill="none" stroke="#fff" stroke-width="8"/><path d="M985 412V326M1010 412V326M1035 412V326M1060 412V326M1085 412V326M1110 412V326M960 345h170M960 370h170M960 393h170" stroke="#fff" stroke-width="1.5" opacity=".8"/>
 <g class="play">${kid(420,372,1.02,{pose:1,shirt:'#ffcf3f',k:1})}${kid(790,366,1,{pose:2,shirt:'#ef6a4c',k:3})}${kid(655,392,1.1,{pose:2,shirt:'#ffcf3f',veil:'#24477a',k:2})}${kid(520,385,1.08,{pose:1,shirt:'#ef6a4c',k:0})}
 <circle cx="722" cy="438" r="11" fill="#fff" stroke="#10233f" stroke-width="3"/></g>
 <rect class="hz hz2" width="1200" height="560" fill="#b98650"/>`);
let lines = ''; for (let i = 0; i < 9; i++) lines += `<path d="M${i*150} 560L${300+i*75} 345" stroke="#c98d4e" stroke-width="3"/>`;
const hall = svg(`<rect width="1200" height="520" fill="#e7eef0"/><path d="M0 0h1200v52H0z" fill="#c4d3d8"/><path d="M0 60L200 0M260 60L460 0M520 60L720 0M780 60L980 0M1040 60L1240 0" stroke="#9fb3bb" stroke-width="7"/>
 ${[60,300,540,780,1020].map(x => win(x, 96, 150, 104)).join('')}
 <rect y="244" width="1200" height="102" fill="#0c8b69"/><path d="M0 262h1200" stroke="#7fd1a8" stroke-width="6"/>
 <rect y="345" width="1200" height="215" fill="#e3ad6b"/>${lines}
 <path d="M130 505L330 366h540l200 139zM640 366L560 505" fill="none" stroke="#fff" stroke-width="5"/>
 <path d="M640 366V286M560 492V392" stroke="#10233f" stroke-width="8" stroke-linecap="round"/><path d="M640 290v36L560 442v-46z" fill="#fff" opacity=".8"/><path d="M640 302L560 411M640 314L560 427M640 326L560 442M624 312v40M608 333v41M592 354v43M576 375v43" fill="none" stroke="#10233f" stroke-width="1.5"/><path d="M640 290L560 396" stroke="#fff" stroke-width="6"/>
 ${kid(420,392,1.12,{pose:1,shirt:'#ffcf3f',veil:'#24477a',k:2})}${kid(775,390,1.12,{pose:2,shirt:'#ef6a4c',k:1})}${kid(300,370,.95,{pose:2,shirt:'#ef6a4c',k:3})}${kid(925,368,.95,{pose:1,shirt:'#ffcf3f',k:0})}
 <g stroke="#10233f" stroke-width="4" fill="#fff"><path d="M446 364l10-12"/><ellipse cx="463" cy="342" rx="10" ry="13"/><path d="M806 372l9-10"/><ellipse cx="822" cy="352" rx="10" ry="13"/></g>
 <path d="M664 262l-9-17h18z" fill="#fff" stroke="#10233f" stroke-width="2"/><circle cx="664" cy="263" r="5" fill="#ef6a4c"/>`);
const desk = (x, y, s, o) => `<g transform="translate(${x} ${y}) scale(${s})">${kid(0,-34,.95,o)}<rect x="-58" y="-16" width="116" height="13" rx="4" fill="#b97a45"/><path d="M-48 -3v52M48 -3v52" stroke="#5b6b7f" stroke-width="7"/><path d="M-20 -17l20-6 20 6v-4l-20-5-20 5z" fill="#fff"/></g>`;
const room = svg(`<rect width="1200" height="520" fill="#fdeec9"/><rect y="370" width="1200" height="190" fill="#cfb08a"/><rect y="358" width="1200" height="14" fill="#a87e52"/>
 ${win(40,110,190,150)}${win(980,110,190,150)}
 <rect x="370" y="88" width="480" height="196" rx="6" fill="#1f5c49" stroke="#a87e52" stroke-width="12"/>
 <g fill="none" stroke="#dff3e8" stroke-width="5" stroke-linecap="round"><path d="M640 176c-40-34-66 6 0 50 66-44 40-84 0-50z"/><path d="M420 200h50l14-28 20 60 16-46 10 14h40M730 200h90M730 168h70M730 232h50"/></g>
 ${kid(905,300,1.35,{pose:2,shirt:'#7c4aa3',veil:'#e5c1d8',k:1,legs:'#4a2a68'})}
 ${desk(220,425,1.05,{k:2,veil:'#fff'})}${desk(420,440,1.12,{k:0})}${desk(620,440,1.12,{k:3})}${desk(820,440,1.12,{k:1,veil:'#fff'})}${desk(1030,425,1.05,{k:2})}`);
document.getElementById('strip').innerHTML = field + hall + room;
}
function drawScene(venue, haze) {
  const i = { field: 0, hall: 1, class: 2 }[venue];
  document.getElementById('strip').style.transform = `translateX(${-i * 33.3333}%)`;
  document.getElementById('knob').style.transform = `translateX(${i * 100}%)`;
  document.querySelectorAll('.hz').forEach(e => e.style.opacity = e.classList.contains('hz2') ? haze * .55 : haze * .92);
}
