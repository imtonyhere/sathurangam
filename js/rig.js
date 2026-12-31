// Skeletons, poses and fight moves of the warrior set. Used by the game and by tools/build-figures.mjs.
// Figures face +z, y is up, their right hand is at -x. Angles are in degrees.
import { Object3D, Quaternion, Euler, Vector3 } from 'three';

// name: [parent, x, y, z, sculpted part or null]
const MER = ['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6', 'fluke'], FLOW = MER.slice(0, 6).map((_, i) => 'b' + (i + 1)).concat('fluke'); // the tail of the merfolk: joints b1 to b6 and the fin
const MORE_SOFT = ['cHead', 'cFront', 'cRump', 'cArm', 'cFore', 'cThigh', 'cShin', 'cTail', 'cTailTop', 'vHead', 'vFront', 'vRump', 'vArm', 'vFore', 'vThigh', 'vShin', 'gHead', 'gFront', 'gRump', 'gArm', 'gFore', 'gThigh', 'gShin', 'gPaw', 'gTail', 'gTailTop', 'mHead', 'mFront', 'mRump', 'mArm', 'mFore', 'mThigh', 'mShin', 'mPaw', 'mTail', 'mTailTop', 'aHead', 'aFront', 'aRump', 'aArm', 'aFore', 'aPaw', 'lThigh', 'lShin', 'lArm', 'lFore', 'lTail', 'lTailTop', 'dHead', 'dFront', 'dRump', 'dArm', 'dFore', 'dThigh', 'dShin', 'dPaw', 'dTail', 'dTailTop', 'lHead', 'lFront', 'lRump', 'sTailTop', 'sTail', 'wHead', 'wFront', 'wRump', 'wArm', 'wFore', 'wThigh', 'wShin', 'wPaw', 'wTail', 'wTailTop', 'bHead', 'bFront', 'bRump', 'bArm', 'bFore', 'bThigh', 'bShin', 'bPaw', 'bTailTop', ...[1, 2, 3, 4, 5, 6, 7].flatMap((i) => ['cTrunk' + i, 'vTrunk' + i, 'gTrunk' + i]), ...MER, 'scaleTorso', 'merHip', 'merTop', 'manTop', 'shellArm', 'finFore', 'slimFinFore', 'octoBody', 'octoLegs', 'octoHead', 'tentArm', 'tentFore', 'seaHorse', 'seaHead', 'cuirass', 'gambeson', 'lamellar', 'robeTop', 'surcoat', 'ladyTop', 'court', 'habit', 'vestment', 'plateArm', 'mailArm', 'bareArm', 'bareFore', 'slimArm', 'slimFore', 'gloveFore', 'robeArm', 'robeFore', 'gownArm', 'gownFore', 'furFore', 'breeches', 'wrapShin', 'boot', 'mailLeg', 'warHead', 'warBody'];
const SKIRTS = new Set(['pelvis', 'seaSkirt', 'tabard', 'kilt']); // cloth over the thighs, which follows the legs
const human = ({ helm, body = 'torso', hips = 'pelvis', weapon = null, second, shield, cape, legs = true, bare }) => ({
  hips: [null, 0, 0.51, 0, SKIRTS.has(hips) ? 'hipCore' : hips], ...(SKIRTS.has(hips) && { skirt: ['hips', 0, 0, 0, hips] }),
  chest: ['hips', 0, 0.09, 0, body],
  head: ['chest', 0, 0.235, 0, helm],
  armR: ['chest', -0.128, 0.172, 0, bare ? 'boneArm' : 'upperArm'], foreR: ['armR', 0, -0.16, 0, bare ? 'boneFore' : 'foreArm'], wpn: ['foreR', 0, -0.163, 0.004, weapon],
  armL: ['chest', 0.128, 0.172, 0, bare ? 'boneArm' : 'upperArm'], foreL: ['armL', 0, -0.16, 0, bare ? 'boneFore' : 'foreArm'],
  wpnL: ['foreL', 0, -0.163, 0.004, second || null],
  ...(shield && { shield: ['foreL', 0.035, -0.09, 0.0, shield] }),
  ...(cape && { cape: ['chest', 0, 0.17, -0.03, cape] }),
  ...(legs && { thighR: ['hips', -0.055, -0.02, 0, bare ? 'boneThigh' : 'thigh'], shinR: ['thighR', 0, -0.23, 0, bare ? 'boneShin' : 'shin'], thighL: ['hips', 0.055, -0.02, 0, bare ? 'boneThigh' : 'thigh'], shinL: ['thighL', 0, -0.23, 0, bare ? 'boneShin' : 'shin'] }),
});
const rider = (o) => Object.fromEntries(Object.entries(human(o)).map(([k, v]) => (k === 'hips' ? [k, ['mount', 0, 0.16, -0.05, v[4]]] : [k, v])));
const horse = (body, head) => ({
  mount: [null, 0, 0.52, 0, body], neck: ['mount', 0, 0.07, 0.19, head], tail: ['mount', 0, 0.05, -0.27, 'horseTail'],
  foreLegR: ['mount', -0.06, -0.03, 0.18, 'horseFore'], foreShinR: ['foreLegR', 0, -0.21, 0, 'horseShin'], foreLegL: ['mount', 0.06, -0.03, 0.18, 'horseFore'], foreShinL: ['foreLegL', 0, -0.21, 0, 'horseShin'],
  hindLegR: ['mount', -0.065, -0.03, -0.19, 'horseHind'], hindShinR: ['hindLegR', 0, -0.21, 0, 'horseShin'], hindLegL: ['mount', 0.065, -0.03, -0.19, 'horseHind'], hindShinL: ['hindLegL', 0, -0.21, 0, 'horseShin'],
});

// The great beasts stand on four legs. The trunk of a yaali is a chain that takes hold of its victims; the jaw of every one of them opens.
const TRUNK = [1, 2, 3, 4, 5, 6, 7];
const beast = ({ head, jaw, front, rump, arm, fore, thigh, shin, hand = 'yPaw', paw = 'yPaw', tail = 'yTail', top = 'yTailTop', trunk: nose, more }) => ({
  hips: [null, 0, 0.405, -0.14, rump], chest: ['hips', 0, 0.02, 0.19, front], head: ['chest', 0, 0.225, 0.12, head], tail: ['hips', 0, 0.055, -0.125, tail], tail2: ['tail', 0, -0.21, -0.12, top],
  thighR: ['hips', -0.085, -0.015, -0.03, thigh], shinR: ['thighR', 0, -0.18, 0.012, shin], pawR: ['shinR', 0, -0.145, -0.004, paw], thighL: ['hips', 0.085, -0.015, -0.03, thigh], shinL: ['thighL', 0, -0.18, 0.012, shin], pawL: ['shinL', 0, -0.145, -0.004, paw],
  armR: ['chest', -0.098, -0.015, 0.045, arm], foreR: ['armR', 0, -0.19, 0, fore], handR: ['foreR', 0, -0.145, 0, hand], armL: ['chest', 0.098, -0.015, 0.045, arm], foreL: ['armL', 0, -0.19, 0, fore], handL: ['foreL', 0, -0.145, 0, hand],
  ...(nose && Object.fromEntries(TRUNK.map((i) => ['t' + i, i === 1 ? ['head', 0, 0.055, 0.135, nose + 1] : ['t' + (i - 1), 0, -0.072, 0, nose + i]]))),
  jaw: ['head', 0, 0, 0.045, jaw], ...more,
});
const winged = (name) => ({ wingR: ['chest', -0.062, 0.095, -0.035, name + 'R'], wingL: ['chest', 0.062, 0.095, -0.035, name + 'L'] });
// Whose beast is which: its letter in tools/beasts.mjs, and what the player reads about it.
const kit = (l, names = []) => Object.fromEntries(Object.entries({ head: 'Head', jaw: 'Jaw', front: 'Front', rump: 'Rump', arm: 'Arm', fore: 'Fore', thigh: 'Thigh', shin: 'Shin', hand: 'Paw', paw: 'Paw', tail: 'Tail', top: 'TailTop', trunk: 'Trunk' }).filter(([k]) => names === '*' || !names.includes(k)).map(([k, n]) => [k, l + n]));
const LION = { arm: 'lArm', fore: 'lFore', thigh: 'lThigh', shin: 'lShin', hand: 'yPaw', paw: 'yPaw' };
const beasts = {
  r1: beast({ ...kit('c', ['jaw', 'hand', 'paw']), jaw: 'yJaw' }), r2: beast({ ...kit('v', ['hand', 'paw', 'tail', 'top']) }), r3: beast({ ...kit('g'), more: winged('gothWing') }),
  r5: beast(kit('m', ['trunk'])), r6: beast({ ...kit('a', ['trunk', 'thigh', 'shin', 'paw', 'tail', 'top']), thigh: 'lThigh', shin: 'lShin', tail: 'lTail', top: 'lTailTop', more: winged('griffinWing') }), r7: beast({ ...kit('d', ['trunk']), more: winged('dragonWing') }),
  r8: beast({ head: 'lHead', jaw: 'lJaw', front: 'lFront', rump: 'lRump', ...LION, tail: 'sTail', top: 'sTailTop', more: { goat: ['hips', 0, 0.3, 0.02, 'goat'] } }), r9: beast(kit('w', ['trunk'])), ra: beast({ ...kit('b', ['trunk', 'tail']), tail: 'lTail' }),
};
export const BEASTS = { 1: 'Yaali of the Crusaders', 2: 'Yaali of the Vikings', 3: 'Yaali of the Gothic court', 4: 'Cannon tower', 5: 'Makara', 6: 'Griffin', 7: 'Dragon', 8: 'Chimera', 9: 'Fenrir', a: 'Bronze bull', b: 'Face of Glory', c: 'Serpent eye' };

// Three sculpted designs of every piece. The first letter is the chess piece, the digit the design.
export const DESIGNS = { 1: 'Crusader', 2: 'Viking', 3: 'Gothic', 4: 'Cannon tower', 5: 'Sea', 6: 'Templar', 7: 'Knights', 8: 'Gold court', 9: 'Norse', a: 'Shield bearers', b: 'Faces', c: 'Red eyes' };
export const SETS = ['5', '6', '7', '8', '9', 'a', 'b', 'c']; // these are fetched only when somebody chooses them
const kinds = { p: { scale: 1.08, base: [0.3, 0.1] }, b: { scale: 1.22, base: [0.33, 0.11] }, q: { scale: 1.32, base: [0.35, 0.12] }, k: { scale: 1.42, base: [0.37, 0.12] }, n: { scale: 0.94, base: [0.36, 0.1] }, r: { scale: 1.12, base: [0.335, 0.1] } };
// The rook is the largest piece on the board, whatever its design.
const rooks = { ...Object.fromEntries([['1', 1.95], ['2', 1.95], ['3', 1.98], ['5', 2.3], ['6', 1.92], ['7', 1.92], ['8', 1.96], ['9', 2.02], ['a', 2.32]].map(([d, scale]) => ['r' + d, { scale, base: [0.495, 0.13] }])), r4: { scale: 1.86, base: [0.495, 0.13] }, rb: { scale: 1.62, base: [0.46, 0.13] }, rc: { scale: 1.96, base: [0.46, 0.13] } };
// The glazed faces and the red eyes have no limbs: a foot, a stem and a head. They kill with what they are.
const bare = { armR: ['chest', -0.09, 0.1, 0, null], foreR: ['armR', 0, -0.16, 0, null], wpn: ['foreR', 0, -0.163, 0.004, null], armL: ['chest', 0.09, 0.1, 0, null], foreL: ['armL', 0, -0.16, 0, null] };
const bust = (foot, stem, head, more) => ({ hips: [null, 0, 0.51, 0, foot], chest: ['hips', 0, 0.09, 0, stem], head: ['chest', 0, 0.235, 0, head], ...bare, ...more });
const steed1 = (body, head, more) => ({ mount: [null, 0, 0.52, 0, body], neck: ['mount', 0, 0.07, 0.1, head], hips: ['mount', 0, 0.12, 0, null], chest: ['hips', 0, 0.02, 0, null], head: ['neck', 0, 0.24, 0.05, null], ...bare, ...more });
// A tower in one piece: it has places for arms and legs, but nothing on them.
const block1 = (body, top, more) => ({ hips: [null, 0, 0, 0, null], chest: ['hips', 0, 0, 0, body], head: ['chest', 0, 0.62, 0, top], armR: ['chest', -0.1, 0.5, 0, null], foreR: ['armR', 0, -0.2, 0, null], armL: ['chest', 0.1, 0.5, 0, null], foreL: ['armL', 0, -0.2, 0, null], thighR: ['hips', -0.1, 0.05, 0, null], thighL: ['hips', 0.1, 0.05, 0, null], ...more });
const EYES = { pc: ['head', 0, 0.15, 0.072, 0.118], kc: ['head', 0, 0.152, 0.07, 0.108, true], qc: ['head', 0, 0.152, 0.07, 0.108], bc: ['head', 0, 0.142, 0.066, 0.102, true], nc: ['neck', 0, 0.315, 0.088, 0.078], rc: ['head', 0, 0.075, 0.056, 0.128, true] };
export const limbless = (type) => type[1] === 'b' || type[1] === 'c';
const put = (j, more) => ({ ...j, ...more });
function more() {
  // [body, hips or skirt, upper arm, forearm, thigh, shin]
  const wear = (j, [body, hips, up, fore, leg, shin]) => { const o = { ...j }, set = (n, p) => { if (o[n] && p) o[n] = [...o[n].slice(0, 4), p]; }; set('chest', body); if (hips && o.skirt) set('skirt', hips); else if (hips) set('hips', hips); for (const s of 'RL') { set('arm' + s, up); set('fore' + s, fore); set('thigh' + s, leg); set('shin' + s, shin); } return o; }, war = (j) => ({ ...j, mount: [...j.mount.slice(0, 4), 'warBody'], neck: [...j.neck.slice(0, 4), 'warHead'] });
  const TEMPLAR = ['surcoat', 'tabard', 'mailArm', 'gloveFore', 'mailLeg', null], KNIGHT = ['cuirass', 'tabard', 'plateArm', null, null, null], LADY = ['ladyTop', 'court', 'gownArm', 'gownFore'], PRIEST = ['robeTop', 'vestment', 'robeArm', 'robeFore'], MONK = ['robeTop', 'habit', 'robeArm', 'robeFore'], GUARD = ['gambeson', 'tabard', 'gownArm', 'gloveFore', 'breeches', 'boot'], NORSE = ['lamellar', 'kilt', 'bareArm', 'bareFore', 'breeches', 'wrapShin'];
  const mer = (j) => put(j, Object.fromEntries(FLOW.map((b, i) => [b, [i ? FLOW[i - 1] : 'hips', 0, i ? -0.108 : -0.075, 0, MER[i]]])));
  const collar = (p) => ({ collar: ['chest', 0, 0.2, 0, p] });
  const PACK = { pack: ['chest', 0, 0, 0, 'packShield'] };
  const badge = { badge: ['chest', 0, 0, 0, 'badge'] }, back = { sign: ['cape', 0, 0, 0, 'backBadge'] }, robe = (o) => human({ hips: 'gown', legs: false, ...o }), steed = (o) => ({ ...horse('horseBody', 'horseHead'), ...rider(o) });
  const tentacles = (j) => put(j, { armR: [...j.armR.slice(0, 4), 'tentArm'], armL: [...j.armL.slice(0, 4), 'tentArm'], foreR: [...j.foreR.slice(0, 4), 'tentFore'], foreL: [...j.foreL.slice(0, 4), 'tentFore'] }), puffed = (j) => put(j, { armR: [...j.armR.slice(0, 4), 'puffArm'], armL: [...j.armL.slice(0, 4), 'puffArm'] });
  return {
    p5: wear(human({ helm: 'triton', body: 'scaleTorso', hips: 'seaSkirt', weapon: 'sword', shield: 'shellShield' }), [null, null, 'shellArm', 'finFore', 'mailLeg', null]), k5: mer(wear(human({ helm: 'merKing', hips: 'merHip', weapon: 'trident', legs: false }), ['manTop', null, 'shellArm', 'finFore'])), q5: mer(wear(human({ helm: 'mermaid', hips: 'merHip', weapon: 'shortSword', second: 'shortSword', legs: false }), ['merTop', null, 'slimArm', 'slimFinFore'])),
    b5: tentacles(human({ helm: 'octoHead', body: 'octoBody', hips: 'octoLegs', weapon: 'wand', legs: false })),
    n5: { mount: [null, 0, 0.52, 0, 'seaHorse'], neck: ['mount', 0, 0.15, 0.22, 'seaHead'], tail: ['mount', 0, 0.0, -0.1, 'backFin'], foreLegR: ['mount', -0.1, 0.02, 0.14, 'sideFin'], foreLegL: ['mount', 0.1, 0.02, 0.14, 'sideFin'], ...wear(rider({ helm: 'triton', body: 'scaleTorso', hips: 'seaSkirt', weapon: 'trident' }), [null, null, 'shellArm', 'finFore', 'mailLeg', null]) },
    p6: put(wear(human({ helm: 'greatHelm', weapon: 'sword', shield: 'ovalShield' }), TEMPLAR), badge), k6: put(wear(human({ helm: 'bareKing', weapon: 'legend', cape: 'trimCape' }), TEMPLAR), { ...badge, ...back }), q6: wear(robe({ helm: 'bareQueen', weapon: 'shortSword', second: 'shortSword', cape: 'veil' }), LADY), b6: put(wear(robe({ helm: 'greatHelm', weapon: 'crozier', cape: 'trimCape' }), ['surcoat', 'vestment', 'robeArm', 'robeFore']), { ...badge, ...back }), n6: put(war(wear(steed({ helm: 'greatHelm', weapon: 'lance', shield: 'ovalShield' }), TEMPLAR)), badge),
    p7: wear(human({ helm: 'pawnHelm', weapon: 'sword', shield: 'shield' }), KNIGHT), k7: put(wear(human({ helm: 'bareKing', weapon: 'legend', cape: 'trimCape' }), KNIGHT), collar('ermine')), q7: wear(robe({ helm: 'thornQueen', weapon: 'shortSword', second: 'shortSword', cape: 'trimCape' }), ['steelTop', 'lameGown', 'plateArm', null]), b7: put(wear(robe({ helm: 'monk', weapon: 'crozier' }), MONK), collar('cowlNeck')), n7: war(wear(steed({ helm: 'frogHelm', weapon: 'lance', shield: 'shield' }), KNIGHT)),
    p8: put(wear(human({ helm: 'kettleHead', weapon: 'axe' }), GUARD), { pack: ['chest', 0, 0, 0, 'crossbow'], strap: ['chest', 0, 0, 0, 'strap'] }), k8: put(wear(human({ helm: 'beretKing', weapon: 'legend', cape: 'trimCape' }), ['gambeson', 'tabard', 'gownArm', 'furFore', 'breeches', 'boot']), collar('furCollar')), q8: put(wear(robe({ helm: 'highQueen', weapon: 'shortSword', second: 'shortSword' }), ['goldTop', 'hoopGown', 'gownArm', 'gownFore']), collar('ruff')), b8: wear(robe({ helm: 'cavalier', weapon: 'wand', cape: 'trimCape' }), ['gambeson', 'vestment', 'gownArm', 'gownFore']), n8: war(wear(steed({ helm: 'cavalier', weapon: 'lance' }), ['cuirass', 'tabard', 'gownArm', 'gloveFore', 'breeches', 'boot'])),
    p9: wear(human({ helm: 'bareViking', weapon: 'axe', shield: 'roundShield' }), NORSE), k9: put(wear(human({ helm: 'bearKing', weapon: 'daneAxe', cape: 'furCape' }), NORSE), collar('wolf')), q9: wear(robe({ helm: 'circletQueen', weapon: 'shortSword', second: 'shortSword', cape: 'furCape' }), ['woolTop', 'apronGown', 'slimArm', 'slimFore']), b9: put(wear(robe({ helm: 'bareViking', weapon: 'wand', cape: 'furCape' }), MONK), collar('wolf')), n9: wear(steed({ helm: 'valkyrie', weapon: 'lance' }), ['lamellar', 'kilt', 'bareArm', 'bareFore', 'breeches', 'wrapShin']),
    pa: put(wear(human({ helm: 'pawnHelm', weapon: 'sword' }), KNIGHT), PACK), ka: put(wear(human({ helm: 'kingHelm', weapon: 'legend' }), KNIGHT), PACK), qa: put(wear(robe({ helm: 'sunQueen', weapon: 'shortSword', second: 'shortSword' }), ['scaleTop', 'scaleGown', 'plateArm', null]), PACK), ba: put(wear(robe({ helm: 'mitre', weapon: 'crozier' }), PRIEST), PACK), na: put(war(wear(steed({ helm: 'greatHelm', weapon: 'lance' }), KNIGHT)), PACK),
    ...Object.fromEntries([['pb', 'moon'], ['kb', 'potKing'], ['qb', 'potQueen'], ['bb', 'potSage']].map(([id, h]) => [id, bust('potFoot', 'potBust', h + 'Low', { crest: ['head', 0, id === 'pb' ? 0.0735 : 0.027, -0.075, h + 'Top'] })])), nb: steed1('potSteed', 'potHorse'),
    ...Object.fromEntries([['pc', 'eyePawn'], ['kc', 'eyeKing'], ['qc', 'eyeQueen'], ['bc', 'eyeBishop']].map(([id, h]) => [id, bust('redFoot', 'redStem', h, { eye: [...EYES[id].slice(0, 4), null] })])), nc: steed1('redSteed', 'eyeHorse', { eye: [...EYES.nc.slice(0, 4), null] }),
    rb: block1('kBody', 'kHead'), rc: put(block1('nagaBody', 'nagaHead', { eye: [...EYES.rc.slice(0, 4), null] }), { head: ['chest', 0, 0.66, 0, 'nagaHead'] }),
  };
}
const joints = {
  p1: human({ helm: 'pawnHelm', weapon: 'sword', shield: 'shield' }),
  p2: human({ helm: 'vikingHelm', weapon: 'axe', shield: 'roundShield' }),
  p3: human({ helm: 'skull', body: 'ribs', hips: 'rags', weapon: 'sword', shield: 'shield', bare: true }),
  b1: human({ helm: 'mitre', hips: 'gown', weapon: 'crozier', cape: 'cape', legs: false }),
  b2: human({ helm: 'seer', hips: 'gown', weapon: 'wand', cape: 'furCape', legs: false }),
  b3: human({ helm: 'skullBishop', body: 'ribs', hips: 'gown', weapon: 'skullWand', cape: 'cape', legs: false, bare: true }),
  q1: human({ helm: 'queenHelm', body: 'bodice', hips: 'gown', weapon: 'shortSword', second: 'shortSword', cape: 'veil', legs: false }),
  q2: human({ helm: 'valkyrie', body: 'bodice', hips: 'gown', weapon: 'shortSword', second: 'shortSword', cape: 'furCape', legs: false }),
  q3: human({ helm: 'skullQueen', body: 'ribs', hips: 'gown', weapon: 'shortSword', second: 'shortSword', cape: 'veil', legs: false, bare: true }),
  k1: human({ helm: 'kingHelm', weapon: 'legend', cape: 'cape' }),
  k2: human({ helm: 'vikingKing', weapon: 'daneAxe', cape: 'furCape' }),
  k3: human({ helm: 'skullKing', body: 'ribs', hips: 'rags', weapon: 'legend', cape: 'cape', bare: true }),
  n1: { ...horse('horseBody', 'horseHead'), ...rider({ helm: 'greatHelm', weapon: 'lance', shield: 'shield' }) },
  n2: { ...horse('horseBody', 'horseHead'), ...rider({ helm: 'vikingHelm', weapon: 'lance', shield: 'roundShield', cape: 'furCape' }) },
  n3: { ...horse('horseRibs', 'deadHorse'), ...rider({ helm: 'skull', body: 'ribs', hips: 'rags', weapon: 'lance', shield: 'shield', bare: true }) },
  ...more(),
  ...beasts, r4: block1('fort', 'fortTop', { gun: ['chest', 0, 0.012, 0.0, 'cannon'] }),
};
// Every piece has three ways to kill, and comes with one of them. 'p1-axe' is design p1 holding an axe; a plain 'p1' holds what is sculpted above and kills the first way named here.
// The cannon tower, the faces and the red eyes stand in one form only: they draw one of their three at every kill.
const WAYS = {
  p: { 1: 'sword axe shield', 2: 'axe sword shield', 3: 'sword axe shield', 5: 'sword shield dive', 6: 'sword axe shield', 7: 'sword axe shield', 8: 'axe bolt pike', 9: 'axe sword shield', a: 'sword axe pike' },
  n: { 1: 'lance urumi trample', 2: 'lance urumi trample', 3: 'lance urumi trample', 5: 'lance jet breach', 6: 'lance urumi trample', 7: 'lance urumi trample', 8: 'lance urumi trample', 9: 'lance urumi trample', a: 'lance urumi trample' },
  b: { 1: 'wand bow staff', 2: 'wand bow staff', 3: 'wand bow staff', 5: 'wand grip dive', 6: 'wand bow staff', 7: 'wand bow staff', 8: 'wand bow staff', 9: 'wand bow staff', a: 'wand bow staff' },
  k: { 1: 'sword axe hands', 2: 'axe sword hands', 3: 'sword axe hands', 5: 'sword hands dive', 6: 'sword axe hands', 7: 'sword axe hands', 8: 'sword axe hands', 9: 'axe sword hands', a: 'sword axe hands' },
  q: { 1: 'swords cannon light', 2: 'swords storm spear', 3: 'swords spikes drain', 5: 'swords dive song', 6: 'swords light spear', 7: 'swords cannon spikes', 8: 'swords cannon drain', 9: 'swords storm spear', a: 'swords light spear' },
  r: { 1: 'beast grasp tusks', 2: 'beast grasp tusks', 3: 'beast grasp tusks', 4: 'cannon', 5: 'beast tide sweep', 6: 'beast talons claws', 7: 'beast breath sweep', 8: 'beast three claws', 9: 'beast hunt claws', a: 'beast horns quake' },
};
const EMPTY = { wpn: null, wpnL: null }, HELD = { sword: { p: { wpn: 'sword' }, k: { wpn: 'legend' } }, axe: { p: { wpn: 'axe' }, k: { wpn: 'daneAxe' } }, hands: { k: { wpn: 'legend' } }, pike: { p: { wpn: 'lance' } }, bolt: { p: { wpn: 'handbow' } }, urumi: { n: { wpn: 'urumi' } }, bow: { b: { wpn: 'bow', wpnL: 'arrow' } }, grip: { b: { wpn: null } }, dive: { p: EMPTY, b: EMPTY, k: EMPTY, q: EMPTY }, cannon: { q: EMPTY }, song: { q: EMPTY }, spikes: { q: EMPTY }, drain: { q: EMPTY }, spear: { q: { wpn: 'lance', wpnL: null } } };
const ways = (id) => (id[1] === 'b' ? ['voice'] : id[1] === 'c' ? ['eye'] : WAYS[id[0]][id[1]].split(' ')), ARM = {};
for (const id of Object.keys(joints)) { const [first, ...more] = ways(id); ARM[id] = first; for (const arm of more) { const j = (joints[`${id}-${arm}`] = { ...joints[id] }); ARM[`${id}-${arm}`] = arm; for (const [n, part] of Object.entries(HELD[arm]?.[id[0]] || {})) j[n] = [...j[n].slice(0, 4), part]; } }
export const TYPES = Object.fromEntries(Object.entries(joints).map(([id, j]) => [id, { ...kinds[id[0]], ...rooks[id.slice(0, 2)], arm: ARM[id], joints: j, ...(EYES[id] && { eye: { r: EYES[id][4], slit: EYES[id][5] } }) }]));
export const formsOf = (design) => Object.keys(TYPES).filter((id) => id.slice(0, 2) === design); // one design with each of its weapons
export const tailed = (design) => TYPES[design]?.joints.hips[4] === 'merHip'; // merfolk have no legs
export const swims = (design) => design[1] === '5'; // every creature of the sea swims through the marble
export const still = (design) => design[1] === 'c'; // a red eye never moves anything but its eye
export const isBeast = (design) => /^r[1-35-9a]/.test(design); // four legs
export const isYaali = (design) => /^r[123]/.test(design); // those with a trunk

const kneel = { 'hips@': [0, 0.285, -0.02], hips: [0, 0, 0], chest: [14, 0, 0], head: [16, 0, 0], thighR: [8, 0, -4], shinR: [86, 0, 0], thighL: [-88, 6, 4], shinL: [84, 0, 0],
  armR: [-38, 0, -10], foreR: [-46, 0, 14], wpn: [172, 0, 0], armL: [-34, 0, 12], foreL: [-62, -22, 0], shield: [62, 0, 0] };
const guard = { 'hips@': [0, 0.485, 0], hips: [0, -24, 0], chest: [6, -6, 0], head: [-2, 26, 0], thighR: [16, 0, -9], shinR: [16, 0, 0], thighL: [-26, 0, 8], shinL: [24, 0, 0],
  armR: [-18, 0, -26], foreR: [-88, 0, 0], wpn: [-14, 0, 0], armL: [-42, 0, 14], foreL: [-60, -30, 0], shield: [80, 0, 0] };
const stand = { 'hips@': [0, 0.51, 0], chest: [0, 0, 0], head: [2, 0, 0], thighR: [0, 0, -4], shinR: [2, 0, 0], thighL: [0, 0, 4], shinL: [2, 0, 0] };
const seat = { thighR: [-62, 0, -34], shinR: [58, 0, 18], thighL: [-62, 0, 34], shinL: [58, 0, -18], 'hips@': [0, 0.16, -0.05] };

// rest: the statue on its square. Every other pose is only seen in a strike.
export const POSES = {
  p: {
    rest: kneel, guard,
    wind: { ...guard, 'hips@': [0, 0.47, -0.05], hips: [0, -48, 0], chest: [-6, -20, 6], head: [4, 58, 0], armR: [-172, 0, -28], foreR: [-62, 0, 0], wpn: [-38, 0, 0], armL: [-60, 0, 26] },
    hit: { ...guard, 'hips@': [0, 0.42, 0.12], hips: [8, 34, 0], chest: [20, 26, -8], head: [-12, -34, 0], thighR: [30, 0, -8], shinR: [26, 0, 0], thighL: [-58, 0, 8], shinL: [52, 0, 0], armR: [-84, 0, 26], foreR: [-14, 0, 0], wpn: [58, 0, 34], armL: [20, 0, 40] },
    after: { ...guard, 'hips@': [0, 0.43, 0.1], hips: [8, 48, 0], chest: [22, 30, -6], head: [-14, -44, 0], thighR: [30, 0, -8], shinR: [26, 0, 0], thighL: [-54, 0, 8], shinL: [48, 0, 0], armR: [-42, 0, 44], foreR: [-22, 0, 0], wpn: [62, 0, 30], armL: [24, 0, 44] },
  },
  k: {
    rest: { ...stand, chest: [3, 0, 0], head: [6, 0, 0], armR: [-34, 0, 17], foreR: [-42, 0, 32], wpn: [166, 0, -46], armL: [-34, 0, -17], foreL: [-42, 0, -32], cape: [4, 0, 0] },
    guard: { ...guard, armR: [-46, 0, 10], foreR: [-66, 0, 24], wpn: [-6, 0, -20], armL: [-52, 0, -14], foreL: [-62, 0, -26], cape: [10, 0, 0] },
    wind: { ...guard, 'hips@': [0, 0.47, -0.05], hips: [0, -40, 0], chest: [-12, -22, 4], head: [6, 52, 0], armR: [-158, 0, 8], foreR: [-70, 0, 14], wpn: [-46, 0, 0], armL: [-150, 0, -34], foreL: [-74, 0, -22], cape: [-6, 0, 0] },
    hit: { ...guard, 'hips@': [0, 0.42, 0.12], hips: [8, 30, 0], chest: [22, 24, -8], head: [-12, -32, 0], thighR: [30, 0, -8], shinR: [26, 0, 0], thighL: [-58, 0, 8], shinL: [52, 0, 0], armR: [-86, 0, 24], foreR: [-14, 0, 0], wpn: [58, 0, 30], armL: [-80, 0, -22], foreL: [-26, 0, -18], cape: [16, 0, 0] },
    after: { ...guard, 'hips@': [0, 0.43, 0.1], hips: [8, 44, 0], chest: [26, 28, -6], head: [-16, -40, 0], thighR: [30, 0, -8], shinR: [26, 0, 0], thighL: [-54, 0, 8], shinL: [48, 0, 0], armR: [-44, 0, 40], foreR: [-20, 0, 0], wpn: [62, 0, 26], armL: [-40, 0, -4], foreL: [-34, 0, 0], cape: [12, 0, 0] },
  },
  b: {
    rest: { chest: [2, 0, 0], head: [10, 0, 0], armR: [-22, 0, -16], foreR: [-76, 0, 6], wpn: [8, 0, 4], armL: [-30, 0, 10], foreL: [-88, 0, -34], cape: [3, 0, 0] },
    guard: { hips: [0, -18, 0], chest: [4, -8, 0], head: [0, 24, 0], armR: [-50, 0, -18], foreR: [-64, 0, 0], wpn: [10, 0, 0], armL: [-40, 0, 24], foreL: [-70, 0, 0], cape: [8, 0, 0] },
    wind: { hips: [0, -30, 0], chest: [-14, -26, 6], head: [4, 50, 0], armR: [-166, 0, -14], foreR: [-46, 0, 0], wpn: [-28, 0, 0], armL: [-70, 0, 40], foreL: [-30, 0, 0], cape: [-4, 0, 0] },
    hit: { 'hips@': [0, 0.5, 0.06], hips: [10, 24, 0], chest: [30, 22, -6], head: [-14, -28, 0], armR: [-84, 0, 18], foreR: [-10, 0, 0], wpn: [66, 0, 12], armL: [10, 0, 46], foreL: [-30, 0, 0], cape: [18, 0, 0] },
    after: { 'hips@': [0, 0.5, 0.06], hips: [10, 28, 0], chest: [36, 24, -6], head: [-20, -32, 0], armR: [-66, 0, 22], foreR: [-8, 0, 0], wpn: [70, 0, 12], armL: [14, 0, 46], foreL: [-30, 0, 0], cape: [13, 0, 0] },
  },
  q: {
    rest: { chest: [0, 0, 0], head: [4, 0, 0], armR: [-20, 0, -3], foreR: [-50, 0, 34], wpn: [128, 0, -26], armL: [-20, 0, 3], foreL: [-50, 0, -34], wpnL: [128, 0, 26], cape: [2, 0, 0] },
    guard: { hips: [0, -50, 0], chest: [0, -14, 0], head: [0, 62, 0], armR: [-60, 0, -34], foreR: [-50, 0, 0], wpn: [38, 0, 0], armL: [30, 0, 50], foreL: [-80, 0, 0], cape: [8, 0, 0] },
    wind: { 'hips@': [0, 0.5, -0.06], hips: [0, -64, 0], chest: [-4, -26, 0], head: [2, 84, 0], armR: [-44, 0, -60], foreR: [-116, 0, 0], wpn: [70, 0, 0], armL: [-76, 0, 34], foreL: [-20, 0, 0], cape: [0, 0, 0] },
    hit: { 'hips@': [0, 0.47, 0.14], hips: [10, 10, 0], chest: [16, 20, 0], head: [-12, -26, 0], armR: [-92, 0, 4], foreR: [-4, 0, 0], wpn: [88, 0, 4], armL: [44, 0, 44], foreL: [-20, 0, 0], cape: [16, 0, 0] },
    after: { 'hips@': [0, 0.48, 0.1], hips: [6, 34, 0], chest: [12, 34, 0], head: [-8, -56, 0], armR: [-86, 0, 62], foreR: [-10, 0, 0], wpn: [82, 0, 30], armL: [40, 0, 50], foreL: [-30, 0, 0], cape: [12, 0, 0] },
  },
  n: {
    rest: { ...seat, neck: [6, 0, 0], chest: [2, 0, 0], head: [4, 0, 0], armR: [-24, 0, -18], foreR: [-84, 0, 0], wpn: [-6, 0, 0], armL: [-30, 0, 12], foreL: [-60, -30, 0], shield: [70, 0, 0], foreLegL: [-48, 0, 0], foreShinL: [84, 0, 0], tail: [0, 0, 0] },
    guard: { ...seat, neck: [-4, 0, 0], armR: [-60, 0, -40], foreR: [-70, 0, 0], wpn: [-20, 0, 0], armL: [-40, 0, 14], foreL: [-60, -30, 0], shield: [80, 0, 0], tail: [-20, 0, 0] },
    wind: { ...seat, 'mount@': [0, 0.6, -0.12], mount: [-42, 0, 0], neck: [18, 0, 0], foreLegR: [-70, 0, 0], foreShinR: [96, 0, 0], foreLegL: [-40, 0, 0], foreShinL: [80, 0, 0], hindLegR: [26, 0, 0], hindShinR: [16, 0, 0], hindLegL: [40, 0, 0], hindShinL: [2, 0, 0], hips: [24, 0, 0], chest: [4, -20, 0], head: [10, 20, 0], armR: [-176, 0, -26], foreR: [-50, 0, 0], wpn: [-34, 0, 0], armL: [-50, 0, 20], foreL: [-60, -30, 0], shield: [80, 0, 0], tail: [40, 0, 0] },
    hit: { ...seat, 'mount@': [0, 0.5, 0.14], mount: [6, 0, 0], neck: [20, 0, 0], foreLegR: [-26, 0, 0], foreShinR: [18, 0, 0], foreLegL: [12, 0, 0], foreShinL: [4, 0, 0], hindLegR: [18, 0, 0], hindShinR: [-10, 0, 0], hips: [6, 0, 0], chest: [34, 30, -18], head: [-16, -20, 0], armR: [-66, 0, -12], foreR: [-10, 0, 0], wpn: [62, 0, 16], armL: [-30, 0, 20], foreL: [-70, -30, 0], shield: [80, 0, 0], tail: [-40, 0, 0] },
    after: { ...seat, 'mount@': [0, 0.52, 0.1], mount: [0, 0, 0], neck: [4, 0, 0], hips: [4, 0, 0], chest: [30, 34, -18], head: [-18, -24, 0], armR: [-20, 0, -8], foreR: [-14, 0, 0], wpn: [60, 0, 10], armL: [-30, 0, 20], foreL: [-70, -30, 0], shield: [80, 0, 0], tail: [-14, 0, 0] },
  },
  r: { // a tower does not walk: it stands, rocks and falls
    rest: {}, guard: {}, wind: { hips: [-3, 0, 0] }, hit: { hips: [4, 0, 0] }, after: { hips: [1, 0, 0] }, flinch: { hips: [-4, 0, 0] }, reel: { hips: [-10, 6, 5], 'hips@': [0, 0, -0.05] }, knees: { hips: [7, 0, 9], 'hips@': [0, -0.03, 0] }, down: { hips: [84, 0, 6], 'hips@': [0, 0.22, 0.05] },
  },
};
// Trunk angles: how far it lifts at the root, then the bend at each joint.
export const trunk = (lift, bend, side = 0, lift2 = 0) => Object.fromEntries(TRUNK.map((i) => ['t' + i, [i === 1 ? lift : Array.isArray(bend) ? bend[i - 2] : bend, 0, i === 1 ? side : i === 2 ? lift2 || side * 0.4 : side * 0.4]]));
const four = { 'hips@': [0, 0.405, -0.14], thighR: [-6, 0, -3], shinR: [22, 0, 0], pawR: [-16, 0, 3], thighL: [16, 0, 3], shinL: [6, 0, 0], pawL: [-22, 0, -3], armR: [-6, 0, -3], foreR: [2, 0, 0], handR: [4, 0, 3], armL: [7, 0, 3], foreL: [-4, 0, 0], handL: [-3, 0, -3] };
export const yaaliPose = (more) => ({ ...four, ...more });
// Up on the hind legs
const reared = { 'hips@': [0, 0.41, -0.12], hips: [-52, 0, 0], chest: [-6, 0, 0], head: [34, 0, 0], thighR: [34, 0, -6], shinR: [30, 0, 0], pawR: [-12, 0, 0], thighL: [22, 0, 6], shinL: [38, 0, 0], pawL: [-8, 0, 0], armR: [-26, 0, -12], foreR: [-66, 0, 0], handR: [40, 0, 0], armL: [-44, 0, 12], foreL: [-50, 0, 0], handL: [40, 0, 0], tail: [30, 0, 0] };
POSES.beast = {
  rest: { ...four, hips: [-7, 0, 0], chest: [-12, 0, 0], head: [22, 0, 0], armR: [12, 0, -3], foreR: [4, 0, 0], armL: [26, 0, 3], foreL: [-4, 0, 0], thighR: [2, 0, -3], thighL: [22, 0, 3], shinL: [8, 0, 0], tail: [-12, 0, 0], tail2: [26, 0, 0], ...trunk(-12, [4, 4, 6, 14, 30, 44]) },
  guard: { ...four, chest: [4, 0, 0], head: [6, 0, 0], tail: [-14, 10, 0], tail2: [-10, 0, 0], ...trunk(-34, [-4, -4, 4, 14, 28, 40]) },
  reared: { ...reared, ...trunk(-120, [-10, -12, -14, -16, -18, -18]) },
  flinch: { ...four, 'hips@': [0, 0.36, -0.2], hips: [-14, 0, 0], chest: [-4, 0, 0], head: [-6, 10, 0], thighR: [-20, 0, -4], shinR: [50, 0, 0], pawR: [-16, 0, 0], thighL: [-14, 0, 4], shinL: [44, 0, 0], pawL: [-16, 0, 0], armR: [-20, 0, -6], foreR: [-20, 0, 0], armL: [4, 0, 6], ...trunk(-90, [-14, -16, -18, -20, -20, -20]) },
  reel: { ...reared, 'hips@': [0, 0.36, -0.2], hips: [-34, 8, 8], head: [6, 14, 0], ...trunk(-130, [10, 14, 18, 20, 20, 20]) },
  knees: { ...four, 'hips@': [0, 0.35, -0.12], hips: [18, 0, 4], chest: [6, 0, 4], head: [18, 0, 8], armR: [-62, 0, -10], foreR: [120, 0, 0], handR: [40, 0, 0], armL: [-66, 0, 10], foreL: [126, 0, 0], handL: [40, 0, 0], thighR: [-30, 0, -6], shinR: [40, 0, 0], thighL: [-20, 0, 6], shinL: [30, 0, 0], tail: [20, 0, 0], ...trunk(-30, [-4, -6, -10, -12, -14, -16]) },
  down: { ...four, 'hips@': [0, 0.13, -0.12], hips: [0, 0, 84], chest: [6, 0, 6], head: [16, 0, -6], armR: [-50, 0, -10], foreR: [40, 0, 0], armL: [-24, 0, 6], foreL: [30, 0, 0], thighR: [-30, 0, -8], shinR: [40, 0, 0], thighL: [-6, 0, 6], shinL: [30, 0, 0], tail: [50, 0, 0], ...trunk(-10, [-8, -10, -14, -18, -24, -28]) },
};
// How a victim reacts, and how a headless body goes down.
const flinchArms = { armR: [-64, 0, -24], foreR: [-84, 0, 20], armL: [-84, 0, 20], foreL: [-90, -20, 0] };
for (const t of 'pkbq') {
  const legs = t === 'p' || t === 'k';
  Object.assign(POSES[t], {
    flinch: { ...POSES[t].guard, 'hips@': [0, 0.49, -0.06], hips: [-6, 0, 0], chest: [-14, 0, 0], head: [-8, 0, 0], ...flinchArms },
    reel: { ...POSES[t].guard, 'hips@': [0, 0.47, -0.1], hips: [-10, 14, 0], chest: [-22, 12, 8], head: [-20, 0, 0], armR: [10, 0, -60], foreR: [-40, 0, 0], armL: [16, 0, 66], foreL: [-44, 0, 0] },
    knees: { 'hips@': legs ? [0, 0.29, -0.06] : [0, 0.3, -0.06], hips: [0, 8, 0], chest: [10, 0, 6], head: [20, 0, 0], thighR: [-6, 0, -10], shinR: [98, 0, 0], thighL: [-8, 0, 10], shinL: [100, 0, 0], armR: [6, 0, -14], foreR: [-14, 0, 0], armL: [8, 0, 16], foreL: [-16, 0, 0], wpn: [60, 0, 0], shield: [60, 0, 0], cape: [6, 0, 0] },
    down: { 'hips@': [0, 0.09, -0.02], hips: [82, 16, 0], chest: [6, 0, 8], head: [10, 30, 0], thighR: [4, 0, -12], shinR: [14, 0, 0], thighL: [-14, 0, 12], shinL: [40, 0, 0], armR: [-150, 0, -34], foreR: [-20, 0, 0], armL: [-30, 0, 50], foreL: [-50, 0, 0], wpn: [80, 0, 0], shield: [70, 0, 0], cape: [-4, 0, 0] },
  });
}
Object.assign(POSES.n, {
  flinch: { ...POSES.n.guard, 'mount@': [0, 0.55, -0.1], mount: [-18, 0, 0], foreLegR: [-40, 0, 0], foreShinR: [70, 0, 0], neck: [-16, 0, 0], chest: [-16, 0, 0], ...flinchArms },
  reel: { ...POSES.n.guard, 'mount@': [0, 0.54, -0.12], mount: [-22, 0, 8], foreLegR: [-50, 0, 0], foreShinR: [80, 0, 0], foreLegL: [-30, 0, 0], foreShinL: [70, 0, 0], neck: [-22, 0, 0], chest: [-26, 10, 14], armR: [10, 0, -66], armL: [16, 0, 60] },
  knees: { ...POSES.n.guard, 'mount@': [0, 0.34, 0], mount: [14, 0, 14], neck: [30, 0, 0], foreLegR: [-60, 0, 0], foreShinR: [130, 0, 0], foreLegL: [-70, 0, 0], foreShinL: [136, 0, 0], hindLegR: [-40, 0, 0], hindShinR: [70, 0, 0], hindLegL: [-40, 0, 0], hindShinL: [70, 0, 0], chest: [30, 0, 24], armR: [10, 0, -20], armL: [10, 0, 30] },
  down: { ...POSES.n.guard, 'mount@': [0, 0.13, 0], mount: [0, 0, 84], neck: [36, 0, 0], foreLegR: [-50, 0, 0], foreShinR: [70, 0, 0], foreLegL: [-30, 0, 0], foreShinL: [60, 0, 0], hindLegR: [-20, 0, 0], hindShinR: [40, 0, 0], hindLegL: [-34, 0, 0], hindShinL: [30, 0, 0], chest: [40, 0, 10], armR: [-60, 0, -20], armL: [-20, 0, 40] },
});

// The stances of the new sets
const upright = { ...stand, armR: [-26, 0, 6], foreR: [-30, 0, 24], wpn: [146, 0, -28], armL: [-26, 0, -4], foreL: [-34, 0, -20], cape: [4, 0, 0] }, rampant = { ...POSES.n.wind, neck: [14, 0, 0], armR: [-60, 0, -30], foreR: [-70, 0, 0], wpn: [16, 0, 0], hips: [22, 0, 0], chest: [6, 0, 0], head: [8, 0, 0] };
const guarded = { ...stand, thighR: [4, 0, -7], thighL: [-8, 0, 7], shinL: [8, 0, 0], armR: [-20, 0, -8], foreR: [-34, 0, 20], wpn: [120, 0, -20], armL: [-10, 0, 10], foreL: [-50, -20, 0], shield: [40, 0, 0], head: [4, 0, 0] };
const crouch = { 'hips@': [0, 0.215, -0.05], hips: [6, 0, 0], chest: [40, 0, 0], head: [22, 0, 0], thighR: [-96, 0, -12], shinR: [120, 0, 0], thighL: [-100, 0, 12], shinL: [122, 0, 0], armR: [-66, 0, 12], foreR: [-74, 0, 26], wpn: [150, 0, 20], armL: [-66, 0, -12], foreL: [-74, 0, -26] };
const throned = { 'hips@': [0, 0.3, -0.02], hips: [0, 0, 0], chest: [-3, 0, 0], head: [6, 0, 0], thighR: [-86, 0, -12], shinR: [82, 0, 6], thighL: [-86, 0, 12], shinL: [82, 0, -6], armR: [-30, 0, -24], foreR: [-62, 0, 10], wpn: [4, 0, 10], armL: [-28, 0, 20], foreL: [-60, 0, -14], cape: [-2, 0, 0] };
for (const [id, rest] of Object.entries({
  p5: { ...guarded, armR: [-24, 0, -18], foreR: [-70, 0, 0], wpn: [-20, 0, 6] }, p6: guarded, p7: { ...guarded, foreR: [-60, 0, 30], armR: [-10, 0, -14], wpn: [100, 0, -40] }, p8: { ...kneel, armL: [-46, 0, 0], foreL: [-52, -10, -10], chest: [20, 0, 0] }, p9: { ...kneel, armR: [-20, 0, -16], foreR: [-70, 0, 0], wpn: [0, 0, 0], shield: [40, 0, 0] }, pa: crouch, 
  k6: upright, k8: { ...POSES.k.rest, armL: [-6, 0, 26], foreL: [-70, 0, -40] }, k9: throned,
  q5: { ...POSES.q.rest, hips: [0, 14, 0], chest: [-6, -14, 4], head: [6, -10, -4], armR: [-30, 0, -26], foreR: [-96, 0, 30], wpn: [40, 0, -30], armL: [14, 0, 22], foreL: [-30, 0, 0], wpnL: [80, 0, 0] }, n6: { ...rampant, shield: [70, 0, 0] }, n9: rampant,
  // the rider of the Knights gallops with his lance lowered; the one of the Shields stands with his horse's head bowed
  n7: { ...POSES.n.rest, 'mount@': [0, 0.57, 0], mount: [-17, 0, 0], neck: [30, 0, 0], foreLegR: [-62, 0, 0], foreShinR: [44, 0, 0], foreLegL: [-88, 0, 0], foreShinL: [92, 0, 0], hindLegR: [8, 0, 0], hindShinR: [14, 0, 0], hindLegL: [32, 0, 0], hindShinL: [-10, 0, 0], tail: [-40, 0, 0], hips: [16, 0, 0], chest: [16, 0, 0], head: [-6, 0, 0], armR: [6, 0, -18], foreR: [-88, 0, 0], wpn: [36, 0, 0] },
  na: { ...POSES.n.rest, neck: [52, 0, 0], foreLegL: [0, 0, 0], foreShinL: [0, 0, 0], tail: [6, 0, 0], chest: [10, 0, 0], head: [22, 0, 0], armR: [-34, 0, -34], foreR: [-50, 0, 0], wpn: [-6, 0, 0], armL: [-24, 0, 6], foreL: [-52, 0, -24] },
  ka: { ...stand, chest: [-2, 0, 0], head: [6, 14, 0], armR: [-12, 0, -12], foreR: [-128, 0, 0], wpn: [4, 0, 0], armL: [-10, 0, 30], foreL: [-76, 0, -58] },
  ba: { ...POSES.b.rest, head: [20, 0, 0], armL: [-46, 0, -6], foreL: [-74, 0, -34] },
  q6: { ...POSES.q.rest, chest: [-3, 0, 0], armR: [-10, 0, -20], foreR: [-20, 0, 0], wpn: [84, 0, 0], armL: [-10, 0, 20], foreL: [-20, 0, 0], wpnL: [84, 0, 0] },
  q7: { ...POSES.q.rest, head: [2, 0, 0], armR: [-26, 0, -6], foreR: [-112, 0, 20], wpn: [48, 0, -14], armL: [-6, 0, 20], foreL: [-24, 0, 0], wpnL: [86, 0, 0] },
  q8: { ...POSES.q.rest, head: [0, 10, 0], armR: [-18, 0, -24], foreR: [-28, 0, 14], wpn: [92, 0, -4], armL: [-34, 0, 14], foreL: [-88, 0, -30], wpnL: [20, 0, 10] },
  q9: { ...POSES.q.rest, head: [2, -12, 0], armR: [-8, 0, -18], foreR: [-134, 0, 0], wpn: [8, 0, 0], armL: [-22, 0, 4], foreL: [-48, 0, -34], wpnL: [128, 0, 26] },
  qa: { ...POSES.q.rest, head: [8, 0, 0], armR: [-42, 0, 8], foreR: [-88, 0, 44], wpn: [38, 0, 0], armL: [-42, 0, -8], foreL: [-88, 0, -44], wpnL: [38, 0, 0] },
})) POSES[id] = { ...POSES[id[0]], rest };
// Merfolk: sitting in the groove of their rock, upright on the curl of the tail when they fight, and lying when they are dead.
export const flow = (list, side = []) => Object.fromEntries(FLOW.map((b, i) => [b, [list[i] || 0, 0, side[i] || 0]]));
const coiled = flow([-10, -14, 26, 62, 26, 8, -40], [0, 4, 6, 6, 8, 8, 0]), LIMP = flow([8, 10, 6, -8, -10, -6, 10], [0, 8, 12, 14, 10, 6, 0]);
for (const id of ['q5', 'k5']) {
  const P = {}; for (const [n, p] of Object.entries(POSES[id[0]])) P[n] = { ...(n === 'down' || n === 'knees' ? LIMP : coiled), ...p };
  P.rest = id === 'q5' ? { ...flow([-14, 22, 40, -14, -48, -52, -30], [0, 6, 10, 14, 16, 12, 0]), 'hips@': [0, 0.385, -0.03], hips: [-50, 8, 0], chest: [42, -10, 5], head: [8, -14, -6], armR: [-34, 0, -20], foreR: [-100, 0, 34], wpn: [30, 0, -30], armL: [10, 0, 20], foreL: [-26, 0, 0], wpnL: [84, 0, 0] }
    : { ...flow([-14, 22, 40, -14, -48, -52, -30], [0, -6, -10, -14, -16, -12, 0]), 'hips@': [0, 0.37, -0.03], hips: [-50, -6, 0], chest: [44, 6, 0], head: [6, 6, 0], armR: [-34, 0, -26], foreR: [-66, 0, 8], wpn: [6, 0, 8], armL: [-24, 0, 18], foreL: [-62, 0, -26] };
  POSES[id] = P;
}
// Turned pieces only tilt and topple.
for (const t of 'pkqb') for (const c of 'bc') { const at = 'hips@', P = { rest: { [at]: [0, 0.5, 0] } }; P.guard = P.rest; for (const [n, h] of Object.entries({ wind: [-13, 0, 0], hit: [17, 0, 0], after: [9, 0, 0], flinch: [-9, 0, 3], reel: [-19, 0, 9] })) P[n] = { ...P.rest, hips: h }; P.knees = { [at]: [0, 0.46, 0], hips: [16, 0, 12] }; P.down = { [at]: [0, 0.16, 0.1], hips: [84, 14, 0] }; POSES[t + c] = P; }

for (const c of 'bc') { const at = 'mount@', P = { rest: { [at]: [0, 0.52, 0] } }; P.guard = P.rest; for (const [n, h] of Object.entries({ wind: [-14, 0, 0], hit: [18, 0, 0], after: [8, 0, 0], flinch: [-10, 0, 4], reel: [-18, 0, 10] })) P[n] = { ...P.rest, mount: h }; P.knees = { [at]: [0, 0.48, 0], mount: [14, 0, 14] }; P.down = { [at]: [0, 0.16, 0], mount: [0, 0, 84] }; POSES['n' + c] = P; }

// Every beast has a stance of its own.
{ const B = POSES.beast, set = (id, rest, all = {}) => { POSES[id] = Object.fromEntries(Object.entries(B).map(([n, p]) => [n, { ...p, ...all, ...(all.wingR && WING[n] ? { wingR: WING[n].map((v, i) => (i ? -v : v)), wingL: WING[n] } : {}) }])); Object.assign(POSES[id].rest, rest); }, WING = { rest: [-6, 10, -4], guard: [-14, 24, -26], reared: [-24, 30, -48], flinch: [10, 10, -8], reel: [-30, 24, -52], knees: [16, 14, -12], down: [40, 8, 6] }, w = { wingR: 1 };
  set('r1', {}); set('r2', { head: [16, 0, 0] }); set('r3', { head: [26, 0, 0], jaw: [16, 0, 0], ...trunk(-30, [-6, 0, 10, 24, 34, 40]) }, w);
  set('r5', { head: [16, 0, 0], jaw: [20, 0, 0], tail: [-34, 0, 0], tail2: [20, 0, 0] }); set('r6', { head: [14, 0, 0], armR: [-16, 0, -4], foreR: [18, 0, 0], jaw: [6, 0, 0] }, w); set('r7', { head: [12, 14, 0], jaw: [18, 0, 0], tail: [-20, 10, 0] }, w);
  set('r8', { head: [16, 0, 0], jaw: [22, 0, 0], goat: [-6, -16, 0], tail2: [4, 0, 0] }); set('r9', { hips: [2, 0, 0], chest: [6, 0, 0], head: [2, 0, 0], jaw: [16, 0, 0], armR: [-14, 0, -4], armL: [8, 0, 4], tail: [-30, 0, 0], tail2: [-20, 0, 0] }); set('ra', { hips: [2, 0, 0], chest: [2, 0, 0], head: [26, 0, 0], armR: [-70, 0, -3], foreR: [104, 0, 0], handR: [26, 0, 0], tail: [0, 0, 0] }); }

const folded = { armR: [-22, 0, 2], foreR: [-66, 0, 44], armL: [-22, 0, -2], foreL: [-66, 0, -44] };
// How a statue holds the other weapons.
for (const id of Object.keys(TYPES)) {
  const arm = TYPES[id].arm, base = POSES[id.slice(0, 2)] || POSES[id[0]], more = { bow: { armR: [-30, 0, -20], foreR: [-66, 0, 0], wpn: [96, 0, 4], armL: [-24, 0, 16], foreL: [-70, 0, -18], wpnL: [150, 0, 0] }, cannon: { armR: [-6, 0, -30], foreR: [-34, 0, 14], armL: [-6, 0, 30], foreL: [-34, 0, -14] }, ...(id[0] === 'q' && { spikes: folded, drain: folded, song: { ...folded, armR: [-30, 0, -34], armL: [-30, 0, 34] }, spear: { armR: [-24, 0, -22], foreR: [-66, 0, 0], wpn: [2, 0, 6], armL: [-10, 0, 12], foreL: [-56, 0, -40] } }), pike: { armR: [-30, 0, -14], foreR: [-60, 0, 0], wpn: [4, 0, 6] },
    bolt: { armR: [-52, 0, 0], foreR: [-40, 0, 26], wpn: [100, 0, 0], armL: [-60, 0, 4], foreL: [-34, 0, -30] }, dive: { armR: [-8, 0, -30], foreR: [-30, 0, 0], armL: [-150, 0, 30], foreL: [-70, 0, -30] }, grip: { armR: [-40, 0, -40], foreR: [-80, 0, 0], armL: [-40, 0, 40], foreL: [-80, 0, 0] },
    grasp: id[1] === '1' ? { armR: [-52, 0, -4], foreR: [-58, 0, 0], handR: [30, 0, 0], jaw: [20, 0, 0], ...trunk(-128, [-10, -8, 10, 24, 34, 40]) } : id[1] === '2' ? { head: [8, 0, 0], jaw: [26, 0, 0], ...trunk(-96, [-14, -16, -10, 14, 44, 56]) } : { armL: [-46, 0, 8], foreL: [-60, 0, 0], handL: [34, 0, 0], jaw: [30, 0, 0], ...trunk(-60, [-16, -20, -8, 20, 46, 54]) },
    tide: { head: [0, 0, 0], jaw: [38, 0, 0], armL: [-40, 0, 6], foreL: [-46, 0, 0] }, talons: { armR: [-74, 0, -8], foreR: [-20, 0, 0], handR: [60, 0, 0], jaw: [22, 0, 0], head: [6, 0, 0] }, breath: { head: [2, 0, 0], jaw: [36, 0, 0], armR: [-50, 0, -10], foreR: [-30, 0, 0], handR: [40, 0, 0] }, three: { goat: [16, 0, 0], tail: [-30, 0, 0], tail2: [40, 0, 0], armR: [-60, 0, -8], foreR: [-40, 0, 0], handR: [40, 0, 0] }, hunt: { chest: [18, 0, 0], head: [-6, 0, 0], jaw: [30, 0, 0], armR: [-30, 0, -5], armL: [-4, 0, 5] }, horns: { chest: [12, 0, 0], head: [34, 0, 0], armR: [-50, 0, -3], foreR: [70, 0, 0] } }[arm];
  if (more) POSES[id] = { ...base, rest: { ...base.rest, ...more } };
}
 
const D = Math.PI / 180, e = new Euler(), v = new Vector3(), q = new Quaternion();

// Turns a pose into exact joint placements once, so blending two of them is cheap.
const SINK = new Map(); // how far a statue is let down so that it stands on its stone
export function settle(type, y) { SINK.set(type, y); for (const k of [...named.keys()]) if (k.startsWith(type)) named.delete(k); }
export const settled = (type) => SINK.has(type);
const named = new Map(), own = new WeakMap(); // a pose is a name from POSES, or an object written in the same way
export function solved(type, name) {
  if (typeof name !== 'string') { if (!own.has(name)) own.set(name, new Map()); }
  const key = type + (typeof name === 'string' ? name : ''), cache = typeof name === 'string' ? named : own.get(name);
  if (!cache.has(key)) {
    const pose = typeof name === 'string' ? (POSES[type] || POSES[type.slice(0, 2)] || POSES[type[0]])[name] : name, out = {};
    for (const [j, d] of Object.entries(TYPES[type].joints)) {
      const r = pose[j] || [0, 0, 0], p = pose[j + '@'] || [d[1], d[2], d[3]];
      out[j] = { q: new Quaternion().setFromEuler(e.set(r[0] * D, r[1] * D, r[2] * D, 'YXZ')), p: new Vector3(...p) };
    }
    const held = limbless(type) && type[0] !== 'r'; if (held && type[0] === 'n' && typeof name !== 'string') { const low = (pose['mount@'] || [0, 1])[1] < 0.25; if (!low) { out.mount.p.set(0, 0.52, 0); out.neck.q.identity(); } out.hips.q.identity(); out.chest.q.identity(); } else if (held && typeof name !== 'string' && !pose.own) { const low = (pose['hips@'] || [0, 1])[1] < 0.25, h = pose.hips || [0, 0, 0], c = pose.chest || [0, 0, 0]; if (!low) { out.hips.p.set(0, 0.5, 0); out.hips.q.setFromEuler(e.set((h[0] + c[0] * 0.7) * D, h[1] * D, (h[2] + c[2] * 0.7) * D, 'YXZ')); } out.chest.q.identity(); } // what others do to them only tips them over
    if ((name === 'rest' || held) && SINK.has(type)) for (const [j, d] of Object.entries(TYPES[type].joints)) if (!d[0]) out[j].p.y -= SINK.get(type);
    cache.set(key, out);
  }
  return cache.get(key);
}
export function buildJoints(type) {
  const { joints, scale } = TYPES[type], root = new Object3D(), all = {};
  for (const [name, [parent]] of Object.entries(joints)) { const o = (all[name] = new Object3D()); o.name = name; (o.userData.home = parent ? all[parent] : root).add(o); }
  root.scale.setScalar(scale);
  return { root, all };
}
export function setPose(all, type, a, b = a, k = 0) {
  const A = solved(type, a), B = solved(type, b);
  for (const n in all) { if (all[n].userData.loose) continue; all[n].quaternion.copy(A[n].q).slerp(B[n].q, k); all[n].position.copy(A[n].p).lerp(B[n].p, k); }
}
// A body never moves all at once: the hips and legs lead, the chest follows, then the arms, and the weapon comes last.
const LATE = { chest: 0.05, neck: 0.05, head: 0.13, armR: 0.09, armL: 0.11, foreR: 0.15, foreL: 0.17, wpn: 0.2, wpnL: 0.2, shield: 0.16, cape: 0.2, tail: 0.16, tail2: 0.2, jaw: 0.1, fluke: 0.2, ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => ['b' + i, 0.03 * i])) };
export const inTurn = (t, ease) => (n) => { const w = LATE[n] || 0; return ease(Math.min(1, Math.max(0, (t * 1.2 - w) / (1.2 - 0.2)))); };
// Bends the current placement towards a pose by k (a number, or a number for each joint): used to carry on smoothly from wherever a figure is.
export function easeToPose(all, type, from, to, k) {
  const B = solved(type, to);
  for (const n in all) { if (all[n].userData.loose || !from[n]) continue; const u = typeof k === 'function' ? k(n) : k; q.copy(from[n].q).slerp(B[n].q, u); all[n].quaternion.copy(q); all[n].position.copy(v.copy(from[n].p).lerp(B[n].p, u)); }
}
export const snapshot = (all) => Object.fromEntries(Object.entries(all).map(([n, o]) => [n, { q: o.quaternion.clone(), p: o.position.clone() }]));

// ---- Skin ----
// Parts made of flesh, mail or cloth grow into their neighbours and bend at the joint; armour, bone and rock stay stiff.
// BIND is the pose a body is sculpted in: limbs a little apart. [k, r]: how wide the parts melt together, and how wide the bend is.
export const SOFT = new Set(['hipCore', 'gown', 'torso', 'bodice', 'upperArm', 'foreArm', 'thigh', 'shin', 'horseBody', 'horseHead', 'horseTail', 'horseFore', 'horseHind', 'horseShin',
  'yRump', 'yFront', 'yHead', 'yArm', 'yFore', 'yThigh', 'yShin', 'yPaw', 'yTail', 'yTailTop', 'trunk1', 'trunk2', 'trunk3', 'trunk4', 'trunk5', 'trunk6', 'trunk7', ...MORE_SOFT]);
const wide = { hips: [0, 0], chest: [0.04, 0.055], arm: [0.035, 0.042], fore: [0.016, 0.03], thigh: [0.04, 0.05], shin: [0.018, 0.032], neck: [0.07, 0.08], tail: [0.03, 0.03], tail2: [0.02, 0.03], hand: [0.025, 0.035], paw: [0.025, 0.035], foreLeg: [0.05, 0.05], hindLeg: [0.06, 0.06], foreShin: [0.016, 0.026], hindShin: [0.016, 0.026], head: [0.06, 0.07], t: [0.02, 0.036], fin: [0.04, 0.05], b: [0.03, 0.045], fluke: [0.02, 0.035] };
export const melt = (j) => wide[j] || wide[j.replace(/[RL]$/, '')] || wide[j.replace(/\d+$/, '')] || [0.02, 0.03];
const BENT = { armR: [-14, 0, -42], armL: [-14, 0, 42], foreR: [-34, 0, 0], foreL: [-34, 0, 0], thighR: [-12, 0, -9], thighL: [-12, 0, 9], shinR: [26, 0, 0], shinL: [26, 0, 0], foreShinR: [12, 0, 0], foreShinL: [12, 0, 0], hindShinR: [8, 0, 0], hindShinL: [8, 0, 0] };
const bendOf = (type, j) => (isBeast(type) ? POSES.beast.rest[j] : BENT[j]) || [0, 0, 0];
const bent = new Map();
export const bindQ = (type, j) => { const k = (isBeast(type) ? 'y' : '') + j; if (!bent.has(k)) { const r = bendOf(type, j); bent.set(k, new Quaternion().setFromEuler(new Euler(r[0] * Math.PI / 180, r[1] * Math.PI / 180, r[2] * Math.PI / 180, 'YXZ'))); } return bent.get(k); };
export function setBind(all, type) { for (const [j, d] of Object.entries(TYPES[type].joints)) { all[j].quaternion.copy(bindQ(type, j)); all[j].position.set(d[1], d[2], d[3]); } }
// Is this joint a soft bend between two parts?
export function bends(type, j) { const J = TYPES[type].joints, d = J[j], up = d && J[d[0]]; return !!up && j !== 'hips' && SOFT.has(d[4]) && SOFT.has(up[4]) && !(j === 'head' && !isBeast(type) && !/^octo/.test(d[4])); }
export const kids = (type, j) => Object.keys(TYPES[type].joints).filter((c) => TYPES[type].joints[c][0] === j && bends(type, c));
// The name of a part as it is melted into its neighbours; pieces with the same neighbours share it.
export function skinName(type, j) {
  const J = TYPES[type].joints, part = J[j][4]; if (!part || !SOFT.has(part)) return part; const up = bends(type, j) ? J[J[j][0]][4] : '', down = kids(type, j).map((c) => c + '=' + J[c][4]); return up || down.length ? `${j}|${part}|${up}|${down}` : part;
}
// Cloth that lies on moving limbs: how strongly a point of it follows each of them.
const s01 = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const FOLLOW = { pelvis: { of: ['thighR', 'thighL'], w: (x, y) => { const k = 0.72 * s01((0.0 - y) / 0.17), r = s01((0.05 - x) / 0.1); return [k * r, k * (1 - r)]; } } }; for (const n of ['seaSkirt', 'tabard', 'kilt']) FOLLOW[n] = FOLLOW.pelvis;
// The bends one part takes part in. Each has two places in the list: half way, and all the way over to the other side.
export function slots(type, j) { const J = TYPES[type].joints, f = FOLLOW[J[j][4]], out = []; if (f) for (const c of f.of) { if (J[c]) out.push({ j: c }); } else { if (bends(type, j)) out.push({ j, up: true }); for (const c of kids(type, j)) out.push({ j: c }); } return out; }
const h1 = new Quaternion(), h2 = new Quaternion(), hv = new Vector3(), hp = new Vector3(), one = new Vector3(1, 1, 1);
// How a point of the skin moves, seen from its own part, when it goes over to the other side of a joint by u (0.5 or 1).
export function slotMatrix(out, all, type, { j, up }, u) {
  const o = all[j], d = TYPES[type].joints[j]; if (o.parent !== o.userData.home) return out.identity(); // torn off: nothing left to bend with
  const B = bindQ(type, j); hp.set(d[1], d[2], d[3]);
  if (up) { h1.copy(o.quaternion).invert(); hv.copy(hp).sub(o.position).multiplyScalar(u).applyQuaternion(h1); h1.multiply(B); h2.identity().slerp(h1, u); return out.compose(hv, h2, one); }
  h1.copy(o.quaternion).multiply(h2.copy(B).invert()); h2.identity().slerp(h1, u); hv.copy(o.position).sub(hp).multiplyScalar(u).add(hp).sub(hp.applyQuaternion(h2)); return out.compose(hv, h2, one);
}
// A beast stands with all its feet flat on the stone: the body tips forward until the front feet are as low as the back ones, and every sole is turned level.
for (const id of Object.keys(TYPES)) if (isBeast(id) && id.length === 2) for (const name of ['rest', 'guard']) {
  const P = POSES[id][name], x = (n) => P[n]?.[0] || 0, add = (n, v) => { P[n] = [x(n) + v, ...(P[n]?.slice(1) || [0, 0])]; }, { all, root } = buildJoints(id), low = (list) => Math.min(...list.map((n) => all[n].matrixWorld.elements[13])), front = id === 'ra' && name === 'rest' ? ['handL'] : ['handR', 'handL'];
  for (const w of ['R', 'L']) { if (front.includes('hand' + w)) add('arm' + w, 9); add('thigh' + w, -7); } // the feet are gathered under the body, so that they stay on the stone
  for (let i = 0; i < 5; i++) {
    named.clear(); setPose(all, id, name); root.position.y = 0; root.updateMatrixWorld(true); const tip = Math.max(-6, Math.min(6, ((low(front) - low(['pawR', 'pawL'])) / TYPES[id].scale / 0.24) * 50));
    add('hips', tip); add('head', -tip); add('tail', -tip); for (const n of ['armR', 'armL', 'thighR', 'thighL']) add(n, -tip); if (P.wingR) { add('wingR', -tip); add('wingL', -tip); }
  }
  named.clear();   for (const w of ['R', 'L']) { if (front.includes('hand' + w)) P['hand' + w] = [-(x('hips') + x('chest') + x('arm' + w) + x('fore' + w)), 0, 0]; P['paw' + w] = [-(x('hips') + x('thigh' + w) + x('shin' + w)), 0, 0]; }
}
