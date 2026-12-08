{
'use strict';
const DM = window.MODE === 'dm';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
// block markdown from the Discord recaps: paragraphs, bullet lists, headings, quotes, bold, italic, underline, strike
const mdi = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/__(.+?)__/g, '<u>$1</u>').replace(/~~(.+?)~~/g, '<s>$1</s>').replace(/(^|[^*\w])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/(^|[^_\w])_(?!\s)(.+?)_(?!\w)/g, '$1<i>$2</i>');
const mdb = src => { const out = []; let para = [], list = null;
  const flushP = () => { if (para.length) { out.push(`<p>${para.map(mdi).join('\n')}</p>`); para = [] } };
  const flushL = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${mdi(i)}</li>`).join('')}</${list.t}>`); list = null } };
  for (const raw of String(src || '').replace(/\r/g, '').split('\n')) { const line = raw.replace(/\s+$/, '');
    let m;
    if (!line.trim()) { flushP(); flushL(); continue }
    if ((m = line.match(/^\s*(?:[-•*]|•)\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] } } list.items.push(m[1]); continue }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] } } list.items.push(m[1]); continue }
    if ((m = line.match(/^#{1,6}\s+(.*)$/))) { flushP(); flushL(); out.push(`<h5 class="mdh">${mdi(m[1])}</h5>`); continue }
    if ((m = line.match(/^>\s?(.*)$/))) { flushP(); flushL(); out.push(`<blockquote>${mdi(m[1])}</blockquote>`); continue }
    flushL(); para.push(line) }
  flushP(); flushL(); return out.join('') };
const clone = o => JSON.parse(JSON.stringify(o));
const short = t => String(t).replace(/\s*\(Session[^)]*\)/, '');

// ---------------- rules data ----------------
const WX = [null,
 { n: 'Clear Skies', d: 2, w: 'No wind', t: -50, thr: .5, e: [] },   // house rule: no dim-light Perception penalty under clear skies
 { n: 'Light Cloud Coverage', d: 1, w: 'Mild wind', t: -55, thr: .75, e: ['Disadvantage on sight-based Perception'] },
 { n: 'Overcast', d: 1, w: 'Moderate wind', t: -65, thr: 0, e: ['Disadvantage on ranged attacks', 'Sight-based Perception impossible', 'Disadvantage on attack rolls'] },
 { n: 'Storm Clouds', d: 1, w: 'Severe wind', t: -80, thr: 0, e: ['Disadvantage on ranged attacks', 'Disadvantage on hearing-based Perception', 'Sight-based Perception impossible', 'Disadvantage on attack rolls', 'Extreme cold: DC 10 Con save each hour or 1 Exhaustion (no cold resistance)'] },
 { n: 'Light Snow Dusting', d: 1, w: 'No wind', t: -60, thr: 1, e: ['Disadvantage on sight-based Perception'] },
 { n: 'Heavy Snowfall', d: 1, w: 'Mild wind', t: -70, thr: 0, e: ['Sight-based Perception impossible', 'Disadvantage on attack rolls', 'Extreme cold: DC 10 Con save each hour (no cold resistance)'] },
 { n: 'Blizzard', d: 2, w: 'Moderate wind', t: -90, thr: 0, e: ['Disadvantage on ranged attacks', 'Hearing range 100 ft; disadvantage on hearing-based Perception', 'Without goggles you are Blinded, even in light', 'Unnatural light reaches only 30 ft', 'Extreme cold: DC 10 Con save each hour (no cold resistance)', 'Open flames go out', 'Navigator: DC 15 Wisdom (Survival) each hour. 14–10: no progress. 9 or lower: a random untied member is lost (group DC 15 each hour to find them)', 'Concentration: DC 10 Con save at the end of each turn'] },
 { n: 'White Out', d: 1, w: 'Severe wind', t: -130, thr: 0, e: ['Disadvantage on ranged attacks', 'Hearing range 30 ft; disadvantage on hearing-based Perception', 'Without goggles you are Blinded, even in light', 'Unnatural light reaches only 10 ft', 'Extreme cold: DC 10 with cold resistance, DC 15 without', 'Open flames go out', 'Navigator: DC 18 Wisdom (Survival) each hour. 17–15: no progress. 14–10: an untied member is lost. 9 or lower: a tied member is lost (find DC 18)', 'Concentration: DC 10 Con save at the end of each turn'] },
 { n: 'Extreme Fog', d: 1, w: 'No wind', t: -55, thr: 1, e: ['Disadvantage on sight-based Perception', 'Unnatural light reaches only 5 ft', 'Navigator: DC 12 Wisdom (Survival) each hour. 11–8: no progress. 7 or lower: an untied member is lost (find DC 12)'] },
 { n: 'Lightning Storm', d: 2, w: 'Mild wind', t: -60, thr: 'lightning', e: ['Disadvantage on sight-based Perception', 'Open tundra: roll d100 each hour; on 001 lightning strikes (DC 15 Dex, 8d8 lightning, half on a success; creatures within 15 ft DC 15 Dex, half of that on a failure)', 'Mountains: 50% chance each hour of an avalanche from booming thunder', 'Disadvantage on hearing-based Perception'] },
 { n: 'Hail Storm', d: 1, w: 'Severe wind', t: -80, thr: 0, e: ['Disadvantage on ranged attacks', 'Disadvantage on hearing-based Perception', 'Sight-based Perception impossible', 'Disadvantage on attack rolls', 'Extreme cold: DC 10 Con save each hour (no cold resistance)', 'Hail: DC 10 Dex save each hour, 1d12 bludgeoning (half on a success)'] },
 { n: 'Wind Vortex', d: 1, w: 'Severe wind', t: -110, thr: .5, e: ['Disadvantage on ranged attacks', 'Disadvantage on hearing- and sight-based Perception', 'Extreme cold: DC 10 with cold resistance, DC 15 without', 'Open flames go out'] }];
const CHAIN = { 1: [2, 5, 9], 2: [1, 3, 5], 3: [2, 4, 11], 4: [3, 6, 10], 5: [2, 6, 10], 6: [3, 7, 11], 7: [4, 6, 8], 8: [5, 6, 7], 9: [1, 5, 12], 10: [4, 5, 6], 11: [3, 6, 7], 12: [1] };
const PACE_DEF = { 1: 1, 2: 1, 3: 1, 4: .75, 5: 1, 6: .75, 7: .5, 8: .25, 9: 1, 10: 1, 11: .75, 12: .5 };
const NAV = { 7: 15, 8: 18, 9: 12 };
const d4 = () => 1 + Math.floor(Math.random() * 4);
function rollEvent(id) { // duration (h) and next event, per the PDF
  const two = WX[id].d === 2, r = two ? d4() + d4() : d4();
  const opts = CHAIN[id], k = opts.length === 1 ? 0 : two ? (r <= 4 ? 0 : r <= 6 ? 1 : 2) : (r <= 2 ? 0 : r === 3 ? 1 : 2);
  return { id, min: r * 60, next: opts[k] };
}
const MONTHS = ['Hammer', 'Alturiak', 'Ches', 'Tarsakh', 'Mirtul', 'Kythorn', 'Flamerule', 'Eleasis', 'Eleint', 'Marpenoth', 'Uktar', 'Nightal'];
const FEST = { 0: 'Midwinter', 3: 'Greengrass', 6: 'Midsummer', 8: 'Highharvestide', 10: 'Feast of the Moon' };
function yearDays(y) { const l = []; for (let m = 0; m < 12; m++) { for (let d = 1; d <= 30; d++) l.push(MONTHS[m] + ' ' + d); if (FEST[m]) l.push(FEST[m]); if (m === 6 && y % 4 === 0) l.push('Shieldmeet'); } return l; }
function dateOf(day) { let idx = 11 + day - 1, y = 1492; for (;;) { const l = yearDays(y); if (idx < l.length) return { label: l[idx], year: y, fest: !/\d/.test(l[idx]) }; idx -= l.length; y++; } }
const STONES_TXT = "Ten deaths within the ring lit the stones one by one. At Midwinter, Thruun, the beast of Malar, tore up through the frozen earth, and Auril's roc fled the sky.";

// ---------------- state ----------------
const DEF = {
  v: 1, clock: { day: 20, minute: 840 }, moonFull: 6, aurora: false, partyNote: '',
  weather: { id: 5, left: 180, next: 8, fc: [], showFc: true },
  travel: { dogRests: false, hpd: 6, roadCal: 1, usePace: true, pace: PACE_DEF, nav: 5, goggles: true },
  party: null, loc: {}, pins: [], quests: {},
  stones: { status: 'Awakened — Thruun loose', text: STONES_TXT },
  hag: {
    'caer-dineval': { name: 'The Hag & The Hound: On the Rocks', ms: [["Site leased from Sheriff Roark Thistlebeard (S13)", 1], ["Brand partnership with Oak Locke of Outlander Outfitters (S22)", 1], ["Good Mead miners arrive to work the rebuild (S23)", 1], ["Site cleared", 1], ["Crew housing", 0], ["Cellars dug", 0], ["Frames raised", 0], ["Walls up", 0], ["Roofs on", 0], ["Brew hall vats installed", 0], ["Dry stores for grain, hops and honey", 0], ["Sled yard and kennels", 0], ["Loading yard and shipping depot", 0], ["Kitchen", 0], ["Tavern hall", 0], ["Guest rooms", 0], ["Soft opening", 0], ["Grand opening", 0], ["Town wall: wall line surveyed and staked", 0], ["Town wall: trenches dug, stone delivered", 0], ["Town wall: low stone wall and timber gates", 0], ["Town wall: stone gatehouses", 0], ["Town wall: towers", 0]] },
    targos: { name: 'The Hag & The Hound: On the Water', ms: [["Torvald Brask takes over the Luskan Arms to rebuild it (S27)", 1], ["Rubble cleared, ceiling shored", 0], ["Hall, bar and kitchen", 0], ["Rooms upstairs", 0], ["Reopened as On the Water", 0]] },
    'dougans-hole': { name: 'The Hag & The Hound: Between the Rocks', ms: [["Boathouse and net shed leased in Dougan's Hole (S32)", 1], ["Hilda Dejarr named caretaker and future barkeep (S32)", 1], ["Weathertight: roof patched, chimney and stove in", 0], ["Taproom completed", 0], ["Soft opening", 0], ["Second story construction", 0], ["Grand opening as Between the Rocks", 0]] }
  },
  terrain: {},
  routes: [{"a": "easthaven", "b": "caer-dineval", "name": "Easthaven ⇄ Caer-Dineval sled route", "status": "active", "text": "Opened through Scython's bargain (S16), with Sephek invested. Travis runs the dog teams from the Caer (S22)."}, {"a": "easthaven", "b": "bryn-shander", "name": "Easthaven ⇄ Bryn Shander (kennel hub)", "status": "proposed", "text": "Planned leg to the party's Cold Nose Kennels in Bryn Shander, the hub of the route."}, {"a": "bryn-shander", "b": "targos", "name": "Bryn Shander ⇄ Targos", "status": "proposed", "text": "Planned leg carrying Hag & Hound ale to On the Water."}, {"a": "bryn-shander", "b": "caer-dineval", "name": "Bryn Shander ⇄ Caer-Dineval", "status": "proposed", "text": "Planned leg that closes the loop back to the brewery."}],
  log: [], hold: false,
  rep: {}   // DM only; never published (derivePublic) and never seeded here, because this repo is public
};
let S = clone(DEF);
function ensureFc() {
  const w = S.weather; let tot = w.left + w.fc.reduce((a, b) => a + b.min, 0);
  let lastNext = w.fc.length ? w.fc[w.fc.length - 1].next : w.next;
  while (tot < 26 * 60) { const e = rollEvent(lastNext); w.fc.push(e); tot += e.min; lastNext = e.next; }
}
function advance(min) {
  S.clock.minute += min; while (S.clock.minute >= 1440) { S.clock.minute -= 1440; S.clock.day++; }
  const w = S.weather; w.left -= min;
  while (w.left <= 0) { ensureFc(); const e = w.fc.shift(); w.id = e.id; w.next = e.next; w.left += e.min; }
  ensureFc();
}
function newChain(id) { const e = rollEvent(id || (1 + Math.floor(Math.random() * 12))); S.weather.id = e.id; S.weather.left = e.min; S.weather.next = e.next; S.weather.fc = []; ensureFc(); }

// ---------------- map ----------------
const W = 3000, H = 2108;
const map = L.map('map', { crs: L.CRS.Simple, minZoom: -2.2, maxZoom: 1.5, zoomSnap: .25, zoomDelta: .5, wheelPxPerZoomLevel: 120, attributionControl: false, zoomControl: false, maxBounds: [[-60, -60], [H + 60, W + 60]], maxBoundsViscosity: 1 });
const ll = (x, y) => L.latLng(H - y, x);
L.imageOverlay('map.webp', [[0, 0], [H, W]], { className: 'dayimg' }).addTo(map);
const nightImg = L.imageOverlay('map-night.webp', [[0, 0], [H, W]], { className: 'nightimg', opacity: 0 }).addTo(map);
// the map always fills the screen: the furthest you can zoom out still covers the window, never black bars
const coverZoom = () => { const s = map.getSize(); return Math.log2(Math.max(s.x / W, s.y / H)) };
const fitMin = () => { map.setMinZoom(Math.ceil(coverZoom() * 4) / 4); if (map.getZoom() < map.getMinZoom()) map.setZoom(map.getMinZoom()) };
// open on Ten-Towns, where the campaign lives, leaving room for the toolbar and weather card
const TEN = [[H - 1450, 800], [H - 820, 1580]];
const homeView = (anim) => map.fitBounds(TEN, map.getSize().x < 600 ? { paddingTopLeft: [10, 70], paddingBottomRight: [10, 150], animate: anim } : { paddingTopLeft: [250, 60], paddingBottomRight: [60, 90], animate: anim });
fitMin(); if (map.getSize().x < 600 || map.getSize().y < 500) map.setView(ll(1135, 1165), -0.75, { animate: false }); else homeView(false);
addEventListener('resize', () => setTimeout(fitMin, 50));
// bring a pin into the open part of the screen beside the drawer, zooming in a little if it is far out
function focusPx(x, y, minZ = -0.25) {
  const dw = map.getSize().x >= 700 ? Math.min(440, map.getSize().x) : 0, z = Math.max(map.getZoom(), minZ);
  const c = map.unproject(map.project(ll(x, y), z).add([dw / 2, 0]), z);
  if (map.getSize().x >= 700) map.flyTo(c, z, { duration: .55, easeLinearity: .35 });
}

const hexLayer = L.layerGroup().addTo(map), routeLayer = L.layerGroup().addTo(map), tradeLayer = L.layerGroup().addTo(map), pinLayer = L.layerGroup().addTo(map);

let D = null, LOC = {}, HX = null, R = 0, DMSITES = [];
let forceLight = null;
const moonIllum = d => { const age = ((d - S.moonFull) % 30.4375 + 30.4375) % 30.4375; return (1 + Math.cos(2 * Math.PI * age / 30.4375)) / 2 };
function lightNow() {
  const h = S.clock.minute / 60, w = WX[S.weather.id], il = moonIllum(S.clock.day);
  const phase = forceLight || (h >= 10 && h < 14 ? 'twilight' : h >= 9.5 && h < 10 ? 'dusk' : 'night');
  if (w.thr === 'lightning') return { phase, text: 'Dim — flashes of lightning' };
  if (!w.thr) return { phase, text: `Dark — no natural light (${w.n})` };
  if (phase === 'twilight') return { phase, text: 'Dim — twilight' };
  const moonUp = h >= 20 || h < 6, aur = S.aurora && (h >= 22 || h < 2);
  if (aur) return { phase, text: "Dim — Auril's aurora" };
  if (moonUp && il >= (w.thr === 1 ? .95 : w.thr)) return { phase, text: `Dim — ${Math.round(il * 100)}% moon` };
  return { phase, text: moonUp ? `Dark — the moon is too thin (${Math.round(il * 100)}%)` : 'Dark — the moon has not risen' };
}
const fmtClock = m => { const h = Math.floor(m / 60) % 24, mm = Math.floor(m % 60), ap = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${ap}` };
const fmtH = h => { const H_ = Math.floor(h), m = Math.round((h - H_) * 60); return m === 60 ? `${H_ + 1} h` : m ? `${H_} h ${m} m` : `${H_} h` };
function drawTime() {
  const dt = dateOf(S.clock.day), il = moonIllum(S.clock.day);
  $('#cd').textContent = `${dt.label}, ${dt.year} DR`;
  $('#cs').textContent = `${fmtClock(S.clock.minute)} · Day ${S.clock.day} · moon ${Math.round(il * 100)}%`;
  const L_ = lightNow(); { const op = L_.phase === 'night' ? 1 : L_.phase === 'dusk' ? .5 : 0, el = nightImg.getElement(); clearTimeout(nightImg._offT);
    if (op > 0) { el && el.classList.remove('off'); nightImg.setOpacity(op) } else { nightImg.setOpacity(0); nightImg._offT = setTimeout(() => { const e = nightImg.getElement(); e && e.classList.add('off') }, 1500) } }
  document.body.classList.toggle('isnight', L_.phase === 'night');
}
document.getElementById('wx').addEventListener('click', e => { if (matchMedia('(max-width:600px),(max-height:500px)').matches && !e.target.closest('details')) document.getElementById('wx').classList.toggle('open') });
function drawWx() {
  const w = S.weather, e = WX[w.id], pace = S.travel.usePace ? S.travel.pace[w.id] : 1;
  $('#wxn').textContent = e.n; $('#wxn').dataset.t = `${e.t}°F · ${Math.max(1, Math.round(w.left / 60))} h`;
  $('#wxc').innerHTML = [`${e.t}°F`, esc(e.w), `≈ ${Math.max(1, Math.round(w.left / 60))} h left`, pace < 1 ? `Travel ×${pace}` : 'Normal pace'].map(t => `<span class="chip">${t}</span>`).join('');
  $('#wxl').textContent = lightNow().text;
  $('#wxe').innerHTML = e.e.length ? e.e.map(x => `<li>${esc(x)}</li>`).join('') : '<li>No weather penalties</li>';
  const show = DM || w.showFc;
  $('#wxfd').style.display = show && w.fc.length ? '' : 'none';
  let t = S.clock.minute + w.left, acc = w.left;
  $('#wxf').innerHTML = w.fc.filter(f => { const ok = acc < 24 * 60; acc += f.min; return ok }).map(f => { const s = t; t += f.min; return `<li><b>${fmtClock(s)}</b> ${esc(WX[f.id].n)} <span class="muted">· ${f.min / 60} h</span></li>` }).join('') + (DM && !w.showFc ? '<li class="muted">Hidden from players</li>' : '');
}
// ---------------- weather in the box: a small scene per weather type, drawn behind the card's text ----------------
{ const c = $('#snow'), x = c.getContext('2d'), RMW = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, kind = 0, P = [], clouds = [], fog = [], flash = 0, nextFlash = 0, bolt = null, rumble = 0, nextRumble = 0, forced = 0, t0 = performance.now();
  const rnd = (a, b) => a + Math.random() * (b - a);
  // per type: flake count, fall speed, sideways drift, angle, particle style
  const FALL = { 5: [40, 1, .4, 0, 'flake'], 6: [150, 1, .4, 0, 'flake'], 7: [170, 3.4, 2.6, 1, 'streak'], 8: [130, 1.6, 1.2, .5, 'flake'], 11: [150, 2.6, .25, 0, 'hail'] };
  const CLOUDY = { 2: [4, .22, '150,165,180', .12], 3: [7, .34, '110,118,128', .06], 4: [8, .42, '62,70,84', .1], 10: [8, .44, '58,64,80', .12] };
  function build() {
    P = []; clouds = []; fog = []; const f = FALL[kind];
    if (f) for (let i = 0; i < f[0]; i++) P.push({ x: rnd(0, W), y: rnd(0, H), s: rnd(.5, 2), o: rnd(.5, 1) });
    const cl = CLOUDY[kind]; if (cl) for (let i = 0; i < cl[0]; i++) clouds.push({ x: rnd(-.2, 1.1) * W, y: rnd(-.15, kind === 2 ? .7 : .45) * H, r: rnd(.18, .34) * W * (kind === 2 ? .8 : 1.15), v: rnd(.05, .14) * (kind === 4 || kind === 10 ? 1.6 : 1), sq: rnd(.28, .5) });
    if (kind === 8 || kind === 9) for (let i = 0; i < 9; i++) fog.push({ x: rnd(-.2, 1.2) * W, y: rnd(0, 1) * H, r: rnd(.3, .6) * W, v: rnd(.08, .22) * (i % 2 ? 1 : -1) });
    if (kind === 12) for (let i = 0; i < 70; i++) P.push({ a: rnd(0, 6.283), r: rnd(.08, .6), s: rnd(.6, 1.4), o: rnd(.3, .9) });
    if (kind === 1) for (let i = 0; i < 14; i++) P.push({ x: rnd(.35, 1) * W, y: rnd(0, .7) * H, ph: rnd(0, 6.283), s: rnd(.6, 1.6) });
  }
  function resize() { const r = c.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; c.width = Math.max(1, W * dpr); c.height = Math.max(1, H * dpr); x.setTransform(dpr, 0, 0, dpr, 0, 0); build() }
  new ResizeObserver(resize).observe($('#wx'));
  const puff = (cx, cy, r, sq, col, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.55, `rgba(${col},${a * .55})`); g.addColorStop(1, `rgba(${col},0)`); x.save(); x.translate(cx, cy); x.scale(1, sq); x.translate(-cx, -cy); x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 6.283); x.fill(); x.restore() };
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || !W) return;
    const id = forced || (S && S.weather && S.weather.id) || 0;
    if (id !== kind) { kind = id; build(); flash = 0; bolt = null }
    const T = (now - t0) / 1000; x.clearRect(0, 0, W, H);
    let sx = 0, sy = 0;
    // storm and lightning clouds rumble: a short shudder every few seconds
    if ((kind === 4 || kind === 10) && !RMW) { if (now > nextRumble) { rumble = 1; nextRumble = now + rnd(3500, 7000) } if (rumble > .01) { sx = rnd(-1, 1) * 2.2 * rumble; sy = rnd(-1, 1) * 1.4 * rumble; rumble *= .9 } }
    x.save(); x.translate(sx, sy);
    if (kind === 1) {   // clear: low warm sun in the corner, a slow glimmer and drifting motes
      const pulse = .85 + .15 * Math.sin(T * 1.3), cx = W * .92, cy = H * .08;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, W * .75 * pulse); g.addColorStop(0, 'rgba(255,214,120,.55)'); g.addColorStop(.3, 'rgba(255,196,96,.22)'); g.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.save(); x.translate(cx, cy); x.rotate(T * .05); for (let i = 0; i < 9; i++) { x.rotate(6.283 / 9); const gr = x.createLinearGradient(0, 0, W * .6, 0); gr.addColorStop(0, `rgba(255,220,140,${.16 + .08 * Math.sin(T * 1.7 + i)})`); gr.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = gr; x.beginPath(); x.moveTo(0, 0); x.lineTo(W * .6, -7); x.lineTo(W * .6, 7); x.fill() } x.restore();
      for (const p of P) { const a = .35 + .35 * Math.sin(T * 2 + p.ph); x.fillStyle = `rgba(235,175,60,${a})`; x.beginPath(); x.arc(p.x + Math.sin(T * .4 + p.ph) * 6, p.y + Math.cos(T * .3 + p.ph) * 4, p.s, 0, 6.283); x.fill() }
    }
    if (CLOUDY[kind]) {
      const [, wash, col, a] = CLOUDY[kind];
      const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(${col},${wash})`); g.addColorStop(kind === 2 ? .5 : .85, `rgba(${col},${wash * .35})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (const cl of clouds) { cl.x += cl.v; if (cl.x - cl.r > W) cl.x = -cl.r; puff(cl.x, cl.y, cl.r, cl.sq, col, kind === 2 ? .45 : .5 + a); puff(cl.x + cl.r * .45, cl.y + cl.r * .1, cl.r * .7, cl.sq, col, kind === 2 ? .35 : .4 + a) }
    }
    if (kind === 10 && !RMW) {   // lightning: a bright flash with a forked bolt now and then
      if (now > nextFlash) { flash = 1; nextFlash = now + rnd(2200, 6000); let bx = rnd(.25, .85) * W, by = -4; bolt = [[bx, by]]; while (by < H * rnd(.55, 1)) { bx += rnd(-14, 14); by += rnd(8, 18); bolt.push([bx, by]) } rumble = 1.4 }
      if (flash > .02) { x.fillStyle = `rgba(235,240,255,${flash * .55})`; x.fillRect(-4, -4, W + 8, H + 8);
        if (bolt && flash > .35) { x.strokeStyle = `rgba(255,255,255,${flash})`; x.shadowColor = 'rgba(170,200,255,.95)'; x.shadowBlur = 12; x.lineWidth = 2.2; x.beginPath(); bolt.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)); x.stroke(); x.shadowBlur = 0 }
        flash *= flash > .6 ? .82 : .9; if (flash < .3 && Math.random() < .04) flash = .7 }
    }
    if (kind === 8 || kind === 9) {   // fog: white for a white-out, grey for extreme fog
      const col = kind === 8 ? '250,252,255' : '128,134,140', base = kind === 8 ? .42 : .26;
      x.fillStyle = `rgba(${col},${base})`; x.fillRect(0, 0, W, H);
      for (const f of fog) { f.x += f.v; if (f.x - f.r > W) f.x = -f.r; if (f.x + f.r < 0) f.x = W + f.r; puff(f.x, f.y, f.r, .55, col, kind === 8 ? .55 : .5) }
    }
    const fl = FALL[kind];
    if (fl) {
      const [, sp, drift, ang, style] = fl;
      for (const p of P) {
        p.y += sp * (style === 'flake' ? p.s : .7 + p.s * .5); p.x += style === 'flake' ? Math.sin(p.y / 20) * drift + ang * p.s : drift * (.8 + p.s * .4);
        if (p.y > H + 6) { p.y = -6; p.x = rnd(-.3, 1) * W } if (p.x > W + 10) p.x -= W + 20;
        if (style === 'flake') { x.fillStyle = kind === 8 ? `rgba(150,170,190,${.8 * p.o})` : `rgba(110,140,165,${.8 * p.o})`; x.fillRect(p.x, p.y, p.s + .5, p.s + .5) }
        else if (style === 'streak') { x.strokeStyle = `rgba(115,140,165,${.55 * p.o})`; x.lineWidth = p.s * .8; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - drift * 4, p.y - sp * 4); x.stroke() }
        else { const r = .9 + p.s * .9; const g = x.createRadialGradient(p.x - r * .35, p.y - r * .35, 0, p.x, p.y, r); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.5, 'rgba(196,214,230,.9)'); g.addColorStop(1, 'rgba(110,135,160,.85)'); x.fillStyle = g; x.beginPath(); x.arc(p.x, p.y, r, 0, 6.283); x.fill() }
      }
    }
    if (kind === 12) {   // wind vortex: gust ribbons and grit circling the middle of the card
      const cx = W * .55, cy = H * .5, R = Math.max(W, H) * .62;
      for (let i = 0; i < 6; i++) { const a0 = T * 1.6 + i * 1.047, rr = R * (.25 + .12 * i); x.strokeStyle = `rgba(105,130,150,${.32 - i * .03})`; x.lineWidth = 2.4 - i * .25; x.lineCap = 'round'; x.beginPath(); x.ellipse(cx, cy, rr, rr * .42, -.25, a0, a0 + 1.9); x.stroke() }
      for (const p of P) { p.a += .03 * p.s / (p.r + .15); const rr = R * p.r; x.fillStyle = `rgba(110,135,155,${p.o})`; x.fillRect(cx + Math.cos(p.a) * rr, cy + Math.sin(p.a) * rr * .42, 1.6, 1.6) }
    }
    x.restore();
  }
  if (!RMW) requestAnimationFrame(frame); else { kind = (S && S.weather && S.weather.id) || 0; resize(); setTimeout(() => frame(performance.now()), 300) }
  window.iwdWx = id => { forced = id };
}

// ---------------- icons (carved-tablet style) ----------------
const INK = '#2b1d12', PAR = '#f6efdc';
const SHIELD = 'M3 3h34v17c0 13-8.5 20-17 24C11.5 40 3 33 3 20z', SHIELD_IN = 'M7 7h26v13c0 10-6.5 15.5-13 18.7C13.5 35.5 7 30 7 20z';
const TABLET = 'M7 43V17a13 13 0 0126 0v26z', TABLET_IN = 'M10.5 40V17.5a9.5 9.5 0 0119 0V40z';
const EMB = {
 keep: `<path d="M12 31V16h3v3h3v-3h4v3h3v-3h3v15z" fill="${INK}"/><path d="M18 31v-5a2 2 0 014 0v5z" fill="${PAR}"/>`,
 tower: `<path d="M16 31V15h-1.5v-4H17v2h2v-2h2v2h2v-2h2.5v4H24v16z" fill="${INK}"/><rect x="19" y="18" width="2" height="4" rx="1" fill="${PAR}"/><path d="M18.5 31v-4a1.5 1.5 0 013 0v4z" fill="${PAR}"/>`,
 fish: `<path d="M9 21c4-6.5 11.5-6.5 15.5 0C20.5 27.5 13 27.5 9 21zM24.5 21l5.5-4.5v9z" fill="${INK}"/><circle cx="12.6" cy="20.2" r="1.2" fill="${PAR}"/><path d="M16 17.5c1.5 2 1.5 5 0 7" stroke="${PAR}" stroke-width=".9" fill="none"/>`,
 ship: `<path d="M10 25h20l-3.5 5.5h-13z" fill="${INK}"/><path d="M20 11v14" stroke="${INK}" stroke-width="1.6"/><path d="M21 12.5l7 10h-7zM19 14.5l-6 8h6z" fill="${INK}"/>`,
 crown: `<path d="M11 27l-1.5-11 5.5 5 5-8 5 8 5.5-5L29 27z" fill="${INK}"/><rect x="11" y="28" width="18" height="3" fill="${INK}"/><circle cx="20" cy="23" r="1.3" fill="${PAR}"/>`,
 bee: `<path d="M14.5 13.5c-4-2-6.5 1.5-3.5 4l5 1.5zM25.5 13.5c4-2 6.5 1.5 3.5 4l-5 1.5z" fill="${PAR}" stroke="${INK}" stroke-width="1.2"/><ellipse cx="20" cy="23.5" rx="4.6" ry="6.6" fill="${INK}"/><circle cx="20" cy="14.8" r="2.4" fill="${INK}"/><path d="M15.8 21.5h8.4M15.6 25h8.8" stroke="${PAR}" stroke-width="1.3"/>`,
 hook: `<ellipse cx="20" cy="28.5" rx="8.5" ry="3" fill="${INK}"/><path d="M20 10v11.5c0 3.5-4.5 3.5-4.5.5" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M14.3 21l1.2-1.8 1 2" fill="${INK}"/>`,
 gem: `<path d="M12.5 17l3.5-4.5h8l3.5 4.5L20 31z" fill="${INK}"/><path d="M12.5 17h15M16 12.5l4 4.5 4-4.5M20 17v13" stroke="${PAR}" stroke-width=".9" fill="none"/>`,
 pine: `<path d="M20 9.5l6 8h-3l5.5 7.5H22v5.5h-4V25h-6.5l5.5-7.5h-3z" fill="${INK}"/>`,
 waves: `<path d="M11 17c3-3 6 3 9 0s6 3 9 0M11 22.5c3-3 6 3 9 0s6 3 9 0M11 28c3-3 6 3 9 0s6 3 9 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 cave: `<path d="M11 36l9-16.5L29 36z" fill="${INK}"/><path d="M17 36v-4.5a3 3 0 016 0V36z" fill="${PAR}"/>`,
 peak: `<path d="M9.5 36l7.5-13 3.5 5.5 4.5-9 7 16.5z" fill="${INK}"/><path d="M25 19.5l2.3 5.2-2.3-1.4-2.2 1.4z" fill="${PAR}"/>`,
 picks: `<g stroke="${INK}" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M13.5 35l13-13M26.5 35l-13-13"/><path d="M10 23.5c2.5-4 6.5-4.5 8.5-2.5M30 23.5c-2.5-4-6.5-4.5-8.5-2.5"/></g>`,
 lake: `<path d="M11.5 24c2.8-2.6 5.6 2.6 8.5 0s5.7 2.6 8.5 0M11.5 29c2.8-2.6 5.6 2.6 8.5 0s5.7 2.6 8.5 0M13.5 34c2.2-2 4.4 2 6.5 0s4.4 2 6.5 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
 wreck: `<path d="M10.5 33l19-3.5-2.5 6H14z" fill="${INK}"/><path d="M17 32l4.5-13.5" stroke="${INK}" stroke-width="1.8"/><path d="M22 19l5.5 6-6.5 1.5z" fill="${INK}"/>`,
 fort: `<path d="M11 36V25l2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3 2-3 2 3v11z" fill="${INK}"/><path d="M17.5 36v-5a2.5 2.5 0 015 0v5z" fill="${PAR}"/>`,
 stones: `<path d="M11.5 36v-9l2-3.5 2 3.5v9zM18 36V21.5l2-3.5 2 3.5V36zM24.5 36v-9l2-3.5 2 3.5v9z" fill="${INK}"/><path d="M20 24v5M18.8 26.5h2.4" stroke="${PAR}" stroke-width=".9"/>`,
 tankard: `<path d="M13 23h10v12.5H13z" fill="${INK}"/><path d="M23 25.5h2.5a2 2 0 012 2v3a2 2 0 01-2 2H23" stroke="${INK}" stroke-width="1.8" fill="none"/><path d="M12 23.5c-.5-3.5 3-4.5 5-2.5 1-2.5 5.5-2.5 6.5.8z" fill="${PAR}" stroke="${INK}" stroke-width="1.2"/>`,
 nautiloid: `<circle cx="18.5" cy="24.5" r="8" fill="${INK}"/><path d="M18.5 24.5a1.4 1.4 0 012.8 0 2.8 2.8 0 01-5.6 0 4.2 4.2 0 018.4 0 5.6 5.6 0 01-11.2 0" stroke="${PAR}" stroke-width="1.1" fill="none"/><g stroke="${INK}" stroke-width="1.5" fill="none" stroke-linecap="round"><path d="M23.5 30c2.6 1.4 3.4 3.6 2.2 6.4M21 31.8c1.4 1.8 1.2 4-.6 5.6M25.6 27.4c2.6.2 3.8 1.8 3.4 4.2M18 32.4c.2 1.8-.6 3.2-2.2 4"/></g>`,
 sled: `<path d="M12.5 24h12l2-4" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/><rect x="13" y="25.5" width="11" height="5" fill="${INK}"/><path d="M10.5 33h17c2 0 3-1 3.2-3" stroke="${INK}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
};
// Town heraldry, drawn from each town's "In a Nutshell" Heraldry line in the module.
const HER = (() => { const ink = `stroke="${INK}" stroke-width=".7"`, W = '#efe6cf', DB = '#2c4a6e', SB = '#8fb4cf', BLK = '#22170e', RED = '#a3291c', GOLD = '#c9a13b';
 const fish = (fill, rot, cx = 20, cy = 31) => `<g transform="rotate(${rot} ${cx} ${cy})"><path d="M${cx - 6.5} ${cy}c3-2.8 8.5-2.8 11.5 0-3 2.8-8.5 2.8-11.5 0z" fill="${fill}" ${ink}/><path d="M${cx + 5} ${cy}l3.2-2.6v5.2z" fill="${fill}" ${ink}/><circle cx="${cx - 4.6}" cy="${cy - .5}" r=".7" fill="${INK}"/></g>`;
 return {
 'bryn-shander': { f: W, c: `<path d="M20 18.5V37" stroke="#9a7326" stroke-width="1.3"/>${[21, 24, 27, 30].map(y => `<ellipse cx="18.5" cy="${y}" rx="1.3" ry="2.2" transform="rotate(-28 18.5 ${y})" fill="${GOLD}" ${ink}/><ellipse cx="21.5" cy="${y}" rx="1.3" ry="2.2" transform="rotate(28 21.5 ${y})" fill="${GOLD}" ${ink}/>`).join('')}<ellipse cx="20" cy="18.3" rx="1.2" ry="2.2" fill="${GOLD}" ${ink}/><g stroke="${BLK}" stroke-width="1.6" fill="none" stroke-linecap="round"><path d="M18.6 16.2C15.5 15.6 12.8 13.4 11.6 9M14.3 13.8l-2.6-.4M16.4 15.3l-.9-3.6M21.4 16.2c3.1-.6 5.8-2.8 7-7.2M25.7 13.8l2.6-.4M23.6 15.3l.9-3.6"/></g>` },
 'caer-dineval': { f: DB, c: `<path d="M15 26V13.5v-3h2.4v2h1.4v-2h2.4v2h1.4v-2H25v3V26z" fill="#b9b4a8" ${ink}/><path d="M18.6 26v-3a1.4 1.4 0 012.8 0v3z" fill="${INK}"/><path d="M15 17h10M15 21.5h10" stroke="${INK}" stroke-width=".4" opacity=".6"/>${fish(RED, 180, 20, 31.5).replace('rotate(180', 'scale(-1 1) translate(-40 0) rotate(0')}` },
 termalaine: { f: SB, c: `<path d="M12 40c-1-7.5 1-12.5 4-15.5l4 5.2 4-5.2c3 3 5 8 4 15.5z" fill="#6f7f86" ${ink}/><circle cx="15.8" cy="32" r="1.3" fill="${W}" ${ink}/><circle cx="24.2" cy="32" r="1.3" fill="${W}" ${ink}/><ellipse cx="20" cy="20" rx="4.3" ry="5.6" fill="#d98c94" ${ink}/><path d="M18.3 17.2c.8-1.3 2.2-1.6 3-1" stroke="#f6d4d8" stroke-width=".9" fill="none"/>` },
 'good-mead': { f: W, c: `<path d="M15 14h10l-1.2 19.5c0 1.8-7.6 1.8-7.6 0z" fill="#6b4423" ${ink}/><ellipse cx="20" cy="14" rx="5" ry="1.4" fill="#8a5a30" ${ink}/><path d="M15.4 19.5h9.2M15.7 26h8.6" stroke="#4a2c14" stroke-width=".7"/><path d="M25 17.5c4.2 0 5.3 3.2 4.3 7-.6 2.2-2.2 3.2-4.8 3.2M28.6 19.8l2.2-1.8M29.4 23.4l2-.2" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M25 17.5c4.2 0 5.3 3.2 4.3 7-.6 2.2-2.2 3.2-4.8 3.2M28.6 19.8l2.2-1.8M29.4 23.4l2-.2" stroke="#e3d6b0" stroke-width="1.3" fill="none" stroke-linecap="round"/>` },
 targos: { f: '#9cc0d8', c: `<path d="M10 27.5h20.5l-3.6 5h-13.4z" fill="${BLK}"/><path d="M19 10.5v17" stroke="${BLK}" stroke-width="1.4"/><path d="M19.8 12c5.2 2.2 6.4 8.5 5.6 14.3h-5.6z" fill="${BLK}"/><path d="M19 10.5l4 1-4 1z" fill="${BLK}"/><path d="M9 35c2.5-1.6 5 1.6 7.5 0s5 1.6 7.5 0 5 1.6 7.5 0" stroke="#3d6f9e" stroke-width="1" fill="none"/>` },
 easthaven: { f: '#8a9399', c: `<rect x="5" y="21" width="15" height="20" fill="#7a5230"/><rect x="20" y="21" width="15" height="20" fill="${DB}"/><path d="M18.7 39V24h-.6v-2h1.1v1h.8v-1h.8v1h.8v-1h1.1v2h-.6V39z" fill="#f2efe6" ${ink}/><g stroke="#f7f5ef" stroke-width="1.1" stroke-linecap="round"><path d="M20 9.3v8.4M16.4 11.4l7.2 4.2M23.6 11.4l-7.2 4.2"/><path d="M19 10.1l1 .9 1-.9M19 16.9l1-.9 1 .9" fill="none"/></g>` },
 lonelywood: { f: '#3f5f3a', c: `<path d="M17.4 6h5.2L20 22z" fill="#f2f2ee" ${ink}/><path d="M16.8 40c.6-6.5 1.6-11.6 3.2-15.6 1.6 4 2.6 9.1 3.2 15.6z" fill="#efe3c2" ${ink}/><path d="M17.6 35h4.8M18.1 31h3.8" stroke="#b9a676" stroke-width=".6"/>` },
 'caer-konig': { f: DB, c: `<path d="M7 7h26v14.5h-3V10H10v11.5H7z" fill="#f2f2ee"/><path d="M20 16c3.4 3.5 3.4 11 0 16-3.4-5-3.4-12.5 0-16z" fill="#f2f2ee" ${ink}/><path d="M20 30.5l-3.6 6.5h7.2z" fill="#f2f2ee" ${ink}/><circle cx="20" cy="19.5" r=".7" fill="${INK}"/>` },
 bremen: { f: W, c: `<rect x="5" y="25" width="15" height="3.6" fill="#3d6f9e"/><path d="M22 26.8L34 18.5v17z" fill="#3d6f9e"/><circle cx="20" cy="19.5" r="4.6" fill="${GOLD}" ${ink}/>` },
 'dougans-hole': { f: SB, c: `<path d="M17.2 22V10l1-1.6h3.6l1 1.6v12z" fill="#7d8288" ${ink}/><path d="M18.5 12.5v7.5M21.3 11.5v7" stroke="#5f646a" stroke-width=".6"/>${fish('#c9cfd3', 38, 20, 28.5)}${fish('#c9cfd3', -38, 20, 28.5)}` },
 } })();
// the second Dougan's Hole fish should face upper-right: mirror it
HER['dougans-hole'].c = HER['dougans-hole'].c.replace(/<g transform="rotate\(-38 20 28.5\)">/, '<g transform="translate(40 0) scale(-1 1) rotate(38 20 28.5)">');
const SITE_EMB = id => /cairn|peak|crag|spire/.test(id) ? 'peak' : /dwarven|halls|mine/.test(id) ? 'picks' : /maer|lac-|lake|sea/.test(id) ? 'lake' : /ascendant|nautiloid/.test(id) ? 'nautiloid' : /wreck|duchess/.test(id) ? 'wreck' : /karkolohk|fort|revel|shelter|tower/.test(id) ? 'fort' : /stones/.test(id) ? 'stones' : 'cave';
// painted pin art (pins/*.webp); the SVG emblems above stay as the fallback for town crests
const SITE_ART = id => /revel|ythryn|netheril|sunblight/.test(id) ? 'keep' : /shelter/.test(id) ? 'campfire' : SITE_EMB(id);
const art = (n, cls = '', extra = '') => `<span class="pin art ${n} ${cls}"><img src="pins/${n}.webp" alt="" draggable="false">${extra}</span>`;
const crest = (id, faded) => { const h = HER[id] || { f: PAR, c: EMB.keep };
  return `<svg class="pin crest${faded ? ' faded' : ''}" viewBox="0 0 40 46"><defs><clipPath id="cl-${id}"><path d="${SHIELD_IN}"/></clipPath><linearGradient id="gl-${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs><path d="${SHIELD}" fill="${PAR}" stroke="${INK}" stroke-width="2.6"/><g clip-path="url(#cl-${id})"><rect x="0" y="0" width="40" height="46" fill="${h.f}"/>${h.c}<rect x="0" y="0" width="40" height="46" fill="url(#gl-${id})"/></g><path d="${SHIELD_IN}" fill="none" stroke="${INK}" stroke-width="1.1"/></svg>` };
const tablet = (emb, cls = '') => `<svg class="pin tablet ${cls}" viewBox="0 0 40 46"><path d="${TABLET}" fill="${PAR}" stroke="${INK}" stroke-width="2.6"/><path d="${TABLET_IN}" fill="none" stroke="${INK}" stroke-width=".9" opacity=".7"/>${EMB[emb] || EMB.cave}</svg>`;
const SEAL = (() => { const n = 16, p = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = i % 2 ? 12.2 : 13.6; p.push([16 + r * Math.cos(a), 16 + r * Math.sin(a)]) } return 'M' + p.map(q => q.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z' })();
const seal = (txt, size = 17) => `<svg class="pin seal" viewBox="0 0 32 32"><path d="${SEAL}" fill="#8c1d12" stroke="#4e0c06" stroke-width="1.2" stroke-linejoin="round"/><circle cx="16" cy="16" r="9.2" fill="none" stroke="#c2523f" stroke-width="1.1" opacity=".8"/><text x="16" y="${16 + size * .36}" text-anchor="middle" font-size="${size}" fill="#f2cfb2" font-family="IM Fell English, Georgia, serif">${txt}</text></svg>`;
const ICON = {
 town: id => HER[id] ? `<img class="pin crestimg" src="pin-${id}.webp" alt="">` : crest(id),
 locked: id => HER[id] ? `<img class="pin crestimg faded" src="pin-${id}.webp" alt="">` : crest(id, true),
 site: id => art(SITE_ART(id)),
 heard: art('seal'),
 hidden: art('hidden', '', '<b>DM</b>'),
 party: art('party', '', '<i class="pulse"></i>'),
 tavern: art('tankard', 'tavern'),
 stones: art('stones', 'stonesmk', '<i class="pulse"></i>'),
 sled: art('sled', 'small'),
};
const QICON = n => art('quest', '', n > 1 ? `<b class="n">${n}</b>` : '');
let arranging = false;
// Pins are kept between redraws: a pin whose place and look haven't changed is reused, not rebuilt,
// so an edit elsewhere doesn't make every pin's image blink out and back.
let PIN_OLD = new Map(), PIN_NOW = new Map();
const takePin = (key, make) => { const old = PIN_OLD.get(key); let m; if (old && old.length) { m = old.pop(); m.off('click').off('dragend') } else m = make().addTo(pinLayer); (PIN_NOW.get(key) || PIN_NOW.set(key, []).get(key)).push(m); return m };
const pin = (x, y, html, label, fn, onDrag) => { const drag = DM && arranging && !!onDrag;
  const m = takePin(`p|${x},${y}|${drag}|${html}`, () => L.marker(ll(x, y), { icon: L.divIcon({ className: drag ? 'arrange' : '', html, iconSize: [0, 0] }), draggable: drag, autoPan: true }));
  if (drag) m.on('dragend', () => { const p = m.getLatLng(); onDrag(Math.round(p.lng), Math.round(H - p.lat)); changed(); render() }); if (fn) m.on('click', e => { L.DomEvent.stopPropagation(e); fn(e); if (!routing && !pickMode && !painting && drawer.classList.contains('open')) focusPx(x, y) });
  if (label) takePin(`l|${x},${y}|${label}`, () => L.marker(ll(x, y), { icon: L.divIcon({ className: '', html: `<div class="lbl">${esc(label)}</div>`, iconSize: [0, 0] }), interactive: false })); return m };
function render() { PIN_OLD = PIN_NOW; PIN_NOW = new Map(); render0(); for (const list of PIN_OLD.values()) for (const m of list) pinLayer.removeLayer(m); PIN_OLD = new Map() }

// ---------------- derived data ----------------
function locations() {
  const out = [];
  for (const l of D.locations.concat(DMSITES)) { const o = S.loc[l.id] || {}; out.push({ ...l, ...o, base: l }) }
  for (const p of S.pins) out.push({ kind: 'site', ...p, custom: true });
  return out.filter(l => DM || l.state !== 'hidden');
}
const quests = () => D.quests.map((q, i) => ({ ...q, ...(S.quests[i] || {}), i }));
const histFor = l => (l.history || []).concat(S.log.filter(s => (s.locs || []).includes(l.id)).map(s => ({ session: s.session, title: s.title, md: s.md }))).sort((a, b) => a.session - b.session);
function partyPx() { return S.party || (LOC['dougans-hole'] ? [LOC['dougans-hole'].px[0] + 18, LOC['dougans-hole'].px[1] - 26] : [1060, 1400]) }

// ---------------- roads (traced from the map's red road dots) ----------------
let RG = null;
function roadGraph() { if (RG) return RG; const P = D.roadDots || [], adj = P.map(() => []);
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const d = Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]); if (d < 16) { adj[i].push([j, d]); adj[j].push([i, d]) } }
  return RG = { P, adj } }
function chaikin(pts, n = 2) { for (let k = 0; k < n; k++) { const o = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]) } o.push(pts[pts.length - 1]); pts = o } return pts }
function roadPath(a, b) {
  const { P, adj } = roadGraph(), N = P.length, A = N, B = N + 1, near = q => P.map((p, i) => [i, Math.hypot(p[0] - q[0], p[1] - q[1])]).filter(x => x[1] < 36);
  const ea = near(a), eb = near(b);
  if (ea.length && eb.length) { const dist = new Float64Array(N + 2).fill(Infinity), prev = new Int32Array(N + 2).fill(-1), done = new Uint8Array(N + 2); dist[A] = 0;
    const nb = u => u === A ? ea : u < N ? adj[u].concat(eb.filter(e => e[0] === u).map(e => [B, e[1]])) : [];
    for (;;) { let u = -1; for (let i = 0; i < N + 2; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i; if (u < 0 || u === B) break; done[u] = 1;
      for (const [v, w] of nb(u)) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u } }
    if (dist[B] < Infinity) { const out = [b]; let u = prev[B]; while (u !== A && u >= 0) { out.unshift(P[u]); u = prev[u] } out.unshift(a); return chaikin(out) } }
  const res = astar(nearest(a[0], a[1], 1), nearest(b[0], b[1], 1), SPD.sled); return res ? chaikin([a, ...res.path.map(h => [h.x, h.y]), b]) : null }

// ---------------- render ----------------
let pickMode = null, painting = false, selRoute = null; // {type:'add'|'move'|'party', id}
function applyTerrain() { const T = S.terrain || {}; for (const [k, h] of HX) h.t = T[k] || h.t0 }
function render0() {
  applyTerrain(); tradeLayer.clearLayers(); if (painting) drawPaint();
  const locs = locations(); LOC = Object.fromEntries(locs.map(l => [l.id, l]));
  for (const l of locs) {
    const [x, y] = l.px;
    const ic = l.state === 'hidden' ? ICON.hidden : l.state === 'locked' ? ICON.locked(l.id) : l.state === 'heard' ? ICON.heard : l.kind === 'town' ? ICON.town(l.id) : ICON.site(l.id);
    pin(x, y, ic, l.kind === 'town' || l.state === 'heard' || l.state === 'hidden' ? (l.state === 'hidden' ? l.name : null) : (l.artLabel && !S.loc[l.id]?.name ? null : l.name), () => { if (routing) return pickRoute(x, y, l); openLoc(l.id) },
      (nx, ny) => { if (l.custom) S.pins.find(p => p.id === l.id).px = [nx, ny]; else S.loc[l.id] = { ...(S.loc[l.id] || {}), px: [nx, ny] } });
  }
  const pp = partyPx(); pin(pp[0], pp[1], ICON.party, null, () => openParty(), (nx, ny) => { S.party = [nx, ny] });
  for (const [id, h] of Object.entries(S.hag)) { if (!LOC[id]) continue; const [x, y] = h.px || [LOC[id].px[0] + (id === 'targos' ? -30 : 0), LOC[id].px[1] - 48]; pin(x, y, ICON.tavern, null, () => openVentures({ targos: 1, 'dougans-hole': 2 }[id] || 0), (nx, ny) => { S.hag[id].px = [nx, ny] }); }
  const byLoc = {}; quests().filter(q => q.open).forEach(q => { if (q.at && LOC[q.at]) (byLoc[q.at] = byLoc[q.at] || []).push(q) });
  if (LOC['twenty-stones']) byLoc['twenty-stones'] = byLoc['twenty-stones'] || [];
  for (const [id, qs] of Object.entries(byLoc)) { const [x, y] = LOC[id].px, stones = id === 'twenty-stones';
    const openQ = () => { if (stones) { openText('Twenty Stones of Thruun', '', stonesHTML() + (qs.length ? qs.map(qHTML).join('') : '')); bindStones(openQ) } else openText(`Quests · ${LOC[id].name}`, '', qs.map(qHTML).join('')) };
    pin(x, y, QICON(qs.length + (stones ? 1 : 0)), null, openQ); }
  S.routes.forEach((r, i) => { if (!LOC[r.a] || !LOC[r.b] || (!DM && r.status === 'hidden')) return;
    const pts = roadPath(LOC[r.a].px, LOC[r.b].px); if (!pts) return;
    const open = () => { selRoute = i; render(); openText(r.name, r.text + (r.status !== 'active' ? ` (${r.status})` : '')) };
    if (selRoute === i) { const lls = pts.map(p => ll(p[0], p[1])), col = r.status === 'disrupted' ? '#9b1c12' : '#c58a1f';
      L.polyline(lls, { color: '#fbf7ec', weight: 12, opacity: .7, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(tradeLayer);
      L.polyline(lls, { color: col, weight: 5, opacity: .9, dashArray: r.status === 'proposed' ? '2 10' : null, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(tradeLayer) }
    const mid = r.px || pts[Math.floor(pts.length / 2)]; pin(mid[0], mid[1], ICON.sled, null, open, (nx, ny) => { r.px = [nx, ny] }); });
  drawTime(); drawWx();
}

// ---------------- travel ----------------
const DIRS = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]];
const SPD = { sled: { r: 3, w: 1, m: .5 }, snow: { r: 1.5, w: .5, m: .25 }, foot: { r: 1.5, w: .25, m: .125 } };
const nearest = (x, y, roadFirst) => { let best = null, bd = 1e18, rb = null, rd = 1e18; for (const h of HX.values()) { if (h.t === 'v' || h.t === 'x') continue; const d = (h.x - x) ** 2 + (h.y - y) ** 2; if (d < bd) { bd = d; best = h } if (h.t === 'r' && d < rd) { rd = d; rb = h } } return roadFirst && rb && rd < (R * 1.3) ** 2 ? rb : best };
function astar(a, b, sp0) {
  const sp = { ...sp0, r: sp0.r * (S.travel.roadCal || 1) };
  const key = h => h.q + ',' + h.r, g = new Map([[key(a), 0]]), prev = new Map(), open = [[0, a]];
  const hd = (u, v) => (Math.abs(u.q - v.q) + Math.abs(u.q + u.r - v.q - v.r) + Math.abs(u.r - v.r)) / 2;
  while (open.length) { open.sort((p, q) => p[0] - q[0]); const [, u] = open.shift(); if (u === b) break;
    for (const [dq, dr] of DIRS) { const v = HX.get((u.q + dq) + ',' + (u.r + dr)); if (!v || !sp[v.t]) continue;
      const c = g.get(key(u)) + 1.5 / sp[u.t] + 1.5 / sp[v.t]; if (c < (g.get(key(v)) ?? 1e9)) { g.set(key(v), c); prev.set(key(v), u); open.push([c + hd(v, b) * 3 / sp.r, v]) } } }
  if (!g.has(key(b))) return null; const p = [b]; while (p[0] !== a) p.unshift(prev.get(key(p[0]))); return { path: p, hours: g.get(key(b)) } }
function legHours(a, b) { const dist = { [a]: 0 }, seen = new Set(); for (;;) { let u = null; for (const k in dist) if (!seen.has(k) && (u === null || dist[k] < dist[u])) u = k; if (u === null) break; seen.add(u); if (u === b) return dist[b];
  for (const e of D.legs) { const v = e.a === u ? e.b : e.b === u ? e.a : null; if (v && dist[u] + e.h < (dist[v] ?? 1e9)) dist[v] = dist[u] + e.h } } return null }
function pSuccess(dc) { const t = S.travel, need = dc - t.nav, p = Math.min(1, Math.max(0, (21 - need) / 20)); return t.goggles ? p : p * p }
function weatherSegments() { const w = S.weather, segs = [{ id: w.id, h: w.left / 60 }]; if (DM || w.showFc) for (const f of w.fc) segs.push({ id: f.id, h: f.min / 60 }); return segs }
function simulate(base) { // hours to cover `base` clear-weather hours
  let need = base, t = 0; const segs = weatherSegments(); const seen = [];
  for (const s of segs) { let p = S.travel.usePace ? S.travel.pace[s.id] : 1; if (NAV[s.id]) p *= pSuccess(NAV[s.id]); if (p < 1 || NAV[s.id]) seen.push(s.id);
    if (need <= s.h * p) return { t: t + need / p, seen }; need -= s.h * p; t += s.h; }
  return { t: t + need, seen, partial: true };
}
let routing = false, A = null, B = null, mode = 'sled', lastTrip = null;
const tripEl = $('#trip');
$('#bRoute').onclick = () => { routing = !routing; $('#bRoute').classList.toggle('on', routing); A = B = null; hexLayer.clearLayers(); routeLayer.clearLayers();
  tripEl.style.display = routing ? 'block' : 'none'; document.body.classList.toggle('routing', routing); tripEl.innerHTML = routing ? '<h3 class="fell">Plan a route</h3><div class="muted">Tap a starting point on the map, then a destination.</div>' : '' };
map.on('click', e => { const x = e.latlng.lng, y = H - e.latlng.lat; if (painting) return paintAt(x, y); if (pickMode) return handlePick(x, y); if (selRoute !== null && !routing) { selRoute = null; render() } if (routing) pickRoute(x, y, null) });
function pickRoute(x, y, loc) { const pt = { x, y, loc }; if (!A || B) { A = pt; B = null; hexLayer.clearLayers(); routeLayer.clearLayers();
  L.circleMarker(ll(x, y), { radius: 7, color: '#3d160c', fillColor: '#6f8f3a', fillOpacity: 1, weight: 2 }).addTo(routeLayer);
  tripEl.innerHTML = `<h3 class="fell">From ${esc(loc ? loc.name : 'here')}</h3><div class="muted">Now tap a destination.</div>`; return } B = pt; compute(true) }
function compute(fit) {
  hexLayer.clearLayers(); routeLayer.clearLayers();
  const sp = SPD[mode], a = nearest(A.x, A.y, !!A.loc), b = nearest(B.x, B.y, !!B.loc), res = astar(a, b, sp);
  if (!res) { tripEl.innerHTML = '<h3 class="fell">No route</h3><div class="muted">Water blocks the way on this map.</div>'; return }
  const col = { r: '#6f8f3a', w: '#d2a53a', m: '#a8432c' }, seg = { r: 0, w: 0, m: 0 };
  res.path.forEach((h, i) => { if (i) seg[h.t] += 3; L.polygon([0, 60, 120, 180, 240, 300].map(d => ll(h.x + R * Math.cos(d * Math.PI / 180), h.y + R * Math.sin(d * Math.PI / 180))), { color: '#3d160c', weight: 1, fillColor: col[h.t], fillOpacity: .38, interactive: false }).addTo(hexLayer) });
  const rl = L.polyline(res.path.map(h => ll(h.x, h.y)), { color: '#3d160c', weight: 2.5, dashArray: '2 7', lineCap: 'round' }).addTo(routeLayer);
  [A, B].forEach((p, i) => L.circleMarker(ll(p.x, p.y), { radius: 7, color: '#3d160c', fillColor: i ? '#9b1c12' : '#6f8f3a', fillOpacity: 1, weight: 2 }).addTo(routeLayer));
  if (fit) map.fitBounds(rl.getBounds(), innerWidth < 600 ? { paddingTopLeft: [30, 90], paddingBottomRight: [30, innerHeight * .55] } : { paddingTopLeft: [60, 80], paddingBottomRight: [500, 90], maxZoom: 0 });
  let base = res.hours, src = 'hex grid';
  if (A.loc && B.loc && A.loc.kind === 'town' && B.loc.kind === 'town') { const lh = legHours(A.loc.id, B.loc.id); if (lh != null) { base = mode === 'sled' ? lh / 2 : lh; src = 'module road times' } }
  const miles = seg.r + seg.w + seg.m, mtnH = seg.m / sp.m, hpd = S.travel.hpd, sim = simulate(base), adj = sim.t;
  const days = Math.ceil(adj / hpd), clockH = adj + (days - 1) * (24 - hpd) + (S.travel.dogRests && mode === 'sled' ? Math.max(0, Math.ceil(adj) - 1) : 0);
  lastTrip = { adj, clockH, to: B };
  const wxLine = sim.seen.length ? `<p style="margin:8px 0 0">With the ${DM || S.weather.showFc ? 'forecast' : 'current'} weather (${[...new Set(sim.seen)].map(i => esc(WX[i].n)).join(', ')}): about <b>${fmtH(adj)}</b>.${sim.seen.some(i => NAV[i]) ? ` Navigator rolls Survival each hour (+${S.travel.nav}${S.travel.goggles ? ', goggles' : ', no goggles: disadvantage'}).` : ''}</p>` : '';
  tripEl.innerHTML = `<h3 class="fell">${esc(A.loc ? A.loc.name : 'Here')} → ${esc(B.loc ? B.loc.name : 'there')}</h3>
   <div class="modes">${[['sled', 'Dogsled'], ['snow', 'Snowshoes'], ['foot', 'On foot']].map(([k, t]) => `<button data-m="${k}" class="${k === mode ? 'on' : ''}">${t}</button>`).join('')}</div>
   <div class="big">${fmtH(base)}</div><div class="muted">in clear conditions · ${miles} miles · ${Math.ceil(base / hpd)} travel day${Math.ceil(base / hpd) > 1 ? 's' : ''} at ${hpd} h a day · ${src}</div>
   <div class="tbar">${['r', 'w', 'm'].map(t => seg[t] ? `<span style="flex:${seg[t]};background:${col[t]}"></span>` : '').join('')}</div>
   <div class="muted">Road ${seg.r} mi · Tundra ${seg.w} mi · Mountain ${seg.m} mi</div>${wxLine}
   ${mtnH ? `<p class="muted" style="margin:6px 0 0">${Math.ceil(mtnH)} mountain hours: DC 15 Wisdom (Survival) each hour; a failure costs an extra hour, failing by 5 or more starts an avalanche.</p>` : ''}
   <p class="muted" style="margin:6px 0 0">Anyone walking sets the pace for the whole party.</p>
   ${DM ? `<div class="btns"><button id="commit">Commit travel: advance ${fmtH(clockH)} and move the party</button></div>` : ''}`;
  tripEl.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; compute(false) });
  if (DM) $('#commit').onclick = () => { const before = clone(S); advance(Math.round(lastTrip.clockH * 60)); S.party = [lastTrip.to.x, lastTrip.to.y]; changed(); $('#bRoute').click();
    toast(`Advanced ${fmtH(lastTrip.clockH)}. <button id="undo">Undo</button>`, 15000); const u = $('#undo'); if (u) u.onclick = () => { S = before; changed(); hideToast() } };
}

// ---------------- drawer ----------------
const drawer = $('#drawer');
const close = () => { drawer.classList.remove('open'); document.body.classList.remove('drawer-open'); if (selRoute !== null) { selRoute = null; render() } };
function openText(title, txt, html = '') { drawer.innerHTML = `<button class="x" aria-label="Close">✕</button><h2 class="fell">${esc(title)}</h2>${txt ? `<p>${esc(txt)}</p>` : ''}${html}`; drawer.querySelector('.x').onclick = close; drawer.classList.add('open'), document.body.classList.add('drawer-open'); drawer.scrollTop = 0; return drawer }
const qHTML = q => `<div class="entry"><h4>${esc(short(q.title))}</h4><div class="row">${q.tags.filter(t => !(q.open === false && t.includes('Active'))).map(t => `<span class="chip">${esc(t)}</span>`).join(' ')}${q.open === false ? ' <span class="chip">✅ Closed</span>' : ''}</div>${mdb(q.md)}</div>`;
const POP = { 'bryn-shander': 1200, targos: 1000, easthaven: 750, termalaine: 600, 'caer-konig': 150, bremen: 150, 'good-mead': 100, lonelywood: 100, 'caer-dineval': 100, 'dougans-hole': 50 };
function townHead(l) { const pop = l.pop || (POP[l.id] ? 'About ' + POP[l.id].toLocaleString() : '');
  return `<div class="townhead">${HER[l.id] ? `<img src="crest-${l.id}.webp" alt="Crest of ${esc(l.name)}">` : ''}<div><div class="kick">Town</div><h2 class="fell">${esc(l.name)}</h2>
   <dl class="facts">${pop ? `<dt>Population</dt><dd>${esc(pop)}</dd>` : ''}<dt>Speaker</dt><dd>${(() => { const sp = l.speaker || 'Unknown to the party', m = sp.match(/^(.*?)\s*\(([^)]*)\)\s*$/); return m ? `${esc(m[1])}<span class="note">${esc(m[2])}</span>` : esc(sp) })()}</dd>${l.state === 'locked' ? '<dt>Status</dt><dd>Not yet visited</dd>' : ''}</dl></div></div>` }
const pic = (src, alt, kind = '') => src ? `<img class="pic ${kind}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy">` : '';
function openLoc(id, want) {
  const l = LOC[id]; if (!l) return;
  const dmTab = ['DM', () => `<div class="dmnote"><div class="f"><label>State</label><select id="lState">${['visited', 'heard', 'locked', 'hidden'].map(s => `<option ${s === l.state ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
     <div class="f"><label>Name</label><input id="lName" value="${esc(l.name)}"></div>
     <div class="f"><label>Speaker (players see this)</label><input id="lSpk" value="${esc(l.speaker || '')}"></div>
     ${l.kind === 'town' ? `<div class="f"><label>Population (players see this; blank = module figure)</label><input id="lPop" value="${esc(l.pop || '')}" placeholder="${POP[l.id] ? 'About ' + POP[l.id].toLocaleString() : ''}"></div>` : ''}
     <div class="f"><label>What the party has heard (for "heard" pins)</label><textarea id="lHeard" style="min-height:70px">${esc(l.heard || '')}</textarea></div>
     <div class="f"><label>DM notes (never shown to players)</label><textarea id="lNotes" style="min-height:90px">${esc(l.notes || '')}</textarea></div>
     <div class="btns"><button id="lSave">Save</button><button id="lMove">Move pin</button>${l.custom ? '<button id="lDel">Remove pin</button>' : ''}</div></div>`];
  if (!DM && l.state === 'locked') { drawer.innerHTML = `<button class="x" aria-label="Close">✕</button>${townHead(l)}`; drawer.querySelector('.x').onclick = close; drawer.classList.add('open'), document.body.classList.add('drawer-open'); drawer.scrollTop = 0; return }
  if (!DM && l.state === 'heard') return openText(l.name, '', `<span class="chip" style="color:#8c1d12;border-color:#9b1c12">Heard of, not visited</span><p>${esc(l.heard || '')}</p>`);
  const qs = quests().filter(q => q.at === id);
  const tabs = [['Overview', () => `${l.state !== 'visited' ? `<span class="chip">${esc(l.state)}</span>` : ''}${l.speaker && l.kind !== 'town' ? `<div class="entry"><h4>Speaker</h4><p>${esc(l.speaker)}</p></div>` : ''}<div class="entry dc">${mdb(l.summary || l.heard || '')}${pic(l.img, l.name, 'wide')}${(l.sessions || []).length ? `<div class="sess"><span class="muted">Seen in</span>${l.sessions.map(s => `<button class="chip sc" data-s="${s}" title="Read Session ${s}">S${s}</button>`).join('')}</div>` : ''}</div>`]];
  if (l.townMap) tabs.push(['Map', () => `<div class="entry"><a href="#" class="tm" aria-label="Open full-size map"><img src="${esc(l.townMap)}" alt="Map of ${esc(l.name)}" style="width:100%;border-radius:10px;display:block"></a><p class="muted" style="margin-top:6px">Tap the map to view it full screen.</p></div>`]);
  if (l.places && l.places.length) tabs.push(['Places', () => l.places.map(p => `<div class="entry"><h4>${esc(p.name)}</h4>${mdb(p.md)}${pic(p.img, p.name, 'wide')}</div>`).join('')]);
  if (l.npcs && l.npcs.length) tabs.push(['People', () => l.npcs.map(p => `<div class="entry"><h4>${esc(p.header)}</h4>${mdb(p.md)}${pic(p.img, p.header, p.wide ? 'wide' : 'wide tall')}</div>`).join('')]);
  const hist = histFor(l); if (hist.length) tabs.push(['Our story', () => hist.slice().reverse().map((s, i) => `<div class="entry${i ? '' : ' dc'}" id="ss${s.session}"><h4>Session ${s.session}: ${esc(s.title)}</h4>${mdb(s.md)}</div>`).join('')]);
  if (qs.length) tabs.push(['Quests', () => qs.map(qHTML).join('')]);
  if (DM && l.kind === 'town' && TOWNS.includes(id)) tabs.push(['Reputation', () => repHTML(id)]);
  if (DM) tabs.push(dmTab);
  drawer.innerHTML = `<button class="x" aria-label="Close">✕</button>${l.kind === 'town' ? townHead(l) : `<div class="kick">Location</div><h2 class="fell">${esc(l.name)}</h2>`}<div class="tabs">${tabs.map((t, i) => `<button data-i="${i}" class="${i ? '' : 'on'}">${t[0]}</button>`).join('')}</div><div id="tb"></div>`;
  const tb = drawer.querySelector('#tb'), show = i => { tb.innerHTML = tabs[i][1](); drawer.querySelectorAll('[data-i]').forEach(b => b.classList.toggle('on', +b.dataset.i === i)); const ot = drawer.querySelector('.tabs .on'); if (ot) ot.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const tm = tb.querySelector('.tm'); if (tm) tm.onclick = e => { e.preventDefault(); openViewer(l.townMap, l.name) };
    tb.querySelectorAll('.sc').forEach(c => c.onclick = () => { const n = +c.dataset.s, k = tabs.findIndex(t => t[0] === 'Our story');
      if (k >= 0 && hist.some(h => h.session === n)) { show(k); const el = drawer.querySelector('#ss' + n); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }) }
      else { const ss = (D.sessions || []).find(x => x.session === n) || S.log.find(x => x.session === n); if (ss) openText(`Session ${n}: ${ss.title}`, '', `<div class="entry dc">${mdb(ss.md)}</div>`) } });
    tb.querySelectorAll('img.pic').forEach(im => { im.onerror = () => im.remove(); im.onclick = () => openViewer(im.getAttribute('src'), im.alt) });
    if (DM && tabs[i][0] === 'Reputation') bindRep(id, () => openLoc(id, 'Reputation'));
    if (DM && tabs[i][0] === 'DM') { $('#lSave').onclick = () => { const o = { state: $('#lState').value, name: $('#lName').value, speaker: $('#lSpk').value, ...($('#lPop') ? { pop: $('#lPop').value.trim() } : {}), heard: $('#lHeard').value, notes: $('#lNotes').value };
        if (l.custom) Object.assign(S.pins.find(p => p.id === id), o); else S.loc[id] = { ...(S.loc[id] || {}), ...o }; changed(); toast('Saved') };
      $('#lMove').onclick = () => { pickMode = { type: 'move', id }; close(); toast('Tap the map where this pin belongs', 6000) };
      const del = $('#lDel'); if (del) del.onclick = () => { if (del.dataset.c) { S.pins = S.pins.filter(p => p.id !== id); changed(); close() } else { del.dataset.c = 1; del.textContent = 'Tap again to remove' } }; } };
  drawer.querySelectorAll('[data-i]').forEach(b => b.onclick = () => show(+b.dataset.i)); drawer.querySelector('.x').onclick = close; show(Math.max(0, tabs.findIndex(t => t[0] === want))); drawer.classList.add('open'), document.body.classList.add('drawer-open'); drawer.scrollTop = 0;
}
// ---------------- reputation (DM only) ----------------
// Three dimensions, -5 to +5, per the campaign's Ten-Towns reputation system. The scores and notes live in S.rep,
// which exists only in the DM's Firebase copy: derivePublic never copies it, and no scores are written in this file.
const TOWNS = ['bryn-shander', 'caer-dineval', 'easthaven', 'targos', 'good-mead', 'dougans-hole', 'caer-konig', 'termalaine', 'bremen', 'lonelywood'];
const TNAME = { 'bryn-shander': 'Bryn Shander', 'caer-dineval': 'Caer-Dineval', easthaven: 'Easthaven', targos: 'Targos', 'good-mead': 'Good Mead', 'dougans-hole': "Dougan's Hole", 'caer-konig': 'Caer-Konig', termalaine: 'Termalaine', bremen: 'Bremen', lonelywood: 'Lonelywood' };
// Each town's rivals, as the module's town entries name them (one-way: Dougan's Hole names Good Mead, not the reverse)
const RIVALS = { 'bryn-shander': [], bremen: ['lonelywood', 'targos', 'termalaine'], 'caer-dineval': ['caer-konig', 'easthaven'], 'caer-konig': ['caer-dineval', 'easthaven'], 'dougans-hole': ['good-mead'], easthaven: ['caer-dineval', 'caer-konig'], 'good-mead': ['caer-dineval', 'caer-konig'], lonelywood: ['bremen', 'targos', 'termalaine'], targos: ['bremen', 'lonelywood', 'termalaine'], termalaine: ['bremen', 'lonelywood', 'targos'] };
// Town value profiles: what earns respect, trust and alignment there
const VALUES = {
  'bryn-shander': ['Commerce, diplomacy, order', 'Political savvy, wealth', 'Contract-keeping', 'Mercantile pragmatism'],
  targos: ['Self-reliance, toughness', 'Physical prowess', 'Direct honesty', 'Hard work, independence'],
  termalaine: ['Artistry, refinement', 'Craftsmanship, cleverness', 'Sophistication, discretion', 'Aesthetic values'],
  lonelywood: ['Isolation, independence', 'Self-sufficiency', 'Keeping secrets', 'Non-interference'],
  bremen: ['Community, equality', 'Cooperation, humility', 'Egalitarian treatment', 'Collective welfare'],
  'caer-konig': ['Honor, tradition', 'Martial skill, bravery', 'Oath-keeping', 'Traditional codes'],
  'caer-dineval': ['Ambition, progress', 'Innovation, risk-taking', 'Calculated reliability', 'Change-seeking'],
  easthaven: ['Hospitality, faith', 'Generosity, protection', 'Open-heartedness', 'Compassionate values'],
  'good-mead': ['Simplicity, fellowship', 'Authenticity, humor', 'Casual honesty', 'Simple pleasures'],
  'dougans-hole': ['Survival, wariness', 'Resourcefulness', 'Proven loyalty (slow to build)', 'Pragmatic survival']
};
const TIERS = {
  r: [[5, 'Legendary', 'Monuments, songs, free lodging'], [3, 'High honor', 'Best prices, priority aid, asked for help'], [1, 'Recognized', 'Favorable treatment, benefit of the doubt'], [0, 'Neutral', 'Treated as any outsider'], [-2, 'Dismissed', 'Higher prices, skepticism'], [-4, 'Mocked', 'Derision, unwelcome'], [-5, 'Despised', 'Expelled from town']],
  t: [[5, 'Absolute confidence', 'Keys to the town, secrets shared'], [3, 'Deep trust', 'Sensitive information, restricted access'], [1, 'Reliable', 'Contracts offered, reasonable faith'], [0, 'Neutral', 'Ordinary wariness'], [-2, 'Suspicious', 'Watched, collateral required'], [-4, 'Distrusted', 'Refused sensitive work'], [-5, 'Treacherous', 'Assumed hostile, possible arrest']],
  a: [[5, 'One of us', 'Full community privileges'], [3, 'Kindred spirit', 'Council invites, insider status'], [1, 'Compatible', 'Comfortable working relationship'], [0, 'Neutral', 'A recognized outsider'], [-2, 'Misaligned', 'Tolerated, not embraced'], [-4, 'Opposed', 'Seen as a threat to their way of life'], [-5, 'Enemy values', 'Seen as undermining the town']]
};
const DIMS = [['r', 'Respect'], ['t', 'Trust'], ['a', 'Alignment']];
const clampRep = v => Math.max(-5, Math.min(5, Math.round(+v || 0)));
const sgn = v => v > 0 ? '+' + v : String(v);
const repOf = id => (S.rep || {})[id];
const repTot = id => { const o = repOf(id); return o ? o.r + o.t + o.a : null };
function tier(dim, v) { for (const [min, name, fx] of TIERS[dim]) if (v >= min) return [name, fx]; const l = TIERS[dim][TIERS[dim].length - 1]; return [l[1], l[2]] }
function mixed(o) { const m = [];
  if (o.r >= 3 && o.t <= 1) m.push('High respect, low trust: dangerous missions, with oversight');
  if (o.t >= 3 && o.r <= 1) m.push('High trust, low respect: personal favors, not critical tasks');
  if (o.a >= 3 && o.r <= 1) m.push('High alignment, low respect: moral support, little practical aid');
  return m }
const repInk = v => v > 0 ? '#3f6b2a' : v < 0 ? '#8c1d12' : '#6f5e4a';
function repBar(v) { const w = Math.abs(v) * 10; return `<span class="repbar"><i class="mid"></i><i style="left:${v >= 0 ? 50 : 50 - w}%;width:${w}%;background:${repInk(v)}"></i></span>` }
function repHTML(id) {
  const o = repOf(id), V = VALUES[id], by = TOWNS.filter(k => RIVALS[k].includes(id));
  const rv = k => `${esc(TNAME[k])}${repTot(k) !== null ? ` <span class="muted">(${sgn(repTot(k))})</span>` : ''}`;
  const view = o ? `<div class="entry"><div class="kick">Total ${sgn(repTot(id))}</div>${DIMS.map(([d, n]) => { const v = o[d], [tn, fx] = tier(d, v);
      return `<div class="reprow"><span class="repn">${n}</span>${repBar(v)}<b style="color:${repInk(v)}">${sgn(v)}</b></div><div class="repfx">${esc(tn)}: ${esc(fx)}</div>` }).join('')}
     ${mixed(o).map(t => `<p style="margin-top:8px"><span class="chip">${esc(t)}</span></p>`).join('')}</div>
    ${o.read ? `<div class="entry"><h4>When the party arrives</h4><p>${esc(o.read)}</p></div>` : ''}
    ${o.moved ? `<div class="entry"><h4>What moved it</h4>${mdb(o.moved)}</div>` : ''}
    ${o.risks ? `<div class="entry"><h4>Could swing it</h4>${mdb(o.risks)}</div>` : ''}`
    : `<div class="entry"><p class="muted">No scores yet. Load them from Settings, or set them below.</p></div>`;
  return view + `<div class="entry"><h4>Rivalries</h4><p>${RIVALS[id].length ? 'Resents ' + RIVALS[id].map(rv).join(', ') : 'Names no rivals'}.${by.length ? ' Resented by ' + by.map(rv).join(', ') + '.' : ''}</p>${o && o.friction ? `<p>${esc(o.friction)}</p>` : ''}</div>
   <div class="entry"><h4>What ${esc(TNAME[id])} values</h4><p>${esc(V[0])}.</p><dl class="facts repv"><dt>Respects</dt><dd>${esc(V[1])}</dd><dt>Trusts</dt><dd>${esc(V[2])}</dd><dt>Aligns with</dt><dd>${esc(V[3])}</dd></dl></div>
   <details class="entry"><summary>Edit scores and notes</summary><div class="dmnote">
     <div class="r3">${DIMS.map(([d, n]) => `<div class="f"><label>${n}</label><input id="rp${d}" type="number" min="-5" max="5" step="1" value="${o ? o[d] : 0}"></div>`).join('')}</div>
     <div class="f"><label>When the party arrives</label><textarea id="rpread" style="min-height:70px">${esc(o ? o.read : '')}</textarea></div>
     <div class="f"><label>What moved it (one per line, start with -)</label><textarea id="rpmoved" style="min-height:70px">${esc(o ? o.moved : '')}</textarea></div>
     <div class="f"><label>Rivalry note</label><textarea id="rpfriction" style="min-height:50px">${esc(o ? o.friction : '')}</textarea></div>
     <div class="f"><label>Could swing it (one per line, start with -)</label><textarea id="rprisks" style="min-height:70px">${esc(o ? o.risks : '')}</textarea></div>
     <div class="btns"><button id="rpSave">Save</button></div></div></details>`;
}
function bindRep(id, after) { const b = $('#rpSave'); if (!b) return;
  b.onclick = () => { S.rep = S.rep || {}; S.rep[id] = { r: clampRep($('#rpr').value), t: clampRep($('#rpt').value), a: clampRep($('#rpa').value), read: $('#rpread').value, moved: $('#rpmoved').value, friction: $('#rpfriction').value, risks: $('#rprisks').value }; changed(); toast('Saved'); after() } }
function openRep() {
  const ks = TOWNS.slice().sort((a, b) => (repTot(b) ?? -99) - (repTot(a) ?? -99));
  openText('Ten-Towns reputation', '', `<p class="muted">Only you see this. Tap a town for how to play its welcome.</p>${ks.map(k => { const o = repOf(k), st = (LOC[k] || {}).state;
    return `<button class="reptown" data-k="${k}"><span class="rt">${esc(TNAME[k])}${st && st !== 'visited' ? ' <span class="muted">(not visited)</span>' : ''}</span>${o ? `<span class="rs">${DIMS.map(([d]) => `<b style="color:${repInk(o[d])}">${sgn(o[d])}</b>`).join(' ')}</span><span class="rtot" style="color:${repInk(repTot(k))}">${sgn(repTot(k))}</span>` : '<span class="muted">No scores</span>'}</button>` }).join('')}
    <p class="muted" style="margin-top:10px">Respect · Trust · Alignment, each −5 to +5.</p>`);
  drawer.querySelectorAll('.reptown').forEach(b => b.onclick = () => openLoc(b.dataset.k, 'Reputation'));
}
function openViewer(src, name) { const v = $('#viewer'); v.innerHTML = `<button class="x" aria-label="Close map" style="position:fixed;top:12px;right:12px;z-index:3">✕</button><img src="${esc(src)}" alt="Map of ${esc(name)}" style="width:100%;max-width:1400px;display:block;margin:0 auto">`; v.style.display = 'block'; const im = v.querySelector('img'); im.style.cursor = 'zoom-in'; im.onclick = () => { const z = im.style.maxWidth === 'none'; im.style.maxWidth = z ? '1400px' : 'none'; im.style.width = z ? '100%' : 'auto'; im.style.cursor = z ? 'zoom-in' : 'zoom-out' }; v.querySelector('.x').onclick = () => { v.style.display = 'none' } }
function hagHTML(id, keep = () => true, strip = '') { const h = S.hag[id], all = h.ms.map((m, i) => [m, i]).filter(([m]) => keep(m)), d = all.filter(([m]) => m[1]).length, p = all.length ? Math.round(d / all.length * 100) : 0;
  const nm = m => { const t = strip ? m[0].replace(strip, '') : m[0]; return esc(t.charAt(0).toUpperCase() + t.slice(1)) };
  return `<div class="prog" style="--n:${all.length}"><i style="width:${p}%"></i><b></b></div><div class="muted">${p}% · ${d} of ${all.length} milestones</div><ul class="ms">${all.map(([m, i]) => DM ? `<li><label class="chk"><input type="checkbox" data-ms="${i}" ${m[1] ? 'checked' : ''}> ${nm(m)}</label></li>` : `<li class="${m[1] ? 'done' : ''}">${m[1] ? '✔' : '○'} ${nm(m)}</li>`).join('')}</ul>${DM ? '<div class="f"><input id="msNew" placeholder="Add a milestone"></div><div class="btns"><button id="msAdd">Add milestone</button></div>' : ''}` }
function openHag(id) { openText(S.hag[id].name, '', hagHTML(id));
  if (DM) { drawer.querySelectorAll('[data-ms]').forEach(c => c.onchange = () => { S.hag[id].ms[+c.dataset.ms][1] = c.checked ? 1 : 0; changed(); openHag(id) });
    $('#msAdd').onclick = () => { const v = $('#msNew').value.trim(); if (v) { S.hag[id].ms.push([v, 0]); changed(); openHag(id) } } } }
// ---------------- ventures: visual build tracker ----------------
// Painted, ink-and-wash scenes in the style of the Dale's module art. Each scene reads the Hag & Hound
// milestones by name: a finished stage is painted in, the stage under way shows scaffolding, workers and an
// amber chalk outline, and later stages are a faint blueprint.
const VZ = {
  rocks: [['site', /site cleared/i, 'Site cleared'], ['housing', /housing/i, 'Crew housing'], ['cellar', /cellar/i, 'Cellars'], ['frame', /frame/i, 'Frames'], ['walls', /walls up|walls and roof/i, 'Walls'], ['roof', /roof/i, 'Roof'],
    ['brew', /brew hall|brewhouse/i, 'Brew hall vats'], ['stores', /dry stores|granary/i, 'Dry stores'], ['sled', /sled yard|kennel/i, 'Sled yard and kennels'], ['yard', /loading|depot/i, 'Loading yard and shipping depot'], ['kitchen', /kitchen/i, 'Kitchen'], ['hall', /tavern hall/i, 'Tavern hall'], ['rooms', /guest rooms/i, 'Guest rooms'], ['soft', /soft opening/i, 'Soft opening'], ['grand', /grand opening/i, 'Grand opening']],
  wall: [['survey', /surveyed|staked/i, 'Wall line surveyed and staked'], ['ditch', /trench/i, 'Trenches dug, stone delivered'], ['north', /low stone wall/i, 'Low stone wall and timber gates'], ['gate', /gatehouse/i, 'Stone gatehouses'], ['towers', /towers/i, 'Towers']],
  between: [['lease', /leased/i, 'Boathouse leased'], ['tight', /weathertight/i, 'Weathertight'], ['taproom', /taproom/i, 'Taproom'], ['soft', /soft opening/i, 'Soft opening'], ['upper', /second story/i, 'Second story'], ['open', /grand opening/i, 'Grand opening']],
  water: [['rubble', /rubble|ceiling/i, 'Rubble cleared, ceiling shored'], ['hall', /hall|bar/i, 'Hall, bar and kitchen'], ['rooms', /rooms/i, 'Rooms upstairs'], ['open', /reopen/i, 'Reopened as On the Water']]
};
function vzState(id, list) {
  const ms = (S.hag[id] || { ms: [] }).ms, st = {}; let next = null, nextKey = null;
  for (const [k, re, label] of list) { const hit = ms.filter(m => re.test(m[0])); const done = hit.length > 0 && hit.every(m => m[1]);
    st[k] = done ? 'done' : next === null ? (next = label, nextKey = k, 'next') : 'plan'; }
  return { st, next, nextKey };
}

// ---- shared paint box: filters, gradients and patterns (one hidden svg per panel) ----
const VZDEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
 <filter id="vzInk" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.8"/></filter>
 <filter id="vzWash" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="11" result="n"/><feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -.55 .32" result="g"/><feComposite in="g" in2="SourceGraphic" operator="in" result="gr"/><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.2" result="d"/><feBlend in="gr" in2="d" mode="multiply"/></filter>
 <filter id="vzGlow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
 <filter id="vzSoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>
 <filter id="vzBlur9" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="9"/></filter>
 <linearGradient id="vzSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#151d33"/><stop offset=".45" stop-color="#33476a"/><stop offset=".78" stop-color="#7f96b2"/><stop offset="1" stop-color="#b9c8d8"/></linearGradient>
 <linearGradient id="vzSnow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#c3d1df"/></linearGradient>
 <linearGradient id="vzIce" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfdeea"/><stop offset="1" stop-color="#9db4c8"/></linearGradient>
 <linearGradient id="vzEarth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a4a3c"/><stop offset=".12" stop-color="#6f5a44"/><stop offset="1" stop-color="#3e3024"/></linearGradient>
 <linearGradient id="vzAur" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6fe3b4" stop-opacity="0"/><stop offset=".35" stop-color="#6fe3b4" stop-opacity=".55"/><stop offset=".7" stop-color="#7fb8e8" stop-opacity=".35"/><stop offset="1" stop-color="#7fb8e8" stop-opacity="0"/></linearGradient>
 <linearGradient id="vzCopper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a3f1c"/><stop offset=".45" stop-color="#d8894a"/><stop offset="1" stop-color="#6a3414"/></linearGradient>
 <radialGradient id="vzLamp"><stop offset="0" stop-color="#fff2b8"/><stop offset=".45" stop-color="#f6c35a"/><stop offset="1" stop-color="#c9772a"/></radialGradient>
 <radialGradient id="vzSpill"><stop offset="0" stop-color="#ffcf73" stop-opacity=".75"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient>
 <radialGradient id="vzFire"><stop offset="0" stop-color="#fff0b0"/><stop offset=".4" stop-color="#ff9a3c"/><stop offset="1" stop-color="#b8321a" stop-opacity="0"/></radialGradient>
 <pattern id="vzStone" width="18" height="10" patternUnits="userSpaceOnUse"><rect width="18" height="10" fill="#8f8a80"/><path d="M0 .5h18M0 5.5h18M4.5 0v5M13.5 5v5" stroke="#4d4840" stroke-width=".9"/><path d="M1 1.5h3M6 1.6h6M10 6.6h3" stroke="#b8b2a6" stroke-width=".7"/></pattern>
 <pattern id="vzStoneS" width="18" height="10" patternUnits="userSpaceOnUse" patternTransform="skewY(-6)"><rect width="18" height="10" fill="#7a756c"/><path d="M0 .5h18M0 5.5h18M4.5 0v5M13.5 5v5" stroke="#3f3a33" stroke-width=".9"/></pattern>
 <pattern id="vzShingle" width="10" height="7" patternUnits="userSpaceOnUse" patternTransform="skewY(-4)"><rect width="10" height="7" fill="#5c4330"/><path d="M0 6.5q2.5-3 5 0q2.5-3 5 0" fill="none" stroke="#2f2016" stroke-width=".8"/></pattern>
 <pattern id="vzPlank" width="7" height="40" patternUnits="userSpaceOnUse"><rect width="7" height="40" fill="#6d4c31"/><path d="M.5 0v40" stroke="#3a2617" stroke-width=".8"/><path d="M3 6v6M5 22v5" stroke="#8a6646" stroke-width=".6"/></pattern>
 <pattern id="vzHatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0v4" stroke="#24304a" stroke-width="1" opacity=".55"/></pattern>
 <pattern id="vzDaub" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#e6d8b8"/><path d="M3 8q4-2 8 0M17 21q4-2 7 0M20 6q3 1 5 0" stroke="#c9b48c" stroke-width=".8" fill="none"/></pattern>
 <pattern id="vzParch" width="200" height="200" patternUnits="userSpaceOnUse"><rect width="200" height="200" fill="#efe3c4"/><rect width="200" height="200" fill="#8a6a3a" filter="url(#vzWash)" opacity=".14"/></pattern>
</defs></svg>`;

// tiny deterministic random so stars and stakes don't jump on redraw
const vzRnd = s => () => (s = (s * 9301 + 49297) % 233280) / 233280;
const VZFONT = 'font-family="IM Fell English, Georgia, serif"';
const vzStars = (n, w, h, seed) => { const r = vzRnd(seed); return Array.from({ length: n }, () => `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h).toFixed(1)}" r="${(r() * .9 + .3).toFixed(2)}" fill="#fff" opacity="${(r() * .6 + .3).toFixed(2)}"/>`).join('') };
const vzSmoke = (x, y, s = 1) => `<g opacity=".7"><path class="smoke" d="M${x} ${y}c-6-8 6-12 0-20s6-12 0-22" fill="none" stroke="#c9d3df" stroke-width="${4 * s}" stroke-linecap="round" filter="url(#vzSoft)"/><path class="smoke s2" d="M${x + 2} ${y - 6}c-5-7 5-11 0-18" fill="none" stroke="#e6ecf2" stroke-width="${2.5 * s}" stroke-linecap="round" filter="url(#vzSoft)"/></g>`;
const vzWorker = (x, y, f = 1, tool = 'pick') => `<g transform="translate(${x} ${y}) scale(${f} 1)" fill="#1d1712"><circle cx="0" cy="-13" r="2.4"/><path d="M-3 -10h6l1 7h-2l-.5 6h-1.4l-.6-5-.6 5h-1.4l-.5-6h-2z"/>${tool === 'pick' ? '<path d="M3-8l6-7M6.5-16l5 3" stroke="#1d1712" stroke-width="1.2"/>' : tool === 'log' ? '<path d="M-6-12h14" stroke="#5b3d22" stroke-width="2.6" stroke-linecap="round"/>' : '<path d="M3-7l5 6" stroke="#1d1712" stroke-width="1.2"/>'}</g>`;
const vzPatron = (x, y, c = '#3a2a1e') => `<g transform="translate(${x} ${y})" fill="${c}"><circle cx="0" cy="-13" r="2.3"/><path d="M-3.4-10.5h6.8l1.6 10.5h-10z"/></g>`;
const vzLantern = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="url(#vzSpill)"/><rect x="${x - 2}" y="${y - 3}" width="4" height="6" rx="1" fill="url(#vzLamp)" stroke="#2a1d12" stroke-width=".7"/>`;
const vzSled = (x, y, f = 1) => `<g transform="translate(${x} ${y}) scale(${f} 1)"><path d="M-30 0h22l3-4" fill="none" stroke="#2a1d12" stroke-width="1.4"/><rect x="-28" y="-7" width="16" height="6" fill="#7a5a3a" stroke="#2a1d12" stroke-width=".7"/>${[0, 9, 18].map(d => `<g transform="translate(${d} 0)"><path d="M0-4c2-2 6-2 8 0l1 4h-1.5l-.5-2h-5l-.8 2H0z" fill="#3a3530"/><path d="M8-5l2-1.5" stroke="#3a3530" stroke-width="1.4"/></g>`).join('')}<path d="M-8-3h28" stroke="#2a1d12" stroke-width=".6"/></g>`;
const vzScaffold = (x1, x2, yb, yt) => { const poles = []; for (let x = x1; x <= x2 + .1; x += (x2 - x1) / Math.max(1, Math.round((x2 - x1) / 30))) poles.push(x);
  const levels = []; for (let y = yb - 22; y > yt; y -= 22) levels.push(y);
  return `<g stroke="#6b4a2c" stroke-linecap="round" filter="url(#vzInk)">${poles.map(x => `<path d="M${x} ${yb}V${yt - 6}" stroke-width="2"/>`).join('')}
   ${levels.map(y => `<path d="M${x1 - 4} ${y}H${x2 + 4}" stroke-width="3.2" stroke="#7d5a37"/><path d="M${x1 - 4} ${y + 1.6}H${x2 + 4}" stroke-width=".6" stroke="#3a2617"/>`).join('')}
   ${poles.slice(1).map((x, i) => `<path d="M${poles[i]} ${yb}L${x} ${Math.max(yt, yb - 44)}" stroke-width="1"/>`).join('')}</g>
   <g stroke="#4a331f" stroke-width="1.1"><path d="M${x2 + 10} ${yb}L${x2 + 2} ${yb - 46}M${x2 + 16} ${yb}L${x2 + 8} ${yb - 46}"/>${[8, 16, 24, 32, 40].map(d => `<path d="M${x2 + 10 - d * .17} ${yb - d}h6"/>`).join('')}</g>` };

// ---- On the Rocks: the inn on the Uphill Climb, painted at dusk in 3/4 view ----
function vzRocks(st, nextKey) {
  const D = k => st[k] === 'done', cls = k => st[k] === 'done' ? 'vzp' : st[k] === 'next' ? 'vzp vz-next' : 'vzp vz-plan';
  // geometry: front gable face, side wall receding right
  const yb = x => 232 - (x - 255) * 10 / 95, ym = x => 198 - (x - 255) * 8 / 95, yt = x => 164 - (x - 255) * 6 / 95;
  const sideWin = (x, y0, h) => `<path d="M${x} ${y0 - (x - 255) * 8 / 95}l12 -1.3v${h}l-12 1.3z"`;
  const winGlow = (pts, lit) => `${pts}${lit ? ' fill="url(#vzLamp)"' : ' fill="#2b3346"'} stroke="#24180f" stroke-width="1.1"/>`;
  const front = `M160 232H255V164L207.5 118 160 164Z`, side = `M255 232L350 222V158L255 164Z`;
  const roof = `M204 112L302 104L360 154L262 162Z`, gable = `M152 168L207.5 113L262 162`;
  const sce = [];
  sce.push(`<rect width="480" height="320" fill="url(#vzSky)"/>${vzStars(70, 480, 140, 7)}
   <path d="M-10 70C80 40 160 95 250 58S400 30 490 60" fill="none" stroke="url(#vzAur)" stroke-width="20" filter="url(#vzBlur9)" opacity=".8"/>
   <path d="M0 196L40 170 66 182 104 148 132 166 170 138 214 172 250 160 292 128 336 160 372 146 420 170 480 154V220H0Z" fill="#4f6380" opacity=".85" filter="url(#vzInk)"/>
   <path d="M104 148l-8 10 6-2 4 5 4-7 6 4zM292 128l-9 12 7-3 4 6 5-8 7 3zM372 146l-6 8 5-1 3 4 3-5 5 2z" fill="#dfe8f2" opacity=".9"/>
   <path d="M0 214L60 196 120 208 200 190 280 204 360 192 480 206V240H0Z" fill="#6f84a0" opacity=".9" filter="url(#vzInk)"/>
   `);
  // the hill and the cutaway
  sce.push(`<path d="M0 262C40 252 80 240 124 234L380 228C420 232 450 246 480 256V320H0Z" fill="url(#vzSnow)" filter="url(#vzWash)"/>
   <path d="M136 236L372 230L372 304L136 304Z" fill="url(#vzEarth)" stroke="#2a1d12" stroke-width="1.2" filter="url(#vzInk)"/>
   <path d="M136 236L372 230" stroke="#f4f7fb" stroke-width="4"/>
   ${Array.from({ length: 26 }, (_, i) => { const r = vzRnd(i + 40); return `<ellipse cx="${(142 + r() * 222).toFixed(1)}" cy="${(250 + r() * 50).toFixed(1)}" rx="${(2 + r() * 4).toFixed(1)}" ry="${(1.5 + r() * 2).toFixed(1)}" fill="#8a7a66" opacity=".7"/>` }).join('')}
   <path d="M136 304L372 304" stroke="#2a1d12" stroke-width="1.2"/>
   <path d="M20 300c40-8 90-6 116-2M372 300c40-6 70-4 108-10" stroke="#a9bccf" stroke-width="2" fill="none" opacity=".7"/>
   <path d="M60 262c30-6 50-8 72-10M390 236c30 4 50 10 80 18" stroke="#9fb3c7" stroke-width="1.2" fill="none" opacity=".8"/>`);
  // cellar inside the cutaway
  sce.push(`<g class="${cls('cellar')}"><path d="M176 244Q262 236 340 240V296H176Z" fill="#3a2c20" stroke="#2a1d12" stroke-width="1.2"/>
   <path d="M176 296V250Q258 228 340 246V296" fill="none" stroke="url(#vzStone)" stroke-width="7"/>
   <path d="M176 296V250Q258 228 340 246V296" fill="none" stroke="#2a1d12" stroke-width="1"/>
   <ellipse cx="300" cy="270" rx="22" ry="20" fill="url(#vzCopper)" stroke="#2a1d12" stroke-width="1.2"/><ellipse cx="300" cy="252" rx="18" ry="5" fill="#f2c14e" opacity=".85"/><circle cx="300" cy="262" r="26" fill="url(#vzSpill)" opacity=".5"/>
   ${[[214, 284], [236, 284], [225, 266]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="11" fill="#8a6234" stroke="#2a1d12" stroke-width="1"/><path d="M${x - 10} ${y - 4}h20M${x - 10} ${y + 4}h20" stroke="#3a2617" stroke-width="1"/>`).join('')}
   <path d="M190 296V246M198 296V246M190 256h8M190 266h8M190 276h8M190 286h8" stroke="#6b4a2c" stroke-width="1.6"/>
   <text x="258" y="300" ${VZFONT} font-size="8" fill="#e8dcc0" text-anchor="middle" opacity=".85">B4 · the cellar</text></g>`);
  if (st.cellar === 'next') sce.push(`<g><path d="M200 236q30-8 70 0" stroke="#5a4a3c" stroke-width="6" fill="none"/><circle cx="236" cy="230" r="12" fill="url(#vzFire)"/><path d="M231 236l5-9 5 9" fill="#ffb347"/>${vzWorker(212, 236, 1, 'pick')}${vzWorker(262, 234, -1, 'pick')}</g>`);
  // crew housing on the lower slope
  const cot = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-14L12 -24 24 -14V0Z" fill="url(#vzDaub)" stroke="#24180f" stroke-width="1"/><path d="M24 0L40-3V-16L24-14Z" fill="#c9b892" stroke="#24180f" stroke-width="1"/><path d="M-2-13L12-26 26-13M12-26L30-28 42-15 26-13" fill="#eef3f8" stroke="#24180f" stroke-width="1" stroke-linejoin="round"/><rect x="8" y="-10" width="6" height="6" fill="${D('housing') ? 'url(#vzLamp)' : '#2b3346'}" stroke="#24180f" stroke-width=".8"/></g>`;
  sce.push(`<g class="${cls('housing')}">${cot(22, 262, 1)}${cot(78, 250, .9)}</g>${D('housing') ? vzSmoke(38, 232, .8) + vzSmoke(88, 222, .7) : ''}`);
  if (st.housing === 'next') sce.push(`${vzWorker(66, 258, 1, 'log')}${vzWorker(118, 248, -1, 'log')}`);
  // rubble before the site is cleared, foundation sill after
  if (!D('site')) sce.push(`<g filter="url(#vzInk)"><path d="M168 233l14-12 18 6 10 7zM236 232l10-13 16 3 10 10zM296 228l14-15 20 6 6 8z" fill="#4a4038" stroke="#1d1712" stroke-width="1"/><path d="M178 230l46-24M252 230l38-28M196 214l30 18" stroke="#2a1d12" stroke-width="4" stroke-linecap="round"/><path d="M168 233l14-12 10 3M296 228l14-15 8 2" fill="none" stroke="#eef3f8" stroke-width="2"/></g>${st.site === 'next' ? vzWorker(156, 236, 1, 'pick') + vzWorker(214, 236, -1, 'log') : ''}`);
  sce.push(`<g class="${cls('site')}"><path d="M156 233H256L352 223" fill="none" stroke="url(#vzStone)" stroke-width="7"/><path d="M156 236.5H256L352 226.5" fill="none" stroke="#2a1d12" stroke-width="1"/></g>`);
  // dry stores: a granary on staddle stones (left), with grain sacks and hop bales
  sce.push(`<g class="${cls('stores')}"><path d="M86 226h44" stroke="#6e6a62" stroke-width="5"/>${[90, 104, 118, 128].map(x => `<rect x="${x - 2}" y="224" width="4" height="8" fill="#8f8a80" stroke="#24180f" stroke-width=".6"/>`).join('')}<path d="M86 224V200H130V224Z" fill="url(#vzPlank)" stroke="#24180f" stroke-width="1.1"/><path d="M80 202L108 182 136 202Z" fill="#5c4330" stroke="#24180f" stroke-width="1.1"/><path d="M82 200L108 183 134 200" fill="none" stroke="#eef3f8" stroke-width="3"/><path d="M100 224v-16h16v16" fill="#3a2617" stroke="#24180f" stroke-width=".9"/>${[[70, 232], [78, 232], [74, 226]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="4" fill="#c9a86a" stroke="#24180f" stroke-width=".7"/>`).join('')}<rect x="132" y="224" width="9" height="8" fill="#7c8a3a" stroke="#24180f" stroke-width=".7"/></g>`);
  // sled yard and kennels (far right)
  sce.push(`<g class="${cls('sled')}">${[0, 1, 2].map(i => `<g transform="translate(${408 + i * 20} ${240 + i * 3})"><path d="M0 0v-8l7-5 7 5v8z" fill="#8a6234" stroke="#24180f" stroke-width=".8"/><path d="M-1-7.5l8-6 8 6" fill="none" stroke="#eef3f8" stroke-width="2"/><path d="M5 0v-4h4v4" fill="#1d1712"/></g>`).join('')}<path d="M404 252h62" stroke="#6b4a2c" stroke-width="1.4" stroke-dasharray="2 2"/></g>`);
  // loading yard and shipping depot (front of the brewhouse)
  sce.push(`<g class="${cls('yard')}"><path d="M352 236h44v-12h-44z" fill="url(#vzPlank)" stroke="#24180f" stroke-width=".9"/><path d="M348 224l26-6 26 6" fill="#5c4330" stroke="#24180f" stroke-width=".9"/>${[[356, 244], [366, 244], [361, 236]].map(([x, y]) => `<rect x="${x}" y="${y - 8}" width="9" height="8" fill="#a0784a" stroke="#24180f" stroke-width=".7"/><path d="M${x} ${y - 8}l9 8M${x + 9} ${y - 8}l-9 8" stroke="#5c4330" stroke-width=".5"/>`).join('')}${[[382, 244], [392, 244]].map(([x, y]) => `<ellipse cx="${x}" cy="${y - 5}" rx="4.5" ry="5" fill="#8a6234" stroke="#24180f" stroke-width=".7"/>`).join('')}</g>`);
  // the house: walls, frame, roof
  sce.push(`<g class="${cls('walls')}"><path d="${front}" fill="url(#vzDaub)"/><path d="M160 232H255V198H160Z" fill="url(#vzStone)"/><path d="${side}" fill="#cbbb96"/><path d="M255 232L350 222V190L255 198Z" fill="url(#vzStoneS)"/><path d="${side}" fill="url(#vzHatch)" opacity=".5"/><path d="${front}M255 232L350 222V158L255 164" fill="none" stroke="#24180f" stroke-width="1.3"/></g>`);
  const posts = [160, 192, 223.5, 255].map(x => `M${x} 232V${x === 160 || x === 255 ? 164 : 198 - 34}`).join('') + [287, 318.5, 350].map(x => `M${x} ${yb(x)}V${yt(x)}`).join('');
  const beams = `M156 198H259M156 164H259M255 198L350 ${ym(350)}M255 164L350 ${yt(350)}M160 164L207.5 118 255 164M207.5 118V164`;
  const braces = `M160 198L176 164M192 198L176 164M223.5 198L239 164M255 198L239 164M255 198L271 ${yt(271)}M287 ${ym(287)}L303 ${yt(303)}M318.5 ${ym(318.5)}L334 ${yt(334)}M184 164L207.5 140 231 164`;
  sce.push(`<g class="${cls('frame')}" filter="url(#vzInk)"><path d="${posts}${beams}" fill="none" stroke="#4a2f1a" stroke-width="3.4" stroke-linecap="square"/><path d="${braces}" fill="none" stroke="#4a2f1a" stroke-width="2.2"/>${D('roof') ? '' : `<path d="M207.5 118L302 104${[0, 1, 2, 3].map(i => `M${207.5 + i * 31.5} ${118 - i * 4.7}L${262 + i * 32} ${162 - i * 2.7}`).join('')}" fill="none" stroke="#4a2f1a" stroke-width="2"/>`}</g>`);
  if (st.frame === 'next' || st.walls === 'next') sce.push(vzScaffold(150, 262, 232, 150) + vzWorker(170, 198, 1, 'log') + vzWorker(232, 164, -1, 'hammer'));
  // windows and door
  const fw = [[171, 206], [228, 206]], uw = [[174, 172], [226, 172]];
  sce.push(`<g class="${cls('hall')}">${fw.map(([x, y]) => `<rect x="${x}" y="${y}" width="15" height="16" ${D('hall') ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width="1.2"/><path d="M${x + 7.5} ${y}v16M${x} ${y + 8}h15" stroke="#24180f" stroke-width=".9"/>`).join('')}
   ${[268, 300, 330].map(x => `${winGlow(sideWin(x, 207, 15), D('hall'))}`).join('')}
   <path d="M198 232V214a9.5 9.5 0 0119 0V232Z" fill="#3a2617" stroke="#24180f" stroke-width="1.2"/><path d="M207.5 205v27" stroke="#24180f" stroke-width=".8"/><circle cx="213" cy="222" r="1" fill="#d6ad55"/></g>`);
  if (D('hall')) sce.push(`<ellipse cx="185" cy="240" rx="34" ry="7" fill="url(#vzSpill)"/><ellipse cx="236" cy="240" rx="30" ry="6" fill="url(#vzSpill)"/><ellipse cx="300" cy="234" rx="44" ry="6" fill="url(#vzSpill)" opacity=".8"/>`);
  sce.push(`<g class="${cls('rooms')}">${uw.map(([x, y]) => `<rect x="${x}" y="${y}" width="13" height="15" ${D('rooms') ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width="1.1"/><path d="M${x + 6.5} ${y}v15" stroke="#24180f" stroke-width=".8"/><path d="M${x - 2} ${y + 15}h17" stroke="#eef3f8" stroke-width="2"/>`).join('')}
   <circle cx="207.5" cy="141" r="6" ${D('rooms') ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width="1.1"/>
   ${[270, 300, 330].map(x => winGlow(sideWin(x, 173, 13), D('rooms'))).join('')}</g>`);
  // roof with snow and icicles
  const ice = Array.from({ length: 14 }, (_, i) => { const x = 264 + i * 7, y = 162 - i * 0.6, r = vzRnd(i + 3)(); return `<path d="M${x} ${y}l1.6 ${4 + r * 7}l1.6 -${4 + r * 7}z" fill="#eaf2fa"/>` }).join('');
  sce.push(`<g class="${cls('roof')}"><path d="${roof}" fill="url(#vzShingle)" stroke="#24180f" stroke-width="1.2"/>
   <path d="M204 112L302 104L346 141Q330 146 318 140Q300 150 286 143Q270 152 250 145Z" fill="#f1f5fa" stroke="#9fb3c7" stroke-width=".8" filter="url(#vzWash)"/>
   <path d="${gable}" fill="none" stroke="#24180f" stroke-width="3.2" stroke-linejoin="round"/><path d="M150 168L207.5 110.5L264 160" fill="none" stroke="#f4f7fb" stroke-width="3" stroke-linejoin="round"/>${ice}
   <path d="M262 162L360 154" stroke="#24180f" stroke-width="1.4"/></g>`);
  if (st.roof === 'next') sce.push(vzScaffold(262, 352, 224, 158) + vzWorker(286, 140, 1, 'hammer') + vzWorker(320, 136, -1, 'log'));
  // kitchen chimney
  sce.push(`<g class="${cls('kitchen')}"><path d="M316 98H330V146H316Z" fill="url(#vzStone)" stroke="#24180f" stroke-width="1.1"/><path d="M313 98h20v-5h-20z" fill="#6e6a62" stroke="#24180f" stroke-width="1"/><path d="M314 93h18" stroke="#f4f7fb" stroke-width="2.5"/></g>${D('kitchen') ? vzSmoke(323, 90, 1.1) : ''}`);
  // brewhouse lean-to with copper stack
  sce.push(`<g class="${cls('brew')}"><path d="M350 222L398 225V199L350 192Z" fill="url(#vzPlank)" stroke="#24180f" stroke-width="1.1"/><path d="M346 189L402 197L402 202L346 194Z" fill="#5c4330" stroke="#24180f" stroke-width="1"/><path d="M346 189L402 197" stroke="#f4f7fb" stroke-width="3"/>
   <rect x="382" y="168" width="8" height="32" fill="url(#vzCopper)" stroke="#24180f" stroke-width=".9"/><path d="M380 168h12" stroke="#24180f" stroke-width="2"/>
   ${[[410, 226], [420, 226], [415, 217]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="5.5" fill="#8a6234" stroke="#24180f" stroke-width=".8"/>`).join('')}
   <rect x="362" y="208" width="9" height="9" ${D('brew') ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width=".9"/></g>${D('brew') ? vzSmoke(386, 164, .9) : ''}`);
  if (st.brew === 'next') sce.push(vzScaffold(352, 400, 224, 190) + vzWorker(372, 224, 1, 'hammer'));
  // soft opening: the sign of the Hag and the Hound, and the door lanterns
  sce.push(`<g class="${cls('soft')}"><path d="M160 186H134M138 186l8 -8" stroke="#24180f" stroke-width="2"/><path d="M137 186v5M155 186v5" stroke="#24180f" stroke-width="1"/>
   <rect x="133" y="191" width="25" height="20" rx="1.5" fill="#2f3f5e" stroke="#c9a14a" stroke-width="1.4"/>
   <path d="M140 206v-7q0-3 3-3h5q3 0 3 3v7z" fill="#e8c46a"/><path d="M151 200h2a2 2 0 010 4h-2" fill="none" stroke="#e8c46a" stroke-width="1"/><path d="M141 195q3-3 5 0q3-3 5 0" fill="#eef3f8"/>
   <path d="M136 210l2-4 3 1 2-3 2 3 1-2 1 5z" fill="#d9c49a"/></g>${D('soft') ? vzLantern(193, 210) + vzLantern(222, 210) : ''}`);
  // grand opening: banners, a string of lanterns, patrons and a sled arriving
  if (D('grand')) sce.push(`<path d="M207.5 113V94" stroke="#24180f" stroke-width="1.4"/><path d="M207.5 95l22 5-22 6z" fill="#9b2318" stroke="#24180f" stroke-width=".8"/>
   <path d="M166 170v34l5-4 5 4v-34zM244 170v34l5-4 5 4v-34z" fill="#9b2318" stroke="#24180f" stroke-width=".8"/><path d="M168 176h6M246 176h6" stroke="#d6ad55" stroke-width="1.4"/>
   <path d="M134 190Q120 200 112 196" stroke="#24180f" stroke-width=".6" fill="none"/>${[[124, 196], [116, 197]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="url(#vzLamp)"/>`).join('')}
   ${vzPatron(186, 246, '#33261b')}${vzPatron(196, 248, '#4a2f1a')}${vzPatron(232, 247, '#2f3f5e')}${vzPatron(262, 244, '#3a2a1e')}${vzSled(450, 252, -1)}`);
  if (st.grand === 'next' || st.soft === 'next' || st.rooms === 'next' || st.hall === 'next' || st.kitchen === 'next' || st.stores === 'next' || st.sled === 'next' || st.yard === 'next') {
    const at = { grand: [190, 236], soft: [150, 236], rooms: [232, 168], hall: [182, 236], kitchen: [300, 146], stores: [96, 232], sled: [420, 248], yard: [370, 240] }[nextKey] || [182, 236];
    sce.push(vzWorker(at[0], at[1], 1, 'hammer') + vzWorker(at[0] + 18, at[1], -1, 'log'));
  }
  sce.push(`<text x="10" y="18" ${VZFONT} font-size="12" font-style="italic" fill="#dfe8f2" opacity=".9">The Uphill Climb, Caer-Dineval</text>`);
  return `<svg viewBox="0 0 480 320" role="img" aria-label="The Hag and the Hound on the Uphill Climb in Caer-Dineval">${sce.join('')}</svg>`;
}

// ---- Caer-Dineval from above, like a town map in the module ----
function vzWall(st) {
  const D = k => st[k] === 'done', cls = k => st[k] === 'done' ? 'vzp' : st[k] === 'next' ? 'vzp vz-next' : 'vzp vz-plan';
  const cx = 205, cy = 150, rx = 132, ry = 92, P = a => [cx + rx * Math.cos(a), cy - ry * Math.sin(a)];
  const stakes = (a0, a1, n) => Array.from({ length: n }, (_, i) => { const a = a0 + (a1 - a0) * i / (n - 1), [x, y] = P(a); return `<path d="M${x.toFixed(1)} ${(y + 4).toFixed(1)}v-9l1.6-2.4 1.6 2.4v9z" fill="#6b4a2c" stroke="#2a1d12" stroke-width=".6"/>` }).join('');
  const arc = (a0, a1) => { const [x0, y0] = P(a0), [x1, y1] = P(a1); return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${rx} ${ry} 0 0 ${a1 > a0 ? 0 : 1} ${x1.toFixed(1)} ${y1.toFixed(1)}` };
  const house = (x, y, s = 1, lit = 0) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V-6H12V0Z" fill="#c9b892" stroke="#2a1d12" stroke-width=".6"/><path d="M-1.5-5.5L6-11 13.5-5.5Z" fill="#f1f5fa" stroke="#2a1d12" stroke-width=".6"/>${lit ? '<rect x="4" y="-4" width="2.5" height="2.5" fill="#f6c35a"/>' : ''}</g>`;
  const r = vzRnd(19), hs = []; for (let i = 0; i < 30; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * .78, x = cx + rx * d * Math.cos(a), y = cy - ry * d * Math.sin(a); if (Math.hypot(x - 190, y - 120) > 30 && Math.hypot(x - 238, y - 150) > 14) hs.push(house(x, y, .9, r() > .55)); }
  const north = arc(Math.PI, 0), south = arc(0, -Math.PI);
  const tower = ([x, y]) => `<g><path d="M${x - 6} ${y + 2}V${y - 10}H${x + 6}V${y + 2}Z" fill="#8f8a80" stroke="#2a1d12" stroke-width=".8"/><path d="M${x - 8} ${y - 10}L${x} ${y - 20} ${x + 8} ${y - 10}Z" fill="#5c4330" stroke="#2a1d12" stroke-width=".8"/><path d="M${x - 7} ${y - 11}L${x} ${y - 19}" stroke="#f1f5fa" stroke-width="1.6"/>${D('towers') ? `<circle cx="${x}" cy="${y - 4}" r="9" fill="url(#vzFire)" opacity=".8"/>` : ''}</g>`;
  return `<svg viewBox="0 0 480 300" role="img" aria-label="Caer-Dineval and its new town wall, from above">
  <rect width="480" height="300" fill="#e9eff5"/><rect width="480" height="300" fill="#9fb3c7" filter="url(#vzWash)" opacity=".25"/>
  ${Array.from({ length: 40 }, (_, i) => { const q = vzRnd(i + 90); return `<path d="M${(q() * 480).toFixed(0)} ${(q() * 300).toFixed(0)}q6-2 12 0" stroke="#b7c7d7" stroke-width=".8" fill="none"/>` }).join('')}
  <path d="M372 0C352 50 360 92 384 128S372 230 404 300H480V0Z" fill="url(#vzIce)" stroke="#2f4f86" stroke-width="1.4" filter="url(#vzInk)"/>
  <path d="M398 40l20 18 12-6M410 120l26 10 8 18M396 200l30-8 14 20M430 70l10 26" stroke="#e9f1f7" stroke-width="1.1" fill="none"/>
  <text x="446" y="150" ${VZFONT} font-size="13" font-style="italic" fill="#2f4f86" text-anchor="middle" transform="rotate(90 446 150)">Lac Dinneshere</text>
  <path d="M0 236C30 220 50 196 ${cx - rx - 16} ${cy + 4}" fill="none" stroke="#8a6a46" stroke-width="3" stroke-dasharray="1 5" stroke-linecap="round"/>
  <text x="8" y="262" ${VZFONT} font-size="11" font-style="italic" fill="#5a4a3c">the trail to Bryn Shander</text>
  <path d="M352 150q16-6 30 2" stroke="#6b4a2c" stroke-width="3"/><path d="M356 146h22" stroke="#4a331f" stroke-width="1"/>
  ${hs.join('')}
  <g filter="url(#vzInk)"><ellipse cx="190" cy="124" rx="34" ry="20" fill="#d6dfe8" stroke="#8a9aab" stroke-width="1"/>
   <path d="M172 128V106H208V128Z" fill="#8f8a80" stroke="#2a1d12" stroke-width="1"/><path d="M172 106v-4h4v4h4v-4h4v4h4v-4h4v4h4v-4h4v4h4v-4h4v4" fill="none" stroke="#2a1d12" stroke-width="1"/>
   ${[[170, 130], [210, 130], [170, 104], [210, 104]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#a39d92" stroke="#2a1d12" stroke-width=".9"/><path d="M${x - 5} ${y - 1}L${x} ${y - 9} ${x + 5} ${y - 1}" fill="#5c4330" stroke="#2a1d12" stroke-width=".7"/>`).join('')}</g>
  <text x="190" y="96" ${VZFONT} font-size="10" text-anchor="middle" fill="#2a1d12">the Caer</text>
  <g transform="translate(238 150)"><circle r="11" fill="url(#vzSpill)"/><path d="M-6 3V-4H6V3Z" fill="#c9b892" stroke="#2a1d12" stroke-width=".7"/><path d="M-8-3.5L0-10 8-3.5Z" fill="#f1f5fa" stroke="#2a1d12" stroke-width=".7"/><text y="14" ${VZFONT} font-size="8" text-anchor="middle" fill="#9b2318">the Hag &amp; Hound</text></g>
  <g class="${cls('ditch')}"><ellipse cx="${cx}" cy="${cy}" rx="${rx + 13}" ry="${ry + 11}" fill="none" stroke="#7d8fa3" stroke-width="7" opacity=".85" filter="url(#vzInk)"/><ellipse cx="${cx}" cy="${cy}" rx="${rx + 13}" ry="${ry + 11}" fill="none" stroke="#4d5d70" stroke-width="1" stroke-dasharray="2 3"/></g>
  <g class="${cls('north')}"><path d="${north}" fill="none" stroke="#8a6a46" stroke-width="5"/>${stakes(Math.PI, 0, 46)}</g>
  <g class="${cls('south')}"><path d="${south}" fill="none" stroke="#8a6a46" stroke-width="5"/>${stakes(0, -Math.PI, 46)}</g>
  ${st.north === 'next' ? vzWorker(P(2.2)[0], P(2.2)[1] + 4, 1, 'log') + vzWorker(P(1.1)[0], P(1.1)[1] + 4, -1, 'hammer') : ''}${st.south === 'next' ? vzWorker(P(-2.2)[0], P(-2.2)[1] + 16, 1, 'log') + vzWorker(P(-1.1)[0], P(-1.1)[1] + 16, -1, 'hammer') : ''}
  ${st.ditch === 'next' ? vzWorker(cx - rx - 10, cy - 40, 1, 'pick') + vzWorker(cx + 20, cy + ry + 20, -1, 'pick') + `<circle cx="${cx - rx - 20}" cy="${cy - 30}" r="9" fill="url(#vzFire)"/>` : ''}
  <g class="${cls('gate')}" filter="url(#vzInk)"><path d="M${cx - rx - 14} ${cy - 18}h28v36h-28z" fill="#8f8a80" stroke="#2a1d12" stroke-width="1"/>${[-18, 10].map(d => `<path d="M${cx - rx - 16} ${cy + d}h32v8h-32z" fill="#a39d92" stroke="#2a1d12" stroke-width=".8"/>`).join('')}<path d="M${cx - rx - 4} ${cy - 4}h8v8h-8z" fill="#3a2617"/></g>
  ${st.gate === 'next' ? vzWorker(cx - rx - 26, cy + 22, 1, 'hammer') : ''}
  <g class="${cls('towers')}">${[P(1.57), P(.62), P(-.62), P(-1.57)].map(tower).join('')}</g>
  <text x="${cx}" y="292" ${VZFONT} font-size="13" font-style="italic" text-anchor="middle" fill="#2a1d12">Caer-Dineval and its wall</text>
  </svg>`;
}

// ---- On the Water: the old Luskan Arms on its pilings over frozen Maer Dualdon ----
function vzWater(st, nextKey) {
  const D = k => st[k] === 'done', cls = k => st[k] === 'done' ? 'vzp' : st[k] === 'next' ? 'vzp vz-next' : 'vzp vz-plan';
  const win = (x, y, lit) => `<rect x="${x}" y="${y}" width="13" height="15" ${lit ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width="1.1"/><path d="M${x + 6.5} ${y}v15M${x} ${y + 7.5}h13" stroke="#24180f" stroke-width=".8"/><path d="M${x - 2} ${y + 15}h17" stroke="#eef3f8" stroke-width="1.8"/>`;
  const sce = [`<rect width="480" height="300" fill="url(#vzSky)"/>${vzStars(60, 480, 120, 23)}
   <path d="M-10 60C100 30 200 80 300 50S420 26 490 44" fill="none" stroke="url(#vzAur)" stroke-width="18" filter="url(#vzBlur9)" opacity=".7"/>
   <path d="M0 178L50 168 90 174 140 162 200 170 260 158 320 166 380 154 430 164 480 158V196H0Z" fill="#5d7190" opacity=".9" filter="url(#vzInk)"/>
   ${[[60, 172], [120, 168], [330, 162], [400, 158]].map(([x, y]) => `<path d="M${x} ${y}v-8l5-4 5 4v8z" fill="#3c4c66"/><rect x="${x + 3}" y="${y - 6}" width="3" height="3" fill="#f6c35a" opacity=".8"/>`).join('')}
   <text x="470" y="150" ${VZFONT} font-size="9" font-style="italic" fill="#dfe8f2" text-anchor="end" opacity=".8">Targos, across the bay</text>
   <path d="M0 190H480V300H0Z" fill="url(#vzIce)"/><path d="M0 190H480" stroke="#e9f1f7" stroke-width="2"/>
   <path d="M260 230l40 10 30-6 50 12M300 270l60-8 40 10M200 286l50-10" stroke="#e9f1f7" stroke-width="1.2" fill="none"/><path d="M262 231l40 10 30-6 50 12" stroke="#7d93a9" stroke-width=".6" fill="none"/>
   <ellipse cx="420" cy="252" rx="7" ry="2.5" fill="#33465f"/><ellipse cx="380" cy="282" rx="6" ry="2" fill="#33465f"/>
   <path d="M0 206C40 200 90 196 140 200L170 214C150 230 90 236 0 240Z" fill="url(#vzSnow)" filter="url(#vzWash)"/>`];
  // pilings, deck and the house
  sce.push(`<g filter="url(#vzInk)">${[178, 206, 234, 262, 290, 318].map(x => `<path d="M${x} 210V246" stroke="#3a2617" stroke-width="4"/><ellipse cx="${x}" cy="246" rx="5" ry="1.6" fill="#7d93a9"/>`).join('')}
   <path d="M150 210H340V216H150Z" fill="url(#vzPlank)" stroke="#24180f" stroke-width="1"/><path d="M340 213H420V217H340Z" fill="#6d4c31" stroke="#24180f" stroke-width=".8"/>${[360, 390, 418].map(x => `<path d="M${x} 217V246" stroke="#3a2617" stroke-width="3"/>`).join('')}</g>
   <path d="M158 210V150H300V210Z" fill="url(#vzDaub)" stroke="#24180f" stroke-width="1.2"/><path d="M300 210L336 206V148L300 150Z" fill="#c4b28c" stroke="#24180f" stroke-width="1.2"/><path d="M300 210L336 206V148L300 150Z" fill="url(#vzHatch)" opacity=".45"/>
   <path d="M158 210V150H300V210M158 180H336M300 150V210M190 150V210M228 150V210M264 150V210M318 149V208" fill="none" stroke="#4a2f1a" stroke-width="3" filter="url(#vzInk)"/>
   <rect x="168" y="112" width="11" height="40" fill="url(#vzStone)" stroke="#24180f" stroke-width="1"/>`);
  if (!D('rubble')) sce.push(`<g filter="url(#vzInk)"><path d="M150 152L196 112 210 128 222 104 240 126 256 96 272 120 308 150Z" fill="#4e4136" stroke="#1d1712" stroke-width="1.2"/><path d="M222 104l18 22-10 4zM256 96l-6 30 10-4z" fill="#171310"/><path d="M196 112l26 30M250 100l-10 40" stroke="#2a1d12" stroke-width="3"/><path d="M300 150L336 146L330 128L312 136Z" fill="#4e4136" stroke="#1d1712" stroke-width="1"/></g>
   <path d="M200 216l10-8 14 4 8 6zM250 216l12-10 10 6 6 6z" fill="#4a4038" stroke="#1d1712" stroke-width=".8"/>`);
  sce.push(`<g class="${cls('rubble')}"><path d="M148 152L229 96L310 152Z" fill="url(#vzShingle)" stroke="#24180f" stroke-width="1.2"/><path d="M229 96L292 92L344 146L310 152Z" fill="url(#vzShingle)" stroke="#24180f" stroke-width="1.2"/>
   <path d="M150 150L229 95L308 150Q290 142 270 146Q250 136 229 140Q205 134 186 144Q170 140 150 150Z" fill="#f1f5fa" stroke="#9fb3c7" stroke-width=".7"/><path d="M229 95L292 91L336 136Q320 132 306 138Q296 128 282 132Q262 118 250 124Z" fill="#f1f5fa" stroke="#9fb3c7" stroke-width=".7"/>
   <path d="M146 154L229 94L312 154" fill="none" stroke="#24180f" stroke-width="3" stroke-linejoin="round"/>${Array.from({ length: 10 }, (_, i) => { const x = 312 + i * 3.4, y = 152 - i * .6; return `<path d="M${x} ${y}l1.2 ${4 + (i % 3) * 3}l1.2 -${4 + (i % 3) * 3}z" fill="#eaf2fa"/>` }).join('')}</g>`);
  if (st.rubble === 'next') sce.push(vzScaffold(150, 310, 210, 112) + vzWorker(176, 210, 1, 'log') + vzWorker(276, 180, -1, 'hammer'));
  sce.push(`<g class="${cls('hall')}">${[168, 204, 270].map(x => win(x, 186, D('hall'))).join('')}<path d="M236 210V192a9 9 0 0118 0V210Z" fill="#3a2617" stroke="#24180f" stroke-width="1.2"/>${[306, 322].map(x => `<path d="M${x} 190l10-1v14l-10 1z" ${D('hall') ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width="1"/>`).join('')}</g>`);
  if (D('hall')) sce.push(`<ellipse cx="230" cy="222" rx="70" ry="6" fill="url(#vzSpill)"/><ellipse cx="250" cy="258" rx="50" ry="5" fill="url(#vzSpill)" opacity=".45"/>`);
  sce.push(`<g class="${cls('rooms')}">${[168, 204, 236, 270].map(x => win(x, 158, D('rooms'))).join('')}${[196, 250].map(x => `<path d="M${x} 136V124L${x + 9} 116 ${x + 18} 124V136Z" fill="url(#vzDaub)" stroke="#24180f" stroke-width="1"/><rect x="${x + 5}" y="125" width="8" height="9" ${D('rooms') ? 'fill="url(#vzLamp)"' : 'fill="#2b3346"'} stroke="#24180f" stroke-width=".8"/><path d="M${x - 2} 124.5L${x + 9} 115 ${x + 20} 124.5" fill="none" stroke="#f1f5fa" stroke-width="2.4"/>`).join('')}</g>`);
  sce.push(`<g class="${cls('open')}"><path d="M300 176H322M304 176l6-6" stroke="#24180f" stroke-width="2"/><path d="M303 176v4M319 176v4" stroke="#24180f" stroke-width="1"/><rect x="300" y="180" width="0" height="0"/>
   <path d="M342 213V170" stroke="#3a2617" stroke-width="3"/><path d="M342 172H390" stroke="#3a2617" stroke-width="2.4"/><rect x="342" y="178" width="50" height="18" rx="1.5" fill="#2f3f5e" stroke="#c9a14a" stroke-width="1.3"/>
   <text x="367" y="190" ${VZFONT} font-size="7" text-anchor="middle" fill="#e8c46a">On the Water</text>
   <path d="M232 262q28 6 58 0l-8 8h-42z" fill="#6d4c31" stroke="#24180f" stroke-width="1"/><path d="M258 262V236l14 20z" fill="#e9e1cc" stroke="#24180f" stroke-width=".8"/></g>`);
  if (D('open')) sce.push(vzLantern(418, 206) + vzLantern(232, 196) + vzSmoke(173, 108, .9) + vzPatron(366, 213, '#2f3f5e') + vzPatron(398, 213, '#3a2a1e') + `<g transform="translate(430 270)"><path d="M-8 0h16v-10h-16z" fill="#6d4c31" stroke="#24180f" stroke-width=".7"/><path d="M-10-10L0-17 10-10z" fill="#f1f5fa" stroke="#24180f" stroke-width=".7"/></g>`);
  if (st.hall === 'next' || st.rooms === 'next' || st.open === 'next') { const at = { hall: [220, 210], rooms: [214, 180], open: [350, 213] }[nextKey]; sce.push(vzWorker(at[0], at[1], 1, 'hammer') + vzWorker(at[0] + 20, at[1], -1, 'log')); }
  sce.push(`<text x="10" y="18" ${VZFONT} font-size="12" font-style="italic" fill="#dfe8f2" opacity=".9">The old Luskan Arms, Targos</text><text x="470" y="292" ${VZFONT} font-size="11" font-style="italic" fill="#2f4f86" text-anchor="end">Maer Dualdon</text>`);
  return `<svg viewBox="0 0 480 300" role="img" aria-label="The Hag and the Hound on the shore of Maer Dualdon in Targos">${sce.join('')}</svg>`;
}

// ---- the trade route: a scrap of the Dale's map with sleds on the running legs ----
const VZN = { targos: [112, 132], 'bryn-shander': [214, 178], 'caer-dineval': [318, 84], easthaven: [330, 214] };
const VZTRAIL = {"easthaven|caer-dineval": "M648 442 L630 456 L620 461 L610 464 L600 465 L590 462 L581 458 L572 454 L562 453 L551 455 L541 456 L532 453 L522 449 L512 446 L502 445 L491 444 L481 441 L473 436 L465 422 L475 417 L483 410 L490 400 L497 393 L500 384 L503 373 L508 365 L510 355 L512 345 L517 336 L523 327 L529 319 L534 310 L539 301 L547 295 L556 290 L565 285 L572 277 L576 268 L584 262 L594 260 L604 259 L615 258 L625 256 L635 254 L662 248", "easthaven|bryn-shander": "M648 442 L630 456 L620 461 L610 464 L600 465 L590 462 L581 458 L572 454 L562 453 L551 455 L541 456 L532 453 L522 449 L512 446 L502 445 L491 444 L481 441 L473 436 L464 430 L454 426 L445 422 L435 419 L425 418 L415 415 L404 414 L394 413 L384 412 L374 410 L363 409 L353 407 L343 404 L334 400 L324 397 L314 394 L304 392 L294 390 L283 389 L273 390 L263 392 L253 395 L243 399 L233 400 L226 393 L218 387 L209 391 L200 397 L192 392 L187 383 L177 380 L167 380 L145 376", "bryn-shander|targos": "M145 376 L126 364 L116 361 L106 360 L96 359 L86 356 L80 348 L72 341 L62 336 L61 327 L60 316 L57 309 L35 297", "bryn-shander|caer-dineval": "M145 376 L167 380 L177 380 L187 383 L192 392 L200 397 L209 391 L218 387 L226 393 L233 400 L243 399 L253 395 L263 392 L273 390 L283 389 L294 390 L304 392 L314 394 L324 397 L334 400 L343 404 L353 407 L363 409 L374 410 L384 412 L394 413 L404 414 L415 415 L425 418 L435 419 L445 422 L454 426 L465 422 L475 417 L483 410 L490 400 L497 393 L500 384 L503 373 L508 365 L510 355 L512 345 L517 336 L523 327 L529 319 L534 310 L539 301 L547 295 L556 290 L565 285 L572 277 L576 268 L584 262 L594 260 L604 259 L615 258 L625 256 L635 254 L662 248"};
const VZKEY = `<div class="vz-key"><span><i class="k-run"></i>Running</span><span><i class="k-plan"></i>Planned</span><span><i class="k-dis"></i>Disrupted</span></div>`;
const VZTOWN = { targos: [35, 297], 'bryn-shander': [145, 376], easthaven: [648, 442], 'caer-dineval': [662, 248] };
const VZSUB = { targos: ['On the Water', 84, 258], 'bryn-shander': ['Cold Nose Kennels', 160, 420], 'caer-dineval': ['On the Rocks', 650, 202] };
function vzTrail(a, b) { if (VZTRAIL[a + '|' + b]) return VZTRAIL[a + '|' + b];
  const r = VZTRAIL[b + '|' + a]; if (r) return 'M' + r.slice(1).split(' L').reverse().join(' L');
  const A = VZTOWN[a], B = VZTOWN[b]; return A && B ? `M${A[0]} ${A[1]} L${B[0]} ${B[1]}` : '' }
function vzLoop(d) { const pts = d.slice(1).split(' L'); return 'M' + pts.concat(pts.slice(0, -1).reverse()).join(' L') }
function vzRoutes(rs) {
  const rank = { proposed: 0, hidden: 0, disrupted: 1, active: 2 };
  const legs = rs.map((r, i) => [r, i, vzTrail(r.a, r.b)]).filter(x => x[2]).sort((x, y) => (rank[x[0].status] || 0) - (rank[y[0].status] || 0)).map(([r, i, d]) => {
    const halo = `<path d="${d}" fill="none" stroke="#fbf7ec" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`;
    if (r.status === 'active') return `${halo}<path id="vzLeg${i}" d="${d}" fill="none" stroke="#c58a1f" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/><path d="${d}" fill="none" stroke="#3a2617" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      <path id="vzLoop${i}" d="${vzLoop(d)}" fill="none" stroke="none"/><g><animateMotion dur="14s" repeatCount="indefinite" rotate="auto" calcMode="paced"><mpath href="#vzLoop${i}"/></animateMotion><rect x="-11" y="-5" width="22" height="10" rx="3" fill="#7a4b22" stroke="#3a2617" stroke-width="1.5"/><circle cx="16" cy="0" r="3.5" fill="#3a2617"/><circle cx="23" cy="0" r="3.5" fill="#3a2617"/></g>`;
    if (r.status === 'disrupted') return `${halo}<path d="${d}" fill="none" stroke="#9b2318" stroke-width="5" stroke-dasharray="20 9" stroke-linecap="butt"/>`;
    return `${halo}<path d="${d}" fill="none" stroke="#3a2617" stroke-width="3.5" stroke-dasharray="13 9" stroke-linecap="round" stroke-linejoin="round"/>`; }).join('');
  const lbl = 'font-family:"IM Fell English",Georgia,serif;paint-order:stroke;stroke:#fbf7ec;stroke-width:5px;stroke-linejoin:round';
  const towns = Object.entries(VZTOWN).map(([id, [x, y]]) => `<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#c58a1f" stroke-width="4"/><circle cx="${x}" cy="${y}" r="26" fill="none" stroke="#3a2617" stroke-width="1.5" opacity=".7"/>`).join('');
  const subs = Object.entries(VZSUB).map(([id, [t, x, y]]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="30" font-style="italic" fill="#9b2318" style='${lbl}'>${esc(t)}</text>`).join('');
    return `<svg viewBox="0 168 760 345" role="img" aria-label="The party's trade route across Ten-Towns">
  <image href="ventures/route-map.webp" width="1200" height="643"/>
  ${legs}${towns}${subs}
  </svg>`;
}



// ---- painted art: the blueprint stages and the finished painting replace the drawing when the files exist ----
const VZFB = {}; let vzSeq = 0;
function vzImg(kind, n, fallback) { const id = 'vzi' + (++vzSeq); VZFB[id] = fallback;
  return `<div class="vz vz-art" id="${id}"><img src="ventures/${kind}-${n}.webp" alt="The Hag &amp; The Hound, ${n === 'final' ? 'finished' : 'blueprint stage ' + n}"></div>` }
function vzBind(root) { root.querySelectorAll('.vz-art').forEach(d => { const im = d.querySelector('img'); if (!im) return;
  im.onerror = () => { d.innerHTML = VZFB[d.id] || ''; d.classList.remove('vz-art') }; im.onclick = () => openViewer(im.src, 'The Hag & The Hound') }) }
function vzRocksStage(st) {
  const IMG = { site: 1, housing: 1, cellar: 2, frame: 3, walls: 4, roof: 4, brew: 5, stores: 5, sled: 6, yard: 6, kitchen: 7, hall: 7, rooms: 7, soft: 8, grand: 'final' };
  for (const [k] of VZ.rocks) if (st[k] !== 'done') return IMG[k] || 'final';
  return 'final' }

function vzWaterStage(st) {
  const IMG = { rubble: 2, hall: 3, rooms: 4, open: 'final' };
  for (const [k] of VZ.water) if (st[k] !== 'done') return IMG[k] || 'final';
  return 'final' }

function vzBetweenStage(st) {
  const IMG = { lease: 1, tight: 2, taproom: 3, soft: 4, upper: 5, open: 'final' };
  for (const [k] of VZ.between) if (st[k] !== 'done') return IMG[k] || 'final';
  return 'final' }

function vzWallStage(st) {
  const IMG = { survey: 1, ditch: 2, north: 3, gate: 4, towers: 'final' };
  for (const [k] of VZ.wall) if (st[k] !== 'done') return IMG[k] || 'final';
  return 'final' }

const WALLRE = /^Town wall:\s*/i;
function openVentures(i = 0) {
  const cap = (n, done) => `<div class="vz-cap">${n ? `Under way: ${esc(n)}` : esc(done)}</div>`;
  const tabs = [
    ['On the Rocks', 'caer-dineval', () => { const a = vzState('caer-dineval', VZ.rocks);
      return `${vzImg('rocks', vzRocksStage(a.st), vzRocks(a.st, a.nextKey))}${cap(a.next, 'Open for business')}${S.hag['caer-dineval'] ? hagHTML('caer-dineval', m => !WALLRE.test(m[0])) : ''}` }],
    ['On the Water', 'targos', () => { const a = vzState('targos', VZ.water);
      return `${vzImg('water', vzWaterStage(a.st), vzWater(a.st, a.nextKey))}${cap(a.next, 'Open for business')}${S.hag.targos ? hagHTML('targos') : ''}` }],
    ['Between the Rocks', 'dougans-hole', () => { const a = vzState('dougans-hole', VZ.between);
      return `${vzImg('between', vzBetweenStage(a.st), '')}${cap(a.next, 'Open for business')}${S.hag['dougans-hole'] ? hagHTML('dougans-hole') : ''}` }],
    ['Town wall', 'caer-dineval', () => { const w = vzState('caer-dineval', VZ.wall);
      return `${vzImg('wall', vzWallStage(w.st), vzWall(w.st))}${cap(w.next, 'The town wall is complete')}${S.hag['caer-dineval'] ? hagHTML('caer-dineval', m => WALLRE.test(m[0]), WALLRE) : ''}` }, 'Town wall: '],
    ['Trade route', null, () => { const rs = S.routes.filter(r => DM || r.status !== 'hidden');
      return `<div class="vz vz-routes">${vzRoutes(rs)}</div>${VZKEY}${rs.map(r => `<div class="entry"><h4>${esc(r.name)}</h4><span class="chip">${esc({ active: 'Running', proposed: 'Planned', disrupted: 'Disrupted', hidden: 'Hidden' }[r.status] || r.status)}</span>${r.text ? `<p style="margin-top:6px">${esc(r.text)}</p>` : ''}</div>`).join('')}` }]];
  openText('The Hag & The Hound', '', `${VZDEFS}<div class="tabs vtabs">${tabs.map((t, j) => `<button data-v="${j}">${t[0]}</button>`).join('')}</div><div id="vb"></div>`);
  const vb = drawer.querySelector('#vb'), show = j => { const [, id, html] = tabs[j]; vb.innerHTML = html(); vzBind(vb); drawer.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('on', +b.dataset.v === j));
    if (DM && id && S.hag[id]) { vb.querySelectorAll('[data-ms]').forEach(c => c.onchange = () => { S.hag[id].ms[+c.dataset.ms][1] = c.checked ? 1 : 0; changed(); show(j) });
      const add = vb.querySelector('#msAdd'); if (add) add.onclick = () => { const v = vb.querySelector('#msNew').value.trim(); if (v) { S.hag[id].ms.push([(tabs[j][3] || '') + v, 0]); changed(); show(j) } } } };
  drawer.querySelectorAll('[data-v]').forEach(b => b.onclick = () => show(+b.dataset.v)); show(i);
}
$('#bVen').onclick = () => openVentures(0);

function stonesHTML() { return `<span class="chip" style="color:#8c1d12;border-color:#8c1d12">${esc(S.stones.status)}</span><p style="margin-top:8px">${esc(S.stones.text)}</p>` +
  (DM ? `<div class="dmnote"><div class="f"><label>Status</label><select id="stS">${['Dormant', 'Awakened — Thruun loose', 'Thruun slain', 'Thruun vanished in Stygian ice', 'Thruun bound again', 'Claimed by Auril', 'Claimed for Levistus', 'Destroyed'].map(s => `<option ${s === S.stones.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div class="f"><label>What players read</label><textarea id="stT" style="min-height:80px">${esc(S.stones.text)}</textarea></div><div class="btns"><button id="stSave">Save</button></div></div>` : '') }
function bindStones(after) { if (!DM) return; $('#stSave').onclick = () => { S.stones.status = $('#stS').value; S.stones.text = $('#stT').value; changed(); after() } }
function openStones() { openText('Twenty Stones of Thruun', '', stonesHTML()); bindStones(openStones) }
function openEvents() {
  const all = quests(), open = all.filter(q => q.open), active = open.filter(q => q.tags.some(t => t.includes('Active'))), venture = open.filter(q => !active.includes(q) && q.tags.includes('Venture')), rest = open.filter(q => !active.includes(q) && !venture.includes(q));
  const row = q => `<button class="qrow" data-q="${q.i}" style="display:block;width:100%;text-align:left;margin:6px 0;min-height:44px"><span class="fell" style="font-size:16px">${esc(short(q.title))}</span><br><span class="muted">${q.at && LOC[q.at] ? esc(LOC[q.at].name) : 'Across the Dale'}</span></button>`;
  const closed = all.filter(q => !q.open);
  openText('Events and quests', '', `<div class="entry"><h4>Twenty Stones of Thruun</h4>${stonesHTML()}</div>
   <div class="entry"><h4>Active quests (${active.length})</h4>${active.map(row).join('')}</div>
   <div class="entry"><h4>Leads and mysteries (${rest.length})</h4>${rest.map(row).join('')}</div>
   <div class="entry"><h4>Ventures (${venture.length})</h4>${venture.map(row).join('')}</div>
   ${DM ? `<div class="entry"><h4>Closed (${closed.length})</h4>${closed.map(row).join('')}</div>
   <div class="entry dmnote"><h4>Trade routes</h4>${S.routes.map((r, i) => `<div class="r2" style="margin:6px 0"><span>${esc(r.name)}</span><select data-rt="${i}">${['active', 'proposed', 'disrupted', 'hidden', 'remove'].map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('')}
    <div class="r2"><select id="rtA">${locOpts()}</select><select id="rtB">${locOpts()}</select></div><div class="f"><input id="rtN" placeholder="Route name"></div><div class="f"><input id="rtT" placeholder="What players read"></div><div class="btns"><button id="rtAdd">Add route</button></div></div>` : ''}`);
  bindStones(openEvents);
  drawer.querySelectorAll('.qrow').forEach(b => b.onclick = () => openQuest(+b.dataset.q));
  if (DM) { drawer.querySelectorAll('[data-rt]').forEach(s => s.onchange = () => { const i = +s.dataset.rt; if (s.value === 'remove') S.routes.splice(i, 1); else S.routes[i].status = s.value; changed(); openEvents() });
    $('#rtAdd').onclick = () => { const a = $('#rtA').value, b = $('#rtB').value; if (a && b && a !== b) { S.routes.push({ a, b, name: $('#rtN').value || `${LOC[a].name} ⇄ ${LOC[b].name}`, text: $('#rtT').value, status: 'active' }); changed(); openEvents() } } }
}
const locOpts = sel => '<option value="">—</option>' + Object.values(LOC).sort((a, b) => a.name.localeCompare(b.name)).map(l => `<option value="${esc(l.id)}" ${l.id === sel ? 'selected' : ''}>${esc(l.name)}</option>`).join('');
function openQuest(i) {
  const q = quests().find(x => x.i === i);
  if (q.at && LOC[q.at]) { const [x, y] = LOC[q.at].px; map.flyTo(ll(x, y), 0, { duration: .6 }) }
  openText(short(q.title), '', qHTML(q).replace(/^<div class="entry"><h4>.*?<\/h4>/, '<div class="entry">') +
    (DM ? `<div class="dmnote"><div class="r2"><label class="chk"><input type="checkbox" id="qOpen" ${q.open ? 'checked' : ''}> Open</label><select id="qAt">${locOpts(q.at)}</select></div><div class="btns"><button id="qSave">Save</button></div></div>` : '') +
    '<button class="back" style="margin-top:8px">← All events and quests</button>');
  drawer.querySelector('.back').onclick = openEvents;
  if (DM) $('#qSave').onclick = () => { S.quests[i] = { open: $('#qOpen').checked, at: $('#qAt').value || null }; changed(); openQuest(i) };
}
$('#bEv').onclick = openEvents;
const RMAPS = [['region-ten-towns.webp', 'The Ten Towns of Icewind Dale'], ['region-dwarven-map.webp', 'Dwarven Map of Ten Towns'], ['region-battlehammer-tunnels.webp', 'Battlehammer Tunnels']];
function openMaps() { const d = openText('Region maps', '', RMAPS.map(([s, n], i) => `<div class="entry"><h4>${esc(n)}</h4><img data-i="${i}" src="${s}" alt="${esc(n)}" style="width:100%;border-radius:8px;cursor:zoom-in"></div>`).join('') + '<p class="muted">From #maps-and-settings. Tap a map to open it full size; tap it again to zoom.</p>');
  d.querySelectorAll('img[data-i]').forEach(im => im.onclick = () => { const [s, n] = RMAPS[+im.dataset.i]; openViewer(s, n) }) }
$('#bMaps').onclick = openMaps;
$('#bParty').onclick = () => { const p = partyPx(); flyOver(p[0], p[1], openParty, true) };
$('#bNight').onclick = () => { forceLight = forceLight === null ? 'twilight' : forceLight === 'twilight' ? 'night' : null; drawTime(); drawWx(); toast(forceLight ? `Previewing ${forceLight}` : 'Back to the real time of day', 2000) };

// ---------------- terrain paint (DM) ----------------
const TCOL = { r: '#6f8f3a', w: '#d2a53a', m: '#a8432c', x: '#4f8cff', v: '#20262c' }, TCYCLE = ['r', 'w', 'm', 'x', 'v'];
const canvasR = L.canvas({ padding: .3 });
function drawPaint() { hexLayer.clearLayers(); const T = S.terrain || {};
  for (const [k, h] of HX) { if (h.t0 === 'v' && !T[k]) continue; L.polygon([0, 60, 120, 180, 240, 300].map(d => ll(h.x + R * Math.cos(d * Math.PI / 180), h.y + R * Math.sin(d * Math.PI / 180))), { renderer: canvasR, color: T[k] ? '#ffffff' : '#3d160c', weight: T[k] ? 2 : .6, fillColor: TCOL[h.t], fillOpacity: h.t === 'v' ? .55 : .32, interactive: false }).addTo(hexLayer) } }
function paintAt(x, y) { let best = null, bd = 1e18; for (const h of HX.values()) { const d = (h.x - x) ** 2 + (h.y - y) ** 2; if (d < bd) { bd = d; best = h } } if (!best || bd > R * R) return;
  const k = best.q + ',' + best.r, nt = TCYCLE[(TCYCLE.indexOf(best.t) + 1) % TCYCLE.length]; S.terrain = S.terrain || {};
  if (nt === best.t0) delete S.terrain[k]; else S.terrain[k] = nt; changed(); toast(`Hex set to ${({ r: 'road', w: 'tundra', m: 'mountain', x: 'water (impassable)', v: 'off-map' })[nt]}`, 1500) }

// ---------------- toast ----------------
let toastT; function toast(html, ms = 2500) { let t = $('#toastEl'); if (!t) { t = document.createElement('div'); t.id = 'toastEl'; t.className = 'toast card'; document.body.appendChild(t) } t.innerHTML = html; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(hideToast, ms) }
function hideToast() { const t = $('#toastEl'); if (t) t.style.display = 'none' }

// ---------------- DM tools ----------------
function handlePick(x, y) {
  const pm = pickMode; pickMode = null; hideToast();
  if (pm.type === 'move') { const l = LOC[pm.id]; if (l.custom) S.pins.find(p => p.id === pm.id).px = [x, y]; else S.loc[pm.id] = { ...(S.loc[pm.id] || {}), px: [x, y] }; changed(); openLoc(pm.id) }
  else if (pm.type === 'party') { S.party = [x, y]; changed(); toast('Party moved') }
  else if (pm.type === 'add') { openText('New pin', '', `<div class="f"><label>Name</label><input id="pN"></div><div class="f"><label>Shows as</label><select id="pS"><option value="heard">Heard of (red ?)</option><option value="visited">Visited</option><option value="hidden">Hidden (DM only)</option></select></div><div class="f"><label>What the party has heard or found</label><textarea id="pH" style="min-height:80px"></textarea></div><div class="f"><label>DM notes</label><textarea id="pD" style="min-height:70px"></textarea></div><div class="btns"><button id="pSave">Add pin</button></div>`);
    $('#pSave').onclick = () => { const name = $('#pN').value.trim(); if (!name) return; const id = 'pin-' + Date.now().toString(36); S.pins.push({ id, name, px: [x, y], state: $('#pS').value, heard: $('#pH').value, summary: $('#pH').value, notes: $('#pD').value }); changed(); openLoc(id) } }
}
function openTime() {
  const c = S.clock;
  openText('Time', '', `<p class="fell" style="font-size:22px;margin:0">${esc(dateOf(c.day).label)}, ${fmtClock(c.minute)} · Day ${c.day}</p>
   <div class="btns">${[[10, '+10 min'], [60, '+1 hour'], [360, '+6 hours'], [1440, '+1 day']].map(([m, t]) => `<button data-adv="${m}">${t}</button>`).join('')}<button id="lr">Long rest (+8 h)</button></div>
   <div class="r2"><div class="f"><label>Day</label><input id="tDay" type="number" min="1" value="${c.day}"></div><div class="f"><label>Time</label><input id="tTime" type="time" value="${String(Math.floor(c.minute / 60)).padStart(2, '0')}:${String(c.minute % 60).padStart(2, '0')}"></div></div>
   <div class="btns"><button id="tSet">Set day and time (weather does not advance)</button></div>
   <p class="muted">Twilight runs 10 AM–2 PM. Full moon anchor: Day <input id="tMoon" type="number" style="width:80px" value="${S.moonFull}"></p>
   <label class="chk"><input type="checkbox" id="tAur" ${S.aurora ? 'checked' : ''}> Auril's aurora in the sky tonight (10 PM–2 AM)</label>`);
  drawer.querySelectorAll('[data-adv]').forEach(b => b.onclick = () => { advance(+b.dataset.adv); changed(); openTime() });
  $('#lr').onclick = () => { advance(480); changed(); openText('Long rest done', 'Your weather rules roll a fresh d12 after every long rest.', `<div class="btns"><button id="lrRoll">Roll new weather (d12)</button><button id="lrKeep">Keep the current chain</button></div>`);
    $('#lrRoll').onclick = () => { newChain(); changed(); openWeather() }; $('#lrKeep').onclick = openTime };
  $('#tSet').onclick = () => { const [h, m] = $('#tTime').value.split(':').map(Number); S.clock = { day: Math.max(1, +$('#tDay').value || 1), minute: h * 60 + m }; changed(); openTime() };
  $('#tMoon').onchange = e => { S.moonFull = +e.target.value; changed() };
  $('#tAur').onchange = e => { S.aurora = e.target.checked; changed() };
}
const wxOpts = sel => WX.slice(1).map((w, i) => `<option value="${i + 1}" ${i + 1 === sel ? 'selected' : ''}>${i + 1}. ${esc(w.n)}</option>`).join('');
function openWeather() {
  const w = S.weather; let t = S.clock.minute + w.left;
  openText('Weather', '', `<div class="f"><label>Now</label><div class="r2"><select id="wNow">${wxOpts(w.id)}</select><input id="wLeft" type="number" min="1" step="1" value="${Math.round(w.left / 60)}" aria-label="Hours left"></div><div class="muted">hours left</div></div>
   <h4 class="fell" style="font-size:18px;margin:14px 0 4px">Forecast</h4>${w.fc.map((f, i) => { const s = t; t += f.min; return `<div class="r2" style="margin:4px 0;align-items:center"><select data-fi="${i}">${wxOpts(f.id)}</select><div style="display:flex;gap:6px;align-items:center"><input data-fh="${i}" type="number" min="1" value="${f.min / 60}" style="width:70px"><span class="muted">h · from ${fmtClock(s)}</span></div></div>` }).join('')}
   <div class="btns"><button id="wApply">Save changes</button><button id="wReroll">Re-roll the forecast</button><button id="wD12">New chain (d12)</button></div>
   <label class="chk"><input type="checkbox" id="wShow" ${w.showFc ? 'checked' : ''}> Players can see the next 24 hours (Druidcraft)</label>
   <p class="muted">Re-rolling replaces the forecast, following your PDF's chain table from the current event. Use Save changes to keep hand edits.</p>`);
  $('#wApply').onclick = () => { const w = S.weather; w.id = +$('#wNow').value; w.left = Math.max(1, +$('#wLeft').value) * 60;
    drawer.querySelectorAll('[data-fi]').forEach(s => { const i = +s.dataset.fi; w.fc[i].id = +s.value; w.fc[i].min = Math.max(1, +drawer.querySelector(`[data-fh="${i}"]`).value) * 60; w.fc[i].next = CHAIN[w.fc[i].id][0] });
    w.next = w.fc.length ? w.fc[0].id : w.next; for (let i = 0; i < w.fc.length - 1; i++) w.fc[i].next = w.fc[i + 1].id; changed(); openWeather() };
  $('#wReroll').onclick = () => { const w = S.weather, r = rollEvent(w.id); w.next = r.next; w.fc = []; ensureFc(); changed(); openWeather() };
  $('#wD12').onclick = () => { newChain(); changed(); openWeather() };
  $('#wShow').onchange = e => { const w = S.weather; w.showFc = e.target.checked; changed() };
}
function parseRecap(txt) {
  const m = txt.match(/Session\s+(\d+)\s*:\s*([^\n]*)/i); const session = m ? +m[1] : (Math.max(31, ...S.log.map(s => s.session)) + 1);
  const title = m ? m[2].replace(/[\u{1F300}-\u{1FAFF}☀-➿]/gu, '').trim() : 'Untitled';
  const tags = { '@justin_07420': 'Echo', '@.deepwinter': 'Kaldur', '@k.hightower': 'Abby', '@ashlee17': 'Astrid', '@kaiser777593': 'Grom', '@duck6557': 'Raa', '@ablackguy_': 'Trigg' };
  let body = m ? txt.slice(txt.indexOf(m[0]) + m[0].length) : txt; for (const [k, v] of Object.entries(tags)) body = body.split(k).join(v);
  return { session, title, md: body.trim() };
}
function openLog() {
  openText('Log a session', '', `<p class="muted">Paste the Discord recap (and Key Discoveries). It is added to the "Our story" tab of every place you tick.</p><div class="f"><textarea id="lgT" placeholder="Session 32: …"></textarea></div><div class="btns"><button id="lgP">Next: choose places</button></div>
   ${S.log.length ? `<h4 class="fell" style="font-size:18px">Logged here (${S.log.length})</h4>` + S.log.map((s, i) => `<div class="r2" style="margin:4px 0"><span>S${s.session}: ${esc(s.title)}</span><button data-dl="${i}">Remove</button></div>`).join('') : ''}`);
  drawer.querySelectorAll('[data-dl]').forEach(b => b.onclick = () => { S.log.splice(+b.dataset.dl, 1); changed(); openLog() });
  $('#lgP').onclick = () => { const r = parseRecap($('#lgT').value); if (!r.md) return; const low = r.md.toLowerCase();
    const sugg = Object.values(LOC).filter(l => low.includes(l.name.toLowerCase().replace(/['’]/g, '')) || low.includes(l.name.toLowerCase()) || (l.places || []).some(p => low.includes(p.name.toLowerCase())) || (l.npcs || []).some(n => low.includes(n.header.split(' (')[0].toLowerCase().replace(/^— /, ''))));
    openText(`Session ${r.session}: ${r.title}`, '', `<div class="f"><label>Session number</label><input id="lgN" type="number" value="${r.session}"></div><div class="f"><label>Title</label><input id="lgTi" value="${esc(r.title)}"></div>
     <h4 class="fell" style="font-size:18px">Places in this session</h4>${Object.values(LOC).filter(l => l.state !== 'locked').sort((a, b) => a.name.localeCompare(b.name)).map(l => `<label class="chk"><input type="checkbox" data-lc="${esc(l.id)}" ${sugg.includes(l) ? 'checked' : ''}> ${esc(l.name)}</label>`).join('')}
     <div class="btns"><button id="lgS">Save to the map</button></div>`);
    $('#lgS').onclick = () => { S.log.push({ session: +$('#lgN').value, title: $('#lgTi').value, md: r.md, locs: [...drawer.querySelectorAll('[data-lc]:checked')].map(c => c.dataset.lc) }); changed(); toast('Session logged'); openLog() } };
}
function openSettings() {
  const t = S.travel;
  openText('Settings', '', `<div class="entry"><h4>Sync</h4><p class="muted">${!fbInit() ? 'Firebase is not set up yet, so changes stay in this browser.' : fbuser ? `Signed in as ${esc(fbuser.email || '')}. Your changes go to players as you make them.` : 'Sign in with your Google account to save to the live map.'}</p><div class="btns">${fbuser ? '<button id="fbOut">Sign out</button>' : '<button id="fbIn">Sign in with Google</button>'}</div></div>
   <div class="entry"><h4>Travel</h4>
    <div class="r2"><div class="f"><label>Travel hours per day</label><input id="sHpd" type="number" min="1" max="16" value="${t.hpd}"></div><div class="f"><label>Navigator's Survival bonus</label><input id="sNav" type="number" value="${t.nav}"></div></div>
    <label class="chk"><input type="checkbox" id="sGog" ${t.goggles ? 'checked' : ''}> Navigator has goggles</label>
    <label class="chk"><input type="checkbox" id="sPace" ${t.usePace ? 'checked' : ''}> Weather slows travel (pace multipliers)</label>
    <label class="chk"><input type="checkbox" id="sDog" ${t.dogRests ? 'checked' : ''}> Sled dogs rest 1 h after every hour</label>
    <div class="f"><label>Road speed calibration (1 = module rate)</label><input id="sCal" type="number" step=".05" value="${t.roadCal}"></div>
    <div class="f"><label>Pace multiplier by weather</label><div class="r2">${WX.slice(1).map((w, i) => `<label class="muted" style="display:flex;gap:6px;align-items:center">${esc(w.n)} <input data-pm="${i + 1}" type="number" step=".05" value="${t.pace[i + 1]}" style="width:70px"></label>`).join('')}</div></div>
    <div class="btns"><button id="sTravel">Save travel settings</button></div></div>
   <div class="entry"><h4>Table screen</h4><p class="muted">For a TV or shared screen: icewind-dale-map.netlify.app/?tv=1 shows the map, clock and weather with no buttons.</p></div>
   <div class="entry"><h4>Terrain</h4><p class="muted">${Object.keys(S.terrain || {}).length} hexes repainted.</p><div class="btns"><button id="sTerr">Undo all terrain repaints</button></div></div>
   <div class="entry"><h4>Party</h4><div class="btns"><button id="sParty">Move the party marker</button></div></div>
   <div class="entry"><h4>Reputation</h4><p class="muted">Paste the reputation data Claude sends to load or replace the Ten-Towns scores. They stay in your DM copy and never reach players. ${Object.keys(S.rep || {}).length} towns scored now.</p><div class="f"><textarea id="sRep" style="min-height:70px" placeholder="Paste here"></textarea></div><p id="sRepE" style="color:#8c1d12;display:none;font-size:15px"></p><div class="btns"><button id="sRepL">Load reputation data</button></div></div>
   <div class="entry"><h4>Backup</h4><p class="muted">Copy this before big changes. Send it to Claude to bake new sessions into the site.</p><div class="btns"><button id="sCopy">Copy state</button></div><p class="muted">Saved data: ${(JSON.stringify(S).length / 1024).toFixed(1)} KB.</p></div>
   <div class="entry"><h4>Reset</h4><div class="btns"><button id="sReset">Reset everything to the starting state</button></div></div>`);
  const fi = $('#fbIn'), fo = $('#fbOut'); if (fi) fi.onclick = () => { fbSignIn(); close() }; if (fo) fo.onclick = () => { fbSignOut(); openSettings() };
  $('#sTravel').onclick = () => { const t = S.travel; t.hpd = Math.max(1, +$('#sHpd').value); t.nav = +$('#sNav').value; t.goggles = $('#sGog').checked; t.usePace = $('#sPace').checked; t.dogRests = $('#sDog').checked; t.roadCal = +$('#sCal').value || 1;
    drawer.querySelectorAll('[data-pm]').forEach(i => t.pace[+i.dataset.pm] = +i.value); changed(); toast('Travel settings saved') };
  $('#sTerr').onclick = () => { S.terrain = {}; changed(); openSettings() };
  $('#sRep').oninput = () => { $('#sRepE').style.display = 'none' };
  $('#sRepL').onclick = () => { const e = $('#sRepE'), bad = m => { e.textContent = m; e.style.display = 'block' };
    const raw = $('#sRep').value.trim(); if (!raw) return bad('Paste the reputation data first.');
    let o; try { o = JSON.parse(raw) } catch (x) { return bad('That isn\'t the data Claude sent. Copy the whole block and try again.') }
    const rep = o && o.rep && typeof o.rep === 'object' ? o.rep : null; if (!rep) return bad('No reputation data found in that text.');
    const ok = {}; for (const [k, v] of Object.entries(rep)) if (TOWNS.includes(k) && v) ok[k] = { r: clampRep(v.r), t: clampRep(v.t), a: clampRep(v.a), read: String(v.read || ''), moved: String(v.moved || ''), friction: String(v.friction || ''), risks: String(v.risks || '') };
    if (!Object.keys(ok).length) return bad('No Ten-Towns entries found in that text.');
    S.rep = Object.assign({}, S.rep || {}, ok); changed(); toast(Object.keys(ok).length + ' towns loaded'); openRep() };
  $('#sParty').onclick = () => { pickMode = { type: 'party' }; close(); toast('Tap the map where the party is', 6000) };
  $('#sCopy').onclick = async () => { try { await navigator.clipboard.writeText(JSON.stringify(S)); toast('Copied') } catch (e) { toast('Copy was blocked by the browser') } };
  $('#sReset').onclick = e => { if (e.target.dataset.c) { S = clone(DEF); ensureFc(); changed(); openSettings() } else { e.target.dataset.c = 1; e.target.textContent = 'Tap again to reset' } };
}
if (DM) {
  const bRep = $('#bRep'); if (bRep) bRep.onclick = openRep;
  $('#bTime').onclick = openTime; $('#bWx').onclick = openWeather; $('#bLog').onclick = openLog; $('#bSet').onclick = openSettings;
  $('#bAdd').onclick = () => { pickMode = { type: 'add' }; toast('Tap the map where the new pin goes', 6000) };
  const bAr = $('#bArr'); if (bAr) bAr.onclick = () => { arranging = !arranging; bAr.classList.toggle('on', arranging); document.body.classList.toggle('arranging', arranging); close(); render(); toast(arranging ? 'Drag any pin to move it. Tap Arrange pins again to lock them.' : 'Pins locked', arranging ? 5000 : 2000) };
  $('#bPaint').onclick = () => { painting = !painting; $('#bPaint').classList.toggle('on', painting); map.getPane('markerPane').style.pointerEvents = painting ? 'none' : ''; tradeLayer.eachLayer(l => l.getElement && l.getElement() && (l.getElement().style.pointerEvents = painting ? 'none' : '')); if (painting) { if (routing) $('#bRoute').click(); drawPaint(); toast('Terrain mode: tap a hex to cycle road → tundra → mountain → water → off-map. Tap Terrain again to finish.', 7000) } else { hexLayer.clearLayers(); hideToast() } };
  $('#bHold').onclick = () => { S.hold = !S.hold; changed() };
}

// ---------------- sync ----------------
const setSync = t => { const el = $('#sync'); if (el) el.textContent = t };
function derivePublic(s) {
  const w = s.weather, pub = {
    v: s.v, clock: s.clock, moonFull: s.moonFull, aurora: s.aurora, travel: s.travel, party: s.party, partyNote: s.partyNote || '',
    weather: { id: w.id, left: w.left, next: 0, showFc: w.showFc, fc: w.showFc ? w.fc.map(f => ({ id: f.id, min: f.min, next: 0 })) : [] },
    loc: {}, pins: [], quests: s.quests, stones: { status: s.stones.status, text: s.stones.text }, hag: s.hag,
    terrain: s.terrain || {},
    routes: s.routes.filter(r => r.status !== 'hidden').map(r => ({ a: r.a, b: r.b, name: r.name, text: r.text, status: r.status, px: r.px })),
    log: s.log.map(l => ({ session: l.session, title: l.title, md: l.md, locs: l.locs })), hold: false
  };
  for (const [id, o] of Object.entries(s.loc)) if (o.state !== 'hidden') pub.loc[id] = { state: o.state, name: o.name, speaker: o.speaker, pop: o.pop, heard: o.heard, px: o.px };
  for (const p of s.pins) if (p.state !== 'hidden') pub.pins.push({ id: p.id, name: p.name, px: p.px, state: p.state, heard: p.heard, summary: p.summary });
  pub.loc = Object.fromEntries(Object.entries(pub.loc).filter(([id]) => !DMSITES.some(d => d.id === id)));
  for (const d of DMSITES) { const o = s.loc[d.id]; if (o && o.state && o.state !== 'hidden') pub.pins.push({ id: d.id, name: o.name || d.name, px: o.px || d.px, state: o.state, heard: o.heard || '', summary: o.heard || '' }) }
  return pub;
}
let saveT = null, dirty = false, lastPub = '';
function changed() {
  try { localStorage.setItem(DM ? 'iwdmap.dm' : 'iwdmap.pub', JSON.stringify(S)) } catch (e) { }
  render(); if (DM) { const hb = $('#bHold'); hb.textContent = S.hold ? 'HOLD — players see old map' : 'Live'; hb.classList.toggle('hold', S.hold) }
  if (!DM) return; dirty = true; clearTimeout(saveT); saveT = setTimeout(push, 800);
}
// ---------------- sync (Firebase Realtime Database) ----------------
// The DM's full state lives at dm/, the players' copy at pub/. Each is stored as one JSON string, so
// Firebase never reshapes it (it drops empty lists and refuses some characters in keys).
// Anything but the live site (local tests, deploy previews) uses test/ so it can't touch the real map.
const LIVE_HOST = 'icewind-dale-map.netlify.app', ROOT = location.hostname === LIVE_HOST ? '' : 'test/';
const TAB = Math.random().toString(36).slice(2);
let fbdb = null, fbuser = null, dmRef = null;
function fbInit() {
  if (fbdb) return true; if (!window.FBCONFIG || !window.firebase) return false;
  try { if (!firebase.apps.length) firebase.initializeApp(window.FBCONFIG); fbdb = firebase.database(); return true } catch (e) { return false }
}
const fbVal = json => ({ json, at: firebase.database.ServerValue.TIMESTAMP, by: TAB });
const hhmm = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
async function push() {
  if (!fbdb || !fbuser) { setSync(fbdb ? 'Signed out — saved in this browser only' : 'Sync not set up — saved in this browser only'); dirty = false; return }
  try { setSync('Saving…'); await fbdb.ref(ROOT + 'dm').set(fbVal(JSON.stringify(S)));
    if (!S.hold) { const p = JSON.stringify(derivePublic(S)); if (p !== lastPub) { await fbdb.ref(ROOT + 'pub').set(fbVal(p)); lastPub = p } }
    dirty = false; setSync(S.hold ? 'Saved · players on hold' : 'Saved · players updated ' + hhmm());
  } catch (e) { const c = e.code || e.message || ''; setSync(/PERMISSION/i.test(c) ? 'Save refused — this Google account can\'t edit the map' : 'Save failed — retrying'); clearTimeout(saveT); if (!/PERMISSION/i.test(c)) saveT = setTimeout(push, 8000) }
}
function fbStart() {
  if (!fbInit()) { setSync(DM ? 'Sync not set up — saved in this browser only' : ''); return }
  if (!DM) { fbdb.ref(ROOT + 'pub').on('value', snap => { const v = snap.val(); if (!v || !v.json) return; let rec; try { rec = JSON.parse(v.json) } catch (e) { return }
      if (adopt(rec)) { try { localStorage.setItem('iwdmap.pub', v.json) } catch (e) { } render() } }); return }
  firebase.auth().onAuthStateChanged(u => {
    fbuser = u; if (dmRef) { dmRef.off(); dmRef = null }
    if (!u) { setSync('Signed out — open Settings to sign in'); return }
    setSync('Connecting…'); dmRef = fbdb.ref(ROOT + 'dm');
    dmRef.on('value', snap => { const v = snap.val();
      if (!v || !v.json) { setSync('First sign-in — uploading your map'); dirty = true; push(); return }   // empty database: this browser's copy becomes the master
      if (v.by === TAB || dirty) return;
      let rec; try { rec = JSON.parse(v.json) } catch (e) { return }
      if (adopt(rec)) { try { localStorage.setItem('iwdmap.dm', v.json) } catch (e) { } lastPub = ''; render(); setSync('Synced ' + hhmm()) }
    }, err => setSync(/PERMISSION/i.test(err.code || '') ? 'This Google account can\'t open the DM map' : 'Sync failed — ' + (err.code || err.message)));
  });
}
function fbSignIn() { if (!fbInit()) return toast('Sync is not set up yet', 4000); firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider()).catch(e => toast(e.code === 'auth/unauthorized-domain' ? 'This site is not on Firebase\'s authorized domains list yet' : 'Sign-in did not finish (' + (e.code || e.message) + ')', 7000)) }
function fbSignOut() { if (fbdb) firebase.auth().signOut() }
function adopt(rec) { if (!rec || !rec.v) return false; S = Object.assign(clone(DEF), rec); S.terrain = rec.terrain || {}; S.travel = Object.assign(clone(DEF.travel), rec.travel || {}); S.weather = Object.assign(clone(DEF.weather), rec.weather || {}); S.hag = Object.assign(clone(DEF.hag), rec.hag || {}); if (DM) ensureFc(); return true }
// ---------------- TV mode ----------------
const TV = new URLSearchParams(location.search).has('tv');
if (TV) document.body.classList.add('tv');

// ---------------- boot ----------------
Promise.all([fetch('seed.json').then(r => r.json()), DM ? fetch('dm-sites.json').then(r => r.json()).catch(() => []) : Promise.resolve([])]).then(([seed, dms]) => {
  D = seed; DMSITES = dms; R = D.R; HX = new Map(D.hexes.map(h => [h[0] + ',' + h[1], { q: h[0], r: h[1], x: h[2], y: h[3], t: h[4], t0: h[4] }]));
  D.quests.forEach(q => { q.open = q.open !== false && q.status !== 'closed' });
  try { const c = localStorage.getItem(DM ? 'iwdmap.dm' : 'iwdmap.pub'); if (c) adopt(JSON.parse(c)) } catch (e) { }
  if (!S.weather.fc.length && DM) { S.weather.fc = [rollEvent(8)]; S.weather.fc[0].id = 8; ensureFc() }
  render(); if (DM) { const hb = $('#bHold'); hb.textContent = S.hold ? 'HOLD — players see old map' : 'Live'; hb.classList.toggle('hold', S.hold) }
  fbStart();
  if (DM) setInterval(() => { drawWx() }, 60000);
  if (TV) setTimeout(() => { const p = partyPx(); map.flyTo(ll(p[0], p[1]), -0.75, { duration: 1.2 }) }, 800);
}).catch(() => { $('#cs').textContent = 'Could not load the map data' });

// ================= game feel (prototype) =================
// clouds, fog and their shadows: a map pane between the map art and the pins, kept screen-sized,
// textures panned at different speeds so the sky reads as height above the terrain
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const atmoPane = map.createPane('atmo'); atmoPane.style.zIndex = 450; atmoPane.style.pointerEvents = 'none';
const ATMO = [['cshadow', 'cloudshadow.webp', 900, 1.0, 7, 2.6], ['fog', 'fog.webp', 1300, 0.9, 3, 1], ['cloud', 'clouds.webp', 1000, 1.28, 7, 2.6]]
  .map(([c, src, base, par, vx, vy]) => { const el = document.createElement('div'); el.className = 'atmo ' + c; const tex = document.createElement('i'); tex.style.backgroundImage = `url(${src})`; el.appendChild(tex); atmoPane.appendChild(el); return { el, tex, base, par, vx, vy, T: 0, w: 0, h: 0 } });
const t0 = performance.now();
function atmo() {
  const sz = map.getSize(), tl = map.containerPointToLayerPoint([0, 0]), o = map.latLngToContainerPoint(ll(0, 0)), s = Math.pow(2, map.getZoom() * .55), t = RM ? 0 : (performance.now() - t0) / 1000;
  for (const a of ATMO) {
    const T = Math.round(a.base * s);
    a.el.style.transform = `translate3d(${tl.x}px,${tl.y}px,0)`;
    if (a.w !== sz.x || a.h !== sz.y) { a.el.style.width = sz.x + 'px'; a.el.style.height = sz.y + 'px'; a.w = sz.x; a.h = sz.y; a.T = 0 }
    if (Math.abs(T - a.T) > 2) { a.T = T; a.tex.style.backgroundSize = `${T}px ${T}px`; a.tex.style.width = (sz.x + 2 * T) + 'px'; a.tex.style.height = (sz.y + 2 * T) + 'px' }
    const m = v => ((v % a.T) + a.T) % a.T - a.T;   // slide within one tile, so the layer never needs repainting
    a.tex.style.transform = `translate3d(${m(o.x * a.par + a.vx * t)}px,${m(o.y * a.par + a.vy * t)}px,0)`;
  }
}
map.on('move zoom viewreset resize', atmo); atmo();
if (!RM) { let last = 0; const tick = now => { if (now - last > 40) { atmo(); last = now } requestAnimationFrame(tick) }; requestAnimationFrame(tick) }

// vignette and the aurora band, fixed to the screen above the map, below the cards
document.body.insertAdjacentHTML('beforeend', '<div id="vig" aria-hidden="true"></div><div id="aur" aria-hidden="true"></div><div id="sky" aria-hidden="true"></div>');

// ---------- Auril on her roc, sweeping over the Dale at night ----------

let flyN = 0, aurLit = false;
function flyover() {
  if (!document.body.classList.contains('isnight') || document.hidden) return;
  const sky = $('#sky'), W_ = innerWidth, H_ = innerHeight, w = Math.max(220, Math.min(440, W_ * .3)), dir = 1; // always out of the northwest (the Sea of Moving Ice), heading southeast
  sky.innerHTML = `<div class="rshadow"><img src="roc.webp" alt=""></div><div class="rbird"><img src="roc.webp" alt=""></div>`;
  const y0 = H_ * (.02 + Math.random() * .16), y1 = H_ * (.62 + Math.random() * .28), cy = (y0 + y1) / 2 - H_ * (.04 + Math.random() * .1);
  const P = u => { const x = dir > 0 ? -w + (W_ + 2 * w) * u : W_ + w - (W_ + 2 * w) * u, y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1; return [x, y] };
  // headings unwrapped so a right-to-left flight never jumps from +180° to -180° (which made her spin)
  const ang = []; for (let i = 0; i <= 30; i++) { const u = i / 30, [x2, y2] = P(Math.min(1, u + .02)), [xa, ya] = P(Math.max(0, u - .02)); let a = Math.atan2(y2 - ya, x2 - xa) * 180 / Math.PI; if (i) { while (a - ang[i - 1] > 180) a -= 360; while (a - ang[i - 1] < -180) a += 360 } ang.push(a) }
  const frames = (dx, dy, sc) => ang.map((a, i) => { const u = i / 30, [x, y] = P(u), k = sc * (.85 + .3 * Math.sin(Math.PI * u));
    // flying left: mirror the sprite rather than turning it upside down, so Auril stays on top
    let r = a; if (dir < 0) { r = a - 180; while (r > 180) r -= 360; while (r < -180) r += 360 }
    return { transform: `translate(${x + dx - w * .536}px,${y + dy - w * .5}px) rotate(${r}deg) scale(${dir < 0 ? -k : k},${k})` } });
  const dur = 11000, ease = 'cubic-bezier(.35,.05,.6,.95)';
  sky.querySelector('.rbird').style.width = sky.querySelector('.rshadow').style.width = w + 'px';
  sky.querySelector('.rbird').animate(frames(0, 0, 1), { duration: dur, easing: ease, fill: 'forwards' });
  sky.querySelector('.rshadow').animate(frames(w * .22, w * .5, .8), { duration: dur, easing: ease, fill: 'forwards' });
  const aur = $('#aur'), from = aur.dataset.base || 0; aurLit = true; nightSky(); aur.animate([{ opacity: from }, { opacity: 1, offset: .4 }, { opacity: 1, offset: .65 }, { opacity: aur.dataset.base }], { duration: dur + 2500, easing: 'ease-in-out' });
  const me = ++flyN; setTimeout(() => { if (flyN === me) sky.innerHTML = '' }, dur + 200);
}
const nightSky = () => { const n = document.body.classList.contains('isnight'); if (n && !window.__rocPre) { window.__rocPre = new Image(); window.__rocPre.src = 'roc.webp' } $('#aur').dataset.base = n && (S.aurora || aurLit) ? .35 : 0; $('#aur').style.opacity = $('#aur').dataset.base };
// Auril flies once each time night falls, and once if the map is opened during the night
let flyT = null, wasNight = false, firstLook = true;
const onSky = () => { const n = document.body.classList.contains('isnight');
  if (n && !wasNight && !RM) { clearTimeout(flyT); flyT = setTimeout(flyover, firstLook ? 4000 : 1800) }
  if (!n) { clearTimeout(flyT); aurLit = false }
  wasNight = n; firstLook = false; nightSky() };
new MutationObserver(onSky).observe(document.body, { attributes: true, attributeFilter: ['class'] }); onSky();
window.iwdFly = flyover;

// ---------- panels unroll like a scroll (paper only, no rollers) ----------

// ---------- the journal (Baldur's Gate 3 style) ----------
document.body.insertAdjacentHTML('beforeend', '<div id="journal" aria-hidden="true"><div class="book card" role="dialog" aria-label="Journal"></div></div>');
const JR = $('#journal'), BK = JR.querySelector('.book');
let jTab = 'active', jSel = null;
const qPlace = q => q.at && LOC[q.at] ? LOC[q.at].name : 'Across the Dale';
function jGroups() {
  const all = quests(), open = all.filter(q => q.open), isAct = q => q.tags.some(t => t.includes('Active'));
  const act = open.filter(isAct), ven = open.filter(q => !isAct(q) && q.tags.includes('Venture')), rum = open.filter(q => !act.includes(q) && !ven.includes(q));
  return { active: [['', [{ stones: true, title: 'Twenty Stones of Thruun', i: 's' }, ...act]], ['Ventures', ven]], rumors: [['Leads', rum.filter(q => q.tags.some(t => t.includes('Lead')))], ['Mysteries', rum.filter(q => !q.tags.some(t => t.includes('Lead')))]], finished: [['', all.filter(q => !q.open)]] };
}
const jIcon = (tab, q) => q.stones ? 'stones' : tab === 'rumors' ? 'seal' : tab === 'finished' ? 'done' : 'quest';
function jPlate(q) {
  if (!q) return '<div class="jempty fell">Choose an entry</div>';
  if (q.stones) return `<p class="jkick">The Dale</p><h2 class="fell">Twenty Stones of Thruun</h2><div class="jbody">${stonesHTML()}</div>`;
  const tags = q.tags.filter(t => !/Active|Closed|Lead|Mystery/.test(t));
  return `<p class="jkick">${esc(qPlace(q))}</p><h2 class="fell">${esc(short(q.title))}</h2>
   <div class="jmeta">${tags.map(t => `<span class="chip">${esc(t)}</span>`).join(' ')}${q.at && LOC[q.at] ? `<button class="jgo" data-at="${esc(q.at)}">Show on map</button>` : ''}</div>
   <div class="jbody entry dc">${mdb(q.md)}</div>
   ${DM ? `<div class="dmnote"><div class="r2"><label class="chk"><input type="checkbox" id="qOpen" ${q.open ? 'checked' : ''}> Open</label><select id="qAt">${locOpts(q.at)}</select></div><div class="btns"><button id="qSave">Save</button></div></div>` : ''}`;
}
function drawJournal() {
  const G = jGroups(), tabs = [['active', 'Active'], ['rumors', 'Rumours'], ['finished', 'Finished']].concat(DM ? [['routes', 'Trade routes']] : []);
  const list = G[jTab] || [], flat = list.flatMap(g => g[1]);
  if (jTab !== 'routes' && (jSel === null || !flat.some(q => q.i === jSel))) jSel = flat.length ? flat[0].i : null;
  const sel = flat.find(q => q.i === jSel);
  BK.innerHTML = `<header class="jhead"><h1 class="fell">Journal</h1><button class="x" aria-label="Close journal">✕</button></header>
   <nav class="jtabs" role="tablist">${tabs.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === jTab}">${n}${G[k] ? `<b>${G[k].reduce((t, g) => t + g[1].length, 0)}</b>` : ''}</button>`).join('')}</nav>
   ${jTab === 'routes' ? `<div class="jroutes">${routesHTML()}</div>` : `<div class="jwrap"><ul class="jlist">${list.filter(g => g[1].length).map(([h, qs]) => (h ? `<li class="jh fell">${h}</li>` : '') + qs.map(q => `<li><button class="jrow${q.i === jSel ? ' on' : ''}" data-q="${q.i}"><i class="ji ${jIcon(jTab, q)}"></i><span><span class="fell">${esc(short(q.title))}</span><small>${q.stones ? esc(S.stones.status) : esc(qPlace(q))}</small></span></button></li>`).join('')).join('') || '<li class="jnone">Nothing here yet</li>'}</ul>
   <article class="jplate"><button class="jback">← ${tabs.find(t => t[0] === jTab)[1]}</button>${jPlate(sel)}</article></div>`}`;
  BK.querySelector('.x').onclick = closeJournal;
  BK.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { jTab = b.dataset.t; jSel = null; BK.classList.remove('reading'); drawJournal() });
  BK.querySelectorAll('.jrow').forEach(b => b.onclick = () => { jSel = b.dataset.q === 's' ? 's' : +b.dataset.q; drawJournal(); BK.classList.add('reading'); BK.querySelector('.jplate').scrollTop = 0 });
  const back = BK.querySelector('.jback'); if (back) back.onclick = () => BK.classList.remove('reading');
  const go = BK.querySelector('.jgo'); if (go) go.onclick = () => { const l = LOC[go.dataset.at]; closeJournal(); flyOver(l.px[0], l.px[1], () => openLoc(l.id)) };
  if (sel && sel.stones) bindStones(drawJournal);
  if (DM && sel && !sel.stones) $('#qSave').onclick = () => { S.quests[sel.i] = { open: $('#qOpen').checked, at: $('#qAt').value || null }; changed(); drawJournal() };
  if (jTab === 'routes') bindRoutes();
}
function routesHTML() { return `${S.routes.map((r, i) => `<div class="r2" style="margin:6px 0"><span>${esc(r.name)}</span><select data-rt="${i}">${['active', 'proposed', 'disrupted', 'hidden', 'remove'].map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></div>`).join('')}
  <div class="r2"><select id="rtA">${locOpts()}</select><select id="rtB">${locOpts()}</select></div><div class="f"><input id="rtN" placeholder="Route name"></div><div class="f"><input id="rtT" placeholder="What players read"></div><div class="btns"><button id="rtAdd">Add route</button></div>` }
function bindRoutes() {
  BK.querySelectorAll('[data-rt]').forEach(s => s.onchange = () => { const i = +s.dataset.rt; if (s.value === 'remove') S.routes.splice(i, 1); else S.routes[i].status = s.value; changed(); drawJournal() });
  $('#rtAdd').onclick = () => { const a = $('#rtA').value, b = $('#rtB').value; if (a && b && a !== b) { S.routes.push({ a, b, name: $('#rtN').value || `${LOC[a].name} ⇄ ${LOC[b].name}`, text: $('#rtT').value, status: 'active' }); changed(); drawJournal() } };
}
function openJournal(i) {
  if (i !== undefined && i !== null) { const q = quests().find(x => x.i === i); jTab = !q.open ? 'finished' : q.tags.some(t => t.includes('Active')) || q.tags.includes('Venture') ? 'active' : 'rumors'; jSel = i }
  close(); drawJournal(); JR.classList.add('open'); JR.setAttribute('aria-hidden', 'false'); if (i != null) BK.classList.add('reading');
}
function closeJournal() { JR.classList.remove('open'); JR.setAttribute('aria-hidden', 'true'); BK.classList.remove('reading') }
JR.addEventListener('click', e => { if (e.target === JR) closeJournal() });
addEventListener('keydown', e => { if (e.key === 'Escape' && JR.classList.contains('open')) closeJournal() });
$('#bEv').onclick = () => openJournal();
openQuest = i => openJournal(i);


// ---------- fly the view over a spot on the map, mark it, then open its panel ----------
// desktop: the spot lands in the clear area beside the panel. phone: the panel would cover the map,
// so the view settles on the spot first and the panel follows a moment later (or not at all for Show on map).
function flyOver(x, y, then, alwaysOpen = false) {
  close(); const sz = map.getSize(), wide = sz.x >= 700, z = Math.max(map.getZoom(), wide ? .75 : .5);
  const c = map.unproject(map.project(ll(x, y), z).add([wide ? Math.min(440, sz.x) / 2 : 0, wide ? 0 : sz.y * .08]), z);
  map.flyTo(c, z, { duration: 1.1, easeLinearity: .3 });
  map.once('moveend', () => { ping(x, y); if (wide) then && then(); else if (alwaysOpen && then) setTimeout(then, 1400) });
}
function ping(x, y) { const m = L.marker(ll(x, y), { icon: L.divIcon({ className: 'pingIcon', html: '<i class="ping"></i><i class="ping b"></i>', iconSize: [0, 0] }), interactive: false, zIndexOffset: -50 }).addTo(map); setTimeout(() => map.removeLayer(m), 2600) }

// ---------- the party: where they are, where things stand, what they're on ----------
function nearestPlace(x, y) { let best = null, bd = 1e9; for (const l of Object.values(LOC)) { if (!l.px || l.state === 'hidden' || l.state === 'locked' && !DM) continue; const d = Math.hypot(l.px[0] - x, l.px[1] - y) * (l.kind === 'town' ? .7 : 1); if (d < bd) { bd = d; best = l } } return best }
function lastSession() { const all = (D.sessions || []).concat(S.log || []); return all.reduce((a, b) => !a || b.session > a.session ? b : a, null) }
function openParty() {
  const p = partyPx(), near = nearestPlace(p[0], p[1]), ss = lastSession();
  const act = quests().filter(q => q.open && q.tags.some(t => t.includes('Active')));
  const paras = ss ? ss.md.split(/\n\s*\n/).filter(t => !/^\s*[-•]/.test(t) && !/^\s*\**Key Discoveries/i.test(t)) : [];
  const d = openText('The Party', '', `<p class="kick sub">${near ? 'Near ' + esc(near.name) : 'Somewhere in the Dale'}</p>
   ${DM ? `<div class="dmnote"><label class="muted" for="pNote">Where things stand (players read this)</label><textarea id="pNote" rows="3" placeholder="One or two lines: where the party is and what they're in the middle of.">${esc(S.partyNote || '')}</textarea><div class="btns"><button id="pSave">Save</button></div><p class="muted">Move the marker with Settings → Move party, or by committing a route.</p></div>` : ''}
   ${S.partyNote ? `<div class="entry dc"><h4>Where things stand</h4>${mdb(S.partyNote)}</div>` : ''}
   ${ss ? `<div class="entry${S.partyNote ? '' : ' dc'}"><h4>Last session · ${ss.session}: ${esc(ss.title)}</h4>${mdb(paras.slice(0, 2).join('\n\n'))}<div class="btns"><button id="pFull">Read the full recap</button></div></div>` : ''}
   ${act.length ? `<div class="entry"><h4>On the trail of</h4><ul class="plist compact">${act.map(q => `<li><button class="jrow prow" data-q="${q.i}"><i class="ji quest"></i><span><span class="fell">${esc(short(q.title))}</span><small>${esc(qPlace(q))}</small></span></button></li>`).join('')}</ul></div>` : ''}`);
  d.querySelectorAll('.prow').forEach(b => b.onclick = () => openJournal(+b.dataset.q));
  const f = d.querySelector('#pFull'); if (f) f.onclick = () => openText(`Session ${ss.session}: ${ss.title}`, '', `<div class="entry dc">${mdb(ss.md)}</div>`);
  if (DM) d.querySelector('#pSave').onclick = () => { S.partyNote = $('#pNote').value.trim(); changed(); openParty() };
}

// tap any picture in a panel to see it whole
drawer.addEventListener('click', e => { const im = e.target.closest('img.pic'); if (im) openViewer(im.getAttribute('src'), im.alt) });
}
