{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const STEPS = 32, BLOCKS = 24, SR = 44100;
// fill colour, darker partner
const COLORS = [['#7fa8ff','#29437f'],['#ffd166','#6b5417'],['#ff9bb8','#7a3049'],['#6fe0b4','#1d5d48'],['#bda4ff','#4a3a80'],['#ffad7a','#78442a']];
const NOTE = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const SCALES = {minor:[0,2,3,5,7,8,10], major:[0,2,4,5,7,9,11], 'minor pentatonic':[0,3,5,7,10], dorian:[0,2,3,5,7,9,10]};
let toastT;
const toast = m => { $('toast').textContent = m; clearTimeout(toastT); toastT = setTimeout(() => $('toast').textContent = '', 4200); };

/* ---------- Built-in sounds, generated in code so they are free to use ---------- */
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
const TAU = Math.PI * 2, exp = Math.exp, sin = Math.sin;
const lp = (a, f) => { const k = 1 - exp(-TAU * f / SR); let y = 0; return a.map(x => y += k * (x - y)); };
const hp = (a, f) => { const l = lp(a, f); return a.map((x, i) => x - l[i]); };
const gen = (sec, fn) => { seed = 7; const a = new Float32Array(SR * sec | 0); for (let i = 0; i < a.length; i++) a[i] = fn(i / SR); return a; };
const mix = (...xs) => { const o = new Float32Array(Math.max(...xs.map(x => x[0].length + ((x[2] || 0) * SR | 0)))); for (const [a, g, at = 0] of xs) { const s = at * SR | 0; for (let i = 0; i < a.length; i++) o[s + i] += a[i] * g; } return o; };
const norm = (a, peak = .9) => { let m = 0; for (const x of a) m = Math.max(m, Math.abs(x)); const n = a.length, f = Math.min(300, n); return a.map((x, i) => x / (m || 1) * peak * Math.min(1, (n - i) / f)); };
const kick = (hi, lo, drop, len, dirt) => { let p = 0; return gen(len, t => { p += TAU * (lo + (hi - lo) * exp(-t * drop)) / SR; return Math.tanh(sin(p) * exp(-t * 4.2 / len) * dirt + rnd() * .5 * exp(-t * 300)); }); };
const snare = (f, tone, ring, hiss) => mix([gen(.35, t => sin(TAU * f * t * (1 + .5 * exp(-t * 60))) * exp(-t * 22)), tone], [hp(lp(gen(.35, t => rnd() * exp(-t * ring)), hiss), 700), 1.1]);
const hat = (len, d) => hp(hp(gen(len, t => ([3571, 4217, 5393, 6151, 7307].reduce((s, f) => s + Math.sign(sin(TAU * f * t)), 0) * .12 + rnd() * .7) * exp(-t * d)), 6000), 6000);
const clap = () => hp(lp(gen(.35, t => rnd() * ([0, .011, .023].reduce((s, d) => s + (t >= d ? exp(-(t - d) * 190) : 0), 0) + .7 * exp(-t * 17))), 5200), 800);
const ep = (f, len) => gen(len, t => (sin(TAU * f * t + 1.5 * exp(-t * 3) * sin(TAU * f * t)) + .22 * exp(-t * 9) * sin(TAU * f * 7 * t)) * exp(-t * 1.5) * (1 + .12 * sin(TAU * 4.6 * t)));
const saws = (f, len, cut, att) => lp(lp(gen(len, t => [-.006, 0, .007].reduce((s, d) => s + 2 * ((f * (1 + d) * t) % 1) - 1, 0) * Math.min(1, t / att)), cut), cut);
const pluck = (f, len) => { seed = 7; const n = SR / f | 0, b = lp(Float32Array.from({length: n}, rnd), 3200), o = new Float32Array(len * SR | 0); for (let i = 0; i < o.length; i++) { const j = i % n, x = b[j]; o[i] = x; b[j] = (x + b[(j + 1) % n]) * .4985; } return o; };
const hz = m => 440 * 2 ** ((m - 69) / 12);
const soulLoop = () => { const st = 60 / 86 / 4, parts = []; [[48,[63,67,70,74]],[44,[60,63,67,72]],[41,[60,63,67,68]],[43,[59,65,68,71]]].forEach(([b, c], i) => { for (const [s, g] of [[0, .5], [3, .28], [5, .36]]) for (const m of c) parts.push([ep(hz(m), 1.1), g, (i * 8 + s) * st]); parts.push([saws(hz(b + 24), 1.2, 900, .2), .1, i * 8 * st], [saws(hz(c[2] + 12), 1.2, 1100, .3), .07, i * 8 * st]); }); return lp(mix(...parts), 4200).slice(0, 32 * st * SR | 0); };
const guitarLoop = () => { const st = 60 / 90 / 4, parts = []; [[45,60,64,67],[50,57,60,65],[43,59,62,65],[48,55,64,67]].forEach((c, i) => [0,2,3,5,6].forEach((s, j) => parts.push([pluck(hz(c[j % 4]), .9), .6, (i * 8 + s) * st]))); return mix(...parts).slice(0, 32 * st * SR | 0); };
const breakLoop = () => { const st = 60 / 92 / 4, k = norm(kick(150, 52, 28, .3, 2)), s = norm(snare(190, .7, 17, 6500)), h = norm(hat(.07, 55)), at = x => (x + (x % 2 ? .22 : 0)) * st; return lp(mix(...[0,2,10,11,16,18,25,26].map(x => [k, .9, at(x)]), ...[4,12,20,28].map(x => [s, .8, at(x)]), ...[7,9,15,23,31].map(x => [s, .2, at(x)]), ...Array.from({length: 16}, (_, i) => [h, i % 2 ? .22 : .34, at(i * 2)])), 7800).slice(0, 32 * st * SR | 0); };
const crackle = () => hp(gen(4, () => { const r = rnd(); return (Math.abs(r) > .9994 ? r * .9 : 0) + rnd() * .012; }), 500);

const BUILT = [
  ['Dusty boom bap', [['Dusty kick','hit',()=>kick(150,50,26,.34,2.4)],['Round kick','hit',()=>kick(120,46,18,.45,1.3)],['Knock kick','hit',()=>lp(kick(230,62,40,.24,4),3600)],['Crate snare','hit',()=>lp(snare(185,.9,16,6000),6500)],['Fat snare','hit',()=>snare(150,1.3,11,4200)],['Tight snare','hit',()=>snare(230,.6,26,9000)],['Rimshot','hit',()=>gen(.08,t=>(sin(TAU*1700*t)+sin(TAU*820*t))*exp(-t*70))],['Closed hat','hit',()=>hat(.09,48)],['Dark hat','hit',()=>lp(hat(.1,42),7000)],['Open hat','hit',()=>hat(.5,8)],['Shaker','hit',()=>hp(gen(.16,t=>rnd()*sin(Math.PI*Math.min(1,t/.13))**2),5000)],['Vinyl crackle','hit',crackle]]],
  ['Trap and 808', [['Punch kick','hit',()=>kick(260,48,34,.3,2)],['Long 808','keys',()=>{let p=0;return gen(2.2,t=>{p+=TAU*hz(36)*(1+1.4*exp(-t*45))/SR;return Math.tanh(sin(p)*2.1)*exp(-t*1.5)})},36],['Trap snare','hit',()=>snare(215,.5,18,11000)],['Wide clap','hit',clap],['Tick hat','hit',()=>hat(.05,95)],['Sizzle hat','hit',()=>hat(.6,6)],['Cowbell','hit',()=>lp(gen(.4,t=>(Math.sign(sin(TAU*540*t))+Math.sign(sin(TAU*800*t)))*exp(-t*13)),4200)],['Low tom','hit',()=>kick(150,80,9,.5,1.2)]]],
  ['Keys and bass', [['Warm electric piano','keys',()=>ep(hz(60),3.4),60],['Upright bass','keys',()=>lp(mix([pluck(hz(36),1.8),.5],[gen(1.8,t=>sin(TAU*hz(36)*t)*exp(-t*2.2)),.9]),1400),36],['Sub bass','keys',()=>gen(3,t=>Math.tanh(1.4*sin(TAU*hz(36)*t))*exp(-t*.5)),36],['Dusty strings','keys',()=>saws(hz(60),4,1300,.18),60],['Brass stab','keys',()=>{const a=saws(hz(60),1,2600,.015);return a.map((x,i)=>x*exp(-i/SR*3.2))},60],['Vibes','keys',()=>gen(3,t=>(sin(TAU*hz(72)*t)+.3*sin(TAU*hz(72)*4*t)*exp(-t*6))*exp(-t*1.7)*(1+.25*sin(TAU*5*t))),72],['Nylon pluck','keys',()=>pluck(hz(60),2.2),60],['Soft flute','keys',()=>gen(3,t=>(sin(TAU*hz(72)*t+.18*sin(TAU*5.2*t)*Math.min(1,t*2))+.05*rnd())*Math.min(1,t*14)),72]]],
  ['Loops to chop', [['Soul loop 86','chop',soulLoop],['Guitar loop 90','chop',guitarLoop],['Dusty break 92','chop',breakLoop]]]
];
const sounds = new Map();
for (const [pack, items] of BUILT) for (const [name, mode, make, root = 60] of items) sounds.set('b:' + name, {id: 'b:' + name, name, pack, mode, root, make});

const rawCtx = new OfflineAudioContext(2, 1, SR);
async function load(id) {
  const s = sounds.get(id); if (!s) return null;
  if (s.buf) return s;
  if (s.make) { const a = norm(s.make(), s.name === 'Vinyl crackle' ? .3 : .9); s.buf = new AudioBuffer({length: a.length, numberOfChannels: 1, sampleRate: SR}); s.buf.copyToChannel(a, 0); }
  else {
    const bytes = s.bytes || (await dbGet('sounds', id))?.bytes; if (!bytes) throw Error('missing');
    s.buf = await rawCtx.decodeAudioData(bytes.slice(0));
    if (!s.mode) s.mode = guess(s.name, s.buf.duration);
  }
  return s;
}
const guess = (n, d) => /loop|break|bpm/i.test(n) || d > 3.2 ? 'chop' : /808|bass|key|piano|rhodes|synth|lead|pad|chord|string|guitar|flute|organ|bell/i.test(n) ? 'keys' : 'hit';

/* ---------- Saving in this browser ---------- */
let dbp;
const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open('crate-studio', 1); r.onupgradeneeded = () => { r.result.createObjectStore('sounds', {keyPath: 'id'}); r.result.createObjectStore('kv'); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const dbGet = async (st, k) => { try { return await req((await db()).transaction(st).objectStore(st).get(k)); } catch { return null; } };
const dbPut = async (st, v, k) => { try { await req((await db()).transaction(st, 'readwrite').objectStore(st).put(v, k)); return true; } catch { return false; } };

/* ---------- The project ---------- */
// A note is [step, pitch, length, velocity, repeats]
let P, uid = Date.now();
const nid = () => 'i' + (uid++).toString(36);
const newCh = (sound, name, mode, i, x = {}) => ({id: nid(), sound, name, mode, color: i % COLORS.length, vol: .8, pan: 0, tune: 0, decay: 1, cut: 1, drive: 0, crunch: 0, rev: 0, dly: 0, start: 0, end: 1, reverse: false, mute: false, solo: false, choke: /hat|hh/i.test(name), slices: null, ...x});
const even = n => Array.from({length: n}, (_, i) => i / n);
const hits = (a, v = .9) => a.map(s => [s, 60, 1, v, 1]);
function template(kind) {
  const p = {v: 1, name: {boom: 'Corner store', trap: 'Night shift', lofi: 'Rainy window', blank: 'Untitled beat'}[kind], bpm: {boom: 88, trap: 142, lofi: 76, blank: 90}[kind], swing: {boom: 60, trap: 50, lofi: 62, blank: 55}[kind], key: 0, scale: 'minor', master: {vol: .85, tape: {boom: .3, lofi: .6}[kind] || 0, glue: .5, echo: .4}, ch: [], pats: [], song: {}};
  const c = (s, x) => { const d = sounds.get('b:' + s), h = newCh(d.id, s, d.mode, p.ch.length, x); p.ch.push(h); return h.id; };
  const pat = (name, n) => { const q = {id: nid(), name, color: p.pats.length, n}; p.pats.push(q); return q.id; };
  const chop = a => a.map(([s, k, l]) => [s, k, l, .9, 1]);
  if (kind === 'boom' || kind === 'lofi') {
    const lo = kind === 'lofi';
    const k = c(lo ? 'Round kick' : 'Dusty kick', {vol: .95}), s = c(lo ? 'Rimshot' : 'Crate snare', {rev: .12}), h = c(lo ? 'Dark hat' : 'Closed hat', {vol: .42, pan: .15}), o = c('Open hat', {vol: .3, decay: .5, pan: -.15});
    const l = c(lo ? 'Guitar loop 90' : 'Soul loop 86', {vol: .62, slices: even(16), tune: 12 * Math.log2(p.bpm / (lo ? 90 : 86)), cut: lo ? .62 : .8}), b = c('Upright bass', {vol: .85}), cr = c('Vinyl crackle', {vol: .5});
    const loop = chop([[0,0,2],[2,1,2],[4,0,2],[6,3,2],[8,4,2],[10,5,2],[12,4,2],[14,4,2],[16,8,2],[18,9,2],[20,8,2],[22,11,2],[24,12,2],[26,13,2],[28,14,2],[30,12,2]]);
    const bass = (lo ? [[0,33,4],[6,33,1],[8,38,4],[14,38,1],[16,31,4],[22,31,1],[24,36,4],[30,35,1]] : [[0,36,3],[6,36,1],[8,32,3],[14,32,1],[16,29,3],[22,29,1],[24,31,3],[30,35,1]]).map(([s, q, l]) => [s, q, l, .9, 1]);
    if (lo) p.key = 9;
    const dr = {[k]: hits([0,7,10,16,18,26]), [s]: [...hits([4,12,20,28]), ...hits([15,31], .28)], [h]: Array.from({length: 16}, (_, i) => [i * 2, 60, 1, i % 2 ? .5 : .85, 1]).concat(hits([13], .4)), [o]: hits([30], .8)};
    const a = pat('Main', {...dr, [l]: loop, [b]: bass, [cr]: hits([0, 16], .6)});
    const i = pat('Intro', {[l]: loop, [cr]: hits([0, 16], .8)});
    const br = pat('Breakdown', {[l]: loop, [b]: bass, [h]: dr[h], [s]: hits([12, 28])});
    p.song = {[i]: [0, 1], [a]: [2, 3, 4, 5, 8, 9, 10, 11], [br]: [6, 7]};
  } else if (kind === 'trap') {
    const k = c('Punch kick'), e = c('Long 808', {vol: .9, drive: .25}), s = c('Wide clap', {rev: .15}), h = c('Tick hat', {vol: .45}), o = c('Sizzle hat', {vol: .28, decay: .5}), v = c('Vibes', {vol: .5, rev: .45, dly: .25});
    const a = pat('Main', {[k]: hits([0,10,16,22,26]), [e]: [[0,36,6,.95,1],[10,36,4,.95,1],[16,32,6,.95,1],[22,31,3,.95,1],[26,31,5,.95,1]], [s]: hits([8, 24]), [h]: Array.from({length: 16}, (_, i) => [i * 2, 60, 1, .8, [7, 13].includes(i) ? 3 : i === 10 ? 2 : 1]), [o]: hits([14]), [v]: [[0,75,3,.8,1],[4,72,2,.6,1],[8,79,4,.8,1],[16,80,3,.8,1],[20,79,2,.6,1],[24,74,6,.7,1]]});
    const i = pat('Intro', {[v]: p.pats[0].n[v]});
    p.song = {[i]: [0, 1], [a]: [2, 3, 4, 5, 6, 7]};
  } else { c('Dusty kick'); c('Crate snare'); c('Closed hat', {vol: .5}); c('Upright bass'); p.song = {[pat('Main', {})]: [0]}; }
  return p;
}
/* ---------- Song model: song[track][block] is the id of the pattern placed there; a block is 2 bars ---------- */
function upgrade(p) { if (p.v !== 1) return p; const s = {}; for (const c of p.ch) s[c.id] = {}; for (const q of p.pats) for (const b of p.song[q.id] || []) for (const c of p.ch) if (q.n[c.id]?.length) s[c.id][b] = q.id; p.song = s; p.v = 2; return p; }
const U = {sel: null, b: 0, tab: 'edit', brush: 'hit', pack: BUILT[0][0], q: '', rec: false, loop: false, stamp: 1, zoom: 112, lib: innerWidth > 1100};
const ch = id => P.ch.find(c => c.id === (id || U.sel));
const at2 = (c, b = U.b) => P.pats.find(p => p.id === P.song[c.id]?.[b]);
const seen = (c, b) => at2(c, b)?.n[c.id] || [];
const notes = (c, b = U.b) => { // notes at this spot, making a clip if there is none
  let p = at2(c, b);
  if (!p) { p = P.pats.find(q => !q.n[c.id] && P.ch.some(x => P.song[x.id]?.[b] === q.id)); if (!p) { p = {id: nid(), name: 'Clip ' + (P.pats.length + 1), color: 0, n: {}}; P.pats.push(p); } (P.song[c.id] ||= {})[b] = p.id; }
  return p.n[c.id] ||= [];
};
let undo = [], redo = [], saveT;
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => dbPut('kv', JSON.stringify(P), 'project'), 300); };
const mark = () => { undo.push(JSON.stringify(P)); if (undo.length > 80) undo.shift(); redo = []; };
const edit = fn => { mark(); fn(); changed(); };
function changed() { save(); sync(); render(); }
function loadAll() { for (const c of P.ch) load(c.sound).then(() => { draw(c); if (c.id === U.sel && U.tab !== 'edit') renderPanel(); }).catch(() => toast(`"${c.name}" is missing. Add its pack again.`)); }
function open(p) { P = upgrade(p); const c = P.ch.find(c => c.mode === 'chop') || P.ch[0]; U.sel = c?.id; const bs = c ? Object.keys(P.song[c.id] || {}).map(Number).sort((a, b) => a - b) : []; U.b = bs[2] ?? bs[0] ?? 0; loadAll(); }
function jump(from, to) { if (!from.length) return; to.push(JSON.stringify(P)); P = JSON.parse(from.pop()); if (!ch()) U.sel = P.ch[0]?.id; loadAll(); changed(); }

/* ---------- Audio graph: the same one plays live and renders exports ---------- */
const curves = {};
const curve = (d, c) => curves[d + '|' + c] ||= Float32Array.from({length: 4097}, (_, i) => { const x = i / 2048 - 1, k = 1 + d * 9, y = d ? Math.tanh(k * x) / Math.tanh(k) : x, q = 2 ** (11 - c * 8); return c ? Math.round(y * q) / q : y; });
/* ---------- Effects rack ---------- */
// Each setting is [key, label, min, max, start, unit, logarithmic]
const DIV = [1, 2, 3, 4, 6, 8], DIVN = ['1/16', '1/8', '1/8 dot', '1/4', '1/4 dot', '1/2'];
const BAND = [['lowshelf', 110], ['peaking', 420], ['peaking', 2400], ['highshelf', 8500]];
const hzf = v => v >= 1000 ? (v / 1000).toFixed(v < 9950 ? 1 : 0) + ' kHz' : Math.round(v) + ' Hz', pct = v => Math.round(v * 100) + '%', dbf = v => (v > 0 ? '+' : '') + v.toFixed(1) + ' dB', ms = v => Math.round(v * 1000) + ' ms';
const MIX = d => ['mix', 'Mix', 0, 1, d, pct], TONE = d => ['tone', 'Tone', 300, 18000, d, hzf, 1];
const irs = {};
const ir = (ctx, size) => irs[size.toFixed(1) + ctx.sampleRate] ||= (() => { const len = .35 + size * 4.5, n = len * ctx.sampleRate | 0, b = new AudioBuffer({length: n, numberOfChannels: 2, sampleRate: ctx.sampleRate}); seed = 31; for (let k = 0; k < 2; k++) { const a = b.getChannelData(k); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (.8 - .6 * t) * (rnd() - y); a[i] = y * (1 - t) ** 3; } } return b; })();
const node = (ctx, kind, set = {}) => { const n = ctx['create' + kind](...(kind === 'Delay' ? [3] : [])); for (const k in set) n[k] instanceof AudioParam ? n[k].value = set[k] : n[k] = set[k]; return n; };
const G1 = (ctx, v = 1) => node(ctx, 'Gain', {gain: v});
function blend(ctx) { const o = {in: G1(ctx), out: G1(ctx), dry: G1(ctx), wet: G1(ctx, 0)}; o.in.connect(o.dry).connect(o.out); o.wet.connect(o.out); o.mix = (S, m) => { S(o.dry.gain, Math.cos(m * Math.PI / 2)); S(o.wet.gain, Math.sin(m * Math.PI / 2)); }; return o; }
const osc = (ctx, type = 'sine') => { const o = node(ctx, 'Oscillator', {type}); o.start(); return o; };
const DEV = {
  eq: {n: 'Visual EQ', w: 430, p: BAND.flatMap(([, f], i) => [[`f${i}`, 'Frequency', 20, 20000, f, hzf, 1], [`g${i}`, 'Gain', -18, 18, 0, dbf], [`q${i}`, 'Width', .3, 8, i % 3 ? 1 : .7, v => v.toFixed(1), 1]]), make(ctx) { const b = BAND.map(([type]) => node(ctx, 'BiquadFilter', {type})), out = G1(ctx), an = node(ctx, 'Analyser', {fftSize: 2048, smoothingTimeConstant: .82}); b.reduce((a, n) => a.connect(n)).connect(out); b[3].connect(an); return {in: b[0], out, an, set(S, p) { b.forEach((n, i) => { S(n.frequency, p['f' + i]); S(n.gain, p['g' + i]); S(n.Q, p['q' + i]); }); }}; }},
  comp: {n: 'Compressor', p: [['thr', 'Threshold', -50, 0, -22, dbf], ['rat', 'Ratio', 1, 20, 4, v => v.toFixed(1) + ':1', 1], ['att', 'Attack', .001, .15, .012, ms, 1], ['rel', 'Release', .03, .8, .18, ms, 1], ['out', 'Output', -12, 18, 0, dbf]], make(ctx) { const c = node(ctx, 'DynamicsCompressor', {knee: 8}), out = G1(ctx); c.connect(out); return {in: c, out, comp: c, set(S, p) { S(c.threshold, p.thr); S(c.ratio, p.rat); S(c.attack, p.att); S(c.release, p.rel); S(out.gain, 10 ** (p.out / 20)); }}; }},
  reverb: {n: 'Reverb', p: [['size', 'Size', 0, 1, .4, pct], ['pre', 'Pre-delay', 0, .12, .015, ms], TONE(6500), MIX(.28)], make(ctx) { const o = blend(ctx), d = node(ctx, 'Delay'), c = ctx.createConvolver(), t = node(ctx, 'BiquadFilter', {type: 'lowpass'}), low = node(ctx, 'BiquadFilter', {type: 'highpass', frequency: 160}); let k; o.in.connect(d).connect(c).connect(low).connect(t).connect(o.wet); return {...o, set(S, p) { const q = p.size.toFixed(1); if (q !== k) { k = q; c.buffer = ir(ctx, +q); } S(d.delayTime, p.pre); S(t.frequency, p.tone); o.mix(S, p.mix); }}; }},
  chorus: {n: 'Chorus', p: [['rate', 'Speed', .05, 6, .7, v => v.toFixed(2) + ' Hz', 1], ['depth', 'Depth', 0, 1, .5, pct], ['width', 'Width', 0, 1, .8, pct], MIX(.5)], make(ctx) { const o = blend(ctx), l = osc(ctx), sides = [-1, 1].map(s => { const d = node(ctx, 'Delay', {delayTime: s < 0 ? .016 : .023}), a = G1(ctx, 0), pn = ctx.createStereoPanner(); l.connect(a).connect(d.delayTime); o.in.connect(d).connect(pn).connect(o.wet); return {s, a, pn}; }); return {...o, stop: () => l.stop(), set(S, p) { S(l.frequency, p.rate); for (const x of sides) { S(x.a.gain, x.s * p.depth * .006); S(x.pn.pan, x.s * p.width); } o.mix(S, p.mix); }}; }},
  echo: {n: 'Echo', p: [['time', 'Time', 0, 5, 2, v => DIVN[Math.round(v)]], ['fb', 'Repeats', 0, .9, .4, pct], TONE(3200), ['ping', 'Ping-pong', 0, 1, .6, pct], MIX(.3)], make(ctx) { const o = blend(ctx), a = node(ctx, 'Delay'), b = node(ctx, 'Delay'), t = node(ctx, 'BiquadFilter', {type: 'lowpass'}), f = G1(ctx, 0), pa = ctx.createStereoPanner(), pb = ctx.createStereoPanner(); o.in.connect(a); a.connect(pa).connect(o.wet); a.connect(t).connect(f).connect(b); b.connect(pb).connect(o.wet); const f2 = G1(ctx, 0); b.connect(f2).connect(a); return {...o, set(S, p, bpm) { const s = DIV[Math.round(p.time)] * 15 / bpm; S(a.delayTime, s); S(b.delayTime, s); S(f.gain, p.fb); S(f2.gain, p.fb); S(t.frequency, p.tone); S(pa.pan, -p.ping); S(pb.pan, p.ping); o.mix(S, p.mix); }}; }},
  drive: {n: 'Distortion', p: [['amt', 'Drive', 0, 1, .35, pct], TONE(7000), ['out', 'Output', -18, 6, -2, dbf], MIX(1)], make(ctx) { const o = blend(ctx), s = ctx.createWaveShaper(), t = node(ctx, 'BiquadFilter', {type: 'lowpass'}), g = G1(ctx); s.oversample = '2x'; let k; o.in.connect(s).connect(t).connect(g).connect(o.wet); return {...o, set(S, p) { const q = Math.round(p.amt * 40) / 40; if (q !== k) { k = q; s.curve = curve(.02 + q * 2.4, 0).slice(); } S(t.frequency, p.tone); S(g.gain, 10 ** (p.out / 20) * (1.18 + q * 21.6) ** -.4); o.mix(S, p.mix); }}; }},
  crush: {n: 'Crusher', p: [['bits', 'Bits', 2, 12, 6, v => Math.round(v) + '-bit'], TONE(6000), MIX(1)], make(ctx) { const o = blend(ctx), s = ctx.createWaveShaper(), t = node(ctx, 'BiquadFilter', {type: 'lowpass'}); let k; o.in.connect(s).connect(t).connect(o.wet); return {...o, set(S, p) { const b = Math.round(p.bits); if (b !== k) { k = b; const q = 2 ** (b - 1); s.curve = Float32Array.from({length: 8193}, (_, i) => Math.round((i / 4096 - 1) * q) / q); } S(t.frequency, p.tone); o.mix(S, p.mix); }}; }},
  filter: {n: 'Filter', p: [['type', 'Type', 0, 1, 0, v => v < .5 ? 'Low-pass' : 'High-pass'], ['freq', 'Cutoff', 40, 18000, 1200, hzf, 1], ['res', 'Resonance', 0, 20, 3, v => v.toFixed(1)], ['rate', 'Wobble', .05, 12, 1, v => v.toFixed(2) + ' Hz', 1], ['depth', 'Amount', 0, 1, 0, pct]], make(ctx) { const a = node(ctx, 'BiquadFilter'), out = G1(ctx), l = osc(ctx), d = G1(ctx, 0); l.connect(d).connect(a.detune); a.connect(out); return {in: a, out, stop: () => l.stop(), set(S, p) { a.type = p.type < .5 ? 'lowpass' : 'highpass'; S(a.frequency, p.freq); S(a.Q, p.res); S(l.frequency, p.rate); S(d.gain, p.depth * 3000); }}; }},
  phaser: {n: 'Phaser', p: [['rate', 'Speed', .03, 5, .35, v => v.toFixed(2) + ' Hz', 1], ['depth', 'Depth', 0, 1, .7, pct], ['fb', 'Feedback', 0, .85, .4, pct], MIX(.5)], make(ctx) { const o = blend(ctx), l = osc(ctx), d = G1(ctx, 0), f = G1(ctx, 0), dl = node(ctx, 'Delay', {delayTime: .003}), a = [350, 700, 1300, 2400].map(v => { const n = node(ctx, 'BiquadFilter', {type: 'allpass', frequency: v, Q: .6}); d.connect(n.detune); return n; }); l.connect(d); o.in.connect(a[0]); a.reduce((x, n) => x.connect(n)); a[3].connect(o.wet); a[3].connect(f).connect(dl).connect(a[0]); return {...o, stop: () => l.stop(), set(S, p) { S(l.frequency, p.rate); S(d.gain, p.depth * 2000); S(f.gain, p.fb); o.mix(S, p.mix); }}; }},
  autopan: {n: 'Auto pan', p: [['rate', 'Speed', .05, 10, .5, v => v.toFixed(2) + ' Hz', 1], ['depth', 'Width', 0, 1, .7, pct]], make(ctx) { const a = ctx.createStereoPanner(), l = osc(ctx), d = G1(ctx, 0); l.connect(d).connect(a.pan); return {in: a, out: a, stop: () => l.stop(), set(S, p) { S(l.frequency, p.rate); S(d.gain, p.depth); }}; }}
};
const PRESETS = {
  'Punchy drums': [['eq', {g0: 3, g1: -4, g3: 3}], ['comp', {thr: -26, rat: 4, att: .025, rel: .09}]], 'Dusty tape': [['eq', {g0: 2, f3: 6000, g3: -9}], ['drive', {amt: .18, tone: 5200, out: -1}], ['chorus', {rate: .35, depth: .18, mix: .3}]],
  'SP crunch': [['crush', {bits: 7, tone: 7500}], ['comp', {thr: -20, rat: 3}]], 'Wide keys': [['chorus', {depth: .45, mix: .5}], ['reverb', {size: .5, mix: .28}]], 'Clear vocal': [['eq', {f0: 120, g0: -9, f1: 350, g1: -3, f2: 3200, g2: 3, g3: 3}], ['comp', {thr: -28, rat: 3.5, att: .006, rel: .15}], ['echo', {time: 1, fb: .2, mix: .12}], ['reverb', {size: .3, mix: .16}]],
  'Old radio': [['filter', {type: 1, freq: 420, res: 2}], ['filter', {freq: 2900, res: 2}], ['drive', {amt: .4, tone: 4000, out: -4}]], 'Dub space': [['echo', {time: 2, fb: .62, tone: 2200, mix: .42}], ['reverb', {size: .7, mix: .25}]], 'Warm bass': [['eq', {f0: 90, g0: 4, g1: -3, f3: 5000, g3: -6}], ['drive', {amt: .12, tone: 3500, mix: .5}], ['comp', {thr: -24, rat: 4}]], 'Underwater': [['filter', {freq: 520, res: 4, rate: .3, depth: .35}], ['reverb', {size: .6, mix: .35}]]
};
const mkDev = (t, p = {}) => ({id: nid(), t, on: true, p: {...Object.fromEntries(DEV[t].p.map(s => [s[0], s[4]])), ...p}});
function rack(g, h, from, to, list = [], bpm) { // keep the live chain matching the list
  h.fx ||= {}; const S = (p, v) => g.soft ? p.setTargetAtTime(v, g.ctx.currentTime, .012) : p.value = v, ok = list.filter(d => DEV[d.t]);
  for (const d of ok) (h.fx[d.id] ||= DEV[d.t].make(g.ctx)).set(S, d.p, bpm);
  const on = ok.filter(d => d.on), sig = on.map(d => d.id).join() + '|' + ok.length; if (h.sig === sig) return; h.sig = sig;
  from.disconnect(); for (const k in h.fx) { h.fx[k].out.disconnect(); if (!ok.some(d => d.id === k)) { h.fx[k].stop?.(); delete h.fx[k]; } }
  on.reduce((a, d) => { a.connect(h.fx[d.id].in); return h.fx[d.id].out; }, from).connect(to);
}

function graph(ctx) {
  const g = {ctx, ch: {}, last: {}}, G = v => { const n = ctx.createGain(); n.gain.value = v; return n; };
  g.in = G(1); g.mo = G(1);
  const sat = ctx.createWaveShaper(), tone = ctx.createBiquadFilter(), wow = ctx.createDelay(.1), lfo = ctx.createOscillator(), depth = G(0), comp = ctx.createDynamicsCompressor(), lim = ctx.createDynamicsCompressor();
  tone.type = 'lowpass'; wow.delayTime.value = .012; lfo.frequency.value = .7; lfo.connect(depth).connect(wow.delayTime); lfo.start();
  lim.threshold.value = -2; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; lim.knee.value = 0;
  g.vol = G(.8); g.an = ctx.createAnalyser(); g.an.fftSize = 1024;
  g.mo.connect(sat).connect(tone).connect(wow).connect(comp).connect(g.vol).connect(lim).connect(g.an).connect(ctx.destination);
  const imp = ctx.createBuffer(2, ctx.sampleRate * 1.9 | 0, ctx.sampleRate); seed = 99;
  for (let k = 0; k < 2; k++) { const a = imp.getChannelData(k); let y = 0; for (let i = 0; i < a.length; i++) { y += .35 * (rnd() - y); a[i] = y * (1 - i / a.length) ** 2.6; } }
  const conv = ctx.createConvolver(); conv.buffer = imp; g.rev = G(1); g.rev.connect(conv).connect(g.in);
  g.dly = G(1); const d = ctx.createDelay(2), fb = G(.4), dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2600;
  g.dly.connect(d); d.connect(dl).connect(fb).connect(d); dl.connect(g.in);
  g.master = (m, bpm) => { sat.curve = curve(m.tape * .25, 0); tone.frequency.value = 20000 * (2600 / 20000) ** (m.tape ** 1.4); depth.gain.value = m.tape * .0011; comp.threshold.value = -6 - m.glue * 22; comp.ratio.value = 1 + m.glue * 5; comp.attack.value = .012; comp.release.value = .16; g.vol.gain.value = m.vol * (1 + m.glue * .5); d.delayTime.value = Math.min(1.9, 60 / bpm * .75); fb.gain.value = m.echo; };
  g.node = c => g.ch[c.id] ||= (() => { const n = {in: G(1), f: ctx.createBiquadFilter(), s: ctx.createWaveShaper(), g: G(0), p: ctx.createStereoPanner(), r: G(0), d: G(0)}; n.f.type = 'lowpass'; n.in.connect(n.f).connect(n.s); n.g.connect(n.p).connect(g.in); n.p.connect(n.r).connect(g.rev); n.p.connect(n.d).connect(g.dly); return n; })();
  g.sync = (p, only) => { g.master(p.master, p.bpm); rack(g, g, g.in, g.mo, p.master.fx, p.bpm); const solo = p.ch.some(c => c.solo); for (const c of p.ch) { const n = g.node(c), on = only ? only === c.id : !c.mute && (!solo || c.solo); n.f.frequency.value = 90 * (20000 / 90) ** c.cut; n.f.Q.value = c.cut < 1 ? 1.5 : .1; const cv = curve(c.drive, c.crunch); if (n.s.curve !== cv && n.k !== cv) { n.s.curve = cv; n.k = cv; } n.g.gain.value = on ? c.vol ** 1.5 : 0; n.p.pan.value = c.pan; n.r.gain.value = c.rev * .9; n.d.gain.value = c.dly * .8; rack(g, n, n.s, n.g, c.fx, p.bpm); } };
  return g;
}
const revBuf = s => s.rbuf ||= (() => { const b = new AudioBuffer({length: s.buf.length, numberOfChannels: s.buf.numberOfChannels, sampleRate: s.buf.sampleRate}); for (let k = 0; k < b.numberOfChannels; k++) b.copyToChannel(s.buf.getChannelData(k).slice().reverse(), k); return b; })();
function voice(g, c, [, pitch, , vel], t, dur) {
  const s = sounds.get(c.sound); if (!s?.buf) return;
  const src = g.ctx.createBufferSource(), e = g.ctx.createGain(), B = s.buf.duration;
  src.buffer = c.reverse ? revBuf(s) : s.buf;
  const rate = 2 ** ((c.tune + (c.mode === 'keys' ? pitch - s.root : 0)) / 12); src.playbackRate.value = rate;
  let a = c.start, z = Math.max(c.end, c.start + .005);
  if (c.mode === 'chop') { const q = c.slices || [0], w = z - a; z = a + (q[pitch + 1] ?? 1) * w; a += (q[pitch] ?? 0) * w; }
  const full = (z - a) * B / rate; let len = full;
  if (c.mode === 'keys') len = Math.min(full, dur + .09);
  if (c.decay < 1) len = Math.min(len, Math.max(.03, full * c.decay ** 2));
  const v = vel ** 1.4, key = c.choke ? 'hats' : c.id;
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .002);
  const fade = c.mode === 'keys' ? Math.min(.09, len * .5) : Math.min(.008, len * .3);
  if (c.decay < 1) e.gain.exponentialRampToValueAtTime(.001, t + Math.max(len, .01));
  else { e.gain.setValueAtTime(v, Math.max(t + .002, t + len - fade)); e.gain.linearRampToValueAtTime(0, t + len); }
  // Chops, basses and hats cut off their previous hit, like a sampler
  const mono = c.mode === 'chop' || c.choke || (c.mode === 'keys' && s.root < 48), old = g.last[key];
  if (mono && old && old.t < t) { old.out.gain.setValueAtTime(1, t); old.out.gain.linearRampToValueAtTime(0, t + .006); old.src.stop(t + .01); }
  const out = g.ctx.createGain(); src.connect(e).connect(out).connect(g.node(c).in); src.start(t, a * B); src.stop(t + len + .02);
  if (mono) g.last[key] = {out, src, t};
  return {out, src};
}
const stepLen = () => 60 / P.bpm / 4;
const songLen = () => Math.max(1, ...Object.values(P.song).flatMap(s => Object.keys(s).map(b => +b + 1)));
function at(g, step, t) { // play everything that falls on one 16th
  const s = step % STEPS, L = stepLen(), when = t + (s % 2 ? (P.swing / 50 - 1) * L : 0), b = Math.floor(step / STEPS);
  for (const c of P.ch) for (const n of seen(c, b)) if (n[0] === s && !(g === live && fresh.delete(c.id + '|' + step + '|' + n[1]))) for (let r = 0; r < (n[4] || 1); r++) voice(g, c, n, when + r * L / (n[4] || 1), n[2] * L);
}

/* ---------- Transport ---------- */
let A, live, playing = false, pos = 0, next = 0, queue = [], clock, shown = -1, shownT = 0;
async function audio() { if (!A) { A = new (window.AudioContext || window.webkitAudioContext)({latencyHint: 'interactive'}); live = graph(A); live.sync(P); } if (A.state !== 'running') await A.resume(); return live; }
const sync = () => live?.sync(P);
function ticker() { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),25)'], {type: 'text/javascript'}))); w.onmessage = tick; return w; }
function tick() {
  if (!playing) return;
  if (next < A.currentTime - .2) next = A.currentTime + .05;
  while (next < A.currentTime + .14) {
    if (U.loop) { if (Math.floor(pos / STEPS) !== U.b) pos = U.b * STEPS; } else if (pos >= songLen() * STEPS) pos = 0;
    at(live, pos, next); queue.push([next, pos]); next += stepLen(); pos++;
  }
}
async function toggle() {
  if (playing) { playing = false; for (const k in live.last) try { live.last[k].src.stop(); } catch {} live.last = {}; live.in.gain.setTargetAtTime(0, A.currentTime, .015); queue = []; shown = -1; U.rec = false; renderTop(); renderKeys(); head(); return; }
  await audio(); await Promise.all(P.ch.map(c => load(c.sound).catch(() => {})));
  live.in.gain.cancelScheduledValues(A.currentTime); live.in.gain.setValueAtTime(1, A.currentTime);
  pos = U.b * STEPS; if (pos >= songLen() * STEPS) pos = 0; next = A.currentTime + .06; playing = true; clock ||= ticker(); tick(); renderTop();
}
const where = () => playing && shown >= 0 ? shown + clamp((A.currentTime - shownT) / stepLen(), 0, 1) : U.b * STEPS;
let lit = -1;
function head() {
  const w = where(), s = Math.floor(w), ph = $('ph'); if (ph) ph.style.transform = `translateX(${w / STEPS * U.zoom}px)`;
  $('time').textContent = `${Math.floor(s / 16) + 1}.${Math.floor(s % 16 / 4) + 1}.${s % 4 + 1}`;
  const g = document.querySelector('#grid .ph'); if (g) { g.hidden = !playing || Math.floor(w / STEPS) !== U.b; g.style.left = w % STEPS / STEPS * 100 + '%'; }
  const on = playing && Math.floor(w / STEPS) === U.b ? s % STEPS : -1; if (on === lit) return; lit = on;
  document.querySelectorAll('.st.now').forEach(e => e.classList.remove('now')); if (on >= 0) document.querySelectorAll(`.st[data-s="${on}"]`).forEach(e => e.classList.add('now'));
}
const wave = new Float32Array(1024);
(function frame() {
  if (A) {
    while (queue.length && queue[0][0] <= A.currentTime) { [shownT, shown] = queue.shift(); if (playing && shown % STEPS === 0) { const t = $('tl'), x = shown / STEPS * U.zoom, hw = t.querySelector('.corner').offsetWidth; if (x < t.scrollLeft || x > t.scrollLeft + t.clientWidth - hw - U.zoom) t.scrollLeft = Math.max(0, x - 20); } }
    if (playing) { head(); rackFrame(); } live.an.getFloatTimeDomainData(wave); let m = 0; for (const x of wave) m = Math.max(m, Math.abs(x)); $('meter').firstElementChild.style.transform = `scaleX(${Math.min(1, m)})`; }
  requestAnimationFrame(frame);
})();
const fresh = new Set(); // notes just played by hand: heard already, so skip them the first time round
async function strike(c, pitch, held) { // play by hand, and record if armed
  if (!c) return; await audio(); await load(c.sound).catch(() => {});
  if (!playing) { live.in.gain.cancelScheduledValues(A.currentTime); live.in.gain.setValueAtTime(1, A.currentTime); }
  const h = {c, v: voice(live, c, [0, pitch, 2, .9], A.currentTime + .002, held ? 12 : .5)};
  if (U.rec && playing && shown >= 0) {
    h.from = where() - (A.outputLatency || 0) / stepLen(); let q = Math.max(0, Math.round(h.from)), wrap = false; const end = (U.loop ? U.b + 1 : BLOCKS) * STEPS; if (q >= end) { q = U.loop ? U.b * STEPS : end - 1; wrap = U.loop; } if (U.loop && q < U.b * STEPS) q = U.b * STEPS;
    const b = Math.floor(q / STEPS), s = q % STEPS; if (q >= pos || wrap) fresh.add(c.id + '|' + q + '|' + pitch);
    if (!seen(c, b).some(x => x[0] === s && x[1] === pitch)) { h.n = [s, pitch, c.mode === 'hit' ? 1 : 2, .9, 1]; edit(() => notes(c, b).push(h.n)); }
  }
  return h;
}
function release(h) { // letting go ends the sound and sets the note's length
  if (!h || h.c.mode !== 'keys') return; const t = A.currentTime; if (h.v) { h.v.out.gain.setValueAtTime(1, t); h.v.out.gain.linearRampToValueAtTime(0, t + .07); h.v.src.stop(t + .08); }
  if (h.n && playing) { let d = where() - (A.outputLatency || 0) / stepLen() - h.from; if (d < 0) d += STEPS; h.n[2] = clamp(Math.round(d), 1, STEPS - h.n[0]); save(); renderTracks(); renderPanel(); }
}

/* ---------- Drawing the screen ---------- */
const press = (box, k, v) => box?.querySelectorAll(`[data-${k}]`).forEach(b => { b.classList.toggle('on', b.dataset[k] === v); b.setAttribute('aria-pressed', b.dataset[k] === v); });
const cs = i => `--c:${COLORS[i % 6][0]};--d:${COLORS[i % 6][1]}`;
const dot = c => `<svg width="10" height="10"><circle cx="5" cy="5" r="5" fill="${COLORS[c.color % 6][0]}"/></svg>`;
function renderTop() {
  $('play').innerHTML = playing ? '<svg width="16" height="16"><rect x="2" y="2" width="12" height="12" rx="2" fill="currentColor"/></svg>' : '<svg width="16" height="16"><path d="M3 1l12 7-12 7z" fill="currentColor"/></svg>'; $('play').setAttribute('aria-label', playing ? 'Stop' : 'Play');
  for (const k of ['rec', 'loop', 'keys']) { $(k).classList.toggle('on', U[k]); $(k).setAttribute('aria-pressed', U[k]); }
  for (const k of ['name', 'bpm', 'swing']) if (document.activeElement !== $(k)) $(k).value = P[k];
  $('mv').value = P.master.vol; $('swingv').textContent = P.swing + '%'; $('undo').disabled = !undo.length; $('redo').disabled = !redo.length;
  press($('tabs'), 't', U.tab); $('lib').hidden = !U.lib; $('libb').classList.toggle('on', U.lib);
}
const panKnob = c => `<svg width="24" height="24"><circle cx="12" cy="12" r="9" fill="#2c3340" stroke="#4a5568"/><line x1="12" y1="12" x2="${12 + 8 * Math.sin(c.pan * 2.3)}" y2="${12 - 8 * Math.cos(c.pan * 2.3)}" stroke="#fff" stroke-width="2"/></svg>`;
function renderTracks() {
  const W = U.zoom, every = W < 90 ? 2 : 1, full = BLOCKS * W;
  $('tin').innerHTML = `<div class="ruler"><div class="corner"><button id="addt">+ Add track</button><button id="zout" aria-label="Zoom out">−</button><button id="zin" aria-label="Zoom in">+</button></div><div id="bars" style="width:${full}px">${Array.from({length: BLOCKS * 2}, (_, i) => i % every ? '' : `<span style="left:${i * W / 2}px">${i + 1}</span>`).join('')}<i style="left:${U.b * W}px;width:${W}px;opacity:${U.loop ? 1 : .35}"></i></div></div>` + P.ch.map((c, i) => {
    const s = P.song[c.id] || {}, me = c.id === U.sel, clips = Object.keys(s).map(Number).map(b => { const p = at2(c, b); if (!p) return ''; const a = s[b - 1] !== s[b], z = s[b + 1] !== s[b]; return `<button class="clip${a ? ' a' : ''}${z ? ' z' : ''}${me && b === U.b ? ' cur' : ''}" data-b="${b}" style="left:${b * W}px;width:${W}px" aria-label="${esc(c.name)}, ${esc(p.name)}, bar ${b * 2 + 1}">${a ? `<span>${esc(p.name)}</span>` : ''}</button>`; }).join('');
    return `<div class="tr${me ? ' sel' : ''}" data-ch="${c.id}" style="${cs(c.color)}"><div class="th"><button class="nm" data-sel="${c.id}" title="${esc(c.name)}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(c.name)}</button><button class="sm mute${c.mute ? ' on' : ''}" data-mute="${c.id}" aria-label="Mute ${esc(c.name)}" aria-pressed="${c.mute}">M</button><button class="sm solo${c.solo ? ' on' : ''}" data-solo="${c.id}" aria-label="Solo ${esc(c.name)}" aria-pressed="${c.solo}">S</button><button class="pan" data-pan="${c.id}" title="Pan: drag up or down" aria-label="Pan ${esc(c.name)}">${panKnob(c)}</button><input type="range" id="v-${c.id}" data-vol="${c.id}" min="0" max="1" step=".01" value="${c.vol}" aria-label="Volume ${esc(c.name)}"><button class="fxb${c.fx?.some(d => d.on) ? ' has' : ''}" data-fxopen="${c.id}" aria-label="Effects on ${esc(c.name)}">Fx</button></div><div class="lane" style="width:${full}px;background-size:${W / 2}px 100%">${clips}${me && !at2(c) ? `<div class="slot" style="left:${U.b * W}px;width:${W}px"></div>` : ''}<canvas></canvas></div></div>`;
  }).join('') + '<div id="ph"></div>' + (P.ch.length ? '' : '<p class="hint" style="padding:16px">Press Add track, then pick a sound.</p>');
  P.ch.forEach(draw); head();
}
function peaks(x, b, from, to, px, w, mid, amp, rev) { // draw part of a sound as bars
  const d = b.getChannelData(0), n = Math.max(1, Math.floor(w / 3)), L = d.length; for (let i = 0; i < n; i++) { let a = from + (to - from) * i / n, z = from + (to - from) * (i + 1) / n; if (rev) [a, z] = [1 - z, 1 - a]; a = a * L | 0; z = Math.min(L, z * L | 0); let m = .03; for (let j = a, k = Math.max(1, (z - a) / 40 | 0); j < z; j += k) { const v = Math.abs(d[j]); if (v > m) m = v; } x.fillRect(px + i * 3, mid - m * amp, 2, m * amp * 2); }
}
function draw(c) {
  const v = document.querySelector(`.tr[data-ch="${c.id}"] canvas`); if (!v) return;
  const W = U.zoom, w = BLOCKS * W, h = 36, r = Math.min(2, devicePixelRatio || 1), x = v.getContext('2d'), b = sounds.get(c.sound)?.buf, px = W / STEPS, L = stepLen();
  v.width = w * r; v.height = h * r; v.style.cssText = `width:${w}px;height:${h}px`; x.scale(r, r); x.fillStyle = COLORS[c.color % 6][0]; if (c.mute) x.globalAlpha = .35;
  const all = P.pats.flatMap(p => (p.n[c.id] || []).map(n => n[1])), hi = Math.max(...all) + 1, lo = Math.min(...all) - 1;
  for (const k in P.song[c.id] || {}) { const ns = [...seen(c, +k)].sort((a, b) => a[0] - b[0]);
    ns.forEach((n, i) => { const X = (k * STEPS + n[0]) * px, room = ((ns[i + 1]?.[0] ?? STEPS) - n[0]) * px;
      if (c.mode === 'keys') return x.fillRect(X, (hi - n[1]) / (hi - lo) * (h - 5), Math.max(2, n[2] * px - 1), 3);
      if (!b) return; const q = c.mode === 'chop' ? c.slices || [0] : [0], a = c.start + (q[n[1]] ?? 0) * (c.end - c.start), a2 = c.mode === 'chop' ? a : c.start, z = c.mode === 'chop' ? c.start + (q[n[1] + 1] ?? 1) * (c.end - c.start) : c.end;
      const len = (z - a2) * b.duration / 2 ** (c.tune / 12) / L * px, use = Math.min(len, room, W); if (use > 1) peaks(x, b, a2, a2 + (z - a2) * use / len, X, use, h / 2, 17 * (.35 + n[3] * .65), c.reverse); }); }
}
const favs = new Set(), kindOf = s => s.mode || guess(s.name, 0), KN = {chop: 'Loop', hit: 'Hit', keys: 'Notes'}, KI = {chop: 'M5 13h3M10 7v12M14 10v6M18 5v16M22 11v4', hit: 'M8 5v16M12 9v8M16 11v4M20 12v2', keys: 'M8 6v14M13 6v14M18 6v14'};
function renderLib() {
  const packs = [...new Set([...sounds.values()].map(s => s.pack))]; if (!packs.includes(U.pack) && !['*', '+'].includes(U.pack)) U.pack = packs[0];
  $('pack').innerHTML = `<option value="*" ${U.pack === '*' ? 'selected' : ''}>All packs</option><option value="+" ${U.pack === '+' ? 'selected' : ''}>Favourites</option>` + packs.map(p => `<option ${p === U.pack ? 'selected' : ''}>${esc(p)}</option>`).join(''); press($('kinds'), 'kind', U.kind || '');
  $('swaph').textContent = U.swap && ch() ? `Choose a new sound for ${ch().name}.` : 'Drag a sound onto a track to replace it, or below the tracks to add one.';
  const q = U.q.toLowerCase(), all = [...sounds.values()].filter(s => (q ? (s.name + s.pack).toLowerCase().includes(q) : U.pack === '*' || (U.pack === '+' ? favs.has(s.id) : s.pack === U.pack)) && (!U.kind || kindOf(s) === U.kind));
  $('list').innerHTML = all.slice(0, 250).map(s => { const k = kindOf(s), [c, d] = COLORS[[...s.pack].reduce((a, x) => a + x.charCodeAt(0), 0) % 6], bpm = /(?:^|\D)(\d{2,3})\s*bpm/i.exec(s.name)?.[1] || (k === 'chop' && /\b(\d{2,3})$/.exec(s.name)?.[1]), key = /(?:^|[\s_-])([A-G][#b]?)\s?(maj|min|m)(?:or)?(?=$|[\s_-])/.exec(s.name); return `<div class="snd" data-id="${esc(s.id)}"><svg width="28" height="28"><rect width="28" height="28" rx="6" fill="${d}"/><path d="${KI[k]}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/></svg><button class="hear" data-hear="${esc(s.id)}" title="Play ${esc(s.name)}">${esc(s.name)}<small>${[KN[k], bpm && bpm + ' BPM', key && key[1] + (key[2] === 'maj' ? ' major' : ' minor'), (q || U.pack === '*' || U.pack === '+') && esc(s.pack)].filter(Boolean).join(', ')}</small></button><button class="star${favs.has(s.id) ? ' y' : ''}" data-fav="${esc(s.id)}" aria-pressed="${favs.has(s.id)}" aria-label="Favourite ${esc(s.name)}">${favs.has(s.id) ? '★' : '☆'}</button><button class="add" data-add="${esc(s.id)}" aria-label="${U.swap ? 'Use' : 'Add'} ${esc(s.name)}">${U.swap ? 'Use' : 'Add'}</button></div>`; }).join('') + (all.length > 250 ? `<p class="hint">Showing 250 of ${all.length}. Search to narrow.</p>` : all.length ? '' : `<p class="hint">${U.pack === '+' && !q ? 'Press the star beside a sound to keep it here.' : 'Nothing matches. Try another word.'}</p>`);
}
const SHAPE = [['tune','Pitch',-24,24],['decay','Length',.1,1],['start','Start',0,.95],['end','End',.05,1],['cut','Tone',.15,1],['drive','Warmth',0,1]];
const fmt = (k, v) => k === 'tune' ? (v > 0 ? '+' : '') + Math.round(v * 10) / 10 : k === 'pan' ? (Math.abs(v) < .02 ? 'Centre' : (v < 0 ? 'L ' : 'R ') + Math.round(Math.abs(v) * 100)) : Math.round(v * 100) + '%';
const sliders = (c, list) => `<div class="sl">${list.map(([k, n, a, z]) => `<label>${n} <b>${fmt(k, c[k])}</b><input type="range" id="c-${k}" data-k="${k}" min="${a}" max="${z}" step="${k === 'tune' ? .1 : .01}" value="${c[k]}"></label>`).join('')}</div>`;
const PADK = '1234qwerasdfzxcv', KEYK = 'awsedftgyhujkolp';
const scaleNotes = (root, n) => { const s = SCALES[P.scale], base = Math.floor(root / 12) * 12 + P.key; return Array.from({length: n}, (_, i) => base + 12 * Math.floor(i / s.length) + s[i % s.length]); };
function padMap() { const c = ch(); if (!c) return []; if (c.mode === 'chop') return (c.slices || even(16)).slice(0, 16).map((_, i) => [c, i, i + 1]); if (c.mode === 'keys') return scaleNotes((sounds.get(c.sound)?.root || 60), 16).map(m => [c, m, NOTE[m % 12] + (m / 12 - 1 | 0)]); return P.ch.filter(x => x.mode === 'hit').slice(0, 16).map(x => [x, 60, x.name.split(' ')[0]]); }
function rows(c) { const s = sounds.get(c.sound); if (c.mode === 'chop') return Array.from({length: (c.slices || even(16)).length}, (_, i) => i).reverse(); const r = s?.root || 60; return Array.from({length: 37}, (_, i) => r + 24 - i); }
function renderPanel() {
  const c = ch(), B = $('body'), T = $('tools'), keep = [B.scrollLeft, B.scrollTop]; $('panel').hidden = !U.tab; if (!U.tab) return;
  if (U.tab === 'master') return renderRack();
  if (!c) { T.innerHTML = ''; B.innerHTML = '<p class="hint">Add a track to shape it here.</p>'; return; }
  B.style.cssText = cs(c.color); const title = `<h2>${dot(c)}${esc(c.name)}</h2>`;
  if (U.tab === 'fx') return renderRack();
  if (U.tab === 'sound') {
    T.innerHTML = title + `<div class="seg" id="cm">${[['hit','Hit'],['keys','Notes'],['chop','Chop']].map(([k, n]) => `<button data-mode2="${k}">${n}</button>`).join('')}</div>` + (c.mode === 'chop' ? '<select id="sl" aria-label="Slices"><option value="">Slice into…</option><option value="8">8 equal</option><option value="16">16 equal</option><option value="32">32 equal</option><option value="auto">On each hit</option></select><button id="fit">Match tempo</button><button id="flip">Flip it</button>' : '') + '<button id="swapb">Replace sound</button>' + `<button id="revb" class="${c.reverse ? 'on' : ''}" aria-pressed="${c.reverse}">Reverse</button>`;
    press($('cm'), 'mode2', c.mode);
    B.innerHTML = `<div class="sound"><div><canvas id="wv" role="img" aria-label="Waveform of ${esc(c.name)}"></canvas><p class="hint">${c.mode === 'chop' ? 'Flip it rearranges the chops at random. Undo brings them back.' : c.mode === 'hit' ? 'Chop cuts a longer sample into pads. Notes plays it as an instrument.' : 'Turn on Keys to play it from your keyboard, or use a MIDI keyboard.'}</p></div>${sliders(c, SHAPE).replace('class="sl"', 'class="sl" style="grid-template-columns:1fr;align-content:start;gap:3px"')}<div><div id="pads">${Array.from({length: 16}, (_, i) => { const m = padMap()[i]; return `<button data-pad="${i}" ${m ? '' : 'disabled'} title="Key ${PADK[i].toUpperCase()}">${m ? esc(m[2]) : ''}</button>`; }).join('')}</div></div></div>`;
    drawWave(c); return;
  }
  const kt = `<button id="keyt" role="switch" aria-checked="${!!U.keys}" title="Play and record notes with your computer keyboard">Type notes<i></i></button>`, p = at2(c), clip = `<div class="row"><button id="cdup" ${p ? '' : 'disabled'} title="Copy to the next 2 bars">Duplicate</button><button id="cuni" ${p ? '' : 'disabled'} title="Edit this clip without changing its copies">Unlink</button><button id="cdel" ${p ? '' : 'disabled'}>Delete clip</button></div>`;
  if (c.mode === 'hit') {
    T.innerHTML = `<h2>Drums, bar ${U.b * 2 + 1}</h2>${kt}<div class="seg" id="brush"><button data-b2="hit">Hit</button><button data-b2="soft">Soft</button><button data-b2="roll">Roll</button></div><button id="dice">Shuffle drums</button>${clip}<span class="hint">Copies of a clip change together until you unlink one.</span>`; press($('brush'), 'b2', U.brush);
    B.innerHTML = P.ch.filter(x => x.mode === 'hit').map(x => { const m = {}; seen(x).forEach(n => m[n[0]] = n); return `<div class="seqh${x === c ? ' sel' : ''}" style="${cs(x.color)}"><button class="nm" data-sel="${x.id}">${esc(x.name)}</button><div class="steps">${Array.from({length: STEPS}, (_, s) => `<button class="st${s % 8 < 4 ? ' b' : ''}${m[s]?.[4] > 1 ? ' r' : ''}" data-c="${x.id}" data-s="${s}" aria-pressed="${!!m[s]}" aria-label="${esc(x.name)} step ${s + 1}">${m[s] ? `<i style="height:${20 + m[s][3] * 80}%"></i>` : ''}</button>`).join('')}</div></div>`; }).join(''); [B.scrollLeft, B.scrollTop] = keep; lit = -1; return;
  }
  T.innerHTML = title + kt + (c.mode === 'keys' ? `<div class="row" style="flex-wrap:nowrap"><select id="key" aria-label="Key">${NOTE.map((n, i) => `<option value="${i}" ${i === P.key ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="scale" aria-label="Scale">${Object.keys(SCALES).map(s => `<option ${s === P.scale ? 'selected' : ''}>${s}</option>`).join('')}</select></div><div class="seg" id="stamp"><button data-n="1">Note</button><button data-n="3">Chord</button><button data-n="4">7th</button></div>` : '<button id="flip">Flip it</button>') + clip + '<span class="hint">Click adds or removes a note. Drag to move; drag its right edge to stretch.</span>'; press($('stamp'), 'n', String(U.stamp));
  const r = rows(c), sc = SCALES[P.scale], k = c.mode === 'keys';
  B.innerHTML = `<div class="roll"><div class="keys${k ? '' : ' n'}">${r.map(m => `<div data-k="${m}" class="${k && [1,3,6,8,10].includes(m % 12) ? 'k' : ''}">${k ? m % 12 === 0 ? 'C' + (m / 12 - 1) : '' : m + 1}</div>`).join('')}</div><div id="grid" style="height:${r.length * 16}px">${r.map((m, i) => `<div class="ln${k && !sc.includes((m - P.key + 120) % 12) ? ' o' : ''}" style="top:${i * 16}px"></div>`).join('')}${Array.from({length: 33}, (_, i) => `<div class="v${i % 4 ? '' : ' h'}" style="left:${i / .32}%"></div>`).join('')}${seen(c).map((n, i) => r.includes(n[1]) ? `<div class="n" data-i="${i}" style="left:${n[0] / .32}%;width:${n[2] / .32}%;top:${r.indexOf(n[1]) * 16}px"></div>` : '').join('')}<div class="ph" hidden></div></div></div>`;
  if (renderPanel.c !== c.id + c.mode) { const n = seen(c); B.scrollTop = n.length ? Math.max(0, r.indexOf(Math.max(...n.map(x => x[1]))) * 16 - 40) : r.length * 4; renderPanel.c = c.id + c.mode; } else [B.scrollLeft, B.scrollTop] = keep;
}
function drawWave(c) {
  const v = $('wv'), b = sounds.get(c.sound)?.buf; if (!v || !b) return; const w = v.clientWidth, h = 118, r = devicePixelRatio || 1, x = v.getContext('2d'); v.width = w * r; v.height = h * r; x.scale(r, r);
  x.fillStyle = '#39424f'; peaks(x, b, 0, 1, 0, w, h / 2, 52, c.reverse); x.save(); x.beginPath(); x.rect(c.start * w, 0, (c.end - c.start) * w, h); x.clip(); x.fillStyle = '#0e1014'; x.fillRect(0, 0, w, h); x.fillStyle = COLORS[c.color % 6][0]; peaks(x, b, 0, 1, 0, w, h / 2, 52, c.reverse); x.restore();
  if (c.mode === 'chop') { x.fillStyle = '#fff'; for (const s of c.slices || []) x.fillRect((c.start + s * (c.end - c.start)) * w, 0, 1, h); }
}
const keyPitch = i => { const r = sounds.get(ch().sound)?.root || 60, m = r + 12 * (U.oct || 0) + i; return m <= r + 24 ? m : null; };
function renderKeys() { // the on-screen guide to which key plays what
  const K = $('kb'), c = ch(); K.hidden = !U.keys || !c; if (K.hidden) return; K.style.cssText = cs(c.color);
  const who = `<div class="who"><b>${esc(c.mode === 'hit' ? 'Drums' : c.name)}</b><span class="hint">${U.rec ? 'Recording what you type' : 'Press record to keep what you type'}</span></div>`;
  if (c.mode !== 'keys') { K.innerHTML = who + `<div class="pds">${Array.from({length: 16}, (_, i) => { const m = padMap()[i]; return `<button data-hit="${i}" ${m ? '' : 'disabled'}>${PADK[i].toUpperCase()}<small>${m ? esc(m[2]) : ''}</small></button>`; }).join('')}</div>`; return; }
  const r = keyPitch(0) % 12, blk = i => [1, 3, 6, 8, 10].includes((r + i) % 12), whites = [...KEYK].filter((_, i) => !blk(i)).length; let w = 0;
  K.innerHTML = who + `<div class="oct"><button data-oct="-1" ${U.oct === -1 ? 'disabled' : ''} aria-label="Octave down">Z −</button><span>C${Math.floor(keyPitch(0) / 12) - 1}</span><button data-oct="1" ${U.oct === 1 ? 'disabled' : ''} aria-label="Octave up">X +</button></div><div class="pno">${[...KEYK].map((k, i) => { const off = keyPitch(i) == null ? 'disabled' : ''; return blk(i) ? `<button class="b" style="left:${w / whites * 100}%" data-hit="${i}" ${off}>${k.toUpperCase()}</button>` : (w++, `<button class="w" data-hit="${i}" ${off}>${k.toUpperCase()}</button>`); }).join('')}</div>`;
}
const render = () => { renderTop(); renderTracks(); renderPanel(); renderKeys(); relight(); };
/* ---------- Effects screen: knobs, visual EQ, presets ---------- */
const MK = [['tape','Tape',0,1,0,pct],['glue','Glue',0,1,.5,pct],['echo','Echo repeats',0,.8,.4,pct],['vol','Volume',0,1,.85,pct]], CK = [['vol','Volume',0,1,.8,pct],['pan','Pan',-1,1,0,v => fmt('pan', v)],['rev','Send reverb',0,1,0,pct],['dly','Send echo',0,1,0,pct]];
const host = () => U.tab === 'master' ? P.master : ch();
function knobOf(id) { const [o, k] = id.split('.'); if (o === 'c') return {obj: ch(), k, s: CK.find(x => x[0] === k)}; if (o === 'm') return {obj: P.master, k, s: MK.find(x => x[0] === k)}; const d = host().fx.find(x => x.id === o); return {obj: d.p, k, d, s: DEV[d.t].p.find(x => x[0] === k)}; }
const toN = ([, , a, z, , , log], v) => log ? Math.log(v / a) / Math.log(z / a) : (v - a) / (z - a), toV = ([, , a, z, , , log], n) => log ? a * (z / a) ** n : a + (z - a) * n;
const arc = (a, b) => { const p = t => `${24 + 18 * Math.sin(t)} ${24 - 18 * Math.cos(t)}`; return `M${p(a)}A18 18 0 ${b - a > Math.PI ? 1 : 0} 1 ${p(b)}`; };
const dial = (s, v) => { const n = clamp(toN(s, v), 0, 1), t = -2.35 + n * 4.7, z = s[2] < 0 && s[3] > 0 ? -2.35 + toN(s, 0) * 4.7 : -2.35; return `<svg width="48" height="46"><path d="${arc(-2.35, 2.35)}" fill="none" stroke="#39424f" stroke-width="3"/><path d="${arc(Math.min(z, t), Math.max(z, t) + .001)}" fill="none" stroke="var(--c,#7fa8ff)" stroke-width="3"/><circle cx="24" cy="24" r="12.5" fill="#f1f4fa"/><line x1="24" y1="24" x2="${24 + 11 * Math.sin(t)}" y2="${24 - 11 * Math.cos(t)}" stroke="#0e1014" stroke-width="2.4"/></svg>`; };
const knob = (id, s, v, label) => `<div class="kn" role="slider" tabindex="0" data-kn="${id}" aria-label="${s[1]}" aria-valuemin="${s[2]}" aria-valuemax="${s[3]}" aria-valuenow="${v}" aria-valuetext="${s[5](v)}"><span>${label || s[1]}</span>${dial(s, v)}<b>${s[5](v)}</b></div>`;
function turn(id, v) { const {obj, k, s} = knobOf(id); slide(() => obj[k] = clamp(v, s[2], s[3])); const e = document.querySelector(`[data-kn="${id}"]`); if (e) { e.querySelector('svg').outerHTML = dial(s, obj[k]); e.querySelector('b').textContent = s[5](obj[k]); e.setAttribute('aria-valuenow', obj[k]); e.setAttribute('aria-valuetext', s[5](obj[k])); } const d = knobOf(id).d; if (d?.t === 'eq') drawEq(d); if (d?.t === 'filter') drawEq(d); }
function devHtml(d, i, n) {
  const D = DEV[d.t], eq = d.t === 'eq', show = eq ? D.p.slice((U.band || 0) * 3, (U.band || 0) * 3 + 3) : D.p;
  return `<div class="dev${d.on ? '' : ' off'}" data-dv="${d.id}" style="width:${eq ? 430 : Math.max(200, Math.ceil(D.p.length / 2) * 84 + 28)}px"><div class="dh"><button class="sw" role="switch" aria-checked="${d.on}" data-do="on" aria-label="${D.n} on or off"><i></i></button><b data-grip>${D.n}</b><button data-do="left" ${i ? '' : 'disabled'} aria-label="Move ${D.n} earlier">‹</button><button data-do="right" ${i < n - 1 ? '' : 'disabled'} aria-label="Move ${D.n} later">›</button><button data-do="rm" aria-label="Remove ${D.n}">×</button></div>${eq ? `<canvas class="eq" data-eq="${d.id}" role="img" aria-label="Equalizer curve. Drag the four points, or use the knobs."></canvas>` : ''}${d.t === 'comp' ? '<div class="gr" title="How much it is turning the sound down"><i></i></div>' : ''}<div class="kns${eq ? ' one' : ''}">${eq ? `<div class="seg" data-bands>${['Low', 'Low mid', 'High mid', 'High'].map((x, k) => `<button data-band="${k}" class="${k === (U.band || 0) ? 'on' : ''}">${x}</button>`).join('')}</div>` : ''}${show.map(s => knob(d.id + '.' + s[0], s, d.p[s[0]])).join('')}</div></div>`;
}
function renderRack() {
  const h = host(), m = U.tab === 'master', T = $('tools'), B = $('body'), x = B.querySelector('.rack')?.scrollLeft; h.fx ||= [];
  if (m) B.style.cssText = '--c:#7fa8ff';
  T.innerHTML = (m ? '<h2>Master</h2><span class="hint">Effects here change the whole song.</span>' : `<h2>${dot(h)}${esc(h.name)}</h2>`) + `<select id="pre" aria-label="Effect preset"><option value="">Load a preset…</option>${Object.keys(PRESETS).map(p => `<option>${p}</option>`).join('')}</select>` + (m ? '' : '<button id="up">Move track up</button><button id="del">Delete track</button>') + '<span class="hint">Sound runs left to right. Drag a name to reorder. Double-click a knob to reset it.</span>';
  B.innerHTML = `<div class="rack">${h.fx.filter(d => DEV[d.t]).map((d, i, a) => devHtml(d, i, a.length)).join('')}<div class="dev addfx"><div class="dh"><b>Add an effect</b></div><div class="menu">${Object.entries(DEV).map(([t, D]) => `<button data-fxadd="${t}">${D.n}</button>`).join('')}</div></div><div class="dev strip" style="width:190px"><div class="dh"><b>${m ? 'Finish' : 'Output'}</b></div><div class="kns">${(m ? MK : CK).map(s => knob((m ? 'm.' : 'c.') + s[0], s, h[s[0]])).join('')}</div></div></div>`;
  if (x) B.querySelector('.rack').scrollLeft = x; h.fx.forEach(d => (d.t === 'eq') && drawEq(d));
}
const probe = {}, FQ = Float32Array.from({length: 160}, (_, i) => 20 * 1000 ** (i / 159)), eqx = (f, w) => Math.log(f / 20) / Math.log(1000) * w, eqy = (g, h) => h / 2 - g / 20 * h / 2;
function drawEq(d) {
  const v = document.querySelector(`[data-eq="${d.id}"]`); if (!v) return; const w = v.clientWidth, h = v.clientHeight, r = devicePixelRatio || 1, x = v.getContext('2d'); if (v.width !== w * r | 0) { v.width = w * r; v.height = h * r; } x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h);
  x.font = '11px Figtree,sans-serif'; x.strokeStyle = '#262c38'; x.fillStyle = '#8490a6'; for (const f of [50, 100, 200, 500, 1000, 2000, 5000, 10000]) { const X = Math.round(eqx(f, w)) + .5; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, h); x.stroke(); if ([100, 1000, 10000].includes(f)) x.fillText(f < 1000 ? f : f / 1000 + 'k', X + 3, h - 4); } x.strokeStyle = '#465062'; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  const inst = live && (U.tab === 'master' ? live : live.ch[U.sel])?.fx?.[d.id], col = getComputedStyle(v).color;
  if (inst && playing && d.on) { const b = new Uint8Array(inst.an.frequencyBinCount); inst.an.getByteFrequencyData(b); x.globalAlpha = .28; x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (const f of FQ) x.lineTo(eqx(f, w), h - b[Math.min(b.length - 1, Math.round(f / (A.sampleRate / 2) * b.length))] / 255 * h * .95); x.lineTo(w, h); x.fill(); x.globalAlpha = 1; }
  const sum = new Float32Array(160), mag = new Float32Array(160), ph = new Float32Array(160); BAND.forEach(([type], i) => { const n = probe[i] ||= node(rawCtx, 'BiquadFilter', {type}); n.frequency.value = d.p['f' + i]; n.gain.value = d.p['g' + i]; n.Q.value = d.p['q' + i]; n.getFrequencyResponse(FQ, mag, ph); mag.forEach((m, j) => sum[j] += 20 * Math.log10(m || 1e-4)); });
  x.beginPath(); sum.forEach((g, j) => x[j ? 'lineTo' : 'moveTo'](eqx(FQ[j], w), eqy(g, h))); x.strokeStyle = col; x.lineWidth = 2.5; x.stroke(); x.lineTo(w, h / 2); x.lineTo(0, h / 2); x.globalAlpha = .14; x.fillStyle = col; x.fill(); x.globalAlpha = 1; x.lineWidth = 1;
  BAND.forEach((_, i) => { const X = eqx(d.p['f' + i], w), Y = eqy(d.p['g' + i], h), on = i === (U.band || 0); x.beginPath(); x.arc(X, Y, on ? 9 : 7, 0, 7); x.fillStyle = on ? '#f1f4fa' : col; x.fill(); x.fillStyle = '#0e1014'; x.font = '700 11px Figtree,sans-serif'; x.textAlign = 'center'; x.fillText(i + 1, X, Y + 4); x.textAlign = 'left'; });
}
function rackFrame() { if (!playing || (U.tab !== 'fx' && U.tab !== 'master')) return; for (const d of host()?.fx || []) { if (d.t === 'eq') drawEq(d); if (d.t === 'comp') { const c = (U.tab === 'master' ? live : live.ch[U.sel])?.fx?.[d.id]?.comp, e = document.querySelector(`[data-dv="${d.id}"] .gr i`); if (c && e) e.style.width = clamp(-c.reduction / 20, 0, 1) * 100 + '%'; } } }

/* ---------- Actions ---------- */
async function addChannel(id) { let s; try { s = await load(id); } catch { return toast('This file could not be read as audio.'); } edit(() => { const c = newCh(id, s.name, s.mode, P.ch.length, s.mode === 'chop' ? {slices: even(16)} : {}); c.fx = []; P.ch.push(c); P.song[c.id] = {}; U.sel = c.id; const n = notes(c); if (c.mode === 'chop') for (let i = 0; i < 16; i++) n.push([i * 2, i, 2, .9, 1]); U.tab = c.mode === 'chop' ? 'sound' : 'edit'; }); $('tl').scrollTop = 1e6; }
async function hear(id) { await audio(); let s; try { s = await load(id); } catch { return toast('This file could not be read as audio.'); } hear.src?.stop(); const n = hear.src = A.createBufferSource(), g = A.createGain(); g.gain.value = .7; n.buffer = s.buf; n.connect(g).connect(A.destination); n.start(0, 0, 8); }
function onsets(c) { // slice where the sound suddenly gets louder
  const b = sounds.get(c.sound).buf, d = b.getChannelData(0), H = 512, a = Math.floor(c.start * d.length), z = Math.floor(c.end * d.length), e = []; for (let i = a; i + H < z; i += H) { let s = 0, p = 0; for (let j = i; j < i + H; j++) { const x = d[j] - p; p = d[j]; s += x * x; } e.push(Math.sqrt(s / H)); }
  const c2 = e.map((v, i) => [i, v - Math.max(e[i - 1] || 0, e[i - 2] || 0)]).filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]), gap = b.sampleRate * .09 / H, out = [0];
  for (const [i] of c2) { if (out.length >= 16) break; if (out.every(o => Math.abs(o - i) > gap)) out.push(i); }
  return out.sort((x, y) => x - y).map(i => i * H / (z - a));
}
const pick = a => a[Math.random() * a.length | 0], chance = p => Math.random() < p;
function shuffleDrums() { edit(() => { const fast = P.bpm > 115; for (const c of P.ch) if (c.mode === 'hit') { const s = Array.from({length: 32}, (_, i) => i), n = c.name; let a = null;
  if (/kick/i.test(n)) a = hits([0, 16, ...s.filter(i => ![4, 12, 20, 28].includes(i) && i % 16 && chance([2, 3, 6, 7, 10, 11, 14].includes(i % 16) ? .3 : .04))]);
  else if (/snare|clap|rim/i.test(n)) a = [...hits(fast ? [8, 24] : [4, 12, 20, 28]), ...hits(s.filter(i => [7, 9, 15, 23, 25, 31].includes(i) && chance(.25)), .28)];
  else if (/open|sizzle/i.test(n)) a = hits([pick([6, 14, 30]), ...(chance(.4) ? [22] : [])], .8);
  else if (/hat|hh/i.test(n)) a = s.filter(i => i % 2 === 0 || chance(.14)).map(i => [i, 60, 1, i % 4 ? .5 : .85, fast && chance(.14) ? pick([2, 3]) : 1]);
  else if (/shak|perc|cow|tom/i.test(n)) a = hits(s.filter(() => chance(.12)), .6);
  if (a) { const k = notes(c); k.splice(0, k.length, ...a); } } }); }
async function importFiles(files) {
  const ok = /\.(wav|mp3|aiff?|flac|ogg|m4a)$/i; let n = 0, kept = true, bad = 0, last, lastId; $('impmsg').textContent = 'Reading files…';
  const put = async (name, pack, bytes) => { const s = {id: 'u:' + pack + '/' + name, name: name.split('/').pop().replace(/\.\w+$/, ''), pack, root: 60, bytes}; sounds.set(s.id, s); last = pack; lastId = s.id; kept = await dbPut('sounds', {id: s.id, name: s.name, pack, bytes}) && kept; if (kept) s.bytes = null; if (++n % 20 === 0) $('impmsg').textContent = `Added ${n} sounds…`; };
  for (const f of files) try {
    if (/\.zip$/i.test(f.name)) { const z = await JSZip.loadAsync(f); for (const e of Object.values(z.files)) if (!e.dir && ok.test(e.name) && !/__MACOSX|(^|\/)\._/.test(e.name)) await put(e.name, f.name.replace(/\.zip$/i, ''), await e.async('arraybuffer')); }
    else if (ok.test(f.name)) await put(f.name, 'My sounds', await f.arrayBuffer()); else bad++;
  } catch { bad++; }
  $('impmsg').textContent = n ? `Added ${n} sound${n > 1 ? 's' : ''}${kept ? '' : ', for this visit only: browser storage is full or off'}.` : 'No audio files found in that.'; if (bad) toast(`${bad} file${bad > 1 ? 's' : ''} could not be read.`);
  if (last) { U.pack = last; U.q = $('q').value = ''; U.kind = ''; renderLib(); }
  return lastId;
}

/* ---------- Export ---------- */
function wav(b) { const C = b.numberOfChannels, n = b.length, o = new DataView(new ArrayBuffer(44 + n * C * 2)), S = (p, s) => [...s].forEach((c, i) => o.setUint8(p + i, c.charCodeAt(0))); S(0, 'RIFF'); o.setUint32(4, 36 + n * C * 2, true); S(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, C, true); o.setUint32(24, b.sampleRate, true); o.setUint32(28, b.sampleRate * C * 2, true); o.setUint16(32, C * 2, true); o.setUint16(34, 16, true); S(36, 'data'); o.setUint32(40, n * C * 2, true); const ds = [...Array(C).keys()].map(k => b.getChannelData(k)); let p = 44; for (let i = 0; i < n; i++) for (const d of ds) { o.setInt16(p, clamp(d[i], -1, 1) * 32767, true); p += 2; } return o.buffer; }
async function bounce(mode, only) { await Promise.all(P.ch.map(c => load(c.sound).catch(() => {}))); const from = mode === 'song' ? 0 : U.b * STEPS, steps = (mode === 'song' ? songLen() : 1) * STEPS, L = stepLen(), c = new OfflineAudioContext(2, Math.ceil((steps * L + 2) * SR), SR), g = graph(c); g.sync(P, only); for (let s = 0; s < steps; s++) at(g, from + s, s * L + .01); return c.startRendering(); }
const framed = self !== top;
async function give(filename, blob) {
  if (framed) return toast('Saving files is not available in this view.');
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
}
const fname = () => P.name.replace(/[^\w \-]/g, '').trim() || 'beat';
const b64 = buf => { const a = new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s); };
const dialog = h => { $('dlg').innerHTML = h + '<p><button data-close>Close</button></p>'; $('dlg').showModal(); };
async function doExport(mode, stems) {
  const m = $('xmsg'), z = new JSZip(); document.querySelectorAll('[data-x1]').forEach(b => b.disabled = true);
  try { m.textContent = 'Rendering the mix…'; z.file(fname() + ' mix.wav', wav(await bounce(mode)));
    if (stems) { let i = 0; for (const c of P.ch) { m.textContent = `Rendering stem ${++i} of ${P.ch.length}…`; z.file(`stems/${String(i).padStart(2, '0')} ${c.name.replace(/[^\w \-]/g, '')}.wav`, wav(await bounce(mode, c.id))); } }
    m.textContent = 'Packing the zip…'; await give(fname() + '.zip', await z.generateAsync({type: 'blob'})); m.textContent = ''; } catch { m.textContent = 'That did not finish. Try exporting without stems.'; }
  document.querySelectorAll('[data-x1]').forEach(b => b.disabled = false);
}
async function saveProject() { const files = []; for (const id of new Set(P.ch.map(c => c.sound))) { const s = sounds.get(id); if (!s || s.make) continue; const by = s.bytes || (await dbGet('sounds', id))?.bytes; if (by) files.push({id, name: s.name, pack: s.pack, data: b64(by)}); } give(fname() + '.json', new Blob([JSON.stringify({crate: 1, project: P, files})])); }
async function openProject(f) { try { const j = JSON.parse(await f.text()); if (!j.crate || !Array.isArray(j.project.ch) || !j.project.pats.length) throw 0; for (const x of j.files) { const bytes = Uint8Array.from(atob(x.data), c => c.charCodeAt(0)).buffer; sounds.set(x.id, {id: x.id, name: x.name, pack: x.pack, root: 60, bytes}); dbPut('sounds', {id: x.id, name: x.name, pack: x.pack, bytes}); } mark(); open(j.project); changed(); renderLib(); $('dlg').close(); } catch { toast('That is not a Crate project file.'); } }

/* ---------- Events ---------- */
let sliding = false; const slide = fn => { if (!sliding) { mark(); sliding = true; } fn(); save(); sync(); };
addEventListener('change', () => sliding = false, true);
$('play').onclick = toggle;
$('home').onclick = () => { U.b = 0; pos = 0; $('tl').scrollLeft = 0; render(); };
$('loop').onclick = () => { U.loop = !U.loop; render(); };
$('rec').onclick = async () => { U.rec = !U.rec; if (U.rec && !playing) await toggle(); renderTop(); renderKeys(); if (U.rec) toast(U.keys ? 'Recording. Type to add notes.' : 'Recording. Turn on Keys to play from your keyboard.'); };
$('keys').onclick = () => { U.keys = !U.keys; letGo(); dbPut('kv', U.keys, 'typing'); renderTop(); renderPanel(); renderKeys(); };
const shift = d => { const o = clamp((U.oct || 0) + d, -1, 1); if (o !== U.oct) { letGo(); U.oct = o; renderKeys(); } };
$('kb').addEventListener('pointerdown', e => { const b = e.target.closest('[data-hit]'); if (b && !b.disabled) { e.preventDefault(); down('p' + e.pointerId, +b.dataset.hit); } });
$('kb').addEventListener('click', e => { const o = e.target.dataset.oct; if (o) shift(+o); });
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => up('p' + e.pointerId));
// Keys held down right now, so letting go can end the right note
const held = new Map();
const glow = (i, on) => document.querySelectorAll(`[data-hit="${i}"],[data-pad="${i}"]`).forEach(b => b.classList.toggle('hit', on));
function down(k, i) { const c = ch(); if (!c || held.has(k)) return false; let t, p; if (c.mode === 'keys') { t = c; p = keyPitch(i); } else [t, p] = padMap()[i] || []; if (!t || p == null) return false; held.set(k, {i, h: strike(t, p, true)}); glow(i, true); return true; }
async function up(k) { const x = held.get(k); if (!x) return; held.delete(k); glow(x.i, false); release(await x.h); relight(); }
const relight = () => { for (const x of held.values()) glow(x.i, true); };
const letGo = () => { for (const k of [...held.keys()]) up(k); };
addEventListener('keyup', e => up(e.code)); addEventListener('blur', letGo);
addEventListener('change', e => { if (e.target.tagName === 'SELECT') setTimeout(() => document.activeElement?.tagName === 'SELECT' && document.activeElement.blur()); }); // so letters go back to playing notes
addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'number') e.target.blur(); });
$('name').onchange = e => { mark(); P.name = e.target.value || 'Untitled beat'; save(); renderTop(); };
$('bpm').onchange = e => edit(() => P.bpm = clamp(+e.target.value || 90, 50, 200));
$('swing').oninput = e => { slide(() => P.swing = +e.target.value); $('swingv').textContent = P.swing + '%'; };
$('mv').oninput = e => slide(() => P.master.vol = +e.target.value);
$('undo').onclick = () => jump(undo, redo); $('redo').onclick = () => jump(redo, undo);
$('tmpl').onchange = e => { const k = e.target.value; e.target.value = ''; if (k) { mark(); open(template(k)); changed(); toast('New song started. Undo brings the old one back.'); } };
$('tabs').onclick = e => { const t = e.target.dataset.t; if (t) { U.tab = U.tab === t ? '' : t; render(); } };
$('libb').onclick = () => { U.lib = !U.lib; renderTop(); };
$('keysb').onclick = () => dialog('<h2>Shortcuts</h2><ul><li><kbd>Space</kbd> play or stop</li><li>Turn on <b>Keys</b> to play from your keyboard:<ul><li>Notes track: <kbd>A</kbd> to <kbd>P</kbd> are piano keys, <kbd>Z</kbd> and <kbd>X</kbd> change octave</li><li>Drums and chops: <kbd>1234 QWER ASDF ZXCV</kbd> are the pads</li></ul></li><li><kbd>Ctrl D</kbd> duplicate the clip, <kbd>Delete</kbd> remove it</li><li><kbd>Ctrl Z</kbd> undo, <kbd>Ctrl Y</kbd> redo</li><li>Double-click an empty spot to add a clip. Drag a clip to move it, or hold <kbd>Alt</kbd> to copy.</li></ul>');
// Timeline
const clipDup = () => { const c = ch(), s = P.song[c?.id], p = s?.[U.b]; if (!p || U.b >= BLOCKS - 1) return; edit(() => { s[++U.b] = p; }); };
const clipDel = () => { const c = ch(); if (at2(c)) edit(() => delete P.song[c.id][U.b]); };
let mv = null, pk = null;
$('tl').addEventListener('pointerdown', e => {
  const k = e.target.closest('[data-pan]'); if (k) { e.preventDefault(); const c = ch(k.dataset.pan); pk = {c, y: e.clientY, v: c.pan, k}; return; }
  const l = e.target.closest('.lane'); if (!l || e.button) return; const c = ch(l.parentNode.dataset.ch), b = clamp(Math.floor((e.clientX - l.getBoundingClientRect().left) / U.zoom), 0, BLOCKS - 1);
  const same = U.sel === c.id && U.b === b; if (!same) { U.sel = c.id; U.b = b; if (U.tab === '') U.tab = 'edit'; render(); } if (at2(c, b)) mv = {c, b, to: b, x: l.getBoundingClientRect().left + $('tl').scrollLeft, copy: e.altKey};
});
addEventListener('pointermove', e => {
  if (pk) { slide(() => pk.c.pan = clamp(Math.round((pk.v + (pk.y - e.clientY) / 80) * 20) / 20, -1, 1)); pk.k.innerHTML = panKnob(pk.c); return; }
  if (!mv) return; const b = clamp(Math.floor((e.clientX + $('tl').scrollLeft - mv.x) / U.zoom), 0, BLOCKS - 1), el = document.querySelector(`.tr[data-ch="${mv.c.id}"] .clip[data-b="${mv.b}"]`); mv.to = b; if (el && b !== mv.b) { el.style.left = b * U.zoom + 'px'; el.style.zIndex = 2; el.style.opacity = .8; } });
addEventListener('pointerup', () => { if (pk) { pk = null; sliding = false; renderPanel(); } if (!mv) return; const m = mv; mv = null; if (m.to !== m.b) edit(() => { const s = P.song[m.c.id]; s[m.to] = s[m.b]; if (!m.copy) delete s[m.b]; U.b = m.to; }); });
addEventListener('pointercancel', () => { if (mv) { mv = null; render(); } pk = null; });
$('tl').addEventListener('dblclick', e => { const l = e.target.closest('.lane'), c = l && ch(l.parentNode.dataset.ch); if (c && !at2(c)) edit(() => { const s = P.song[c.id] ||= {}, ks = Object.keys(s).map(Number).filter(k => k < U.b); if (ks.length) s[U.b] = s[Math.max(...ks)]; else notes(c); }); });
$('tl').addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset || {};
  if (e.target.id === 'bars') { U.b = clamp(Math.floor(e.offsetX / U.zoom), 0, BLOCKS - 1); pos = U.b * STEPS; render(); }
  if (b?.id === 'addt') { U.lib = true; U.swap = false; renderTop(); renderLib(); $('q').focus(); toast('Click a name to hear it, then press Add.'); }
  if (b?.id === 'zin' || b?.id === 'zout') { U.zoom = clamp(U.zoom * (b.id === 'zin' ? 1.35 : 1 / 1.35), 44, 300) | 0; renderTracks(); }
  if (b?.classList.contains('clip') && e.detail === 0) { U.sel = b.closest('.tr').dataset.ch; U.b = +d.b; render(); }
  if (d.sel) { U.sel = d.sel; render(); if (ch().mode === 'hit') strike(ch(), 60); }
  if (d.fxopen) { U.sel = d.fxopen; U.tab = 'fx'; render(); }
  if (d.mute) edit(() => ch(d.mute).mute = !ch(d.mute).mute); if (d.solo) edit(() => ch(d.solo).solo = !ch(d.solo).solo); });
$('tl').addEventListener('input', e => { const c = ch(e.target.dataset.vol); if (e.target.dataset.vol) slide(() => c.vol = +e.target.value); });
$('tl').addEventListener('keydown', e => { const k = e.target.dataset?.pan, d = {ArrowUp: .1, ArrowRight: .1, ArrowDown: -.1, ArrowLeft: -.1}[e.key]; if (k && d) { e.preventDefault(); edit(() => ch(k).pan = clamp(Math.round((ch(k).pan + d) * 10) / 10, -1, 1)); document.querySelector(`[data-pan="${k}"]`).focus(); } });
// Step grid: press to toggle, drag to paint
let paint = null;
function setStep(el) { const c = ch(el.dataset.c), s = +el.dataset.s, n = notes(c), i = n.findIndex(x => x[0] === s); if (paint.on) { const v = [s, 60, 1, U.brush === 'soft' ? .35 : .9, U.brush === 'roll' ? 3 : 1]; if (i < 0) n.push(v); else n[i] = v; } else if (i >= 0) n.splice(i, 1); const x = n.find(y => y[0] === s); el.innerHTML = x ? `<i style="height:${20 + x[3] * 80}%"></i>` : ''; el.classList.toggle('r', x?.[4] > 1); el.setAttribute('aria-pressed', !!x); }
function startStep(el) { mark(); const c = ch(el.dataset.c), x = seen(c).find(y => y[0] === +el.dataset.s), kind = x ? (x[4] > 1 ? 'roll' : x[3] < .5 ? 'soft' : 'hit') : ''; paint = {on: kind !== U.brush && (!x || U.brush !== 'hit'), c: c.id, el}; setStep(el); }
addEventListener('pointermove', e => { if (!paint) return; const el = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.st'); if (el && el.dataset.c === paint.c && el !== paint.el) { paint.el = el; setStep(el); } });
addEventListener('pointerup', () => { if (paint) { paint = null; save(); renderTop(); renderTracks(); } });
$('panel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, c = ch();
  if (d.s && e.detail === 0) { startStep(b); paint = null; save(); renderTracks(); }
  if (d.sel) { U.sel = d.sel; render(); strike(ch(), 60); }
  if (d.b2) { U.brush = d.b2; press($('brush'), 'b2', U.brush); } if (d.n) { U.stamp = +d.n; renderPanel(); }
  if (d.mode2) edit(() => setMode(c, d.mode2)); if (b.id === 'swapb') { U.swap = !U.swap; U.lib = true; renderTop(); renderLib(); toast(U.swap ? 'Pick a sound on the right and press Use.' : 'Replace cancelled.'); }
  if (b.id === 'keyt') { $('keys').click(); $('keyt')?.focus({preventScroll: true}); } if (b.id === 'dice') shuffleDrums(); if (b.id === 'cdup') clipDup(); if (b.id === 'cdel') clipDel();
  if (b.id === 'cuni') { edit(() => { const q = {id: nid(), name: at2(c).name.replace(/ \d+$/, '') + ' ' + (P.pats.length + 1), color: 0, n: {[c.id]: JSON.parse(JSON.stringify(seen(c)))}}; P.pats.push(q); P.song[c.id][U.b] = q.id; }); toast('This clip now changes on its own.'); }
  if (b.id === 'del') edit(() => { P.ch = P.ch.filter(x => x !== c); delete P.song[c.id]; for (const p of P.pats) delete p.n[c.id]; U.sel = P.ch[0]?.id; });
  if (b.id === 'up') edit(() => { const i = P.ch.indexOf(c); if (i) P.ch.splice(i - 1, 0, P.ch.splice(i, 1)[0]); });
  if (b.id === 'revb') edit(() => c.reverse = !c.reverse);
  if (b.id === 'fit') { const s = sounds.get(c.sound).buf; if (s) edit(() => { const bar = 240 / P.bpm, len = s.duration * (c.end - c.start), bars = Math.max(.25, 2 ** Math.round(Math.log2(len / bar))); c.tune = clamp(12 * Math.log2(len / (bars * bar)), -24, 24); toast(`Set to ${bars} bar${bars > 1 ? 's' : ''} at ${P.bpm}. Pitch moves with speed.`); }); }
  if (b.id === 'flip') edit(() => { const k = (c.slices || even(16)).length, o = []; for (let s = 0; s < STEPS;) { const l = Math.min(pick([2, 2, 2, 4, 4, 1, 3]), STEPS - s); o.push([s, chance(.55) ? Math.floor(s / STEPS * k) : Math.random() * k | 0, l, .9, 1]); s += l; } const n = notes(c); n.splice(0, n.length, ...o); });
});
$('panel').addEventListener('input', e => { const d = e.target.dataset, v = +e.target.value, out = e.target.closest('label')?.querySelector('b'), c = ch(); if (d.k && e.target.type === 'range') { slide(() => { c[d.k] = v; if (c.start > c.end - .01) d.k === 'start' ? c.start = c.end - .01 : c.end = c.start + .01; }); out.textContent = fmt(d.k, c[d.k]); if (d.k === 'start' || d.k === 'end') drawWave(c); } });
$('panel').addEventListener('change', e => { const v = e.target.value, c = ch(); if (e.target.type === 'range') return renderTracks(); if (e.target.id === 'key') edit(() => P.key = +v); if (e.target.id === 'scale') edit(() => P.scale = v); if (e.target.id === 'sl' && v) edit(() => { c.slices = v === 'auto' ? onsets(c) : even(+v); const k = c.slices.length; for (const p of P.pats) if (p.n[c.id]) p.n[c.id] = p.n[c.id].filter(n => n[1] < k); }); });
// Effects rack
let kd = null, ed = null, gd = null;
const near = (v, e, d) => { const R = v.getBoundingClientRect(), x = e.clientX - R.left, y = e.clientY - R.top; return BAND.map((_, i) => [i, Math.hypot(eqx(d.p['f' + i], R.width) - x, eqy(d.p['g' + i], R.height) - y)]).sort((a, b) => a[1] - b[1])[0]; };
$('body').addEventListener('pointerdown', e => {
  const k = e.target.closest('[data-kn]'); if (k) { e.preventDefault(); k.focus(); const o = knobOf(k.dataset.kn); kd = {id: k.dataset.kn, y: e.clientY, n: toN(o.s, o.obj[o.k]), s: o.s}; return; }
  const v = e.target.closest('[data-eq]'); if (v) { e.preventDefault(); const d = host().fx.find(x => x.id === v.dataset.eq); ed = {d, v, i: near(v, e, d)[0]}; U.band = ed.i; renderRack(); ed.v = document.querySelector(`[data-eq="${d.id}"]`); return; }
  const g = e.target.closest('[data-grip]'); if (g) { e.preventDefault(); gd = {id: g.closest('.dev').dataset.dv, to: null}; }
});
addEventListener('pointermove', e => {
  if (kd) turn(kd.id, toV(kd.s, clamp(kd.n + (kd.y - e.clientY) / (e.shiftKey ? 700 : 170), 0, 1)));
  if (ed) { const R = ed.v.getBoundingClientRect(); turn(`${ed.d.id}.f${ed.i}`, 20 * 1000 ** clamp((e.clientX - R.left) / R.width, 0, 1)); turn(`${ed.d.id}.g${ed.i}`, (.5 - (e.clientY - R.top) / R.height) * 40); }
  if (gd) { const o = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-dv]'); document.querySelectorAll('.dev.over').forEach(x => x.classList.remove('over')); gd.to = o && o.dataset.dv !== gd.id ? o.dataset.dv : null; if (gd.to) o.classList.add('over'); }
});
addEventListener('pointerup', () => { if (kd || ed) { sliding = false; renderTop(); if (kd?.id.startsWith('c.')) renderTracks(); } if (gd?.to) { const g = gd; edit(() => { const f = host().fx, a = f.findIndex(d => d.id === g.id), b = f.findIndex(d => d.id === g.to); f.splice(b, 0, f.splice(a, 1)[0]); }); } kd = ed = gd = null; });
$('body').addEventListener('dblclick', e => { const k = e.target.closest('[data-kn]'); if (k) { turn(k.dataset.kn, knobOf(k.dataset.kn).s[4]); sliding = false; } const v = e.target.closest('[data-eq]'); if (v) { const d = host().fx.find(x => x.id === v.dataset.eq); turn(`${d.id}.g${near(v, e, d)[0]}`, 0); sliding = false; } });
$('body').addEventListener('wheel', e => { const v = e.target.closest('[data-eq]'), k = e.target.closest('[data-kn]'); if (v) { e.preventDefault(); const d = host().fx.find(x => x.id === v.dataset.eq), i = near(v, e, d)[0]; turn(`${d.id}.q${i}`, d.p['q' + i] * (e.deltaY > 0 ? .9 : 1.1)); } else if (k && document.activeElement === k) { e.preventDefault(); const o = knobOf(k.dataset.kn); turn(k.dataset.kn, toV(o.s, clamp(toN(o.s, o.obj[o.k]) - Math.sign(e.deltaY) * .03, 0, 1))); } }, {passive: false});
$('body').addEventListener('keydown', e => { const k = e.target.dataset?.kn, s = {ArrowUp: .02, ArrowRight: .02, ArrowDown: -.02, ArrowLeft: -.02, PageUp: .1, PageDown: -.1}[e.key]; if (k && s) { e.preventDefault(); const o = knobOf(k); turn(k, toV(o.s, clamp(toN(o.s, o.obj[o.k]) + s, 0, 1))); sliding = false; } });
$('body').addEventListener('click', e => { const b = e.target.closest('button'), d = b?.dataset || {}, h = host(); if (d.fxadd) { edit(() => h.fx.push(mkDev(d.fxadd))); const r = $('body').querySelector('.rack'); r.scrollLeft = 1e5; } if (d.band) { U.band = +d.band; renderRack(); } if (d.do) { const id = b.closest('.dev').dataset.dv, i = h.fx.findIndex(x => x.id === id); edit(() => { if (d.do === 'on') h.fx[i].on = !h.fx[i].on; if (d.do === 'rm') h.fx.splice(i, 1); if (d.do === 'left') h.fx.splice(i - 1, 0, h.fx.splice(i, 1)[0]); if (d.do === 'right') h.fx.splice(i + 1, 0, h.fx.splice(i, 1)[0]); }); } });
$('tools').addEventListener('change', e => { if (e.target.id === 'pre' && e.target.value) { const n = e.target.value; edit(() => host().fx = PRESETS[n].map(([t, p]) => mkDev(t, p))); toast(`${n} loaded. Undo brings your old effects back.`); } });
// Drag a sound from the library: onto a track replaces its sound, onto empty space makes a new track
function setMode(c, m) { if (m === c.mode) return; c.mode = m; for (const p of P.pats) { const n = p.n[c.id]; if (!n) continue; const to = m === 'keys' ? sounds.get(c.sound).root : m === 'chop' ? 0 : 60, got = new Set(); p.n[c.id] = n.filter(x => !got.has(x[0]) && got.add(x[0])).map(x => [x[0], to, m === 'hit' ? 1 : x[2], x[3], x[4]]); } if (m === 'chop') c.slices ||= even(16); }
async function swapSound(cid, id) { let s; try { s = await load(id); } catch { return toast('This file could not be read as audio.'); } const c = ch(cid), was = c.name; edit(() => { c.sound = id; c.name = s.name; c.start = 0; c.end = 1; c.tune = 0; c.choke = /hat|hh/i.test(s.name); setMode(c, s.mode); if (c.mode === 'chop') { c.slices = even(16); for (const p of P.pats) if (p.n[c.id]) p.n[c.id] = p.n[c.id].filter(n => n[1] < 16); } U.sel = cid; }); U.swap = false; renderLib(); toast(`${was} is now ${s.name}. Its notes and effects stayed.`); }
let sd = null, skip = 0; const ghost = document.createElement('div'); ghost.id = 'ghost'; ghost.hidden = true; document.body.append(ghost);
const dropAt = (x, y) => { const t = document.elementFromPoint(x, y); document.querySelectorAll('.tr.drop').forEach(r => r.classList.remove('drop')); const r = t?.closest?.('.tr'); if (r) { r.classList.add('drop'); return {cid: r.dataset.ch}; } return t?.closest?.('#tl') ? {add: 1} : null; };
$('list').addEventListener('pointerdown', e => { const r = e.target.closest('.snd'); if (r && !e.button && !e.target.closest('.star')) sd = {id: r.dataset.id, x: e.clientX, y: e.clientY}; });
addEventListener('pointermove', e => { if (!sd) return; if (!sd.on) { if (Math.hypot(e.clientX - sd.x, e.clientY - sd.y) < 8) return; sd.on = true; document.body.classList.add('moving'); if (innerWidth <= 1100) $('lib').style.opacity = .15, $('lib').style.pointerEvents = 'none'; } const d = dropAt(e.clientX, e.clientY), n = sounds.get(sd.id).name; ghost.hidden = false; ghost.style.transform = `translate(${Math.min(e.clientX + 12, innerWidth - 230)}px,${e.clientY + 12}px)`; ghost.textContent = d?.cid ? `Replace ${ch(d.cid).name} with ${n}` : d ? `New track: ${n}` : n; });
const sdEnd = e => { if (!sd) return; const s = sd; sd = null; ghost.hidden = true; document.body.classList.remove('moving'); $('lib').style.opacity = $('lib').style.pointerEvents = ''; if (!s.on) return; skip = Date.now(); const d = e.type === 'pointerup' && dropAt(e.clientX, e.clientY); document.querySelectorAll('.tr.drop').forEach(r => r.classList.remove('drop')); if (d?.cid) swapSound(d.cid, s.id); else if (d) addChannel(s.id); };
addEventListener('pointerup', sdEnd); addEventListener('pointercancel', sdEnd);
// Piano roll
let drag = null;
$('body').addEventListener('pointerdown', e => {
  const st = e.target.closest('.st'); if (st) { if (!e.button) { e.preventDefault(); startStep(st); } return; }
  const pad = e.target.closest('[data-pad]'); if (pad) { const m = padMap()[pad.dataset.pad]; if (m) strike(m[0], m[1]); return; }
  const k = e.target.closest('.keys [data-k]'); if (k) return strike(ch(), +k.dataset.k);
  const g = e.target.closest('#grid'); if (!g || e.button) return; e.preventDefault();
  const c = ch(), r = rows(c), R = g.getBoundingClientRect(), s = clamp(Math.floor((e.clientX - R.left) / R.width * 32), 0, 31), row = clamp(Math.floor((e.clientY - R.top) / 16), 0, r.length - 1), hitN = seen(c).findIndex(n => n[1] === r[row] && s >= n[0] && s < n[0] + n[2]), el = e.target.closest('.n') || (hitN >= 0 ? g.querySelector(`.n[data-i="${hitN}"]`) : null); mark();
  if (el) { const n = notes(c)[el.dataset.i], q = el.getBoundingClientRect(); drag = {n, s, row, r, R, was: [...n], size: q.right - e.clientX < Math.min(9, q.width * .35), moved: false}; }
  else { let ps = [r[row]]; if (c.mode === 'keys' && U.stamp > 1) { const sc = SCALES[P.scale], all = Array.from({length: 128}, (_, i) => i).filter(m => sc.includes((m - P.key + 120) % 12)), i = all.findIndex(m => m >= r[row]); ps = Array.from({length: U.stamp}, (_, j) => all[i + j * 2]); } for (const p of ps) notes(c).push([s, p, Math.min(U.len || 2, 32 - s), .9, 1]); ps.forEach(p => strike(c, p)); const n = notes(c).at(-1); drag = {n, s, row, r, R, was: [...n], size: true, moved: true, all: notes(c).slice(-ps.length)}; renderPanel(); }
  if (el && !drag.size) strike(c, drag.n[1]);
});
addEventListener('pointermove', e => { if (!drag) return; const {n, R, was, r} = drag, s = Math.floor((e.clientX - R.left) / R.width * 32), ds = s - drag.s; if (drag.size) { const l = drag.all ? s - was[0] + 1 : was[2] + ds; if ((!ds && !drag.stretched) || (drag.all && l < 1)) return; drag.stretched = true; for (const x of drag.all || [n]) x[2] = clamp(l, 1, 32 - x[0]); U.len = n[2]; } else { const g = $('grid')?.getBoundingClientRect(); if (!g) return; const row = clamp(Math.floor((e.clientY - g.top) / 16), 0, r.length - 1); if (!ds && row === drag.row && !drag.moved) return; n[0] = clamp(was[0] + ds, 0, 32 - was[2]); if (r[row] !== n[1]) { n[1] = r[row]; strike(ch(), n[1]); } } drag.moved = true; renderPanel(); });
addEventListener('pointerup', () => { if (!drag) return; const d = drag; drag = null; if (!d.moved) { const a = notes(ch()); a.splice(a.indexOf(d.n), 1); } changed(); });
// Library
$('pack').onchange = e => { U.pack = e.target.value; U.q = $('q').value = ''; renderLib(); };
$('q').oninput = e => { U.q = e.target.value; renderLib(); };
$('list').onclick = e => { if (Date.now() - skip < 250) return; const d = e.target.closest('button')?.dataset || {}; if (d.hear) hear(d.hear); if (d.add) U.swap && ch() ? swapSound(U.sel, d.add) : addChannel(d.add); if (d.fav) { favs.has(d.fav) ? favs.delete(d.fav) : favs.add(d.fav); dbPut('kv', [...favs], 'fav'); renderLib(); } };
$('kinds').onclick = e => { const k = e.target.dataset.kind; if (k != null) { U.kind = k; renderLib(); } };
$('imp').onclick = () => $('files').click();
$('files').onchange = e => { const f = [...e.target.files]; e.target.value = ''; importFiles(f); };
let over = 0; addEventListener('dragenter', e => { e.preventDefault(); over++; document.body.classList.add('drag'); }); addEventListener('dragleave', () => { if (--over <= 0) document.body.classList.remove('drag'); }); addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); over = 0; document.body.classList.remove('drag'); const fs = [...e.dataTransfer.files], d = dropAt(e.clientX, e.clientY); document.querySelectorAll('.tr.drop').forEach(r => r.classList.remove('drop')); importFiles(fs).then(id => { if (id && d?.cid && fs.length === 1 && !/\.zip$/i.test(fs[0].name)) swapSound(d.cid, id); }); });
$('get').onclick = () => dialog(`<h2>Find free packs</h2><p>Download a pack from any of these, then drop the .zip onto Crate.</p><ul><li><a href="https://magneticmag.com/2026/07/best-free-boom-bap-sample-packs-to-make-laid-back-grooves-on-a-budget/" target="_blank" rel="noopener">Free boom bap packs</a>, a 2026 list from Magnetic Magazine</li><li><a href="https://wavbvkery.com/boom-bap-drum-kit" target="_blank" rel="noopener">BVKER Old School kit</a>: kicks, snares, hats and percussion</li><li><a href="https://freesound.org" target="_blank" rel="noopener">Freesound</a>: single sounds and field recordings</li></ul><p class="hint">Read each pack's licence before you release a song with it. For Freesound, filter by Creative Commons 0.</p>`);
$('file').onclick = () => { dialog(`<h2>Project</h2><p>Your song saves itself on this computer. Keep a file as a backup, or to move it to another computer.</p><div class="row"><button id="sp" class="on">Save project file</button><button id="op">Open project file</button></div><input id="opf" type="file" accept=".json" hidden>`); $('sp').onclick = saveProject; $('op').onclick = () => $('opf').click(); $('opf').onchange = e => e.target.files[0] && openProject(e.target.files[0]); };
$('export').onclick = () => { dialog(`<h2>Export</h2><p>You get a .zip of WAV files. Stems are one file per sound, for mixing in another app.</p><div class="row"><button data-x1="song" class="on">Whole song</button><button data-x1="song" data-stems="1">Song with stems</button><button data-x1="pattern">Selected 2 bars</button></div><p class="hint" id="xmsg" role="status"></p>`); };
$('dlg').onclick = e => { const d = e.target.dataset; if (e.target === $('dlg') || 'close' in d) $('dlg').close(); if (d.x1) doExport(d.x1, d.stems); };
// Keyboard: space plays, letters and numbers are pads or piano keys
addEventListener('keydown', e => {
  const t = e.target; if (/^(text|search|number)$/.test(t.type) || t.tagName === 'SELECT' || $('dlg').open) return;
  const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); e.shiftKey ? jump(redo, undo) : jump(undo, redo); } if (k === 'd') { e.preventDefault(); clipDup(); } if (k === 'y') { e.preventDefault(); jump(redo, undo); } return; }
  if (k === ' ') { e.preventDefault(); if (!e.repeat) toggle(); return; } if (e.repeat || e.altKey) return; if (k === 'delete' || k === 'backspace') { e.preventDefault(); return clipDel(); }
  if (!U.keys) return; const keys = ch()?.mode === 'keys'; if (keys && (k === 'z' || k === 'x')) return shift(k === 'z' ? -1 : 1);
  const i = (keys ? KEYK : PADK).indexOf(k); if (i >= 0 && down(e.code, i)) e.preventDefault();
});
addEventListener('keyup', e => { if (e.key === ' ' && e.target.tagName === 'BUTTON') e.preventDefault(); });
// MIDI keyboards and the microphone work when Crate is opened on its own web address
if (!framed) {
  const midi = m => { for (const i of m.inputs.values()) i.onmidimessage = ({data: [s, n, v]}) => { const c = ch(); if ((s & 240) !== 144 || !v || !c) return; if (c.mode === 'keys') strike(c, n); else { const p = padMap()[(n - 36 + 1600) % 16]; if (p) strike(p[0], p[1]); } }; };
  navigator.requestMIDIAccess?.().then(m => { midi(m); m.onstatechange = () => midi(m); }).catch(() => {});
  if (navigator.mediaDevices?.getUserMedia) { $('mic').hidden = false; let mr; $('mic').onclick = async () => { if (mr) return mr.stop(); try { const st = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}), bits = []; mr = new MediaRecorder(st); mr.ondataavailable = e => bits.push(e.data); mr.onstop = async () => { st.getTracks().forEach(x => x.stop()); mr = null; $('mic').textContent = 'Record a sound'; $('mic').classList.remove('on'); try { const b = await rawCtx.decodeAudioData(await new Blob(bits).arrayBuffer()), d = new Date(); await importFiles([new File([wav(b)], `Recording ${d.getHours()}.${String(d.getMinutes()).padStart(2, '0')}.${String(d.getSeconds()).padStart(2, '0')}.wav`)]); } catch { toast('That recording was too short to use.'); } }; mr.start(); $('mic').textContent = 'Stop recording'; $('mic').classList.add('on'); } catch { toast('The microphone is blocked or missing.'); } }; }
}
addEventListener('resize', () => U.tab === 'sound' && ch() && drawWave(ch()));

/* ---------- Start ---------- */
open(template('boom')); renderLib(); render();
(async () => {
  try { const all = await req((await db()).transaction('sounds').objectStore('sounds').openCursor ? (await db()).transaction('sounds').objectStore('sounds').getAllKeys() : []); for (const id of all) { const m = /^u:([^/]*)\/(.*)$/.exec(id); if (m && !sounds.has(id)) sounds.set(id, {id, name: m[2].split('/').pop().replace(/\.\w+$/, ''), pack: m[1], root: 60}); } } catch {}
  U.keys = !!await dbGet('kv', 'typing'); (await dbGet('kv', 'fav') || []).forEach(x => favs.add(x)); const j = await dbGet('kv', 'project'); if (j && !undo.length) try { open(JSON.parse(j)); } catch {}
  renderLib(); render();
})();
window.crateTest = {U, render, DEV, mkDev, PRESETS, bounce, get P() { return P; }, sounds, onsets, load};
}
