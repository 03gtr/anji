/**
 * «حچي الكنز»: the village hears that something was found, and by evening it is gold. While the two of them learn what Yonan did
 * with the water, everybody else is digging; and what nobody wants to hear is that the hill has begun to push.
 */
import { open, doAll, crouch } from '../story/kit.js';
import { K, col } from '../world/batch.js';
import { L, abreast, beats, bring, call, clock, gates, haul, listen, see, solve } from './acts.js';
import { reckon } from './sheets.js';
import { BASIN, GATE_AT, PANS } from './places.js';

const R = L('ryan'), A = L('anji'), HN = L('hanna'), J = L('jojo'), SK = L('sarkis'), SL = L('salam'), MR = L('marius'), SB = L('sabri'), JL = L('jalal'), LM = L('lama');
export const LINKS = [[0, 2], [1, 3], [0, 1, 2], [1, 2, 3]], STUCK = [true, false, false, true], FREE = [true, true, true, true];
export const STONE_W = [1, 2, 3, 5, 7], WANT = 11;
/** The water under the workshop: 8, 18, 28 centimetres at five, six and seven; the lower gate gives way at seventy. */
export const LEVELS = [8, 18, 28], BREAKS = 68;
export const DECOYS = [['lookout', 6, 8, 'يم المطل'], ['fuel', -7, 9, 'ورا البنزين'], ['club', 7, 11, 'يم النادي']];
const away = (g, ...ids) => ids.forEach((id) => { g.actors[id].space = 'away'; });

/* ── 5 · حارس الليل / سوگ الحچي ── */
/** How a rumour is answered: a joke leaves it as it is, a denial feeds it, and the plain dull truth puts it to sleep. */
export const RUMOURS = [
  { who: 'sarkis', t: 'يگولون لگيتوا جرّة ذهب! بگد التنور!', say: ['لا! أبد! منو گال؟', 'إي، وبيها جني يبيع خبز.', 'لگينا دولاب نحاس وسن ناقص. تعرف حداد؟'], back: ['«أبد» هاي گلتيها بسرعة…', 'هاهاها! …يعني أكو جرّة؟', 'حداد؟ آه. شغل يعني. ملّيت من هسه.'] },
  { who: 'salam', t: 'أني سمعت خريطة. وعليها دم.', say: ['ماكو خريطة، سلام! والله ماكو!', 'دم طماطة. چنت آكل فوگها.', 'دفتر حسابات مي: شگد لتر، بيا يوم، سبعين صفحة.'], back: ['حلفتي. اللي يحلف عنده شي.', 'طماطة! هاي كود. فهمت.', 'سبعين صفحة لترات؟ الله يساعدچ.'] },
  { who: 'jojo', t: 'أني عندي خبر: يونان دفن الذهب تحت الدولاب. متر ونص.', say: ['عمو، كافي! ماكو ذهب!', 'متر ونص؟ إحنا گسنا مترين.', 'تحت الدولاب سرداب بيه مي للكاحل وعنكبوت. تعال نظّفه ويانا.'], back: ['ها. عصّبتي. يعني قريب.', 'مترين!! أجيب المجرفة الطويلة.', 'أنظّف؟ …عندي موعد.'] },
];
const treasure = {
  id: 'treasure', title: ['حارس الليل', 'سوگ الحچي'], line: ['ثلاث أصوات بالليل يم الورشة، وسنوكي يعرف الفرق.', 'الخبر طلع من البيت لتر مي، ووصل للسوگ جرّة ذهب.'],
  memory: ['حرست الورشة ليلة وحدة: صبري بصندوگ، هسكي بحفرة، وعمو جوجو بحفرة أعمگ.', 'الإشاعة ما تموت من تصيح عليها. تموت من تملّ.'],
  sign: (T) => T.picks.decoy ?? 0,
  ryan: [async (g, T) => {
    await bring(g, 'sabri', 'jojo'); const S = T.S; let hole = null;
    await open(g, () => { g.time2(22.4, 'after'); T.solo('workshop', 0, 5, 0); g.torch = true; g.sound.song(null); g.put('husky', ...S.at('workshop', 14, -4), 0); g.actors.husky.space = 'world'; g.dogStay('husky', 'sniff'); });
    await T.card();
    await g.say([R('كل القرية تگول أكو ذهب. وأني وياك وترمس چاي.', 'tired', { c: 'both', to: 'snooki' }), R('إذا سمعت شي… لا تنبح. بس گلي.', 'tease', { to: 'snooki' })]);
    const [bx, bz] = S.at('workshop', -9, -5); T.keep(g.prop('crate', { x: bx, z: bz, w: 1.3, d: 1.1, hh: 1.1 }));
    await listen(g, { at: [bx, bz], name: 'خربشة', sound: () => g.sound.play('step', { on: 'wood' }), goal: 'أكو أحد. دوّر الصوت بأذنك', hints: ['المؤشر يگول الصوت منين يجي. لف الكاميرا حتى يصير گدامك.', 'صندوگ چبير، ورا الورشة عاليسار.'], label: 'افتح الصندوگ' });
    g.put('sabri', ...S.at('workshop', -7.6, -4.4), Math.PI / 2); g.actors.sabri.space = 'world'; g.sound.play('doorOpen'); await g.facing('sabri', 'ryan');
    await g.say([SB('مساء الخير.', 'smile', { c: 'both' }), R('صبري. إنت جوّه صندوگ.', 'surprise', { c: 'close' }), SB('أحميلك ياه! من الناس. اللي ممكن يجون. ويختبون بصندوگ.', 'worried', { g: 'explain' }), R('وهذا الجهاز بإيدك؟', 'think'), SB('كاشف معادن. اشتريته اليوم. لگيت بيه مفاتيح سيارتي مرتين.', 'tease', { c: 'close' }), R('روح نام، صبري. وباچر تعال ساعدنا بصدگ.', 'laugh')]);
    g.walk('sabri', ...S.at('workshop', -20, 9), { timeout: 8 }).catch(() => {}); T.save();
    await listen(g, { at: () => g.pos('husky'), name: 'حفر', sound: () => g.sound.play('throw'), goal: 'صوت ثاني. أحد يحفر', hints: ['سريع، وبلا تعب، وبلا مجرفة…', 'بالجهة الثانية، عاليمين.'], label: 'شوف منو يحفر' });
    await g.say([R(`…${g.names('husky')}؟`, 'surprise', { c: 'both', to: 'husky' }), R('إنتِ هم صدگتي بالذهب؟', 'laugh', { to: 'husky' })]); g.sound.play('bark', { deep: false }); g.dogFollow('husky'); g.actors.husky.follow = { of: 'ryan', side: -1, back: 1.3, gap: 1.6 };
    const [hx, hz] = S.at('workshop', 3, -12); hole = T.keep(g.build((b) => { b.tube(0, -0.2, 0.05, 0, 0.95, 0.9, 12, col('#4b3a2a'), K.dirt, { cap: true }); for (let i = 0; i < 6; i++) b.ball(Math.cos(i * 1.1) * 1.4, 0.1, Math.sin(i * 1.1) * 1.4, 0.4, 0.25, 0.4, col('#6d543b'), K.dirt, { seed: i }); }, { x: hx, z: hz })); void hole;
    await listen(g, { at: [hx, hz], name: 'أحد يغني', sound: () => { g.sound.play('whine'); }, goal: 'هذا مو چلب', hints: ['صوت يغني حتى ما يخاف.', 'ورا الورشة بالضبط.'], label: 'شوف جوّه الحفرة', r: 2.4 });
    await g.say([J('منو هناك؟! أني مسلّح! بمجرفة!', 'worried', { away: true }), R('عمو جوجو. إنت جوّه حفرة.', 'think', { c: 'close', away: true }), J('أدري أني جوّه حفرة! أني حفرتها!', 'firm'), J('…بس نسيت أحفر درج.', 'sad')]);
    await beats(g, { n: 4, at: [hx, hz], r: 2.8, label: 'اسحب!', what: 'الحبل', period: 1.8, goal: 'اسحب ويا نَفَسه: من يمتلي المؤشر', hints: ['مو بالقوة. بالوگت.', 'اضغط من يصير المؤشر أخضر.'], hit: async (n) => { if (n < 4) g.hud.subtitle(g.names('jojo'), ['هوب!', 'كرشي! على كيفك!', 'أشوف نجوم! صدگ نجوم!'][n - 1], 1600); }, miss: async () => { g.hud.subtitle(g.names('jojo'), 'رجعت! رجعت لجوّه!', 1600); } });
    g.put('jojo', hx + 1.6, hz + 1.2, 0); g.actors.jojo.space = 'world'; await g.facing('jojo', 'ryan');
    await g.say([J('ما شفتني. وأني ما شفتك.', 'firm', { c: 'both' }), R('عمو، ليش كلهم يحچون عن يونان، ومحد يگول ما أعرف؟', 'think', { c: 'close' }), J('لأن «ما أعرف» ما تنحچى بالسوگ، وليدي.', 'calm', { c: 'close', wait: 0.7 })]);
  }, async (g, T) => { await hideTin(g, T); }],
  anji: [async (g, T) => {
    await bring(g, 'sarkis', 'salam', 'jojo');
    await open(g, () => { g.time2(10.2, 'clear'); T.solo('market', 0, 9, Math.PI); g.putAt('sarkis', 'market', 5.4, 2.4, Math.PI); g.putAt('salam', 'market', -3, 1.4, 0); g.putAt('jojo', 'market', 1.4, -4, 0); g.sound.song('warm'); });
    await T.card(); await call(g, 'lama', [LM('أنجي. ربيع سألني إذا صدگ لگيتوا تاج.', 'tease'), A('تاج؟! الصبح چان دولاب!', 'surprise'), LM('الظهر يصير ملك مدفون. لا تنكرين، ولا تصيحين. احچي شي ممل.', 'think')]);
    let heat = 0.72; const left = new Set([0, 1, 2]); g.hud.meter({ label: 'حچي السوگ', value: heat, tone: 'bad' });
    while (left.size) {
      g.goal('ردّي على حچي السوگ', () => (left.size ? g.pos(RUMOURS[[...left][0]].who) : null), ['كل واحد عنده نسخة. ثلاث ردود لكل واحد.', 'الإنكار يكبّر الحچي، والنكتة تخليه مثل ما هو. الشي الممل يطفّيه.']);
      const i = await Promise.race([...left].map((k) => g.use({ id: `rum${k}`, at: () => g.pos(RUMOURS[k].who), r: 2.6, label: `شوفي ${g.names(RUMOURS[k].who)} شيگول` }).then(() => k))); for (const k of left) g.drop(`rum${k}`); left.delete(i);
      const m = RUMOURS[i]; await g.facing(m.who, 'anji'); await g.say([L(m.who)(m.t, 'surprise', { c: 'both' })]); const k = await g.choose(m.say); heat = Math.max(0, Math.min(1, heat + [0.16, 0.02, -0.24][k])); await g.say([L(m.who)(m.back[k], ['surprise', 'laugh', 'tired'][k], { c: 'close' })]); g.hud.meter({ label: 'حچي السوگ', value: heat, tone: heat > 0.5 ? 'bad' : 'good' });
    }
    T.pick('cool', heat < 0.35); g.hud.meter(null); await g.say([heat < 0.35 ? A('شفتي؟ ماكو أحد يتبع قصة عن لترات مي.', 'tease', { c: 'close', away: true }) : A('هسه صار بيها جني وخريطة. زين. لعد خل نوديهم لغير مكان.', 'think', { c: 'close', away: true })]);
  }, async (g, T) => { await hideTin(g, T); }],
};
/** A tin buried where the diggers will go instead; the other one can find it in their own world, if they are shown the sign. */
async function hideTin(g, T) {
  if (T.resumed) await open(g, () => { T.solo('garden', 0, 12, 0); });
  await g.say([g.who === 'ryan' ? R('خل نسوي لهم كنز. بعيد. وبيه شي يستاهل الحفر.', 'tease', { c: 'close', away: true }) : A('علبة، وبيها شي حلو. واللي يحفر يلگى. بس مو هنا.', 'tease', { c: 'close', away: true })]);
  T.pick('decoy', await g.choose(DECOYS.map((d) => `نخبّيها ${d[3]}`), { title: 'وين نخلّي الكنز الچذاب؟' })); g.sound.play('throw'); g.hud.toast(g.her(['انخبّت. بالأخير تطلع إشارة: راويها لأنجي، وتدوّر عليها بعالمها.', 'انخبّت. بالأخير تطلع إشارة: راويها لريان، ويدوّر عليها بعالمه.']), 'good', 5200); await g.sleep(1);
}

/* ── 6 · أربع بوابات / ميزان الحجر ── */
const weirs = {
  id: 'weirs', title: ['أربع بوابات', 'ميزان الحجر'], line: ['بوابات البستان مربوطة ببعضها: تفتح وحدة، تنسد وحدة.', 'يونان وزن حصة البستان بالحجر. والحجر بعده هنا.'],
  memory: ['أربع عجلات، وكل وحدة تعاند جارتها. من انفتحن كلهن، البستان شرب.', 'حطيت الحجر على گد الحصة، والميزان وگف. يونان چان يوزن المي مثل الخبز.'],
  ryan: [async (g, T) => {
    const S = T.S; await open(g, () => { g.time2(12.6, 'clear'); T.pair('orchard', 0, 6, Math.PI); g.sound.song('warm'); });
    await T.card();
    await g.say([A('صفحة ١٢: «البستان ياخذ أول. الساعة تاخذ اللي يزيد».', 'think', { c: 'both' }), R('يعني المي يجي لهنا أول. من أربع بوابات.', 'smile'), A('أني أوزن حصته على الميزان. وإنت افتحهن.', 'smile'), R('سهلة.', 'smile', { c: 'close' }), A('مكتوب جوّاها بخط زغير: «مو سهلة».', 'tease', { c: 'close' })]);
    const spots = GATE_AT.map(([x, z]) => S.at('orchard', x, z)), mk = GATE_AT.map(([x, z]) => { const [wx, wz] = S.at('orchard', x, z - 1.4); return T.keep(g.build((b, f) => plank(b, f, false), { x: wx, z: wz })); });
    await g.black(async () => { g.actors.anji.follow = null; g.put('anji', ...S.at('orchard', PANS[0] - 1.2, PANS[1]), Math.PI / 2); }); // she stays at her scales
    const n = await gates(g, { at: spots, open: STUCK, links: LINKS, want: FREE, label: 'دوّر العجلة', goal: 'افتح البوابات الأربعة', hints: ['كل عجلة تحرّك روحها وغيرها. دوّر وحدة وباوع منو تحرّك وياها.', 'الأولى تحرّك ١ و٣. الثانية ٢ و٤. الثالثة ١ و٢ و٣. الرابعة ٢ و٣ و٤. تحتاج كل العجلات، مرة وحدة لكل وحدة.'], moved: (s) => s.forEach((o, i) => mk[i].redo((b, f) => plank(b, f, o))) });
    T.best('weirs', n); g.sound.play('splash'); await see(g, S.at('orchard', 0, -1.4), { y: 0.2, from: 7, up: 2.6, time: 3 });
    await g.say([R(n <= 4 ? 'أربع لفات. ولا وحدة زايدة.' : 'كلهن. وما گلت ولا كلمة وصخة.', 'laugh', { c: 'both' }), A('أني سمعت وحدة.', 'tease')]);
  }, async (g, T) => { await push(g, T); }],
  anji: [async (g, T) => {
    const S = T.S, to = S.at('orchard', ...PANS); await open(g, () => { g.time2(12.6, 'clear'); T.pair('orchard', -5, 8, -Math.PI / 2); g.sound.song('warm'); });
    await T.card(); const [cx, cz] = to; let tilt = 0; const bal = T.keep(g.build((b, f) => scale(b, f, 0), { x: cx, z: cz, solid: null }));
    await g.say([R('أني على البوابات. وإنتِ على الميزان. شنو مكتوب؟', 'smile', { c: 'both' }), A('«حصة البستان إحدعش. الحجر عليه نقاطه. لا تزيد ولا تنقّص، لأن الزيتون يعرف».', 'smile', { g: 'explain' }), R('الزيتون يعرف؟', 'think'), A('أني أصدگ يونان أكثر من سركيس.', 'tease', { c: 'close' })]);
    g.actors.ryan.follow = null; g.put('ryan', ...S.at('orchard', 2, 1), Math.PI);
    const at = [[-12, 10], [-9.5, 12], [-6, 12.4], [-3, 11], [-11, 7]], names = ['أم نقطة', 'أم نقطتين', 'أم ثلاثة', 'أم خمسة', 'أم سبعة'];
    await haul(g, { to, take: 'شيلي الحجرة', lay: 'حطيها بالكفة', back: 'رجّعيها لمكانها', goal: 'حطي بالكفة حجر وزنه ١١', hints: ['النقاط على الحجر هي وزنه. تگدرين تشيلين اللي حطيتيها.', '٧ و٣ و١ يصيرن ١١. وأكو غير حل هم.'], things: STONE_W.map((w, i) => ({ name: names[i], at: S.at('orchard', ...at[i]), draw: (b) => { b.ball(0, 0.12 + w * 0.012, 0, 0.17 + w * 0.022, 0.14 + w * 0.014, 0.16 + w * 0.02, col('#a4977e'), K.rock, { seg: 8, lump: 0.08, seed: w }); for (let k = 0; k < w; k++) b.ball(Math.cos((k / w) * 6.28) * 0.09, 0.27 + w * 0.026, Math.sin((k / w) * 6.28) * 0.09, 0.018, 0.012, 0.018, col('#2b2622'), K.paint, { seg: 5, lump: 0 }); } })), full: (on) => [...on].reduce((a, i) => a + STONE_W[i], 0) === WANT, change: (on) => { const w = [...on].reduce((a, i) => a + STONE_W[i], 0); tilt = Math.max(-1, Math.min(1, (w - WANT) / 8)); bal.redo((b, f) => scale(b, f, tilt)); g.sound.play(w === WANT ? 'clue' : 'tick'); g.hud.meter({ label: w === WANT ? 'الميزان واگف' : w < WANT ? 'الكفة خفيفة' : 'الكفة ثگيلة', value: 0.5 + tilt / 2, tone: w === WANT ? 'good' : '' }); } });
    g.sound.play('splash'); await g.say([A('وگف. إحدعش بالضبط.', 'smile', { c: 'close', away: true }), R('والبوابات انفتحن! أنجي، المي يمشي!', 'surprise', { c: 'both' })]);
  }, async (g, T) => { await push(g, T); }],
};
function plank(b, f, open) { b.box(f, 0, 0, 0.92, 0.09, open ? 0.62 : -0.35, open ? 1.2 : 0.42, col('#7a5636'), K.wood); b.tube(0, 1.42, 1.62, 0, 0.05, 0.05, 6, col('#3a3634'), K.metal); for (let i = 0; i < 10; i++) b.ball(Math.cos(i * 0.628) * 0.27, 1.64, Math.sin(i * 0.628) * 0.27, 0.05, 0.04, 0.05, col(open ? '#5f8a56' : '#a3413a'), K.metal, { seg: 5, lump: 0 }); if (open) b.box(f, 0, 0.9, 0.85, 1.6, -0.2, -0.05, col('#5f97b8'), K.paint, { sides: 0 }); }
function scale(b, f, tilt) { b.tube(-1.05, -0.3, 1.5, 0, 0.08, 0.06, 8, col('#46301f'), K.wood); for (let i = -6; i <= 6; i++) b.ball(-1.05 + i * 0.175, 1.5 - (i / 6) * tilt * 0.22, 0, 0.1, 0.045, 0.05, col('#6d4a2e'), K.wood, { seg: 5, lump: 0 }); for (const k of [-1, 1]) { const y = 0.42 - k * tilt * 0.14; b.tube(-1.05 + k * 1.05, y, y + 0.06, 0, 0.62, 0.66, 14, col('#a8843f'), K.metal, { cap: true }); } for (let i = 0; i < 3; i++) b.ball(-2.1 + (i - 1) * 0.3, 0.62 + tilt * 0.14, 0, 0.2, 0.16, 0.2, col('#8d8069'), K.rock, { seed: i }); }
/** The water comes, and with more behind it than there should be. */
async function push(g, T) {
  const S = T.S; if (T.resumed) await open(g, () => { g.time2(13.4, 'clear'); T.pair('orchard', 1, 5, Math.PI); }); else { g.actors[g.mate()].space = 'world'; g.put(g.mate(), g.me.x + 1.1, g.me.z + 0.5, Math.PI); g.actors[g.mate()].follow = { of: g.who, side: 0.95, back: 0.55, gap: 1.9 }; }
  const he = g.who === 'ryan'; g.goal(g.her(['شوف المي وين وصل', 'شوفي المي وين وصل']), S.at('orchard', BASIN[0], BASIN[1] - 1.8), ['الحوض الحجري بنص البستان.', g.her(['روح للحوض واضغط.', 'روحي للحوض واضغطي.'])]); await g.use({ id: 'basin', at: S.at('orchard', BASIN[0], BASIN[1] - 1.8), r: 2, label: 'شوف الحوض' }); g.goal(null);
  await g.direct(async () => { await crouch(g, g.who, 0.8); });
  await g.say([he ? A('بارد. طعمه جبل.', 'smile', { c: 'both' }) : A('بارد. طعمه جبل.', 'smile', { c: 'close' }), R('بس هواي، أنجي. يونان كاتب إحدعش. هذا… ثلاثين؟ أربعين؟', 'worried', { c: 'close' }), A('ثلج هالسنة أكثر من كل السنين.', 'think'), R('والباب مال السرداب مسدود من خمسين سنة. كل هالمي وين چان يروح؟', 'worried', { c: 'both' }), A('…يمكن ما چان يروح.', 'surprise', { c: 'close', wait: 0.8 })]); g.sound.play('hit', { v: 0.3 });
}

/* ── 7 · السن الناقص / الولد اللي سكت ── */
const boy = {
  id: 'boy', title: ['السن الناقص', 'الولد اللي سكت'], line: ['الدولاب يحتاج سن، والسن يحتاج واحد قوي. ماريوس بالباب.', 'عمو حنّا يريد يمشي. ويريد أحد يمشي وياه، بلا أسئلة.'],
  memory: ['ماريوس دگ وياي سن الدولاب. وجوّه، لگينا أسماء كل بيت شرب من مي يونان.', 'حنّا چان عمره تسع سنين. ومن ذاك اليوم وهو شايل سر، مو ذنب.'],
  ryan: [async (g, T) => {
    await bring(g, 'marius'); const S = T.S; await open(g, () => { g.time2(15.2, 'cloudy'); T.solo('workshop', 1.6, 0.4, Math.PI); g.put('marius', ...S.at('workshop', -0.7, -0.6), 0.6); g.sound.song('warm'); });
    await T.card();
    await g.say([MR('يعني هاي هي الخرابة اللي أنجي تختفي بيها كل يوم.', 'tease', { c: 'both' }), R('مو خرابة. ورشة.', 'smile'), MR('ريان. السگف مال السما.', 'laugh', { c: 'close' }), R('جبت السن؟', 'think'), MR('الحداد گال شهر. أني گلتله ساعة. تفاهمنا.', 'smile')]);
    const at = S.at('workshop', 0.4, -1.9), talk = [[MR('امسكه عدل. من أگول هوب.', 'firm')], [MR('تدري شنو يعجبني بيك؟ ما تگول «سهلة» مرتين.', 'smile'), R('گلتها البارحة.', 'laugh')], [MR('هي تحچي عنك وإنت مو هنا. لا تگول گلتلك.', 'soft'), R('…ما گلت شي.', 'soft')], []];
    await beats(g, { n: 4, at, r: 2.2, period: 1.5, label: 'دگ!', what: 'المطرگة', goal: 'دگ السن ويا ماريوس', hints: ['هو يدگ وإنت تدگ. إيقاع واحد.', 'اضغط من يصير المؤشر أخضر.'], hit: async (n) => { g.actors.marius.h.gesture('heavy'); if (talk[n - 1].length) await g.tell(talk[n - 1]); }, miss: async () => { g.hud.subtitle(g.names('marius'), 'إصبعي! هذا إصبعي!', 1500); } });
    T.S.redo(); g.sound.play('clue'); T.save();
  }, async (g, T) => {
    await bring(g, 'marius'); const S = T.S; if (T.resumed) await open(g, () => { g.time2(15.8, 'cloudy'); T.solo('workshop', 1.2, 0.2, Math.PI); g.put('marius', ...S.at('workshop', -0.7, -0.6), 0.6); }); else g.actors.marius.space = 'world';
    g.goal('أكو كتابة بگلب الدولاب', S.at('workshop', 0.4, -1.9), ['محفورة جوّه، بالنص.', 'روح للدولاب واضغط.']); await g.use({ id: 'hub', at: S.at('workshop', 0.4, -1.9), r: 2.1, label: 'اقرا الكتابة' }); g.goal(null);
    await solve(g, { id: 'names', at: S.at('workshop', 0.4, -1.9), r: 2.1, label: 'احسب حصص المي' }, () => reckon(g, {
      title: 'سنة القحط', kicker: 'گلب الدولاب', rows: [['مي العين باليوم', '١٢ سطل'], ['بيت سركيس الچبير، بيت سلام، بيت حنّا', '٣ سطول لكل بيت'], ['بيت جوجو', '٣ سطول'], ['الساعة حتى تدگ', '٥ سطول']], ask: 'العين تنطي ١٢ بس. إذا كل بيت أخذ حصته، شگد يبقى للساعة؟', answers: ['٥ سطول: تدگ', 'سطلين: يادوب', 'ولا شي'], right: 2, wrong: { any: 'اجمع البيوت الأربعة: كل بيت ثلاثة.' }, help: ['أربع بيوت، وكل بيت ثلاث سطول.', '٤ في ٣ يساوي ١٢. ما يبقى شي.'], done: 'ولا سطل. الساعة سكتت حتى البيوت تشرب.',
    }));
    await g.say([R('هو سدّها. انطى مي الساعة للبيوت. حتى للي گالوا عنه…', 'surprise', { c: 'close', away: true }), MR('بيت جوجو. اللي يگول حرامية.', 'think', { c: 'both' }), R('ومحد عرف منين إجاهم المي.', 'soft'), MR('وهو سمعهم يحچون. وسكت.', 'soft', { c: 'close', wait: 0.6 })]);
    const i = await g.choose(['أروح أگول لجوجو. هسه.', 'لا. أول شي نسأل اللي طبعة إيده بالطين.']); T.pick('rush', i === 0);
    await g.say(i === 0 ? [MR('وتگله شنو؟ إنت غلط من خمسين سنة، ومساء الخير؟', 'tease', { c: 'both' }), R('…لا. صح. مو حچايتي حتى أحچيها.', 'soft')] : [MR('هذا اللي أگوله. مو أعمى أني، وإنت هم مو أعمى.', 'smile', { c: 'both' })]);
  }],
  anji: [async (g, T) => {
    await bring(g, 'hanna'); await open(g, () => { g.time2(16.9, 'after'); g.putAt('hanna', 'garden', 1.1, 20.4, Math.PI); T.solo('garden', 0, 18.6, 0); g.sound.song('still'); });
    await T.card();
    await g.say([HN('أنجي. تمشين ويا رجال چبير، شويّة؟', 'soft', { c: 'both' }), A('وين ما تريد، عمو.', 'soft'), HN('للورشة. ما دخلتها من… من چنت أوصل لطاولتها.', 'sad', { away: true, wait: 0.5 })]);
    const S = T.S, stops = [[9, 32], [5.5, 18], [0, 5.4]].map((p) => S.at('workshop', ...p)), hooks = stops.map(([x, z]) => T.keep(lamp(g, x + 0.9, z)));
    g.pace = 0.7; g.actors.hanna.follow = { of: 'anji', side: 0.9, back: 0.1, gap: 0.8 };
    const said = [[HN('چان يخليني أشيل المفتاح. كله أطول من إيدي.', 'smile'), A('چنت تساعده.', 'soft'), HN('چنت أخرّب، وهو يگول أساعد.', 'laugh')], [HN('سنة ما نزل مطر. الناس تتعارك على سطل.', 'sad'), HN('ويونان گام يحسب. كل ليلة يحسب.', 'calm', { away: true })], [HN('آخر ليلة گالي: حنّا، الساعة تعيش بلا مي. الناس لا.', 'sad', { c: 'close' }), A('…وسدّها.', 'soft'), HN('أني سدّيتها. إيده چانت ترجف.', 'sad', { c: 'close', wait: 0.8 })]];
    for (let i = 0; i < 3; i++) { g.goal('امشي ويا عمو حنّا، على خطوته', stops[i], ['يواش. هو يمشي على مهله.', 'أكو فانوس بالدرب. وصليله واشعليه.']); await g.use({ id: `lan${i}`, at: stops[i], r: 2.2, label: 'اشعلي الفانوس' }); g.goal(null); hooks[i].set({ on: true }); g.sound.play('glow', { n: i }); await abreast(g, 'hanna'); await g.facing('hanna', 'anji'); await g.say(said[i]); }
    g.pace = 1; T.save();
  }, async (g, T) => {
    await bring(g, 'hanna'); const S = T.S; if (T.resumed) await open(g, () => { g.time2(17.6, 'after'); T.solo('workshop', 0.4, 2, Math.PI); g.put('hanna', ...S.at('workshop', -0.8, 3), Math.PI); }); g.actors.hanna.space = 'world'; g.actors.hanna.follow = null; g.pace = 1;
    await g.walk('hanna', ...S.at('workshop', -2.7, 1.5), { timeout: 9, near: 0.4 }).catch(() => {}); await g.facing('hanna', 'anji');
    await g.say([HN('هذا الكرسي مالي.', 'soft', { c: 'both' }), A('الزغير.', 'soft', { c: 'close' }), HN('گالي: لا تگول لأحد. الناس إذا عرفت إنها مديونة، تستحي. وإذا استحت، تكره.', 'think', { c: 'close', g: 'explain' }), A('فخلّاهم يحچون عنه.', 'sad'), HN('وأني سمعتهم. خمسين سنة. كل مرة گلت بگلبي: هسه أگول. وما گلت.', 'hurt', { c: 'close', away: true, wait: 0.8 })]);
    const i = await g.choose(['سرّك يبقى سرّك. ما أگول لأحد غير ريان.', 'عمو، ما أگدر أوعدك. بس ما أحچي قبل ما تحچي إنت.', '(تگعدين يمه. ساكتة)']); T.pick('promise', i);
    await g.say([[HN('ريان إي. ريان چان لازم يعرف من لگى النص مالي… لا. مو مالي. مال يونان.', 'soft', { c: 'both' })], [HN('هذا أصدگ من الوعد.', 'smile', { c: 'both' })], [HN('يونان هم چان يعرف يسكت هيچ.', 'smile', { c: 'both' })]][i]); await g.say([A('شنو چانت تسوي، من تدگ؟', 'soft'), HN('تدگ مرة. ويطلعون الناس بالشارع. محد يگول شي. بس يسمعون المي.', 'soft', { c: 'close', away: true })]);
  }],
};
const lamp = (g, x, z) => g.prop('lantern', { x, z, on: false, s: 1.7 });

/* ── 8 · الشگ / الظل عالمي ── */
const crack = {
  id: 'crack', title: ['خمس شگوگ', 'المي يصعد'], line: ['بالحايط التحتاني خمس شگوگ. وحدة بيهن مو نايمة.', 'ثلاث علامات جوّه، والمي يمشي عليهن.'],
  memory: ['جلال جاب مضخته بلا ما أطلب. وگال: «مرة وحدة خل أكون بأول القصة، مو بآخرها.»', 'عشرة سانتي بالساعة. حسبتها ثلاث مرات. وثلاث مرات طلعت قبل الفجر.'],
  sign: () => (0),
  ryan: [async (g, T) => {
    await bring(g, 'jalal'); const S = T.S; await open(g, () => { g.time2(18.6, 'rain'); T.solo('orchard', 0, 5, Math.PI); g.put('jalal', ...S.at('orchard', 2, 4), -Math.PI / 2); g.torch = true; g.sound.song('grey'); });
    await T.card();
    await g.say([JL('سمعت عندكم مي. جبت مضخة.', 'calm', { c: 'both' }), R('جلال. ما گلت لأحد.', 'surprise'), JL('صبري گال لكل القرية. وأني… عندي حساب قديم وياكم. مقطع وصوت.', 'sad', { c: 'close' }), R('خلص ذاك.', 'soft'), JL('إلك خلص. خليني أشتغل.', 'calm')]);
    const pts = [[-11.6, -3.2], [-6, -3.2], [0, -3.2], [6, -3.2], [11.6, -3.2]].map((p) => S.at('orchard', ...p)), read = [['واحد', '٢ ملم. وعليه عشب.'], ['ثنين', '٣ ملم. يابس.'], ['ثلاثة', '٢ ملم. وحافته سودة، عتيگ.'], ['أربعة', '٥ ملم. والحافة بيضة، جديدة. وينگط.'], ['خمسة', '٤ ملم. مسدود بطين من زمان.']];
    pts.forEach(([x, z], i) => T.keep(g.build((b, f) => { for (let k = 0; k < 6; k++) b.box(f, Math.sin(k * 2.1 + i) * 0.09, 0, 0.05 + (i === 3 ? 0.05 : 0), 0.05, k * 0.2, k * 0.2 + 0.24, col('#1d1a17'), K.paint); b.box(f, 0.25, 0.02, 0.2, 0.03, 1.25, 1.4, col('#ece4d6'), K.paint); }, { x, z: z + 0.9 })));
    await doAll(g, pts.map(([x, z], i) => ({ id: `cr${i}`, at: [x, z + 1.6], label: `شوف الشگ ${read[i][0]}`, go: async () => { g.sound.play('tick'); g.hud.subtitle('', `الشگ ${read[i][0]}: ${read[i][1]}`, 3600); await g.sleep(1.6); } })), (left, n) => g.goal(`شوف شگوگ الحايط (${n.toLocaleString('ar-IQ')}/٥)`, () => [...left].sort((a, b) => g.dist('ryan', a.at) - g.dist('ryan', b.at))[0]?.at, ['الحايط ورا الساگية. خمس علامات بيضة.', 'امشِ ويا الحايط من طرف لطرف، واقرا كل شگ.']));
    await solve(g, { id: 'which', at: () => g.pos('jalal'), r: 2.6, label: 'گول لجلال أي وحدة' }, () => reckon(g, { title: 'أي شگ يكبر؟', kicker: 'الحايط التحتاني', rows: read.map(([a, b]) => [`الشگ ${a}`, b]), ask: 'أكبر وحدة مو شرط هي الخطر. منو بيهن جديدة؟', answers: read.map(([a]) => a), right: 3, wrong: { 0: 'العشب ما يطلع بشگ عمره يوم.', 1: 'يابس. ماكو مي وراه.', 2: 'السواد يريد سنين.', 4: 'الطين القديم بعده ماسك.', any: '' }, help: ['دوّر على شي يگول «هالأسبوع»، مو «هالسنة».', 'حافة بيضة وتنگط: الرابع.'], done: 'الرابع. ورا هذا الحايط باب المي.' }));
    await g.say([JL('مضختي تاخذ شويّة. مو كلشي.', 'worried', { c: 'both' }), R('يعني نربح ساعة.', 'think'), JL('مرة وحدة خل أكون بأول القصة، مو بآخرها. روح. أني هنا.', 'firm', { c: 'close' })]);
  }, async (g, T) => { await nobody(g, T); }],
  anji: [async (g, T) => {
    const S = T.S, U = S.under; await open(g, () => { S.down({ anji: [13, 10, Math.PI] }); away(g, 'ryan', 'snooki', 'husky'); U.light([[...U.at(13, 10), 0.8], [...U.at(8, 8), 0.8], [...U.at(4, 10), 0.8], [...U.at(6, 8), 0.7]]); U.water(0.08); g.torch = true; g.sound.song('grey'); });
    await T.card(); await g.say([A('المي چان للكعب البارحة. هسه…', 'worried', { c: 'close', away: true }), A('يونان خط علامات على الحيطان. ثلاثة. أقراهن وأحسب.', 'firm', { away: true })]);
    const pts = [[11, 8], [4, 10], [6, 8]], when = ['الساعة خمسة', 'الساعة ستة', 'الساعة سبعة'];
    for (let i = 0; i < 3; i++) { U.water(LEVELS[i] / 100); g.time2(17 + i, null); g.goal(`علامة ${when[i]}`, U.at(...pts[i]), ['العلامات بيضة على الحيطان، يم الأضوية.', ['بالممر، گدامچ عاليسار.', 'بالغرفة الزغيرة، جوّه المفرق.', 'بآخر الممر الثاني، يم البوابة القديمة.'][i]]); U.build((b, f) => { b.box(f, 0, 0, 0.07, 0.07, 0, 1.1, col('#ece4d6'), K.paint); for (let k = 0; k < 10; k++) b.box(f, 0.06, 0, 0.12, 0.05, k * 0.1, k * 0.1 + 0.02, col('#a3413a'), K.paint); }, U.at(...pts[i], 0.8, 0.6)); await g.use({ id: `lvl${i}`, at: U.at(...pts[i]), r: 1.9, label: 'اقري العلامة', space: 'under' }); g.sound.play('pick'); g.hud.toast(`${when[i]}: ${LEVELS[i].toLocaleString('ar-IQ')} سانتي`, 'good', 3600); await g.sleep(0.8); }
    await solve(g, { id: 'sum', at: () => g.pos('anji'), r: 9, label: 'احسبيها', space: 'under' }, () => reckon(g, { title: 'المي يصعد', kicker: 'دفتر أنجي', rows: [...when.map((w, i) => [w, `${LEVELS[i].toLocaleString('ar-IQ')} سانتي`]), ['البوابة القديمة تتحمّل لحد', `${BREAKS.toLocaleString('ar-IQ')} سانتي`]], ask: 'على هالسرعة، شوكت يوصل المي للحد؟', answers: ['الساعة تسعة', 'الساعة إحدعش', 'الفجر'], right: 1, wrong: { 0: 'ساعتين تزيد عشرين بس.', 2: 'أبكر من هذا، للأسف.', any: '' }, help: ['شگد يزيد كل ساعة؟ وشگد باقي من ٢٨ لحد ٦٨؟', 'عشرة كل ساعة، وباقي أربعين: أربع ساعات بعد السبعة.'], done: 'إحدعش بالليل. الليلة.' }));
    let out = false; const t = clock(g, 70, 'المي', () => { out = true; }); g.goal('اطلعي. بسرعة', U.at(13, 11), ['الدرج بأول الممر، منين نزلتي.', 'ارجعي للمفرق، وبعدين يمين للآخر.']); let y = 0.3; const up = g.each((dt) => { y = Math.min(0.62, y + dt * 0.004); U.water(y); });
    try { await g.use({ id: 'ladder', at: U.at(13, 11), r: 2, label: 'اصعدي الدرج', space: 'under' }); } finally { up(); t.stop(); } if (out) await g.tell([A('بللت كلشي. بس طلعت.', 'tired')]);
  }, async (g, T) => { await nobody(g, T); }],
};
/** They tell the village, and the village has already decided what the story is about. */
async function nobody(g, T) {
  await bring(g, 'jojo', 'sarkis', 'salam'); const cool = T.picks.cool;
  await open(g, () => { g.time2(19.3, 'rain'); T.pair('market', 0, 5, Math.PI); g.putAt('jojo', 'market', -1.4, 1.2, 0); g.putAt('sarkis', 'market', 0.4, 0.6, 0); g.putAt('salam', 'market', 1.9, 1.3, 0); g.sound.song('grey'); });
  await g.say([R('الحايط التحتاني راح ينفتح. الليلة. لازم البيوت الجوّانية تطلع لفوگ.', 'firm', { c: 'both', g: 'explain' }), J('ها! هاي حيلة. تريدون تبعدونا عن الذهب!', 'firm', { c: 'both' }), A('عمو جوجو، ماكو ذهب. أكو مي.', 'worried'), SK(cool ? 'هي گالت لترات من البداية… بس الليلة؟ بالمطر؟' : 'البارحة گلتوا جني وخريطة. واليوم طوفان؟', 'think'), SL('خمسين سنة ما صار شي.', 'calm'), A('لأن أحد دفع ثمنها خمسين سنة.', 'hurt', { c: 'close', wait: 0.5 }), R('أنجي…', 'soft'), A('تعال. ما راح يسمعون الحچي. لعد يسمعون شي ثاني.', 'firm', { c: 'both' })]);
}

export const ARC2 = [treasure, weirs, boy, crack];
