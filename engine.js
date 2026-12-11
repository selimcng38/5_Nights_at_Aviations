/* PARALEL engine — you normally never need to edit this file.
   Story, characters, backgrounds and settings all live in story.js. */
{
const G = window.GAME;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- storage (per browser) ---------- */
const store = {
  get(k, d){ try { const v = localStorage.getItem('paralel.' + k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem('paralel.' + k, JSON.stringify(v)); } catch(e){} }
};
/* Persistent "notebook": survives loading saves and rewinding. Used by the aware system. */
const P = Object.assign({rewinds:0, reloads:0, timelines:0, seen:{}, coins:0, wm:{}, wmUsed:[], wmCur:{}, lore:{}}, store.get('persist', {}));
const saveP = () => store.set('persist', P);

/* ---------- script parser ---------- */
const CMDS = ['music','chat','call','return','phone','stare','bg','show','hide','clear','news','headline','cutscene','choice','set','jump','pov','poem','ending','end','name'];
const tokens = s => s.match(/"[^"]*"|\S+/g) || [];
const unq = t => t && t[0] === '"' ? t.slice(1, -1) : t;
const errors = [];
function parse(src){
  const labels = {}; let cur = null, lastChoice = null, lastChat = null;
  src.split('\n').forEach((raw, n) => {
    let line = raw.trim();
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('==')) { cur = line.slice(2).trim(); labels[cur] = []; lastChoice = null; lastChat = null; return; }
    if (line[0] === '>') {
      if (!lastChat) { errors.push('Satır ' + (n+1) + ': chat olmadan mesaj'); return; }
      let r = line.slice(1).trim(), mc = null;
      if (r[0] === '?') { const sp = r.indexOf(' '); mc = r.slice(1, sp); r = r.slice(sp + 1).trim(); }
      const t = tokens(r); lastChat.msgs.push({who: t[0], text: unq(t[1] || ''), cond: mc}); return;
    }
    if (!cur) return;
    if (line[0] === '*') {
      if (!lastChoice) { errors.push('Satır ' + (n+1) + ': choice olmadan seçenek'); return; }
      const t = tokens(line.slice(1).trim());
      const opt = {text: unq(t[0]), fx: [], to: null};
      for (let i = 1; i < t.length; i++) { if (t[i] === '->') opt.to = t[++i]; else opt.fx.push(t[i]); }
      lastChoice.opts.push(opt); return;
    }
    let cond = null;
    if (line[0] === '?') { const sp = line.indexOf(' '); cond = line.slice(1, sp); line = line.slice(sp + 1).trim(); }
    const t = tokens(line), w = t[0], c = {cond, line: n + 1};
    lastChoice = null; lastChat = null;
    if (w[0] === '"') { c.op = 'say'; c.who = null; c.text = unq(w); }
    else if (CMDS.includes(w)) {
      c.op = w; c.args = t.slice(1).map(unq);
      if (w === 'chat') { c.title = c.args[0]; c.members = c.args[1] || ''; c.msgs = []; lastChat = c; }
      if (w === 'choice') { c.key = t[1] === 'key'; c.prompt = unq(t[c.key ? 2 : 1] || ''); c.opts = []; lastChoice = c; }
    } else {
      const q = t.findIndex(x => x[0] === '"');
      if (q < 0) { errors.push('Satır ' + (n+1) + ': tırnak içinde metin yok'); return; }
      c.op = 'say'; c.who = w; c.expr = q > 1 ? t[1] : null; c.text = unq(t[q]);
    }
    labels[cur].push(c);
  });
  // check every jump target exists
  Object.values(labels).flat().forEach(c => {
    const targets = c.op === 'jump' ? [c.args[0]] : c.op === 'choice' ? c.opts.map(o => o.to).filter(Boolean) : [];
    targets.forEach(tg => { if (!labels[tg]) errors.push('Satır ' + c.line + ': "' + tg + '" sahnesi bulunamadı'); });
  });
  return labels;
}
const L = parse(G.script);
window.PARALEL_ERRORS = errors;

/* ---------- state ---------- */
const fresh = () => ({label:'start', ip:0, name:G.defaultName, pov:'player', bg:null, spr:{}, day:'', unite:0, selfish:0,
  aff:{}, flags:{}, newFlags:[], heads:[], poem:null, cps:[], route:null, stack:[]});
let S = fresh();
let mode = 'title';
const erasure = () => Math.max(0, S.selfish - S.unite);

function val(k){
  switch (k) {
    case 'rewinds': return P.rewinds;
    case 'reloads': return P.reloads;
    case 'aware': return P.rewinds + P.reloads;
    case 'timelines': return P.timelines;
    case 'unite': case 'birlik': return S.unite;
    case 'selfish': case 'bencil': return S.selfish;
    case 'erasure': case 'silinme': return erasure();
  }
  return S.aff[k] || 0;
}
function test(c){
  if (!c) return true;
  if (c.includes('&')) return c.split('&').every(test);
  const neg = c[0] === '!'; if (neg) c = c.slice(1);
  let r = false;
  const m = c.match(/^(\w+):(\w+)$/);
  if (m) {
    const [, k, v] = m;
    r = k === 'flag' ? !!S.flags[v] : k === 'seen' ? (v === 'any' ? Object.keys(P.seen).length > 0 : !!P.seen[v])
      : k === 'poem' ? S.poem === v : k === 'pov' ? S.pov === v : false;
  } else {
    const n = c.match(/^(\w+)(>=|<=|==|>|<)(-?\d+)$/);
    if (n) { const a = val(n[1]), b = +n[3]; r = {'>=':a>=b, '<=':a<=b, '==':a==b, '>':a>b, '<':a<b}[n[2]]; }
    else toast('Hatalı koşul: ' + c);
  }
  return neg ? !r : r;
}
const interp = s => String(s).replace(/\{name\}/g, S.name);
/* Erasure: on the selfish path, legends' names start breaking apart in the paper and name tags */
function garble(str){
  const e = erasure(); if (e < 2) return str;
  Object.values(G.chars).filter(c => c.legend).forEach(c => c.name.split(' ').forEach(w => {
    const r = e >= 3 ? '▇'.repeat(w.length) : w.replace(/[aeiouıöüAEIOUİÖÜ]/g, '▇');
    str = str.split(w).join(r);
  }));
  return str;
}
const fill = s => garble(interp(s));

/* ---------- drawing ---------- */
function drawBg(){
  const b = G.bgs[S.bg] || {}, el = $('#bg'), lab = $('#bglabel');
  el.style.filter = b.filter || '';
  if (b.img) { el.style.background = 'center/cover no-repeat url("' + b.img + '")'; lab.hidden = true; }
  else { el.style.background = b.css || '#2a3550'; lab.hidden = !S.bg; lab.textContent = (b.label || S.bg || '') + ' · fotoğraf bekleniyor'; }
}
function drawHud(){
  $('#daychip').textContent = S.day || '';
  $('#povchip').textContent = S.pov !== 'player' && G.chars[S.pov] ? 'Oynanan: ' + G.chars[S.pov].name : '';
}
function photoFor(ch, expr){
  if (ch.images && ch.images[expr]) return ch.images[expr];
  if (ch.photo) return ch.photo.replace('{expr}', expr);
  return null;
}
function drawSpr(speaker){
  const box = $('#sprites'), ids = Object.keys(S.spr), e = erasure();
  box.dataset.n = ids.length;
  box.querySelectorAll('.spr').forEach(el => { if (!S.spr[el.dataset.id]) el.remove(); });
  ids.forEach((id, i) => {
    const s = S.spr[id], ch = G.chars[id] || {};
    let el = box.querySelector('.spr[data-id="' + id + '"]');
    if (!el) { el = document.createElement('div'); el.className = 'spr'; el.dataset.id = id; box.appendChild(el); }
    if (el.dataset.expr !== s.expr) {
      el.dataset.expr = s.expr;
      const src = photoFor(ch, s.expr);
      if (src) {
        el.innerHTML = '<img alt="' + esc(ch.name) + '" src="' + esc(src) + '">';
        el.querySelector('img').onerror = () => { el.innerHTML = face(id, s.expr); };
      } else el.innerHTML = face(id, s.expr);
    }
    el.style.order = i;
    el.classList.toggle('dim', !!speaker && speaker !== id);
    el.classList.toggle('talk', speaker === id);
    el.style.opacity = ch.legend ? Math.max(.25, 1 - e * .2) : 1;
  });
}
function addSpr(id, expr){
  const ids = Object.keys(S.spr);
  if (ids.length >= (G.maxOnScreen || 4)) delete S.spr[ids[0]];
  S.spr[id] = {expr};
}
/* Placeholder sprite until real photos exist */
function face(id, expr){
  const ch = G.chars[id] || {}, col = ch.color || '#888', hair = ch.hair || '#2b2118', skin = ch.skin || '#f1cfae';
  const short = 'M48 120 Q46 50 100 50 Q154 50 152 120 Q142 84 100 84 Q58 84 48 120Z';
  const style = ch.hairStyle || 'short';
  const back = style === 'long' ? '<path fill="' + hair + '" d="M44 122 Q42 46 100 46 Q158 46 156 122 L160 200 Q138 184 140 132 L60 132 Q62 184 40 200Z"/>' : '';
  const front = {
    short, long: short,
    bun: short + ' M78 40 a22 20 0 1 0 44 0 a22 20 0 1 0 -44 0Z',
    cap: 'M44 108 Q48 50 100 50 Q152 50 156 108 Q100 92 44 108Z M36 106 L164 106 L160 116 L40 116Z',
    thin: 'M50 108 Q60 66 100 64 Q140 66 150 108 Q130 82 100 82 Q70 82 50 108Z'
  }[style] || short;
  const eyes = (y = 122, dx = 0) => '<circle cx="' + (80 + dx) + '" cy="' + y + '" r="5"/><circle cx="' + (120 + dx) + '" cy="' + y + '" r="5"/>';
  const F = {
    notr: eyes() + '<path fill="none" d="M88 154 L112 154"/>',
    mutlu: '<path fill="none" d="M72 124 Q80 114 88 124 M112 124 Q120 114 128 124"/><path fill="none" d="M84 148 Q100 166 116 148"/>',
    uzgun: eyes(124) + '<path fill="none" d="M70 110 L88 104 M112 104 L130 110 M86 160 Q100 148 114 160"/>',
    kizgin: eyes(124) + '<path fill="none" d="M70 104 L90 112 M110 112 L130 104 M86 158 Q100 150 114 158"/>',
    saskin: '<circle cx="80" cy="122" r="9" fill="#fff"/><circle cx="120" cy="122" r="9" fill="#fff"/><circle cx="80" cy="122" r="4"/><circle cx="120" cy="122" r="4"/><path fill="none" d="M70 102 Q80 95 90 102 M110 102 Q120 95 130 102"/><ellipse cx="100" cy="158" rx="7" ry="10"/>',
    gergin: eyes() + '<path fill="none" d="M70 106 L90 109 M110 109 L130 106 M84 156 q4 -5 8 0 t8 0 t8 0 t8 0"/><path d="M152 94 q9 13 0 19 q-9 -6 0 -19Z" fill="#7cc4ff" stroke="none"/>',
    dusunceli: eyes(118, 6) + '<path fill="none" d="M110 100 L130 95 M94 156 L113 151"/>'
  };
  return '<svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMax meet" role="img" aria-label="' + esc((ch.name || id) + ', ' + expr) + '">'
    + '<path d="M16 300 Q16 206 100 200 Q184 206 184 300Z" fill="' + col + '"/>' + back
    + '<rect x="86" y="166" width="28" height="42" rx="10" fill="' + skin + '"/>'
    + '<ellipse cx="100" cy="122" rx="52" ry="60" fill="' + skin + '"/>'
    + '<path fill="' + hair + '" d="' + front + '"/>'
    + '<g fill="#2b2b2b" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">' + (F[expr] || F.notr) + '</g>'
    + '<text x="100" y="284" text-anchor="middle" font-size="12" font-weight="600" fill="#fff" font-family="Archivo,sans-serif">' + esc(id + '_' + expr) + '</text></svg>';
}

/* ---------- runner ---------- */
const cmd = () => (L[S.label] || [])[S.ip];
function run(){
  for (let guard = 0; guard < 5000; guard++) {
    const c = cmd();
    if (!c) { toast('Senaryo "' + S.label + '" sahnesinde bitti. Bir jump veya end ekleyin.'); return; }
    if (!test(c.cond)) { S.ip++; continue; }
    if (exec(c) === 'wait') return;
  }
}
function next(){ S.ip++; run(); }
function goto(lbl){
  if (!L[lbl]) { toast('Eksik sahne: ' + lbl); return; }
  S.label = lbl; S.ip = 0; run();
}
function exec(c){
  const a = c.args || [];
  switch (c.op) {
    case 'bg': S.bg = a[0]; drawBg(); break;
    case 'show': if (!S.spr[a[0]]) addSpr(a[0], a[1] || 'notr'); else S.spr[a[0]].expr = a[1] || S.spr[a[0]].expr; drawSpr(); break;
    case 'hide': delete S.spr[a[0]]; drawSpr(); break;
    case 'clear': S.spr = {}; drawSpr(); break;
    case 'set': S.flags[a[0]] = true; S.newFlags.push(a[0]); break;
    case 'headline': S.heads.push(a[0]); break;
    case 'jump': goto(a[0]); return 'wait';
    case 'call': S.stack = S.stack || []; S.stack.push({label:S.label, ip:S.ip + 1}); goto(a[0]); return 'wait';
    case 'return': { const r = (S.stack || []).pop(); if (!r) { toast('return without call'); S.ip++; break; } S.label = r.label; S.ip = r.ip; run(); return 'wait'; }
    case 'phone': phone(a[0], a[1]); return 'wait';
    case 'chat': groupChat(c); return 'wait';
    case 'music': S.music = a[0] === 'off' ? null : a[0]; Music.play(S.music); break;
    case 'stare': stare(a[0], a[1]); return 'wait';
    case 'say': say(c); return 'wait';
    case 'choice': choice(c); return 'wait';
    case 'news': news(a[0], a[1]); return 'wait';
    case 'cutscene': cutscene(a[0], a[1]); return 'wait';
    case 'pov': povSwitch(a[0]); return 'wait';
    case 'poem': poem(); return 'wait';
    case 'name': askName(); return 'wait';
    case 'ending': {
      const E = G.endings;
      S.route = S.unite >= E.goodMin ? 'good' : S.selfish >= E.badMin ? 'bad' : 'neutral';
      goto('ending_' + S.route); return 'wait';
    }
    case 'end': endCard(a[0] || S.route); return 'wait';
  }
  S.ip++;
}


/* ---------- voice blips (Undertale style): short beeps while text types ---------- */
const Blip = (() => {
  let ac = null, on = store.get('blips', true);
  function play(pitch, wave){
    if (!on) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') { ac.resume().catch(() => {}); return; }
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = wave || 'square'; o.frequency.value = pitch * (0.94 + Math.random() * 0.12);
      g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.06);
    } catch(e) {}
  }
  return { play, toggle(){ on = !on; store.set('blips', on); return on; }, get on(){ return on; } };
})();
let voice = null;

/* ---------- music: one looping track at a time, crossfades between scenes ---------- */
/* Every track is downloaded once in the background (in story order) and kept in memory,
   so a scene change switches songs instantly instead of waiting for the network.
   Each track keeps its own player and continues where it left off. */
const Music = (() => {
  let cur = null, el = null, want = null, started = false;
  const VOL = .45, blobs = {}, players = {}, fades = new Map();
  const fade = (a, to, ms, done) => { const from = a.volume, t0 = performance.now(), tok = {}; fades.set(a, tok);
    const step = () => { if (fades.get(a) !== tok) return; const k = Math.min(1, (performance.now() - t0) / ms); a.volume = Math.max(0, Math.min(1, from + (to - from) * k)); if (k < 1) requestAnimationFrame(step); else if (done) done(); }; step(); };
  const srcOf = id => (G.music || {})[id];
  function player(id){
    const src = srcOf(id); if (!src) return null;
    let p = players[src];
    if (!p) { p = players[src] = new Audio(blobs[src] || src); p.loop = true; p.preload = 'auto'; p.volume = 0; }
    else if (blobs[src] && p.src !== blobs[src] && p.paused) { const t = p.currentTime; p.src = blobs[src]; try { p.currentTime = t; } catch(e) {} }
    return p;
  }
  function play(id){
    want = id;
    if (id === cur && el) { if (Blip.on && el.paused) { el.play().catch(() => {}); fade(el, VOL, 500); } return; }
    if (el) { const old = el; fade(old, 0, 600, () => old.pause()); }
    el = null; cur = id;
    if (!id || !Blip.on) return;
    const p = player(id); if (!p) return;
    el = p; if (p.ended) p.currentTime = 0;
    const r = p.play(); if (r) r.catch(() => {});
    fade(p, VOL, 800);
  }
  async function preload(){
    if (started || location.protocol === 'file:') return; started = true;
    const order = [], add = s => { if (s && !order.includes(s)) order.push(s); };
    add(srcOf(want));
    for (const m of (G.script || '').matchAll(/^music (\w+)/gm)) add(srcOf(m[1]));
    Object.values(G.music || {}).forEach(add);
    for (const src of order) {
      try { const r = await fetch(src); if (r.ok) blobs[src] = URL.createObjectURL(await r.blob()); } catch(e) {}
    }
  }
  return {
    play,
    stop(){ play(null); },
    resume(){ preload(); if (el && el.paused && Blip.on) el.play().catch(() => {}); else if (!el && want && Blip.on) { cur = null; play(want); } },
    mute(on){ if (!on) { if (el) el.pause(); } else { cur = null; play(want); } }
  };
})();
document.addEventListener('pointerdown', () => Music.resume(), {capture: true});

/* ---------- dialogue ---------- */
let typer = null, full = '';
function say(c){
  mode = 'say';
  let who = c.who, ch = null, name = '', color = G.player.color;
  if (who === 'me') {
    const pc = G.chars[S.pov];
    name = S.pov === 'player' ? S.name : pc.name; color = S.pov === 'player' ? G.player.color : pc.color;
  } else if (who) {
    ch = G.chars[who];
    if (!ch) { toast('Bilinmeyen karakter "' + who + '" (satır ' + c.line + ')'); name = who; }
    else { name = ch.legend ? garble(ch.name) : ch.name; color = ch.color; }
  }
  if (ch && who !== S.pov) { if (!S.spr[who]) addSpr(who, c.expr || 'notr'); else if (c.expr) S.spr[who].expr = c.expr; }
  drawSpr(who === 'me' ? '__me' : ch ? who : null);
  $('#box').hidden = false;
  const tag = $('#nametag'); tag.textContent = name; tag.style.boxShadow = 'inset 0 -4px 0 ' + (who === 'me' ? G.player.color : color);
  $('#text').classList.toggle('narr', !who);
  const vc = who === 'me' ? (S.pov === 'player' ? G.player : G.chars[S.pov]) : ch;
  voice = who ? {pitch: (vc && vc.voice) || 300, wave: (vc && vc.wave) || 'square'} : null;
  type(interp(c.text));
}
function type(str){
  clearInterval(typer); typer = null; full = str;
  const el = $('#text'); el.textContent = ''; $('#more').hidden = true;
  if (reduce) { el.textContent = str; $('#more').hidden = false; return; }
  let i = 0;
  typer = setInterval(() => {
    i += 2; el.textContent = str.slice(0, i);
    if (voice && i % 4 === 0 && /\S/.test(str[i - 1] || '')) Blip.play(voice.pitch, voice.wave);
    if (i >= str.length) { clearInterval(typer); typer = null; $('#more').hidden = false; }
  }, 22);
}
function advance(){
  if (mode !== 'say') return;
  if (typer) { clearInterval(typer); typer = null; $('#text').textContent = full; $('#more').hidden = false; return; }
  next();
}

/* ---------- choices + timeline checkpoints ---------- */
function choice(c){
  mode = 'choice';
  const last = S.cps[S.cps.length - 1];
  if (!(last && last.label === S.label && last.ip === S.ip && last.chose == null)) {
    const {cps, ...rest} = S;
    S.cps.push({label:S.label, ip:S.ip, day:S.day, prompt:interp(c.prompt), key:c.key, snap:clone(rest), chose:null});
  }
  clearInterval(typer); typer = null; drawSpr(null);
  $('#box').hidden = false; $('#nametag').textContent = '';
  const tx = $('#text'); tx.classList.add('narr'); tx.textContent = interp(c.prompt); $('#more').hidden = true;
  $('#box').classList.add('choosing');
  const el = $('#choices');
  el.dataset.k = c.key ? '1' : '';
  el.innerHTML = c.opts.map((o, i) => '<button class="opt" data-i="' + i + '">' + esc(interp(o.text)) + '</button>').join('');
  el.hidden = false;
  el.onclick = e => { e.stopPropagation(); const b = e.target.closest('.opt'); if (b) pick(c.opts[+b.dataset.i]); };
  autosave();
}
function pick(o){
  $('#choices').hidden = true; $('#box').classList.remove('choosing');
  const cp = S.cps[S.cps.length - 1]; cp.chose = interp(o.text);
  cp.side = o.fx.some(f => f === 'birlik' || f === 'unite') ? 'birlik' : o.fx.some(f => f === 'bencil' || f === 'selfish') ? 'bencil' : null;
  o.fx.forEach(f => {
    if (f === 'unite' || f === 'birlik') S.unite++;
    else if (f === 'selfish' || f === 'bencil') S.selfish++;
    else if (f.startsWith('flag:')) { const k = f.slice(5); S.flags[k] = true; S.newFlags.push(k); }
    else { const m = f.match(/^(\w+)([+-]\d+)$/); if (m) S.aff[m[1]] = (S.aff[m[1]] || 0) + (+m[2]); else toast('Bilinmeyen etki: ' + f); }
  });
  if (o.to) goto(o.to); else next();
}
function rewind(i){
  const cps = S.cps.slice(0, i);
  S = Object.assign(clone(S.cps[i].snap), {cps});
  P.rewinds++; saveP();
  closeOverlay(); $('#choices').hidden = true;
  redraw(); flash(); run();
}
function flash(){ const st = $('#stage'); st.classList.remove('rw'); void st.offsetWidth; st.classList.add('rw'); }

/* ---------- overlays ---------- */
let acts = {};
function overlay(html, cls, handlers, focus = true){
  const o = $('#overlay'); o.className = cls || ''; o.innerHTML = html; o.hidden = false; acts = handlers || {};
  if (focus) { const f = o.querySelector('input,button:not([disabled])'); if (f) f.focus({preventScroll:true}); }
}
function closeOverlay(){ const o = $('#overlay'); o.hidden = true; o.innerHTML = ''; acts = {}; }
$('#overlay').addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled && acts[b.dataset.act]) acts[b.dataset.act](b);
});

function news(day, today){
  mode = 'overlay'; autosave();
  S.day = day; drawHud();
  const heads = [...S.heads, ...S.newFlags.map(f => G.headlines[f]).filter(Boolean)].map(fill);
  S.heads = []; S.newFlags = [];
  const m = String(day).match(/^(\d+)\./), n = m ? +m[1] : 0;
  const showPaper = () => paper(n, day, today, heads);
  if (n && G.calendar) alarm(n, () => calendar(n, showPaper)); else showPaper();
}
const DAYN = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
function dayInfo(n){ const c = G.calendar; return c.days[n - 1] || {}; }
function alarm(n, cb){
  const d = dayInfo(n); let beeps = 0;
  const t = setInterval(() => { if (beeps++ < 8) { Blip.play(1046, 'square'); setTimeout(() => Blip.play(1046, 'square'), 140); } }, 700);
  const svg = `<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fa7d9"/><stop offset=".55" stop-color="#f5c6a5"/><stop offset="1" stop-color="#ffe2b8"/></linearGradient>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ddd0"/><stop offset="1" stop-color="#d6c4b2"/></linearGradient>
    <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b67c4f"/><stop offset=".08" stop-color="#a06a40"/><stop offset="1" stop-color="#6e4428"/></linearGradient>
    <linearGradient id="clk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b4a63"/><stop offset="1" stop-color="#1c2536"/></linearGradient>
    <radialGradient id="lcdg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#ff5a4e" stop-opacity=".55"/><stop offset="1" stop-color="#ff5a4e" stop-opacity="0"/></radialGradient>
    <linearGradient id="ray" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6dc" stop-opacity=".55"/><stop offset="1" stop-color="#fff6dc" stop-opacity="0"/></linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>
  <rect width="1600" height="900" fill="url(#wall)"/>
  <rect x="880" y="70" width="560" height="430" rx="10" fill="#f4ede4"/><rect x="900" y="90" width="520" height="390" fill="url(#sky)"/>
  <circle cx="1270" cy="400" r="70" fill="#fff3cf" opacity=".9" filter="url(#soft)"/>
  <path d="M900 400 Q1000 360 1110 395 T1420 380 V480 H900Z" fill="#c9a6b8" opacity=".55"/>
  <rect x="1155" y="90" width="10" height="390" fill="#f4ede4"/><rect x="900" y="280" width="520" height="10" fill="#f4ede4"/>
  <path d="M860 60 Q900 280 850 520 L800 520 Q840 280 800 60Z" fill="#8fb3d9"/><path d="M1460 60 Q1420 280 1470 520 L1520 520 Q1480 280 1520 60Z" fill="#8fb3d9"/>
  <polygon points="900,90 1420,90 1100,900 300,900" fill="url(#ray)"/>
  <rect x="0" y="560" width="1600" height="340" fill="url(#desk)"/><rect x="0" y="556" width="1600" height="10" fill="#c9915f"/>
  <g transform="translate(150 470)"><rect width="260" height="110" rx="6" fill="#e86f5a"/><rect y="12" width="260" height="10" fill="#f4ede4" opacity=".7"/><rect x="10" y="-22" width="240" height="30" rx="4" fill="#5d8fce"/></g>
  <g transform="translate(1260 420)"><path d="M20 140 L110 140 L100 60 L30 60Z" fill="#c5714c"/><path d="M65 60 C30 10 0 0 10 -20 C50 -10 60 20 65 50 C70 10 90 -30 125 -25 C120 5 90 20 65 60Z" fill="#6aa86a"/></g>
  <ellipse cx="800" cy="700" rx="330" ry="40" fill="#000" opacity=".25" filter="url(#soft)"/>
  <g class="clock"><rect x="500" y="420" width="600" height="290" rx="46" fill="url(#clk)"/><rect x="500" y="420" width="600" height="40" rx="20" fill="#56698a" opacity=".5"/>
    <rect x="550" y="470" width="500" height="190" rx="18" fill="#140708"/><rect x="550" y="470" width="500" height="190" rx="18" fill="url(#lcdg)"/>
    <text class="lcd" x="800" y="610" text-anchor="middle" font-family="'Pixelify Sans',monospace" font-size="150" fill="#ff5a4e">07:00</text>
    <text x="1030" y="500" text-anchor="end" font-family="Archivo,sans-serif" font-size="22" fill="#ff8a7e" opacity=".8">ALARM</text>
    <rect x="610" y="404" width="90" height="20" rx="6" fill="#2a3446"/><rect x="900" y="404" width="90" height="20" rx="6" fill="#2a3446"/></g>
  <g class="beeps" stroke="#f2c230" stroke-width="10" stroke-linecap="round" fill="none"><path d="M460 470 l-50 -30 M450 540 h-60 M460 610 l-50 30"/><path d="M1140 470 l50 -30 M1150 540 h60 M1140 610 l50 30"/></g>
  <text class="biptext" x="300" y="380" font-family="'Pixelify Sans',monospace" font-size="64" fill="#e3423a" transform="rotate(-12 300 380)">BİP!</text>
  <text class="biptext b2" x="1180" y="360" font-family="'Pixelify Sans',monospace" font-size="64" fill="#e3423a" transform="rotate(10 1180 360)">BİP!</text>
</svg>`;
  overlay('<div class="scene-wrap al">' + svg + '<div class="scene-cap"><b>' + esc(d.long || '') + '</b><span>' + esc(G.calendar.alarmText || 'Uyan.') + '</span><button class="btn" data-act="go">Alarmı kapat</button></div></div>', 'bare',
    {go: () => { clearInterval(t); closeOverlay(); cb(); }});
}
function calendar(n, cb){
  const c = G.calendar, start = c.firstWeekday || 2, cells = [];
  const dmap = {}; c.days.forEach((d, i) => dmap[d.d] = i + 1);
  for (let k = 1; k < start; k++) cells.push(null);
  for (let d = 1; d <= (c.monthDays || 30); d++) cells.push(d);
  const W = 86, H = 66, X0 = 505, Y0 = 400;
  const heads = ['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'].map((w, i) => `<text x="${X0 + i * W + W / 2}" y="${Y0 - 18}" text-anchor="middle" font-size="22" font-weight="700" fill="${i > 4 ? '#c0392b' : '#45506a'}" font-family="Archivo,sans-serif">${w}</text>`).join('');
  const grid = cells.map((d, idx) => {
    if (!d) return '';
    const col = idx % 7, row = Math.floor(idx / 7), x = X0 + col * W, y = Y0 + row * H, k = dmap[d];
    const wk = k ? `<rect x="${x + 3}" y="${y + 3}" width="${W - 6}" height="${H - 6}" rx="8" fill="${d === c.days[c.days.length - 1].d ? '#fff1c2' : '#e3edf9'}"/>` : '';
    const mark = k && k <= n ? `<g class="${k === n ? 'xdraw' : ''}" stroke="#d63a2f" stroke-width="7" stroke-linecap="round"><path pathLength="100" d="M${x + 18} ${y + 12} L${x + W - 18} ${y + H - 12}"/><path pathLength="100" d="M${x + W - 18} ${y + 12} L${x + 18} ${y + H - 12}"/></g>` : '';
    const last = d === c.days[c.days.length - 1].d ? `<ellipse cx="${x + W / 2}" cy="${y + H / 2}" rx="44" ry="34" fill="none" stroke="#2f6fd0" stroke-width="4" stroke-dasharray="6 5"/><text x="${x + W / 2}" y="${y + H + 26}" text-anchor="middle" font-family="'Caveat',cursive" font-size="30" fill="#2f6fd0">son gün!</text>` : '';
    return wk + `<text x="${x + W / 2}" y="${y + 43}" text-anchor="middle" font-size="30" font-weight="${k ? 800 : 500}" fill="${col > 4 ? '#c0392b' : (k ? '#1d2a44' : '#7a8396')}" font-family="Archivo,sans-serif">${d}</text>` + last + mark;
  }).join('');
  const left = c.days.length - n;
  const svg = `<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
  <defs><linearGradient id="cw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efe3d3"/><stop offset="1" stop-color="#d9c6b0"/></linearGradient>
    <linearGradient id="cr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7e0" stop-opacity=".6"/><stop offset="1" stop-color="#fff7e0" stop-opacity="0"/></linearGradient>
    <filter id="sh"><feGaussianBlur stdDeviation="10"/></filter></defs>
  <rect width="1600" height="900" fill="url(#cw)"/>
  <polygon points="0,0 520,0 1300,900 300,900" fill="url(#cr)"/>
  <rect x="470" y="150" width="680" height="740" rx="14" fill="#000" opacity=".22" filter="url(#sh)" transform="translate(14 18)"/>
  <rect x="470" y="150" width="680" height="740" rx="14" fill="#fbf8f2"/>
  <rect x="470" y="150" width="680" height="170" rx="14" fill="#1d5fae"/><rect x="470" y="300" width="680" height="20" fill="#1d5fae"/>
  <path d="M470 320 H1150" stroke="#f2c230" stroke-width="6"/>
  <text x="810" y="245" text-anchor="middle" font-family="'Playfair Display',serif" font-size="72" font-weight="900" fill="#fff">HAZİRAN</text>
  <text x="810" y="290" text-anchor="middle" font-family="Archivo,sans-serif" font-size="24" fill="#cfe0f5">okulun son haftası</text>
  <circle cx="810" cy="120" r="12" fill="#5a4a3a"/><path d="M810 120 L640 152 M810 120 L980 152" stroke="#5a4a3a" stroke-width="4"/>
  <rect x="${X0 - 6}" y="${Y0 + 3 * H - 2}" width="${7 * W + 12}" height="${H + 4}" rx="10" fill="none" stroke="#f2c230" stroke-width="5"/>
  ${heads}${grid}
  <text x="1230" y="560" font-family="'Caveat',cursive" font-size="64" fill="#1d5fae" transform="rotate(-6 1230 560)">${left ? left + ' gün kaldı' : 'bugün!'}</text>
</svg>`;
  overlay('<div class="scene-wrap">' + svg + '<div class="scene-cap"><b>' + esc(dayInfo(n).long || '') + '</b><span>' + (left ? left + ' gün kaldı.' : 'Okulun son günü.') + '</span><button class="btn" data-act="go">Gazeteyi al</button></div></div>', 'bare', {go: () => { closeOverlay(); cb(); }});
}
function paper(n, day, today, heads){
  const pp = (G.papers || {})[n] || {}, d = n ? dayInfo(n) : {};
  const list = heads.slice();
  if (!list.length) list.push(fill(pp.lead || G.quietHeadline));
  const [lead, ...rest] = list;
  const key = P.timelines + '-' + n, done = P.wm[key];
  const puzzle = n && G.wordPool ? '<div class="pz"><b>Günün bulmacası · Kelime eşleştirme</b><span>' + (done != null ? 'Bugünkü bulmacayı çözdün: +' + done + ' jeton' : 'Havacılık terimlerini anlamlarıyla eşleştir, jeton kazan. Jetonlarla ana menüdeki Arşiv\'den gizli yazılar açılır.') + '</span>'
    + (done == null ? '<button class="btn" data-act="wm">Bulmacayı çöz</button>' : '') + '</div>' : '';
  overlay('<div class="paper' + (n ? ' long' : '') + '"><h1 class="mast">' + esc(G.paperName) + '</h1>'
    + '<div class="dateline"><span>' + esc(d.long || day) + '</span><span>' + esc(n ? day : '') + '</span><span>' + esc(G.paperTag) + '</span></div>'
    + '<h2 class="lead">' + esc(lead) + '</h2>'
    + (pp.body ? '<div class="pcols"><div class="pbody">' + pp.body.map(p => '<p>' + esc(fill(p)) + '</p>').join('') + '</div><aside>'
        + (rest.length ? '<b>Kısa kısa</b><ul>' + rest.map(h => '<li>' + esc(h) + '</li>').join('') + '</ul>' : '')
        + (pp.notices ? '<b>Okul duyuruları</b><ul>' + pp.notices.map(h => '<li>' + esc(fill(h)) + '</li>').join('') + '</ul>' : '') + '</aside></div>'
      : (rest.length ? '<ul>' + rest.map(h => '<li>' + esc(h) + '</li>').join('') + '</ul>' : ''))
    + (today ? '<div class="today"><b>Bugün:</b> ' + esc(fill(today)) + '</div>' : '')
    + puzzle
    + '<button class="btn" data-act="go">Devam</button></div>', '',
    {go: () => { closeOverlay(); next(); }, wm: () => wordMatch(n, () => paper(n, day, today, heads))});
}
function wordMatch(n, back){
  const key = P.timelines + '-' + n;
  if (P.wm[key] != null) { back(); return; }
  let picks = P.wmCur[key];
  if (!picks) {
    let free = G.wordPool.filter(p => !P.wmUsed.includes(p.w));
    if (free.length < 5) { P.wmUsed = []; free = G.wordPool.slice(); }
    picks = shuffle(free).slice(0, 5).map(p => p.w);
    P.wmCur[key] = picks; P.wmUsed.push(...picks); saveP();
  }
  const items = picks.map(w => G.wordPool.find(p => p.w === w));
  const L = shuffle(items.slice()), R = shuffle(items.slice());
  const ok = new Set(); let sel = null, miss = 0, wrong = null;
  const render = () => overlay('<div class="card wide wm"><div class="muted">Günün bulmacası</div><h2>Kelime eşleştirme</h2><p class="muted">Bir kelimeye, sonra anlamına dokun. Her doğru eşleşme 10 jeton. Hiç hata yapmazsan +10 bonus.</p>'
    + '<div class="wm-grid"><div class="wm-col">' + L.map(p => '<button class="wm-w' + (ok.has(p.w) ? ' ok' : '') + (sel === p.w ? ' sel' : '') + '" data-act="w" data-w="' + esc(p.w) + '"' + (ok.has(p.w) ? ' disabled' : '') + '>' + esc(p.w) + '</button>').join('')
    + '</div><div class="wm-col">' + R.map(p => '<button class="wm-d' + (ok.has(p.w) ? ' ok' : '') + (wrong === p.w ? ' bad' : '') + '" data-act="d" data-w="' + esc(p.w) + '"' + (ok.has(p.w) ? ' disabled' : '') + '>' + esc(p.d) + '</button>').join('') + '</div></div>'
    + '<p class="muted">Doğru: ' + ok.size + '/5 · Hata: ' + miss + '</p></div>', '', h, false);
  const h = {
    w: b => { sel = b.dataset.w; wrong = null; render(); },
    d: b => {
      if (!sel) return;
      if (b.dataset.w === sel) { ok.add(sel); sel = null; wrong = null; } else { miss++; wrong = b.dataset.w; }
      if (ok.size === 5) finish(); else render();
    }
  };
  const finish = () => {
    const pts = 50 + (miss === 0 ? 10 : 0);
    P.coins += pts; P.wm[key] = pts; delete P.wmCur[key]; saveP();
    overlay('<div class="card"><div class="muted">Bulmaca çözüldü</div><h2>+' + pts + ' jeton</h2><p>' + (miss ? miss + ' hata yaptın.' : 'Hiç hata yapmadın, bonus kazandın!') + ' Toplam jetonun: ' + P.coins + '.</p>'
      + '<p class="muted">Yarın yeni bir bulmaca gelecek. Jetonlarla ana menüdeki Arşiv\'den gizli yazılar açabilirsin.</p><div class="row"><button class="btn" data-act="back">Gazeteye dön</button></div></div>', '', {back});
  };
  render();
}
function shop(view){
  const lore = G.lore || [];
  if (view) {
    const it = lore.find(x => x.id === view);
    overlay('<div class="card lore"><div class="muted">Arşiv</div><h2>' + esc(it.title) + '</h2>' + it.text.map(p => '<p>' + esc(p) + '</p>').join('')
      + '<div class="row"><button class="btn ghost" data-act="back">Arşive dön</button></div></div>', '', {back: () => shop()});
    return;
  }
  const size = p => p >= 200 ? 'Çok uzun' : p >= 100 ? 'Uzun' : p >= 50 ? 'Orta' : 'Kısa';
  overlay('<div class="card wide shop"><div class="shop-top"><div><div class="muted">Dijital arşiv</div><h2>Arşiv</h2></div><div class="coins">' + P.coins + ' jeton</div></div>'
    + '<p class="muted">Jetonlar her sabah gazetedeki kelime eşleştirmeden kazanılır (günde bir kez). Yazılar oyunu değiştirmez, ama dünyanın sırlarını anlatır.</p>'
    + '<div class="shop-list">' + lore.map(it => {
        const own = P.lore[it.id];
        return '<div class="item' + (own ? ' own' : '') + '"><div><b>' + esc(own ? it.title : (it.label || it.title)) + '</b><div class="muted">' + esc(own ? it.teaser : (it.hint || it.teaser)) + ' · ' + size(it.price) + '</div></div>'
          + (own ? '<button class="btn" data-act="read" data-id="' + it.id + '">Oku</button>'
                 : '<button class="btn" data-act="buy" data-id="' + it.id + '"' + (P.coins < it.price ? ' disabled' : '') + '>' + it.price + ' jeton</button>') + '</div>';
      }).join('') + '</div><div class="row"><button class="btn ghost" data-act="close">Kapat</button></div></div>', '', {
    read: b => shop(b.dataset.id),
    buy: b => { const it = lore.find(x => x.id === b.dataset.id); if (P.coins >= it.price) { P.coins -= it.price; P.lore[it.id] = true; saveP(); shop(it.id); } },
    close: () => { closeOverlay(); titleScreen(); }
  });
}
function cutscene(id, desc){
  mode = 'overlay';
  const src = (G.cutscenes || {})[id];
  const done = () => { closeOverlay(); next(); };
  overlay(src
    ? '<div class="cut"><video src="' + esc(src) + '" autoplay playsinline></video><button class="btn skip" data-act="go">Geç</button></div>'
    : '<div class="cut"><div class="reel"><div class="k">Ara sahne · ' + esc(id) + '</div><p>' + esc(interp(desc || '')) + '</p><div class="k">Çekilecek · dosya adı: cutscenes/' + esc(id) + '.webm</div></div><button class="btn" data-act="go">Devam</button></div>',
    'bare', {go: done});
  const v = $('#overlay video');
  if (v) { v.onended = done; v.onerror = () => toast('Video oynatılamadı: ' + src); }
}
function povSwitch(id){
  mode = 'overlay';
  if (id !== 'player' && !G.chars[id]) { toast('Bilinmeyen pov karakteri: ' + id); next(); return; }
  S.pov = id; delete S.spr[id]; drawSpr(); drawHud();
  const name = id === 'player' ? S.name : G.chars[id].name, color = id === 'player' ? '#fff' : G.chars[id].color;
  let fired = false;
  const done = () => { if (fired) return; fired = true; clearTimeout(t); closeOverlay(); next(); };
  overlay('<div class="pov"><div class="k">' + (id === 'player' ? 'Tekrar sendesin' : 'Şimdi oynadığın karakter') + '</div><div class="n" style="color:' + color + '">' + esc(name) + '</div><button class="btn" data-act="go">Devam</button></div>', 'bare', {go: done});
  const t = setTimeout(done, 2800);
}

function phone(who, text){
  mode = 'overlay';
  const ch = G.chars[who] || {name: who};
  overlay('<div class="phone"><div class="ph-top"><span class="ph-dot"></span><b>' + esc(G.phoneSender && G.phoneSender[who] || ch.name) + '</b><span class="muted2">şimdi</span></div>'
    + '<div class="msg">' + esc(interp(text)) + '</div><button class="btn" data-act="go">Kapat</button></div>', '', {go: () => { closeOverlay(); next(); }});
}
function stare(id, ex){
  mode = 'overlay'; ex = ex || 'notr';
  const ch = G.chars[id] || {}, src = photoFor(ch, ex);
  const pic = src ? '<img alt="" src="' + esc(src) + '">' : face(id, ex);
  overlay('<div class="stare"><div class="stare-pic">' + pic + '</div><button class="btn stare-go" data-act="go">Devam</button></div>', 'bare', {go: () => { closeOverlay(); next(); }}, false);
}

function groupChat(c){
  mode = 'overlay';
  const msgs = c.msgs.filter(m => test(m.cond));
  let i = 0;
  const bub = (m, k) => {
    if (m.who === 'sys') return '<div class="gc-sys">' + esc(interp(m.text)) + '</div>';
    if (m.who === 'typing') return k === i ? '<div class="gc-typing">' + esc(m.text) + ' yazıyor<span>...</span></div>' : '';
    if (m.who === 'seen') return '<div class="gc-seen">' + esc(m.text) + '</div>';
    const me = m.who === 'me', ch = G.chars[m.who] || {};
    const prev = msgs[k - 1], same = prev && prev.who === m.who;
    return '<div class="gc-m' + (me ? ' me' : '') + (same ? ' cont' : '') + '">' + (!me && !same ? '<b style="color:' + (ch.color || '#555') + '">' + esc(ch.name || m.who) + '</b>' : '')
      + '<span>' + esc(interp(m.text)) + '</span></div>';
  };
  const render = () => {
    const done = i >= msgs.length - 1;
    overlay('<div class="gc-wrap"><div class="gc" data-act="nx"><div class="gc-top"><div class="gc-av">' + esc((c.title || '?').slice(0, 1)) + '</div><div><b>' + esc(c.title) + '</b><small>' + esc(c.members) + '</small></div></div>'
      + '<div class="gc-list">' + msgs.slice(0, i + 1).map(bub).join('') + '</div>'
      + '<div class="gc-foot">' + (done ? '<button class="btn" data-act="go">Telefonu kapat</button>' : '<span>Devam etmek için dokun</span>') + '</div></div></div>', 'bare',
      {nx: () => { if (i < msgs.length - 1) { i++; const m = msgs[i]; if (m.who !== 'sys' && m.who !== 'seen') Blip.play(m.who === 'me' ? 520 : 700, 'sine'); render(); } },
       go: () => { closeOverlay(); next(); }}, false);
    const l = $('#overlay .gc-list'); if (l) l.scrollTop = l.scrollHeight;
  };
  render();
}

/* ---------- 0. GECE ---------- */
let n0ac = null;
function bell(when){
  if (!Blip.on) return;
  try {
    if (!n0ac) n0ac = new (window.AudioContext || window.webkitAudioContext)();
    const t = n0ac.currentTime + when;
    [[196, .22], [392, .08], [587, .05]].forEach(([f, v]) => {
      const o = n0ac.createOscillator(), g = n0ac.createGain(); o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + 2.6);
      o.connect(g); g.connect(n0ac.destination); o.start(t); o.stop(t + 2.7);
    });
  } catch(e) {}
}

/* Summer-night ambience, generated live: crickets, distant cars, the odd cat fight */
function summerNight(file){
  if (!Blip.on) return { stop(){} };
  let bgA = null;
  if (file) { try { bgA = new Audio(file); bgA.loop = true; bgA.volume = 1; bgA.play().catch(() => {}); } catch(e) {} }
  let ac; try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch(e) { return { stop(){} }; }
  const out = ac.createGain(); out.gain.value = .9; out.connect(ac.destination);
  const noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = noise.getChannelData(0);
  for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
  const ivs = [];
  const chirp = (t, f, pan, vol) => {
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null; if (p) { p.pan.value = pan; p.connect(out); }
    for (let k = 0; k < 3; k++) {
      const o = ac.createOscillator(), g = ac.createGain(), s = t + k * .045;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + .008); g.gain.exponentialRampToValueAtTime(.0001, s + .035);
      o.connect(g); g.connect(p || out); o.start(s); o.stop(s + .05);
    }
  };
  const crickets = Array.from({length: 14}, () => ({f: 3800 + Math.random() * 1400, pan: Math.random() * 2 - 1, vol: .006 + Math.random() * .014, per: .55 + Math.random() * .7, next: 0}));
  if (!bgA) ivs.push(setInterval(() => { const now = ac.currentTime;
    crickets.forEach(c => { if (c.next < now) c.next = now + Math.random() * .3; while (c.next < now + .3) { chirp(c.next, c.f, c.pan, c.vol); c.next += c.per * (.9 + Math.random() * .2); } }); }, 150));
  const car = () => { const t = ac.currentTime + .1, dur = 5 + Math.random() * 4;
    const src = ac.createBufferSource(); src.buffer = noise; src.loop = true;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = .7;
    const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + Math.random() * .04, t + dur * .45); g.gain.linearRampToValueAtTime(0, t + dur);
    src.connect(lp); lp.connect(g); g.connect(out); src.start(t); src.stop(t + dur + .1); };
  const yowl = (t, f0, len, pan) => {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), bp = ac.createBiquadFilter();
    const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
    o.type = 'sawtooth'; o2.type = 'triangle'; lfo.frequency.value = 6 + Math.random() * 3; lg.gain.value = 18;
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.7, t + len * .5); o.frequency.linearRampToValueAtTime(f0 * .9, t + len);
    o2.frequency.setValueAtTime(f0 * 2.01, t); o2.frequency.linearRampToValueAtTime(f0 * 3.3, t + len * .5); o2.frequency.linearRampToValueAtTime(f0 * 1.8, t + len);
    bp.type = 'bandpass'; bp.frequency.value = 1100; bp.Q.value = 1.4;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.03, t + .15); g.gain.setValueAtTime(.03, t + len - .2); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(bp); o2.connect(bp); bp.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(out); } else g.connect(out);
    [o, o2, lfo].forEach(x => { x.start(t); x.stop(t + len + .05); });
  };
  const catFight = () => { const t = ac.currentTime + .1, pan = Math.random() * 1.6 - .8;
    yowl(t, 420, 2.2, pan); yowl(t + 1.4, 560, 1.6, pan + .1); yowl(t + 2.6, 380, 2.4, pan - .1); yowl(t + 3.6, 620, 1.1, pan); };
  const loop = (fn, min, max) => { const go = () => { fn(); ivs.push(setTimeout(go, (min + Math.random() * (max - min)) * 1000)); }; ivs.push(setTimeout(go, (min * .5 + Math.random() * min) * 1000)); };
  if (!bgA) loop(car, 9, 22); loop(catFight, 45, 95);
  return { stop(){ ivs.forEach(x => { clearTimeout(x); clearInterval(x); });
    if (bgA) { const b = bgA; let v = b.volume; const f = setInterval(() => { v -= .06; if (v <= 0) { clearInterval(f); b.pause(); } else b.volume = v; }, 120); } try { out.gain.linearRampToValueAtTime(0, ac.currentTime + 1.5); setTimeout(() => ac.close(), 1800); } catch(e) {} } };
}
function night0(){
  const N = G.night0; mode = 'overlay'; Music.play('menu');
  let page = 0, math = false, phoneOpen = false, unread = 0, shown = 0, bi = 0, ended = false, testDone = false, capDone = null;
  const ans = {}, msgs = [], timers = [];
  const amb = summerNight(N.ambience); let clock = null;
  const scene = `<svg class="scene" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
    <radialGradient id="lamp" cx=".5" cy=".1" r=".9"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
    <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1633"/><stop offset="1" stop-color="#25335c"/></linearGradient>
    <linearGradient id="ndesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a4428"/><stop offset="1" stop-color="#2a1a10"/></linearGradient><radialGradient id="vig" cx=".45" cy=".45" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient></defs>
    <rect width="1600" height="900" fill="#141c33"/>
    <rect x="1080" y="80" width="420" height="380" rx="8" fill="#2a2f45"/><rect x="1096" y="96" width="388" height="348" fill="url(#nsky)"/>
    <circle cx="1390" cy="170" r="34" fill="#f3f0dc"/><circle cx="1404" cy="160" r="30" fill="url(#nsky)"/>
    <g fill="#fff" opacity=".8"><circle cx="1160" cy="150" r="2"/><circle cx="1230" cy="230" r="1.5"/><circle cx="1320" cy="300" r="2"/><circle cx="1440" cy="350" r="1.5"/><circle cx="1180" cy="380" r="1.5"/></g>
    <rect x="1286" y="96" width="8" height="348" fill="#2a2f45"/>
    <rect x="0" y="600" width="1600" height="300" fill="url(#ndesk)"/>
    <polygon points="250,120 120,600 900,600 520,120" fill="url(#lamp)"/>
    <path d="M300 120 h220 l-40 -60 h-140z" fill="#c9a24a"/><rect x="398" y="120" width="10" height="480" fill="#8a7040"/><ellipse cx="403" cy="600" rx="90" ry="16" fill="#6a5430"/>
    <rect x="80" y="560" width="220" height="44" rx="4" fill="#3d5a8a"/><rect x="96" y="530" width="190" height="34" rx="4" fill="#8a3d3d"/>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 .8  0 0 0 .07 0"/></filter>
    <filter id="bloom"><feGaussianBlur stdDeviation="24"/></filter>
    <ellipse cx="410" cy="300" rx="420" ry="360" fill="#ffcf73" opacity=".18" filter="url(#bloom)"/>
    <ellipse cx="1290" cy="270" rx="230" ry="200" fill="#7fa2e6" opacity=".16" filter="url(#bloom)"/>
    <rect width="1600" height="900" filter="url(#grain)"/>
    <rect width="1600" height="900" fill="url(#vig)"/>
  </svg>`;
  overlay('<div class="n0">' + (N.bg ? '<div class="n0-bg" style="background-image:url(' + esc(N.bg) + ')"></div>' : scene)
    + '<div class="n0-hw">' + esc(N.homework) + '</div>'
    + '<div class="n0-book" id="n0book"></div>'
    + '<button class="n0-notif" id="n0notif" data-act="ph" hidden></button>'
    + '<div class="n0-phone" id="n0phone" hidden><div class="gc" data-act="nx"><div class="gc-top"><div class="gc-av">A</div><div><b>' + esc(N.chatTitle) + '</b><small id="n0mem">' + esc(N.chatMembers) + '</small></div></div>'
    + '<div class="gc-list" id="n0list"></div><div class="gc-foot" id="n0foot"></div></div></div>'
    + '<div class="n0-cap" id="n0cap" data-act="cap" hidden></div><div class="n0-dark" id="n0dark"></div></div>', 'bare', {
      pg: b => { page = +b.dataset.p; book(); },
      ans: b => { ans[b.dataset.q] = +b.dataset.a; book(); if (!testDone && Object.keys(ans).length === N.quiz.length) { testDone = true; check(); } },
      ph: () => { phoneOpen = true; $('#n0notif').hidden = true; $('#n0phone').hidden = false; if (!shown && msgs.length) shown = 1; chat(); },
      nx: () => { if (shown < msgs.length) { shown++; const m = msgs[shown - 1]; if (m[0] !== 'sys') Blip.play(m[0] === 'me' ? 520 : 700, 'sine'); chat(); check(); } },
      bk: () => { phoneOpen = false; $('#n0phone').hidden = true; const left = unreadCount(); if (left) notif(N.chatTitle + ' · ' + left + ' okunmamış mesaj', 'Okumaya devam etmek için dokun'); },
      cap: () => { if (capDone) { const f = capDone; capDone = null; f(); } },
      ann: () => { const f = capDone; capDone = null; if (f) f(); }
    }, false);
  const pageHTML = k => {
    const P_ = N.pages[k]; let body;
    if (P_.quiz) body = P_.quiz.map(qi => { const q = N.quiz[qi];
        return '<div class="n0-q"><b>' + (qi + 1) + '. ' + esc(q.q) + '</b>' + q.a.map((a, ai) => '<button class="n0-opt' + (ans[qi] === ai ? ' on' : '') + '" data-act="ans" data-q="' + qi + '" data-a="' + ai + '">' + 'ABCD'[ai] + ') ' + esc(a) + '</button>').join('') + '</div>'; }).join('')
        + (k === N.pages.length - 1 ? '<p class="n0-small">' + Object.keys(ans).length + ' / ' + N.quiz.length + ' soru cevaplandı</p>' : '');
    else body = (P_.img ? '<figure class="n0-fig"><img alt="" src="' + esc(P_.img) + '"><figcaption>' + esc(P_.title) + '</figcaption></figure>' : '') + P_.text.map(t => '<p>' + esc(t) + '</p>').join('');
    return '<div class="pg ' + (k % 2 ? 'r' : 'l') + '"><div class="n0-head">' + esc(N.bookTitle) + '</div><h2>' + esc(P_.title) + '</h2><div class="n0-body">' + body + '</div><div class="pno">' + P_.no + '</div></div>';
  };
  const book = () => {
    const el = $('#n0book'); if (!el) return;
    if (math) { el.className = 'n0-book closed'; el.innerHTML = '<div class="n0-math"><div>MATEMATİK 9</div><small>Ders kitabı · Ünite 4: Üslü ifadeler</small></div>'; return; }
    const wide = matchMedia('(min-width: 820px)').matches, step = wide ? 2 : 1;
    const first = wide ? page - page % 2 : page, last = N.pages.length - 1;
    el.className = 'n0-book' + (wide ? ' spread' : '');
    el.innerHTML = '<div class="bk">' + pageHTML(first) + (wide && first + 1 <= last ? pageHTML(first + 1) : '') + '</div>'
      + '<div class="n0-nav"><button class="btn ghost" data-act="pg" data-p="' + Math.max(0, first - step) + '"' + (first ? '' : ' disabled') + ' aria-label="Önceki sayfa">‹</button>'
      + N.pages.map((x, k) => '<button class="n0-dot' + (k === first || (wide && k === first + 1) ? ' on' : '') + '" data-act="pg" data-p="' + k + '">' + x.no + '</button>').join('')
      + '<button class="btn ghost" data-act="pg" data-p="' + Math.min(last, first + step) + '"' + (first + step <= last ? '' : ' disabled') + ' aria-label="Sonraki sayfa">›</button></div>';
  };
  addEventListener('resize', () => { if ($('#n0book')) book(); });
  const bub = (m, k) => {
    const [who, text] = m;
    if (who === 'sys') return '<div class="gc-sys">' + esc(interp(text)) + '</div>';
    const me = who === 'me', ch = G.chars[who] || {}, prev = msgs[k - 1], same = prev && prev[0] === who;
    return '<div class="gc-m' + (me ? ' me' : '') + (same ? ' cont' : '') + '">' + (!me && !same ? '<b style="color:' + (ch.color || '#555') + '">' + esc(ch.name || who) + '</b>' : '') + '<span>' + esc(interp(text)) + '</span></div>';
  };
  const unreadCount = () => msgs.slice(shown).filter(m => m[0] !== 'sys').length;
  const chat = () => { const l = $('#n0list'), f = $('#n0foot'); if (!l) return;
    l.innerHTML = shown ? msgs.slice(0, shown).map(bub).join('') : '<div class="gc-sys">Henüz mesaj yok.</div>'; l.scrollTop = l.scrollHeight;
    const more = shown < msgs.length;
    f.innerHTML = (more ? '<span>Devam etmek için dokun</span>' : '<span>' + (bi < N.bursts.length ? 'Yeni mesaj bekleniyor…' : '') + '</span>')
      + '<button class="btn' + (more ? ' ghost' : '') + '" data-act="bk">Kitaba dön</button>'; };
  const notif = (title, preview, act) => { const n = $('#n0notif'); if (!n) return; n.dataset.act = act || 'ph';
    n.innerHTML = '<b>' + esc(title) + '</b><span>' + esc(preview) + '</span>'; n.hidden = false; n.classList.remove('pulse'); void n.offsetWidth; n.classList.add('pulse'); };
  const deliver = () => {
    if (ended || bi >= N.bursts.length) return;
    const b = N.bursts[bi++]; if (bi >= N.bursts.length) timers.push(setTimeout(check, 6000)); msgs.push(...b); Blip.play(700, 'sine');
    if (phoneOpen) { if (!shown) shown = 1; chat(); } else { const last = b[b.length - 1];
      notif(N.chatTitle + ' · ' + unreadCount() + ' yeni mesaj', ((G.chars[last[0]] || {}).name || (last[0] === 'me' ? 'Sen' : '')) + ': ' + interp(last[1])); }
  };
  timers.push(setTimeout(() => { deliver(); timers.push(setInterval(deliver, N.every * 1000)); }, N.firstAfter * 1000));
  const check = () => { if (!ended && testDone && bi >= N.bursts.length && shown >= msgs.length) { ended = true; timers.push(setTimeout(midnight, 1400)); } };
  const cap = (t, auto) => new Promise(res => { const c = $('#n0cap'); c.textContent = t; c.hidden = false; capDone = () => { c.hidden = true; res(); }; if (auto) timers.push(setTimeout(() => { if (capDone) capDone(); capDone = null; }, auto)); });
  const wait = ms => new Promise(r => timers.push(setTimeout(r, ms)));
  async function midnight(){
    timers.forEach(t => { clearTimeout(t); clearInterval(t); });
    Music.stop();
    let played = false;
    if (N.clockSound && Blip.on) { try { clock = new Audio(N.clockSound); clock.loop = true; clock.volume = .9; clock.play().catch(() => {}); played = true; } catch(err) {} }
    if (!played) for (let k = 0; k < 12; k++) bell(k * 0.9);
    await cap(N.midnight[0], 6000);
    await cap(N.midnight[1]);
    const root = $('#overlay .n0'); root.classList.add('glitch'); await wait(900); root.classList.remove('glitch');
    msgs.length = 0; $('#n0mem').textContent = N.chatMembersAfter; chat(); math = true; book();
    $('#n0notif').hidden = true;
    for (const t of N.after) await cap(t);
    await wait(900); Blip.play(880, 'sine');
    notif(N.announceTitle + ' · 1 yeni mesaj', N.announce[0], 'ann');
    await new Promise(r => { capDone = r; });
    $('#n0notif').hidden = true;
    const card = document.createElement('div'); card.className = 'n0-ann';
    card.innerHTML = '<div class="phone"><div class="ph-top"><span class="ph-dot"></span><b>' + esc(N.announceTitle) + '</b><span class="muted2">00.01</span></div>' + N.announce.map(t => '<div class="msg">' + esc(t) + '</div>').join('') + '<button class="btn" data-act="ann">Telefonu kapat</button></div>';
    root.appendChild(card);
    await new Promise(r => { capDone = r; });
    card.remove(); $('#n0phone').hidden = true;
    $('#n0dark').classList.add('on'); await wait(4200);
    credits();
  }
  function credits(){
    P.night0 = true; saveP(); amb.stop();
    let song = null; if (N.creditsSong && Blip.on) { try { song = new Audio(N.creditsSong); song.volume = .9; song.play().catch(() => {}); } catch(err) {} } if (clock) { const c = clock; let v = c.volume; const f = setInterval(() => { v -= .08; if (v <= 0) { clearInterval(f); c.pause(); } else c.volume = v; }, 120); }
    overlay('<div class="credits"><div class="cr-roll">' + N.credits.map(([r, n, big]) => '<div class="cr-i' + (big ? ' big' : '') + '">' + (r ? '<small>' + esc(r) + '</small>' : '') + '<b>' + esc(n).replace(/(\d+)(?= Gece)/g, '<span class="num">$1</span>') + '</b></div>').join('') + '</div>'
      + '<button class="btn cr-btn" data-act="end">Ana menü</button></div>', 'bare', {end: () => { if (song) song.pause(); closeOverlay(); titleScreen(); }}, false);
  }
  book();
}
function shuffle(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function poem(){
  mode = 'overlay';
  const cfg = G.poem, rounds = cfg.rounds || 10, who = Object.keys(cfg.stickers);
  const tally = {}; who.forEach(k => tally[k] = 0);
  let round = 1, hop = null, page = [], finished = false;
  const deal = () => {
    const by = who.map(k => shuffle(cfg.words.filter(w => w.who === k)).slice(0, 4));
    page = shuffle([].concat(...by)).slice(0, 10);
  };
  const sticker = k => { const ch = G.chars[k] || {}, foc = (cfg.stickerFocus || {})[k], src = photoFor(ch, foc ? 'notr' : 'mutlu');
    const st = foc ? ' style="height:480%;transform:translate(-' + foc + '%,-13%)"' : '';
    return '<div class="stk' + (hop === k ? ' hop' : '') + '"><div class="stk-pic">' + (src ? '<img alt="" src="' + esc(src) + '"' + st + '>' : face(k, 'mutlu')) + '</div><span>' + esc(cfg.stickers[k]) + '</span></div>'; };
  const render = () => overlay('<div class="nb-desk"><div class="nb"><div class="nb-tabs"><i></i><i></i><i></i></div>'
    + '<div class="nb-left"><div class="nb-title">' + esc(cfg.title) + '</div><div class="nb-hint">' + esc(cfg.prompt) + '</div><div class="stks">' + who.map(sticker).join('') + '</div></div>'
    + '<div class="nb-ribbon"></div>'
    + '<div class="nb-right"><div class="nb-count">' + round + '/' + rounds + '</div><div class="nb-words">'
    + page.map((w, k) => '<button class="nbw" data-act="w" data-i="' + k + '">' + esc(w.w) + '</button>').join('') + '</div></div></div></div>', 'bare', h, false);
  const h = {
    w: b => {
      if (finished) return;
      const w = page[+b.dataset.i]; tally[w.who]++; hop = w.who;
      if (round >= rounds) {
        const win = who.slice().sort((a, c) => tally[c] - tally[a])[0];
        S.poem = win; S.aff[win] = (S.aff[win] || 0) + 1; finished = true;
        render(); setTimeout(() => { closeOverlay(); next(); }, 650); return;
      }
      round++; deal(); render();
    }
  };
  deal(); render();
}
function askName(){
  mode = 'overlay';
  overlay('<form class="card" id="nf"><h2>Sen kimsin?</h2><p class="muted">Bu zaman çizelgesindeki adın.</p><input id="nm" maxlength="16" autocomplete="off" placeholder="' + esc(G.defaultName) + '"><div class="row"><button class="btn" type="submit">Başla</button></div></form>', '', {});
  $('#nf').onsubmit = e => { e.preventDefault(); S.name = $('#nm').value.trim() || G.defaultName; closeOverlay(); next(); };
}
function endCard(r){
  mode = 'overlay'; P.seen[r] = true; P.last = r; saveP(); store.set('auto', null);
  const E = G.endingTitles[r] || {title: r, text: ''}, total = Object.keys(G.endingTitles).length, n = Object.keys(P.seen).length;
  overlay('<div class="card end"><div class="muted">Son bulundu · ' + n + '/' + total + '</div><h2>' + esc(E.title) + '</h2><p>' + esc(E.text) + '</p>'
    + '<div class="row"><button class="btn" data-act="tl">Zaman çizelgesini aç</button><button class="btn ghost" data-act="title">Ana menü</button></div></div>', '',
    {tl: () => timeline(() => endCard(r)), title: titleScreen});
}
function timeline(back){
  const prev = mode; mode = 'overlay';
  back = back || (() => { closeOverlay(); mode = prev; });
  const nodes = S.cps.length ? S.cps.map((c, i) => '<div class="node' + (c.side ? ' ' + c.side : '') + '"><div class="muted">' + esc(c.day || 'Giriş') + '</div>'
      + '<b>' + esc(c.prompt) + '</b><div>' + (c.chose != null ? 'Seçimin: ' + esc(c.chose) : '<i>Şu an karar veriliyor…</i>') + '</div>' + (c.side ? '<span class="side ' + c.side + '">' + (c.side === 'birlik' ? 'Birlik' : 'Bencil') + '</span>' : '')
      + '<button class="btn" data-act="rw" data-i="' + i + '">Buraya dön</button></div>').join('')
    : '<p class="muted">Henüz karar yok. Verdiğin her seçim burada görünür ve istediğine geri dönebilirsin.</p>';
  const seen = Object.entries(G.endingTitles).map(([k, v]) => '<span class="pill' + (P.seen[k] ? ' on' : '') + '">' + (P.seen[k] ? esc(v.title) : '???') + '</span>').join('');
  overlay('<div class="card wide"><h2>Zaman çizelgesi</h2><p class="muted">Herhangi bir karara geri dön ve o anı farklı yaşa.</p><div class="tl">' + nodes + '</div>'
    + '<div><b>Sonlar</b> ' + seen + '</div>'
    + '<p class="dev">Test verileri · birlik ' + S.unite + ' · bencil ' + S.selfish + ' · silinme ' + erasure() + ' · geri sarma ' + P.rewinds + ' · yükleme ' + P.reloads + ' · yeni oyun ' + P.timelines + '</p>'
    + '<div class="row"><button class="btn ghost" data-act="close">Kapat</button></div></div>', '', {rw: b => rewind(+b.dataset.i), close: back});
  const tl = $('#overlay .tl'); if (tl) tl.scrollLeft = tl.scrollWidth;
}
function slots(kind){
  const prev = mode; mode = 'overlay';
  const back = () => { closeOverlay(); mode = prev; };
  const list = [1, 2, 3].map(n => {
    const d = store.get('slot' + n, null);
    return '<div class="slot"><div><b>Yuva ' + n + '</b><div class="muted">' + (d ? esc(d.day || 'Giriş') + ' · ' + esc(d.when) : 'Boş') + '</div></div>'
      + '<button class="btn" data-act="go" data-n="' + n + '"' + (kind === 'load' && !d ? ' disabled' : '') + '>' + (kind === 'save' ? 'Buraya kaydet' : 'Yükle') + '</button></div>';
  }).join('');
  overlay('<div class="card"><h2>' + (kind === 'save' ? 'Oyunu kaydet' : 'Oyun yükle') + '</h2>' + list + '<div class="row"><button class="btn ghost" data-act="close">Kapat</button></div></div>', '', {
    go: b => {
      const n = b.dataset.n;
      if (kind === 'save') { store.set('slot' + n, {S, day:S.day, when:new Date().toLocaleString('tr-TR')}); toast('Kaydedildi: yuva ' + n); back(); }
      else { const d = store.get('slot' + n, null); if (d) loadState(d.S, true); }
    },
    close: back
  });
}
function autosave(){ store.set('auto', S); }
function loadState(state, counts){
  S = Object.assign(fresh(), state);
  if (counts) { P.reloads++; saveP(); }
  closeOverlay(); $('#title').hidden = true; $('#choices').hidden = true;
  redraw(); run();
}
function redraw(){ Music.play(S.music || null); $('#hud [data-act=snd]').textContent = Blip.on ? 'Ses' : 'Sessiz'; drawBg(); drawSpr(); drawHud(); $('#box').hidden = true; $('#hud').hidden = false; }


/* ---------- title ---------- */
/* Animated pixel scene: sunset normally, red moon after the bad ending */
const imgCache = {};
function getImg(src){ if (!imgCache[src]) { const i = new Image(); i.src = src; imgCache[src] = i; } return imgCache[src]; }
function rng(a){ return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
let sceneRAF = 0, sceneRO = null;
function titleScene(cv, night){
  cancelAnimationFrame(sceneRAF); if (sceneRO) sceneRO.disconnect();
  const ctx = cv.getContext('2d'), art = G.titleArt || {};
  const bimg = getImg(night ? art.night : art.sunset);
  const H = 236; let W = 400;
  const size = () => { const r = cv.getBoundingClientRect(); W = Math.max(140, Math.round(H * r.width / Math.max(1, r.height))); cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false; };
  size(); sceneRO = new ResizeObserver(size); sceneRO.observe(cv);
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const rnd = rng(night ? 13 : 7);
  const clouds = Array.from({length: 8}, () => ({x: rnd() * 700 - 100, y: 6 + rnd() * 80, w: 26 + rnd() * 54, v: .15 + rnd() * .35}));
  const stars = Array.from({length: 80}, () => ({x: rnd(), y: rnd() * .6, p: rnd() * 6.28}));
  const birds = Array.from({length: 4}, (_, i) => ({x: -30 - i * 9, y: 58 + (i % 2) * 6 - i * 2, ph: i}));
  const SUN = ['#2d1b5a','#4a2370','#6f2c78','#9a3476','#c6416f','#e85866','#fb7a5a','#ff9d5a','#ffbf6c','#ffdb8e'];
  const NIGHT = ['#050307','#0a0509','#10060c','#18070f','#220912','#2e0b15','#3c0d18','#4c101b'];
  function sky(cols){
    const n = cols.length, bh = H * .78 / n;
    for (let i = 0; i < n; i++) {
      R(0, i * bh, W, bh + 1, cols[i]);
      if (i < n - 1) { const y = Math.floor((i + 1) * bh) - 2; ctx.fillStyle = cols[i + 1];
        for (let x = i % 2; x < W; x += 2) ctx.fillRect(x, y, 1, 1);
        for (let x = (i + 1) % 2; x < W; x += 2) ctx.fillRect(x, y + 1, 1, 1); }
    }
    R(0, H * .78, W, H, cols[n - 1]);
  }
  function disc(cx, cy, r, colorAt, skip){
    for (let dy = -r; dy <= r; dy++) { if (skip && skip(dy)) continue; const hw = Math.floor(Math.sqrt(r * r - dy * dy)); R(cx - hw, cy + dy, hw * 2, 1, colorAt(dy)); }
  }
  function cloud(c, a, b){
    const x = Math.round(c.x), y = Math.round(c.y), w = c.w, h = Math.round(w * .34);
    const puffs = [[.18,.62,.42],[.42,.38,.62],[.68,.5,.52],[.86,.68,.34]];
    puffs.forEach(([px,py,pr]) => disc(Math.round(x + w * px), Math.round(y + h * py) + 2, Math.round(h * pr), () => b));
    R(x + w * .08, y + h * .62, w * .84, h * .5, b);
    puffs.forEach(([px,py,pr]) => disc(Math.round(x + w * px), Math.round(y + h * py), Math.round(h * pr), () => a));
    R(x + w * .08, y + h * .6, w * .84, h * .4, a);
  }
  function lerp(c1, c2, t){ const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
    const m = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
    return 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')'; }
  let last = 0, f = 0;
  function frame(t){
    if ($('#title').hidden) { if (sceneRO) sceneRO.disconnect(); return; }
    sceneRAF = requestAnimationFrame(frame);
    if (t - last < 90) return; last = t; f++;
    if (night) {
      sky(NIGHT);
      stars.forEach(s => { const a = .5 + .5 * Math.sin(f * .15 + s.p); if (a > .35) R(s.x * W, s.y * H, 1, 1, a > .85 ? '#ffd6d6' : '#7a4a55'); });
      const mx = W * .83, my = H * .19, mr = 24, pulse = .5 + .5 * Math.sin(f * .08);
      for (let k = 4; k >= 1; k--) { ctx.globalAlpha = (.05 + .04 * pulse) * (5 - k) / 4; disc(mx, my, mr + k * 6, () => '#ff1e2d'); }
      ctx.globalAlpha = 1;
      disc(mx, my, mr, dy => lerp('#ff4b4b', '#8c0a14', (dy + mr) / (2 * mr)));
      [[-8,-6,5],[6,4,7],[-3,10,3],[10,-10,3]].forEach(([dx,dy,r]) => disc(mx + dx, my + dy, r, () => '#a10e19'));
      clouds.forEach(c => { c.x += c.v * .6; if (c.x > W + 20) c.x = -c.w - 20; cloud(c, '#1b0810', '#2c0c16'); });
    } else {
      sky(SUN);
      const sx = W * .7, sy = H * .4, sr = 30, pulse = .5 + .5 * Math.sin(f * .1);
      for (let k = 4; k >= 1; k--) { ctx.globalAlpha = (.06 + .04 * pulse) * (5 - k) / 4; disc(sx, sy, sr + k * 7, () => '#ffd07a'); }
      ctx.globalAlpha = 1;
      disc(sx, sy, sr, dy => lerp('#fff3b8', '#ff6f5a', (dy + sr) / (2 * sr)),
        dy => { if (dy < 4) return false; const gap = 1 + Math.floor((dy - 4) / 9); return ((dy + Math.floor(f / 2)) % 7) < gap; });
      clouds.forEach(c => { c.x += c.v; if (c.x > W + 20) c.x = -c.w - 20; cloud(c, c.y < 40 ? '#c75a86' : '#ffb07a', c.y < 40 ? '#8f3f78' : '#e9786d'); });
      birds.forEach(b => { b.x += .9; if (b.x > W + 20) b.x = -40; const up = ((f + b.ph) >> 1) % 2;
        const bx = Math.round(b.x), by = Math.round(b.y + Math.sin((f + b.ph * 3) * .2) * 2);
        R(bx - 1, by, 3, 1, '#3a1f3d'); R(bx - 2, by + (up ? -1 : 1), 1, 1, '#3a1f3d'); R(bx + 2, by + (up ? -1 : 1), 1, 1, '#3a1f3d'); });
    }
    if (bimg.complete && bimg.naturalWidth) {
      const s = Math.max(W / bimg.naturalWidth, H / bimg.naturalHeight), bw = bimg.naturalWidth * s, bh = bimg.naturalHeight * s;
      ctx.drawImage(bimg, Math.round((W - bw) / 2), Math.round(H - bh), Math.round(bw), Math.round(bh));
    }
    if (night && f % 55 < 3) {  // glitch: a few slices jump sideways
      for (let i = 0; i < 4; i++) { const y = Math.floor(rnd() * H), h = 2 + Math.floor(rnd() * 10), dx = Math.round((rnd() - .5) * 16); ctx.drawImage(cv, 0, y, W, h, dx, y, W, h); }
    }
    if (reduce) cancelAnimationFrame(sceneRAF);
  }
  sceneRAF = requestAnimationFrame(frame);
}
function titleScreen(){
  mode = 'title'; closeOverlay(); clearInterval(typer);
  $('#choices').hidden = true; $('#box').hidden = true; $('#hud').hidden = true;
  const auto = store.get('auto', null), total = Object.keys(G.endingTitles).length, n = Object.keys(P.seen).length;
  const t = $('#title'); t.hidden = false;
  const night = P.last === 'bad';
  t.classList.toggle('night', night);
  t.innerHTML = '<canvas id="tcv" aria-hidden="true"></canvas>'
    + '<div class="top"><h1>' + esc(G.title).replace(/(\d+)/g, '<span class="num">$1</span>') + '</h1><p class="sub">' + esc(night && G.subtitleBad ? G.subtitleBad : G.subtitle) + '</p></div>'
    + '<div class="bottom"><div class="menu"><button data-t="new">Yeni zaman çizelgesi</button>' + (auto ? '<button data-t="cont">Devam et</button>' : '') + (P.seen.good && P.seen.neutral && P.seen.bad ? '<button data-t="n0" class="n0btn">0. Gece</button>' : '') + '<button data-t="load">Kayıtlı oyunu yükle</button><button data-t="shop">Arşiv · ' + P.coins + ' jeton</button>' + (FS.ok ? '<button data-t="fs">' + (FS.on() ? 'Tam ekrandan çık' : 'Tam ekran') + '</button>' : '') + '</div>'
    + '<div class="foot">Bulunan sonlar ' + n + '/' + total + '</div></div>';
  titleScene($('#tcv'), night);
  Music.play(night ? 'baslik_gece' : 'baslik');
}
$('#title').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  e.stopPropagation();
  if (b.dataset.t === 'new') { P.timelines++; saveP(); S = fresh(); $('#title').hidden = true; redraw(); run(); }
  else if (b.dataset.t === 'cont') loadState(store.get('auto', null), false);
  else if (b.dataset.t === 'load') slots('load');
  else if (b.dataset.t === 'shop') shop();
  else if (b.dataset.t === 'n0') night0();
  else if (b.dataset.t === 'fs') FS.toggle();
});

/* ---------- input ---------- */
$('#hud').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  e.stopPropagation();
  if (mode !== 'say' && mode !== 'choice') return;
  if (b.dataset.act === 'fs') { FS.toggle(); return; }
  if (b.dataset.act === 'snd') { const on = Blip.toggle(); b.textContent = on ? 'Ses' : 'Sessiz'; Music.mute(on); return; }
  ({timeline: () => timeline(), save: () => slots('save'), load: () => slots('load'), title: titleScreen})[b.dataset.act]();
});
$('#stage').addEventListener('click', () => advance());
/* Tam ekran: tarayıcı destekliyorsa (iPhone Safari desteklemez, buton gizlenir). F tuşu da çalışır. */
const FS = (() => {
  const d = document, el = d.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen, exit = d.exitFullscreen || d.webkitExitFullscreen;
  const on = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const sync = () => { const t = on() ? 'Tam ekrandan çık' : 'Tam ekran';
    d.querySelectorAll('[data-t="fs"]').forEach(b => b.textContent = t);
    d.querySelectorAll('[data-act="fs"] .fs-l').forEach(b => b.textContent = on() ? 'Pencere' : 'Tam ekran'); };
  ['fullscreenchange','webkitfullscreenchange'].forEach(ev => d.addEventListener(ev, sync));
  const ok = !!req && (d.fullscreenEnabled !== false || d.webkitFullscreenEnabled);
  if (!ok) d.querySelectorAll('[data-act="fs"]').forEach(b => b.remove());
  return { ok, on, toggle(){ try { const p = on() ? exit.call(d) : req.call(el, {navigationUI: 'hide'}); if (p && p.catch) p.catch(() => {}); } catch(e) {} } };
})();
document.addEventListener('keydown', e => { if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !(e.target.closest && e.target.closest('input,textarea'))) { FS.toggle(); return; } });
document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  if ((e.key === ' ' || e.key === 'Enter') && mode === 'say') { e.preventDefault(); advance(); }
});
let toastT = null;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3200); console.warn(msg); }

if (errors.length) { console.warn(errors.join('\n')); setTimeout(() => toast(errors.length + ' senaryo hatası: ' + errors[0]), 300); }
titleScreen();
}
