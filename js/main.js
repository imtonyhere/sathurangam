// Game flow: connects the rules, the computer player, the 3D board and the buttons.
import * as THREE from 'three';
import { Chess } from '../vendor/chess/chess.js';
import { createScene } from './scene.js';
import { buildShapes, buildMaterials } from './pieces.js';
import { loadFigures, loadSet, warriorMaterial, goreOn, inkOn } from './figures.js';
import { createCrow } from './crow.js';
import { createStrikes } from './strike.js';
import { giveEye, stir } from './eyes.js';
import { TYPES, SETS, BEASTS, formsOf } from './rig.js';
import { startSound, toggleSound, slide, land, weather, thunder, goreSound } from './sound.js';

const $ = (id) => document.getElementById(id);
const NAMES = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const SIDE = { w: 'White', b: 'Black' };
// Less motion leaves out the fights and the camera moves. Phones ask for it by themselves to save power, so the player decides, and is told when the device asks.
let motion = null; try { motion = localStorage.getItem('sathurangam-motion'); } catch { /* storage is off */ }
let calm = motion === 'less'; $('setup').motion.value = calm ? 'less' : 'full'; $('still').hidden = !!motion || !matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = $('view');

let world;
try { world = createScene(canvas, { calm }); } catch (e) {
  $('loading').textContent = 'This browser could not start 3D graphics. Try Chrome or Edge, with hardware acceleration switched on.';
  throw e;
}
const shapes = buildShapes(), materials = buildMaterials(world.u.time, world.blocks);
let warriors = null, strikes = null;
const plain = (d) => { for (const c of 'wb') for (const k of KINDS) if (designs[c][k] === d) designs[c][k] = '1'; };
// The design of every piece, for each army; 0 is Classic. Remembered on this computer.
const KINDS = ['k', 'q', 'b', 'n', 'r', 'p'], known = (k, d) => ['0', '1', '2', '3', ...(k === 'r' ? ['4'] : []), ...SETS].includes(d);
const army1 = (d) => Object.fromEntries(KINDS.map((k) => [k, d]));
// Every world has its own two armies. What the player changes is remembered for that world only.
const HOUSE = { rain: ['1', '3'], sun: ['8', '8'], storm: ['2', '9'], gallows: ['6', '6'], puppet: ['b', 'b'], blood: ['c', 'c'], comic: ['a', 'a'], ascii: ['5', '5'], pixel: ['7', '7'] };
const armies = Object.fromEntries(Object.entries(HOUSE).map(([w, [x, y]]) => [w, { w: army1(x), b: army1(y) }])), designs = { w: {}, b: {} };
const muster = (name) => { const A = armies[name] || armies.rain; designs.w = { ...A.w }; designs.b = { ...A.b }; }, setsOf = () => SETS.filter((d) => [...Object.values(designs.w), ...Object.values(designs.b)].includes(d));
try { // from before every world had its own: a yaali rook goes to the army it stands in
  const now = JSON.parse(localStorage.getItem('sathurangam-armies')), old = now || { rain: JSON.parse(localStorage.getItem('sathurangam-pieces')) };
  for (const w in armies) for (const c of 'wb') for (const k of KINDS) { let d = String(old?.[w]?.[c]?.[k]); if (!now && k === 'r' && d === '4') d = String(old[w][c].k); if (known(k, d)) armies[w][c][k] = d; }
} catch { /* nothing saved, or storage is off */ }
{ let l = null; try { l = localStorage.getItem('sathurangam-look'); } catch { /* storage is off */ } muster(armies[l] ? l : $('setup').look.value); }
try {
  warriors = await loadFigures([], (n, all) => { const mb = (x) => Math.ceil(x / 1e6); $('loading').textContent = `Bringing the statues: ${mb(n)}${all ? ' of ' + mb(all) : ''} MB`; }); // a set that cannot be fetched leaves its places to the Crusaders
  $('loading').textContent = 'Setting the board…';
  await Promise.all(setsOf().map((d) => loadSet(warriors, d).catch(() => plain(d))));
  try { sessionStorage.removeItem('sathurangam-again'); } catch { /* storage is off */ }
} catch (e) { console.warn('The statues could not be loaded.', e); warriors = null; await withoutStatues(e); }
let fault = ''; if (warriors) try { strikes = createStrikes(world, warriors); } catch (e) { console.warn('No fights.', e); fault = `This device could not prepare the fights (${e.message}).`; }
// Never plain chess without a word: the stored copy is thrown away and fetched anew once, and after that the player decides.
async function withoutStatues(e) {
  let again = true; try { again = !!sessionStorage.getItem('sathurangam-again'); sessionStorage.setItem('sathurangam-again', '1'); } catch { /* storage is off */ }
  const fresh = async () => { try { if (navigator.onLine) { await (await navigator.serviceWorker?.getRegistration())?.unregister(); for (const k of await caches.keys()) if (k.startsWith('sathurangam-')) await caches.delete(k); } } catch { /* nothing is stored */ } location.reload(); return new Promise(() => {}); };
  if (!again && navigator.onLine) return fresh();
  const box = document.createElement('div'), text = document.createElement('p'), why = document.createElement('small'), retry = document.createElement('button'), plainly = document.createElement('button');
  text.textContent = 'The statues did not arrive, so there would be no fights. Check the connection and try again.'; why.textContent = `Reason: ${e.message}`; retry.textContent = 'Try again'; retry.className = 'primary'; plainly.textContent = 'Play with plain pieces';
  box.append(text, why, retry, plainly); $('loading').replaceChildren(box); retry.focus(); retry.onclick = () => { retry.disabled = true; fresh(); }; await new Promise((go) => { plainly.onclick = go; });
}
// Statue materials are reused from game to game; each one keeps its own blood. 16 pieces and up to 8 promotions.
const stones = warriors && { w: Array.from({ length: 24 }, () => warriorMaterial('w', world.u.time, world.blocks)), b: Array.from({ length: 24 }, () => warriorMaterial('b', world.u.time, world.blocks)) };

// ---- Board positions -----------------------------------------------------------------------
const place = (sq) => new THREE.Vector3(sq.charCodeAt(0) - 97 - 3.5, 0, 3.5 - (sq[1] - 1));
const squareAt = (x, z) => (Math.abs(x) < 4 && Math.abs(z) < 4 ? 'abcdefgh'[Math.floor(x + 4)] + (8 - Math.floor(z + 4)) : null);
// Captured pieces stand beside the board, next to the player who took them.
const tray = (color, n) => {
  const s = color === 'b' ? 1 : -1;
  return new THREE.Vector3(s * (5.25 + 0.72 * Math.floor(n / 8)), 0, s * (3.5 - (n % 8) * 0.72));
};

let setup = { mode: 'ai', level: 'medium', you: 'w', strikes: 'on', blood: 'on' };
const design = (color, type) => (warriors && designs[color][type] !== '0' ? designs[color][type] : 0);

// ---- Pieces --------------------------------------------------------------------------------
// Fights that happened, by move number: c a capture, p a promotion. dead holds what is left of the fallen.
const fought = new Set(), dead = new Map(), remains = strikes?.remains;
const stonesNow = (but) => [...onBoard.values()].filter((m) => m !== but && m.position.y < 0.3).map((m) => ({ x: m.position.x, z: m.position.z, r: TYPES[m.userData.design]?.base[0] || 0.34 }));
let crow = null;
const army = new THREE.Group();
world.scene.add(army);
// The weapon each piece holds is drawn by lot at the start of a game, and it kills with that one. The two bishops, knights and rooks of an army never hold the same.
const lots = new Map();
function lot(id) {
  if (!lots.has(id)) { const twin = 'abcdefgh'[7 - 'abcdefgh'.indexOf(id[0])] + id.slice(1); lots.set(id, /^[abcfgh][18]$/.test(id) && lots.has(twin) ? (lots.get(twin) + 0.5) % 1 : Math.random()); }
  return lots.get(id);
}
// Who stands where: every piece is known by the square it started from; a promoted one is a new piece.
function whoIsWho() {
  const at = new Map(), fell = [], pawns = []; for (const f of 'abcdefgh') for (const r of '1278') at.set(f + r, f + r);
  const shift = (a, b) => { at.set(b, at.get(a)); at.delete(a); };
  for (const h of game.history({ verbose: true })) {
    if (h.captured) { const sq = h.isEnPassant() ? h.to[0] + h.from[1] : h.to; fell.push(at.get(sq)); at.delete(sq); } else fell.push(null);
    pawns.push(at.get(h.from)); shift(h.from, h.to); if (h.promotion) at.set(h.to, at.get(h.to) + '+' + h.promotion);
    if (h.isKingsideCastle()) shift('h' + h.from[1], 'f' + h.from[1]); else if (h.isQueensideCastle()) shift('a' + h.from[1], 'd' + h.from[1]);
  }
  return { at, fell, pawns };
}
const formOf = (design, x) => { const list = formsOf(design); return list[Math.floor(x * list.length)]; };
let used = { w: 0, b: 0 }, onBoard = new Map(), taken = { w: [], b: [] };
function newPiece(type, color, i, stone, chance = 0) { // chance: which weapon, from 0 to 1, or its full name
  const d = design(color, type), n = used[color]++, form = typeof chance === 'string' ? chance : d ? formOf(type + d, chance) : type + '0';
  const m = new THREE.Mesh(d ? warriors[form] : shapes[type], d ? (stone?.userData.own ? stone : stones[color][n % 24]) : materials[color][n % 8]);
  m.castShadow = m.receiveShadow = true;
  m.userData = { type, color, design: form };
  // Black faces White, with a small natural turn so no two stand exactly alike. Warriors are sculpted facing the other way.
  m.rotation.y = ((color === 'b') !== !!d ? Math.PI : 0) + Math.sin(i * 7.3) * 0.05;
  m.userData.shape = m.geometry; m.userData.far = d ? warriors[form + '-far'] : m.geometry;
  army.add(m); if (d) giveEye(m);
  return m;
}
world.far = (on) => { for (const m of army.children) m.geometry = on ? m.userData.far : m.userData.shape; };
const bloodOf = (m) => m.material.userData.own?.uBlood;
function setBoard() {
  strikes?.abort(); crow?.reset(); world.moved(); tweens.length = 0;
  // Whoever stands where they stood before keeps their blood.
  const key = (sq, m) => sq + m.userData.color + m.userData.type, before = new Map([...onBoard].map(([sq, m]) => [key(sq, m), bloodOf(m)?.value]));
  used = { w: 0, b: 0 }; army.clear(); onBoard = new Map(); taken = { w: [], b: [] };
  let i = 0; const who = whoIsWho();
  for (const row of game.board()) for (const c of row) if (c) {
    const m = newPiece(c.type, c.color, i++, null, lot(who.at.get(c.square)));
    m.position.copy(place(c.square)); onBoard.set(c.square, m);
    if (bloodOf(m)) bloodOf(m).value = before.get(key(c.square, m)) || 0;
  }
  const past = game.history({ verbose: true });
  for (const k of fought) if (parseInt(k) > past.length) { fought.delete(k); if (dead.has(k)) { remains.remove(dead.get(k)); dead.delete(k); } }
  past.forEach((h, n) => { // a fight that was left half-way still leaves its dead on the board
    const lay = (k, type, c, sq, id) => { if (!fought.has(k) || dead.has(k)) return; const d = design(c, type) || 1; dead.set(k, remains.ready(formOf(type + d, lot(id)), c, place(sq), stones[c][0], stonesNow())); };
    lay(n + 1 + 'c', h.captured, h.color === 'w' ? 'b' : 'w', h.isEnPassant() ? h.to[0] + h.from[1] : h.to, who.fell[n]); lay(n + 1 + 'p', 'p', h.color, h.to, who.pawns[n]);
  });
  for (const [n, h] of past.entries()) if (h.captured && !fought.has(n + 1 + 'c')) {
    const c = h.color === 'w' ? 'b' : 'w', m = newPiece(h.captured, c, i++, null, lot(who.fell[n]));
    m.position.copy(tray(c, taken[c].length)); taken[c].push(m);
    if (bloodOf(m)) bloodOf(m).value = h.captured && setup.blood === 'on' ? 0.3 : 0;
  }
}

// ---- Movement ------------------------------------------------------------------------------
const tweens = [];
const ease = (t) => t * t * (3 - 2 * t);
function glide(m, to, { lift = 0, sec = 0.55, strung = false } = {}) {
  if (calm) sec = 0.01;
  else if (!(strung && world.strings) && lift < 1.8 && strikes?.travels(m)) { const w = strikes.travel(m, to); return new Promise((done) => tweens.push({ t: 0, sec: w.sec, step: w.step, done() { w.done(); done(); } })); }
  const from = m.position.clone();
  if (strung && world.strings && !calm) { // on strings: straight up, across and straight down, and it hangs a little behind
    const far = from.distanceTo(to), up = Math.max(0.42, lift), time = 1.35 + 0.13 * far, dir = to.clone().sub(from).setY(0).normalize(), turn = m.rotation.clone(); world.lift(m, time);
    return new Promise((done) => tweens.push({ t: 0, sec: time, done() { m.rotation.copy(turn); done(); }, step(k) { const a = ease(Math.min(1, k / 0.26)), b = ease(Math.max(0, Math.min(1, (k - 0.2) / 0.58))), c = ease(Math.max(0, Math.min(1, (k - 0.76) / 0.24))); m.position.lerpVectors(from, to, b); m.position.y = up * (a - c); const lag = Math.sin(Math.PI * Math.max(0, Math.min(1, (k - 0.2) / 0.62))) * 0.09 - 0.035 * Math.sin(k * 26) * (1 - c) * a; m.rotation.set(turn.x + dir.z * lag, turn.y, turn.z - dir.x * lag); } }));
  }
  return new Promise((done) => tweens.push({ t: 0, sec, done, step(k) { const e = ease(k); m.position.lerpVectors(from, to, e); m.position.y = Math.sin(Math.PI * e) * lift; } }));
}
function runTweens(dt) {
  if (strikes?.rippling(dt) || tweens.length) world.moved();
  strikes?.update(dt); remains?.update(dt, tweens.length || strikes.active ? stonesNow() : null);
  for (const w of [...tweens]) {
    w.t = Math.min(1, w.t + dt / w.sec); w.step(w.t);
    if (w.t >= 1) { const i = tweens.indexOf(w); if (i >= 0) tweens.splice(i, 1); w.done(); }
  }
}

// ---- Marks on the stone --------------------------------------------------------------------
const marks = new THREE.Group();
world.scene.add(marks); world.hideInMirror.push(marks);
const frame = (o, i) => { const s = new THREE.Shape(), h = new THREE.Path(); [[-o, -o], [o, -o], [o, o], [-o, o]].forEach(([x, y], k) => { k ? s.lineTo(x, y) : s.moveTo(x, y); }); [[-i, -i], [-i, i], [i, i], [i, -i]].forEach(([x, y], k) => { k ? h.lineTo(x, y) : h.moveTo(x, y); }); s.holes.push(h); return new THREE.ShapeGeometry(s); };
const markShape = { square: frame(0.485, 0.435), thin: frame(0.485, 0.46), dot: new THREE.CircleGeometry(0.11, 40), ring: new THREE.RingGeometry(0.4, 0.45, 56) };
const markColor = (c, opacity) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
const paint = { brass: markColor(0xe0b45e, 0.95), last: markColor(0xe0b45e, 0.55), red: markColor(0xe0452f, 0.95), cursor: markColor(0xffffff, 0.9) };
function mark(sq, shape, color) {
  const m = new THREE.Mesh(markShape[shape], paint[color]);
  m.rotation.x = -Math.PI / 2; m.position.copy(place(sq)); m.position.y = 0.005; marks.add(m);
}
function drawMarks() {
  marks.clear();
  if (!playing) return;
  const last = game.history({ verbose: true }).at(-1);
  if (last) { mark(last.from, 'thin', 'last'); mark(last.to, 'thin', 'last'); }
  if (game.inCheck()) mark(game.findPiece({ type: 'k', color: game.turn() })[0], 'square', 'red');
  if (chosen) {
    mark(chosen, 'square', 'brass');
    for (const m of new Map(game.moves({ square: chosen, verbose: true }).map((m) => [m.to, m])).values()) mark(m.to, m.captured ? 'ring' : 'dot', 'brass');
  }
  if (cursor && document.activeElement === canvas) mark(cursor, 'square', 'cursor');
}

// ---- Game ----------------------------------------------------------------------------------
let game = new Chess(), playing = false, busy = false, chosen = null, cursor = null;
// Every new game, undo or exit starts a new round; anything still running from an older round is ignored.
let round = 0, settled = Promise.resolve();
const nextRound = () => { round++; $('skip').hidden = true; busy = false; chosen = null; settled = Promise.resolve(); };

const worker = new Worker(new URL('./ai.worker.js', import.meta.url), { type: 'module' });
worker.onmessage = async ({ data }) => {
  if (data.id !== round) return;
  await settled; // the computer never moves before your stone has landed
  if (data.id === round && playing && data.move) play(data.move);
};
worker.onerror = () => { $('status').textContent = 'The computer player stopped. Start a new game.'; };
const yourTurn = () => playing && !busy && !game.isGameOver() && (setup.mode === 'two' || game.turn() === setup.you);

function askComputer() {
  if (!playing || setup.mode !== 'ai' || game.turn() === setup.you || game.isGameOver()) return;
  const past = game.history({ verbose: true }).map((h) => h.before);
  worker.postMessage({ id: round, fen: game.fen(), past, level: setup.level });
}

const play = (uci) => (settled = makeMove(uci));
async function makeMove(uci) {
  const id = round;
  const mv = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  busy = true; chosen = null;
  const m = onBoard.get(mv.from), other = mv.color === 'w' ? 'b' : 'w';
  onBoard.delete(mv.from);
  marks.clear(); crow?.see(m, place(mv.from), place(mv.to), mv.captured ? 4 : 3);
  const jobs = [];
  const sec = 0.38 + 0.07 * place(mv.from).distanceTo(place(mv.to));
  const sq = mv.isEnPassant() ? mv.to[0] + mv.from[1] : mv.to, v = mv.captured && onBoard.get(sq), rises = (p) => p.userData.design[1] !== '0';
  const fight = v && strikes && setup.strikes === 'on' && !calm && rises(m) && rises(v);
  if (fight) {
    onBoard.delete(sq); onBoard.set(mv.to, m);
    const key = game.history().length + 'c'; fought.add(key); if (mv.promotion) fought.add(game.history().length + 'p');
    if (near) moveCamera(60); $('skip').hidden = false; // finish any camera move first, so the fight returns to the right view
    jobs.push(strikes.play({ killer: m, victim: v, others: army.children.filter((x) => x !== m && x !== v), moveTo: place(mv.to), stones: stonesNow(m) })
      .then((entry) => { if (id === round) dead.set(key, entry); else remains.remove(entry); })
      .catch((e) => { // never let a broken scene stop the game
        console.error(e); if (id !== round) return; notice(`This fight could not be played (${e.message}).`);
        strikes.abort(); army.children.forEach((x) => { x.visible = true; }); m.position.copy(place(mv.to)); fought.delete(key); army.add(v); v.visible = true; v.position.copy(tray(other, taken[other].length)); taken[other].push(v);
      }).then(() => { if (id === round) $('skip').hidden = true; }));
  } else if (mv.captured) {
    if (!told) { told = true; notice(!warriors ? 'Plain pieces do not fight. Open the page again to fetch the statues.' : fault || (calm ? 'Fights are off: Motion is set to Less. Change it under New game.' : setup.strikes !== 'on' ? 'Fights are off: Strikes is set to Off. Change it under New game.' : '')); }
    onBoard.delete(sq);
    jobs.push(glide(v, tray(other, taken[other].length), { lift: 1.9, sec: 0.85 }).then(() => id === round && land(0.4)));
    taken[other].push(v);
  }
  onBoard.set(mv.to, m);
  if (!fight && mv.piece !== 'n' && !(world.strings && mv.color === world.foe()) && !(strikes?.travels(m) && !calm)) slide(sec);
  if (!fight) jobs.push(glide(m, place(mv.to), { lift: mv.piece === 'n' ? 1.5 : 0, sec, strung: mv.color === world.foe() }).then(() => id === round && land(mv.captured ? 1 : 0.7)));
  if (mv.isKingsideCastle() || mv.isQueensideCastle()) {
    const [a, b] = mv.isKingsideCastle() ? ['h', 'f'] : ['a', 'd'], r = onBoard.get(a + mv.from[1]);
    onBoard.delete(a + mv.from[1]); onBoard.set(b + mv.from[1], r);
    jobs.push(glide(r, place(b + mv.from[1]), { lift: 1.6, sec: sec + 0.2 }));
  }
  updatePanel();
  say(`${SIDE[mv.color]}: ${NAMES[mv.piece]} ${mv.from} to ${mv.to}${mv.captured ? `, takes ${NAMES[mv.captured]}` : ''}${game.isCheckmate() ? ', checkmate' : game.inCheck() ? ', check' : ''}`);
  askComputer();
  await Promise.all(jobs);
  if (id !== round) return;
  if (mv.promotion) {
    const spiked = strikes && setup.strikes === 'on' && !calm && rises(m), q = newPiece(mv.promotion, mv.color, mv.to.charCodeAt(0), spiked ? null : m.material, lot(whoIsWho().at.get(mv.to)));
    if (spiked && bloodOf(q)) bloodOf(q).value = setup.blood === 'on' ? 0.35 : 0;
    q.position.copy(place(mv.to)); onBoard.delete(mv.to);
    if (spiked) { // the pawn dies on a spike, and the new piece takes its place
      const key = game.history().length + 'p'; fought.add(key); if (near) moveCamera(60); $('skip').hidden = false; updatePanel();
      await strikes.promote({ pawn: m, piece: q, others: army.children.filter((x) => x !== m && x !== q), stones: stonesNow() }).then((entry) => { if (id === round) dead.set(key, entry); else remains.remove(entry); })
        .catch((e) => { console.error(e); if (id !== round) return; strikes.abort(); fought.delete(key); army.children.forEach((x) => { x.visible = true; }); });
      if (id !== round) return; $('skip').hidden = true;
    }
    q.position.copy(place(mv.to)); q.visible = true; army.remove(m); onBoard.set(mv.to, q); world.moved();
  }
  busy = false;
  updatePanel(); drawMarks();
  if (game.isGameOver()) finish(id);
}

const say = (t) => { $('live').textContent = t; };
let told = false, noticed = 0; // why there is no fight, said once in a game
function notice(t) { if (!t) return; $('notice').textContent = t; $('notice').hidden = false; clearTimeout(noticed); noticed = setTimeout(() => { $('notice').hidden = true; }, 12000); }
function updatePanel() {
  const s = $('status'), t = game.turn(), ai = setup.mode === 'ai';
  s.classList.toggle('check', game.inCheck());
  s.textContent = game.isGameOver() ? result()[0]
    : (game.inCheck() ? 'Check. ' : '') + (ai ? (t === setup.you ? 'Your move' : 'Computer is thinking') : `${SIDE[t]} to move`);
  $('undo').disabled = !canUndo();
  const h = game.history(), rows = [];
  for (let i = 0; i < h.length; i += 2) { const li = document.createElement('li'); li.innerHTML = `<i>${i / 2 + 1}</i><span>${h[i]}</span><span>${h[i + 1] || ''}</span>`; rows.push(li); }
  $('moves').replaceChildren(...rows);
  $('moves').scrollTop = 1e6;
}
function result() {
  if (game.isCheckmate()) {
    const w = game.turn() === 'w' ? 'b' : 'w';
    return [setup.mode === 'ai' ? (w === setup.you ? 'You win' : 'Computer wins') : `${SIDE[w]} wins`, 'Checkmate.'];
  }
  return ['Draw', game.isStalemate() ? 'Stalemate: no legal move, and no check.' : game.isInsufficientMaterial() ? 'Too few pieces left to give checkmate.'
    : game.isThreefoldRepetition() ? 'The same position came up three times.' : 'Fifty moves each without a capture or a pawn move.'];
}
function finish(id) {
  setTimeout(() => {
    if (id !== round || !playing || !game.isGameOver()) return;
    [$('ot').textContent, $('why').textContent] = result();
    $('over').showModal();
  }, calm ? 0 : 900);
}

function choose(sq) {
  if (!yourTurn() || !sq) return;
  const options = chosen ? game.moves({ square: chosen, verbose: true }).filter((m) => m.to === sq) : [];
  if (options.length) {
    if (options[0].promotion) { promotion(options[0]); return; }
    play(options[0].from + options[0].to);
    return;
  }
  const p = game.get(sq);
  chosen = p && p.color === game.turn() && sq !== chosen ? sq : null;
  drawMarks();
}
let pending = null;
function promotion(m) { pending = m; $('promote').returnValue = ''; $('promote').showModal(); }
$('promote').addEventListener('click', (e) => { if (e.target.value) $('promote').close(e.target.value); });
$('promote').addEventListener('close', () => {
  const m = pending, v = $('promote').returnValue; pending = null;
  if (m && v && yourTurn()) play(m.from + m.to + v); else { chosen = null; drawMarks(); }
});

// Against the computer, undo goes back to your own last turn.
function undoCount() {
  const n = game.history().length;
  if (setup.mode === 'two') return Math.min(n, 1);
  const back = game.turn() === setup.you ? 2 : 1;
  return n >= back ? back : 0;
}
const canUndo = () => playing && undoCount() > 0;
$('undo').onclick = () => {
  const n = undoCount();
  nextRound();
  for (let i = 0; i < n; i++) game.undo();
  setBoard(); updatePanel(); drawMarks(); say('Move taken back'); askComputer();
};

// Any click or key skips the rest of a strike.
addEventListener('pointerdown', (e) => { if (strikes?.filming && !e.target.closest('nav, dialog')) { strikes.skip(); e.stopPropagation(); e.preventDefault(); } }, true);
addEventListener('keydown', (e) => { if (strikes?.active && (e.key === 'Escape' || (['Enter', ' '].includes(e.key) && !e.target.closest?.('button')))) { strikes.skip(); e.stopPropagation(); e.preventDefault(); } }, true);

// ---- Pointer and keyboard ------------------------------------------------------------------
const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0)), at = new THREE.Vector2(), hit = new THREE.Vector3();
function pick(e) {
  const r = canvas.getBoundingClientRect();
  at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
  ray.setFromCamera(at, world.camera);
  // The exact stone under the pointer, so a pawn peeking out behind the king can still be picked.
  const first = ray.intersectObjects([...onBoard.values()], false)[0];
  const best = first ? [...onBoard].find(([, m]) => m === first.object)[0] : null;
  const floor = ray.ray.intersectPlane(ground, hit) ? squareAt(hit.x, hit.z) : null;
  return { best, floor };
}
// A tall piece may stand in front of the square you mean, so a legal square wins.
function target(e) {
  const { best, floor } = pick(e);
  if (chosen) {
    const legal = new Set(game.moves({ square: chosen, verbose: true }).map((m) => m.to));
    if (legal.has(best)) return best;
    if (legal.has(floor)) return floor;
  }
  return best || floor;
}
let press = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || !e.isPrimary) return;
  cursor = null;
  const sq = playing ? target(e) : null, p = sq && game.get(sq);
  const own = yourTurn() && p && p.color === game.turn();
  press = { x: e.clientX, y: e.clientY, sq, own, was: chosen };
  if (own) { world.controls.enabled = false; if (chosen !== sq) choose(sq); }
}, true);
addEventListener('pointerup', (e) => {
  world.controls.enabled = !strikes?.filming;
  if (!press) return;
  const p = press, moved = Math.hypot(e.clientX - p.x, e.clientY - p.y) > 6;
  press = null;
  if (strikes?.active) { if (!moved) strikes.skip(); return; } // without the close-up, dragging still turns the board
  if (!playing) return;
  if (p.own) {
    if (moved) { const sq = target(e); if (sq && sq !== p.sq && chosen) choose(sq); } else if (p.was === p.sq) choose(p.sq);
  } else if (!moved) choose(p.sq);
});
addEventListener('pointercancel', () => { press = null; world.controls.enabled = !strikes?.filming; });
canvas.addEventListener('pointermove', (e) => {
  if (e.buttons || !yourTurn()) return;
  const sq = target(e), p = sq && game.get(sq);
  canvas.style.cursor = (p && p.color === game.turn()) || (chosen && game.moves({ square: chosen, verbose: true }).some((m) => m.to === sq)) ? 'pointer' : '';
});
canvas.addEventListener('keydown', (e) => {
  if (!playing) return;
  const step = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  if (step) {
    const f = view.side === 'w' ? 1 : -1;
    if (!cursor) cursor = view.side === 'w' ? 'e2' : 'e7';
    else {
      const x = Math.min(7, Math.max(0, cursor.charCodeAt(0) - 97 + step[0] * f)), y = Math.min(8, Math.max(1, +cursor[1] + step[1] * f));
      cursor = 'abcdefgh'[x] + y;
    }
    const p = game.get(cursor);
    say(cursor + (p ? `, ${SIDE[p.color]} ${NAMES[p.type]}` : ', empty'));
    drawMarks();
  } else if (e.key === 'Enter' || e.key === ' ') choose(cursor);
  else if (e.key === 'Escape') { chosen = null; drawMarks(); } else return;
  e.preventDefault();
});
canvas.addEventListener('blur', () => { if (cursor) drawMarks(); });

// ---- Camera --------------------------------------------------------------------------------
const view = { side: 'w', top: false, close: null }; // close: the square of the piece being chosen
const centre = world.controls.target.clone();
let flight = null;
function fly(sec = 1.5) {
  const goal = new THREE.Spherical(view.top ? 17 : canvas.clientWidth > canvas.clientHeight ? 15.7 : 14.6, view.top ? 0.03 : 0.83, view.side === 'w' ? 0 : Math.PI);
  let look = view.top || !playing || !crow ? centre : centre.clone().setY(canvas.clientWidth > canvas.clientHeight ? 0.6 : 0.1); // room above the board for the crow
  if (playing && !view.top && world.view && canvas.clientWidth > canvas.clientHeight) { const [r, p, y] = world.view; goal.radius = r; goal.phi = p; look = centre.clone().setY(y); } // lower, so the place itself is seen too
  if (!playing) goal.set(9.5, 1.12, 0.62);
  if (!playing && view.close) { look = place(view.close).setY(0.62); goal.set(3.9, 1.12, view.close[1] < 5 ? Math.PI - 0.5 : -0.6); }
  world.controls.minDistance = view.close ? 2 : 5; world.controls.maxDistance = 18;
  flight = { t: 0, sec: calm ? 0.01 : sec, goal, look: look.clone() };
}
function moveCamera(dt) {
  if (!flight || strikes?.filming) return;
  if (press && !press.own) { flight = null; return; }
  const f = flight, c = world.controls.target;
  if (!f.now) {
    f.from = c.clone(); f.now = new THREE.Spherical().setFromVector3(world.camera.position.clone().sub(c));
    f.d = f.goal.theta - f.now.theta; f.d = Math.atan2(Math.sin(f.d), Math.cos(f.d));
  }
  f.t = Math.min(1, f.t + dt / f.sec);
  const { now, goal, d } = f, e = ease(f.t);
  const s = new THREE.Spherical(now.radius + (goal.radius - now.radius) * e, now.phi + (goal.phi - now.phi) * e, now.theta + d * e);
  c.lerpVectors(f.from, f.look, e);
  world.camera.position.setFromSpherical(s).add(c);
  world.camera.lookAt(c);
  if (f.t >= 1) flight = null;
}
$('turn').onclick = () => { view.side = view.side === 'w' ? 'b' : 'w'; fly(); };
$('top').onclick = () => { view.top = !view.top; $('top').setAttribute('aria-pressed', view.top); fly(1); };
// The camera comes close to a fight only if the player wants it. Remembered on this computer.
let near = false; try { near = localStorage.getItem('sathurangam-closeup') === 'on'; } catch { /* storage is off */ }
const closeUp = () => { $('close').setAttribute('aria-pressed', near); if (strikes) strikes.closeUp = near; }; closeUp(); $('close').hidden = !strikes;
$('close').onclick = () => { near = !near; closeUp(); say('Close-up ' + (near ? 'on' : 'off')); try { localStorage.setItem('sathurangam-closeup', near ? 'on' : 'off'); } catch { /* works until the page is closed */ } };
$('sound').onclick = () => { startSound(); $('sound').setAttribute('aria-pressed', toggleSound()); };

// ---- Screens -------------------------------------------------------------------------------
const form = $('setup');
const shape = () => form.classList.toggle('two', form.mode.value === 'two');
form.onchange = (e) => { shape(); if (e.target.name === 'look') { setLook(e.target.value); coming(newArmies(e.target.value)); } }; shape();
// How the picture is drawn; it changes at once and is remembered.
function setLook(name) { world.look = name; inkOn.value = +(name === 'comic'); form.look.value = name; weather(name); try { localStorage.setItem('sathurangam-look', name); } catch { /* works until the page is closed */ } }
try { const l = localStorage.getItem('sathurangam-look'); if (l && form.querySelector(`[name=look][value="${l}"]`)) setLook(l); } catch { /* storage is off */ }
// The armies of a world march in with it. A set that is not here yet is fetched first; the old armies stay until then.
let marching = null, arriving = null;
const coming = (p) => { const all = (arriving = Promise.allSettled([arriving, p]).then(() => { if (arriving === all) arriving = null; })); return p; };
// Nothing may change the board once a game runs, so everybody who leaves the menu waits for the statues first. False: somebody is waiting already.
async function arrived() { if (form.getAttribute('aria-busy')) return false; const b = form.querySelector('.primary'), text = b.textContent; form.setAttribute('aria-busy', 'true'); if (arriving) { b.textContent = 'Bringing in the statues'; say(b.textContent); } while (arriving) await arriving; b.textContent = text; form.removeAttribute('aria-busy'); return true; }
async function newArmies(name) {
  const mine = (marching = {}), was = { w: designs.w, b: designs.b }; muster(name); if (JSON.stringify(was) === JSON.stringify(designs)) return; const next = { w: designs.w, b: designs.b }, need = warriors ? setsOf() : []; Object.assign(designs, was);
  const failed = []; await Promise.all(need.map((d) => loadSet(warriors, d).catch(() => failed.push(d)))); if (mine !== marching) return; Object.assign(designs, next); failed.forEach(plain); setBoard();
}
form.onsubmit = async (e) => {
  e.preventDefault(); startSound(); if (!(await arrived())) return;
  const c = form.color.value;
  setup = { mode: form.mode.value, level: form.level.value, strikes: form.strikes.value, blood: form.blood.value, you: c === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : c };
  newGame();
};
// ---- Choosing the pieces ----
const chooser = $('pieces'), NOTE = $('note').textContent; let asked = null;
$('choose').hidden = !warriors;
function showChoice(move = true) {
  const c = chooser.army.value, k = chooser.piece.value;
  chooser.design.value = designs[c][k];
  chooser.style.setProperty('--art', `url(${new URL(`../img/pieces-${c}.jpg`, import.meta.url)})`); chooser.style.setProperty('--fort', `url(${new URL(`../img/tower-${c}.jpg`, import.meta.url)})`);
  chooser.classList.toggle('rook', k === 'r'); $('whole').hidden = designs[c][k] === '4'; $('beast').textContent = k === 'r' ? BEASTS[designs[c][k]] || '' : ''; chooser.style.setProperty('--y', KINDS.indexOf(k) * 20 + '%');
  if (!move) return;
  // Look closely at the piece itself; if it has fallen in a game that is still going, look at the whole board.
  view.close = [...onBoard].find(([, m]) => m.userData.color === c && m.userData.type === k)?.[0] || null; fly(1.1);
}
async function setDesign(kinds) {
  const d = chooser.design.value, c = chooser.army.value, home = form.look.value; if (!known(kinds[0], d)) return;
  if (SETS.includes(d) && warriors) { // a new set is fetched the first time somebody wants it
    const mine = (asked = {}); chooser.setAttribute('aria-busy', 'true'); $('note').textContent = 'Bringing in the statues.';
    try { await loadSet(warriors, d); } catch { if (mine === asked) { $('note').textContent = 'These statues could not be loaded. Check the connection and choose them again.'; chooser.design.value = designs[c][chooser.piece.value]; chooser.removeAttribute('aria-busy'); } return; }
    if (mine !== asked) return; chooser.removeAttribute('aria-busy'); $('note').textContent = NOTE;
  } else { asked = null; chooser.removeAttribute('aria-busy'); $('note').textContent = NOTE; }
  for (const k of kinds) armies[home][c][k] = d; try { localStorage.setItem('sathurangam-armies', JSON.stringify(armies)); } catch { /* still works until the page is closed */ }
  if (form.look.value !== home) return; // the player went to another world meanwhile; this one keeps its choice
  for (const k of kinds) designs[c][k] = d; setBoard(); say('Design changed');
}
chooser.onchange = (e) => { if (e.target.name === 'design') coming(setDesign([chooser.piece.value])).then(() => showChoice(false)); else showChoice(); };
$('whole').onclick = () => coming(setDesign(KINDS));
const choosing = (on) => { chooser.hidden = !on; form.hidden = on; if (on) showChoice(); else if (view.close) { view.close = null; fly(1.1); } };
$('choose').onclick = async () => { if (!(await arrived())) return; choosing(true); chooser.querySelector('[name=army]:checked').focus(); };
chooser.onsubmit = (e) => { e.preventDefault(); choosing(false); $('choose').focus(); };

// Gore can be switched off at any time, even in the middle of a fight: blood goes, cut stone shows stone, and the wet sounds stop. Remembered.
function setGore(v) {
  const on = v === 'on'; setup.blood = form.blood.value = v; if (!on) noBlood(); world.blood.on = on; goreOn.value = +on; goreSound(on); $('gore').setAttribute('aria-pressed', on);
  try { localStorage.setItem('sathurangam-gore', v); } catch { /* works until the page is closed */ }
}
for (const o of form.motion) o.onchange = () => { calm = form.motion.value === 'less'; $('still').hidden = true; let kept = true; try { localStorage.setItem('sathurangam-motion', form.motion.value); } catch { kept = false; } if (kept && !game?.history().length) location.reload(); }; // rain, wind and crow follow when the page is opened anew
$('gore').onclick = () => { setGore(setup.blood === 'on' ? 'off' : 'on'); world.moved(); say('Gore ' + setup.blood); };
try { if (localStorage.getItem('sathurangam-gore') === 'off') form.blood.value = 'off'; } catch { /* storage is off */ }
function noBlood() { world.blood.clear(); if (stones) for (const m of [...stones.w, ...stones.b]) m.userData.own.uBlood.value = 0; remains?.clean(); }
function newGame() {
  told = false; $('notice').hidden = true;
  noBlood(); setGore(setup.blood);
  nextRound(); strikes?.abort(); dead.forEach((en) => remains.remove(en)); dead.clear(); fought.clear(); game = new Chess(); lots.clear(); cursor = null; playing = true;
  view.side = setup.mode === 'ai' ? setup.you : 'w'; view.top = false; $('top').setAttribute('aria-pressed', false);
  setBoard(); show(true); say('Game started'); askComputer();
}
function show(inGame) {
  playing = inGame; view.close = null; form.hidden = false; chooser.hidden = true;
  $('start').hidden = inGame; $('hud').hidden = !inGame;
  $('resume').hidden = !game.history().length;
  if (inGame) canvas.focus({ preventScroll: true });
  world.panel(inGame ? (innerWidth > 900 ? 110 : 0) : 420); // room for the buttons beside the board
  updatePanel(); drawMarks(); fly(2);
}
$('menu').onclick = () => { nextRound(); setBoard(); show(false); form.querySelector('[name=mode]:checked').focus(); };
$('resume').onclick = async () => {
  if (!(await arrived())) return;
  setup.strikes = form.strikes.value; setGore(form.blood.value);
  startSound(); show(true); askComputer(); if (game.isGameOver()) finish(round); };
$('again').onclick = () => { $('over').close(); newGame(); };
$('look').onclick = () => $('over').close();

// ---- The crow ----
world.fighting = () => !!strikes?.active; world.army = army; world.shapes = warriors; world.thunder = thunder; world.foe = () => (setup.mode === 'ai' ? (setup.you === 'w' ? 'b' : 'w') : view.side === 'w' ? 'b' : 'w');
// A statue that is not part of the game, such as the king on the gallows.
world.statueOf = (type, color) => design(color, type);
world.statue = (type, color) => { const d = design(color, type), g = d ? warriors[type + d] : shapes[type]; if (!g) return null; const m = new THREE.Mesh(g, d ? stones[color][23] : materials[color][0]); m.castShadow = m.receiveShadow = true; return m; };
 world.filming = () => !!strikes?.filming;
if (warriors && remains) try { crow = createCrow(world, warriors, { remains, calm, stones: () => [...[...onBoard.values()], ...taken.w, ...taken.b].map((m) => ({ x: m.position.x, z: m.position.z, r: TYPES[m.userData.design]?.base[0] || 0.34, h: m.userData.shape.boundingBox?.max.y ?? 1.5 })) }); } catch (e) { console.warn('No crow.', e); }
function crowMoves(dt) { try { crow?.update(dt); } catch (e) { console.error(e); crow.root.removeFromParent(); crow = null; remains.free(); } } // a fault in the crow never stops the game

// ---- Go ------------------------------------------------------------------------------------
setBoard();
world.panel(420);
world.camera.position.set(6, 5, 8);
fly(0.01);
// The red eyes follow your finger, the fight, or whatever moves.
const seen = new THREE.Vector3(), seenRay = new THREE.Raycaster(); let watched = false, eyeTime = 0; canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); at.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); seenRay.setFromCamera(at, world.camera); watched = !!seenRay.ray.intersectPlane(ground, seen); });
// Water gathers under elbows, hems and swords of every statue, and drops.
let soaked = 0; const drop = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
function dripFrom(dt) {
  if (calm || !army.children.length) return; for (soaked = Math.min(soaked + dt * (world.u.rain.value > 0 ? 16 : 5), 3); soaked > 1; soaked--) {
    const m = army.children[Math.floor(Math.random() * army.children.length)], P = m.userData.far?.attributes.position, N = m.userData.far?.attributes.normal; if (!m.visible || !P) continue;
    for (let i = 0; i < 14; i++) { const j = Math.floor(Math.random() * P.count); if (N.getY(j) > -0.45 || P.getY(j) < 0.22) continue; world.blood.water(m.localToWorld(drop.fromBufferAttribute(P, j)), DOWN, 1, 0.02, 0.01, 0.0095); break; }
  }
}
const draw = world.frame; world.frame = (dt) => { dripFrom(dt); eyeTime += dt; stir(dt, eyeTime, { camera: world.camera, pointer: watched ? seen : null, busy: strikes?.spot, calm }); return draw.call(world, dt); };
let then = performance.now(), held = 0;
world.renderer.setAnimationLoop((now) => {
  const dt = Math.min((now - then) / 1000, 0.5); then = now;
  // The rain slowly washes the fighters, but never quite clean.
  if (stones) for (const m of [...stones.w, ...stones.b]) { const b = m.userData.own.uBlood; if (b.value > 0.3) b.value = Math.max(0.3, b.value - dt * 0.006 * b.value); }
  // In the comic, fights are drawn twelve times a second, like hand-made drawings; the camera stays smooth.
  held += Math.min(dt, 0.05); if (!['comic', 'pixel'].includes(world.drawn) || !strikes?.active || strikes.filming || held >= 1 / 12) { runTweens(held); held = 0; } moveCamera(Math.min(dt, 0.05)); crowMoves(Math.min(dt, 0.05)); world.frame(dt);
});
requestAnimationFrame(() => requestAnimationFrame(() => { $('loading').classList.add('gone'); $('start').hidden = false; }));
window.sathurangam = { get crow() { return crow; }, world, strikes, newPiece, designs, dead, get game() { return game; }, get busy() { return busy; }, play };
