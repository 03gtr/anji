/**
 * «ليلة المي»: the thaw comes in one night. People are woken who do not want to be woken, the oldest of them goes down alone
 * to open what he once closed, and two wheels have to be turned by two people. Then it is dawn, and somebody has to say it.
 */
import { open, carryFlame, way, along, wayLength } from '../story/kit.js';
import { K, col } from '../world/batch.js';
import { L, abreast, ahead, beats, bring, clock, listen, order, sniff, solve, steady } from './acts.js';
import { dial, halfDisc } from './sheets.js';
import { GATE_AT } from './places.js';
import { HERS, HIS, NOTCH_HERS, NOTCH_HIS } from './arc1.js';

const R = L('ryan'), A = L('anji'), HN = L('hanna'), J = L('jojo'), SK = L('sarkis'), SL = L('salam'), SB = L('sabri'), MR = L('marius');
/** The order Hanna sang when he was nine: which gate is turned, one after another. */
export const SUNG = [2, 0, 3, 1, 0, 2, 3, 3, 1];
/** Read like a clock from the top: his half going down, hers coming up again. */
export const WHOLE = [...HIS, ...[...HERS].reverse()];
const away = (g, ...ids) => ids.forEach((id) => { g.actors[id].space = 'away'; });
const nth = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة'];

/* ── 9 · گوموا! ── */
const wake = {
  id: 'wake', title: ['أربع أبواب بالمطر', 'الجرس والفوانيس'], line: ['ساعتين وتوصل. أربع بيوت جوّانية، ومحد يحب ينگعد من النوم.', 'إذا ما يسمعون الحچي، يسمعون الجرس. وبعدين يحتاجون ضو.'],
  memory: ['دگيت أربع أبواب بالمطر. سركيس طلع وبإيده خمير، لأن «الخمير ما يعوم».', 'دگيت جرس الكنيسة وحدي، وشعلت لهم الدرب فانوس فانوس.'],
  ryan: [async (g, T) => {
    await bring(g, 'jojo', 'sarkis', 'salam', 'sabri'); const lit = T.got('crack') !== undefined; let late = false;
    await open(g, () => { g.time2(21.2, 'rain'); T.solo('garden', 6, 22, 0); g.park('zefiro', 'garden', { shift: 9 }); g.putAt('jojo', 'garden', -8, 23.4, 0); g.putAt('sarkis', 'market', 5.4, 2.4, Math.PI); g.putAt('salam', 'fuel', 3.6, 6, 0); g.putAt('sabri', 'club', 4, 9, 0); g.sound.song('road'); });
    await T.card();
    await g.say([R('إحدعش بالليل، يگول الحساب. عندي ساعتين، وأربع أبواب.', 'firm', { away: true }), ...(lit ? [R('وأنجي شعلت نص الدرب من هسه. أسوق أسرع.', 'smile', { away: true })] : [])]);
    const t = clock(g, 420, 'المي', () => { late = true; g.hud.toast('المي وصل للشارع التحتاني. كمّل، بعد أكو وگت.', 'hint', 5000); }, lit ? 1.4 : 1);
    const say = {
      jojo: [J('منو؟! الساعة ميتة ونص!', 'worried', { c: 'both' }), R('عمو، المي جاي. البس وتعال للكنيسة.', 'firm'), J('وإذا جيت وطلع ماكو مي؟', 'think'), R('تگول للقرية كلها إني حمار. بنفسك. بالسماعة.', 'tease', { c: 'close' }), J('…انطيني دقيقة ألبس.', 'smile')],
      sarkis: [SK('ما أگدر أروح! الخمير طالع!', 'worried', { c: 'both' }), R('سركيس، الفرن ما يمشي. إنت تمشي.', 'firm'), SK('والخمير؟', 'sad', { c: 'close' }), R('جيبه وياك. الخمير ما يعوم.', 'soft'), SK('…هاي أول مرة أحد يفهمني.', 'smile')],
      salam: [SL('السيارة غارزة، والقطط ما تقبل تمشي بالمطر.', 'worried', { c: 'both' }), R('شگد قطة؟', 'think'), SL('سبعة.', 'calm', { c: 'close' }), R('سلام!', 'surprise'), SL('ثمانية. وحدة بجيبي.', 'soft', { c: 'close' })],
      sabri: [SB('أني گاعد! أني جاهز! من الساعة ستة!', 'surprise', { c: 'both' }), R('لابس عوّامة.', 'think', { c: 'close' }), SB('وعندي وحدة إلك. وردية.', 'smile'), R('صبري. اليوم إنت أحسن واحد بالقرية.', 'laugh')],
    };
    const left = new Set(Object.keys(say)); let done = 0, over = false; // who still walks off when it ends is left to what comes next
    try {
      while (left.size) {
        g.goal(`دگ الأبواب (${(4 - left.size).toLocaleString('ar-IQ')}/٤)`, () => (left.size ? g.pos([...left].sort((a, b) => g.dist('ryan', a) - g.dist('ryan', b))[0]) : null), ['جوجو يم البيت، سركيس بالسوگ، سلام بالبنزين، وصبري بالنادي.', 'خذ زفيرو. العلامة تدلّك على الأقرب.']);
        const hit = await Promise.race([...left].map((id) => g.use({ id: `door-${id}`, at: () => g.pos(id), r: 3, label: `گعّد ${g.names(id)}` }).then(() => id))); for (const id of left) g.drop(`door-${id}`); left.delete(hit); g.goal(null); done++;
        await g.facing(hit, 'ryan'); await g.say(say[hit]); g.walk(hit, g.pos(hit)[0] + 14, g.pos(hit)[1] + 6, { timeout: 7 }).then(() => { if (!over && g.actors[hit]) g.actors[hit].space = 'away'; }).catch(() => {});
      }
    } finally { over = true; t.stop(); }
    T.pick('late', late); void done;
  }, async (g, T) => { await missing(g, T); }],
  anji: [async (g, T) => {
    await open(g, () => { g.time2(21.2, 'rain'); T.solo('church', 0, 14, Math.PI); g.sound.song('road'); });
    await T.card(); const at = g.spot('church', 3, 9.6);
    await g.say([A('الجرس حبله ثگيل. يدگونه اثنين دائماً.', 'worried', { away: true }), A('اليوم وحدة.', 'firm', { c: 'close', away: true })]);
    await beats(g, { n: 5, at, r: 2.4, period: 2.3, label: 'اسحبي الحبل!', what: 'الجرس', goal: 'دگي جرس الكنيسة خمس مرات', hints: ['الحبل يصعد وينزل. اسحبي وياه، مو ضده.', 'اضغطي من يصير المؤشر أخضر.'], hit: async (n) => { g.sound.play('ring', { f: 262 }); g.sound.play('ring', { f: 392 }); if (n === 2) await g.tell([A('أكو ضو انفتح! واحد!', 'surprise')]); if (n === 4) await g.tell([A('السوگ كله گعد. سامحوني!', 'laugh')]); }, miss: async () => { await g.tell([A('الحبل رفعني! حرفياً رفعني!', 'surprise')]); } });
    T.save();
  }, async (g, T) => {
    if (T.resumed) await open(g, () => { g.time2(21.6, 'rain'); T.solo('church', 0, 16, 0); g.sound.song('road'); });
    const path = way('church', 'market'), len = wayLength(path), pts = [14, 29, 44, 59, 74].map((d) => along(path, Math.min(len - 1, d)).slice(0, 2)), lamps = pts.map(([x, z]) => T.keep(g.prop('lantern', { x: x + 0.8, z, on: false, s: 1.7 })));
    const said = [[A('وحدة. اللي ما يشوف دربه، يرجع لبيته.', 'think')], [], [A('سركيس! الخمير لا يطيح!', 'laugh')], [], [A('هسه الدرب كله مبيّن. تعالوا! لفوگ!', 'firm')]];
    await carryFlame(g, { from: g.spot('church', 0, 15), to: pts.map((p, i) => ({ at: p, lit: async (n) => { lamps[i].set({ on: true }); if (said[n - 1].length) await g.tell(said[n - 1]); } })), s: 19, take: 'اخذي شعلة', light: 'اشعلي الفانوس', goal: (n) => `فوانيس الدرب (${n.toLocaleString('ar-IQ')}/٥)`, again: 'المطر طفاها. خذي شعلة من أقرب ضو', hints: ['تركضين، تنطفي أسرع. امشي بخطوة ثابتة.', 'كل فانوس شعلتيه تگدرين تاخذين منه من جديد.'] });
    T.save();
  }, async (g, T) => { await missing(g, T); }],
};
/** Everybody is up by the church. One is not. */
async function missing(g, T) {
  await bring(g, 'jojo', 'sarkis', 'salam'); await open(g, () => { g.time2(22.3, 'rain'); T.pair('church', -1, 16, Math.PI); away(g, 'snooki'); g.putAt('jojo', 'church', -3.2, 13, 0); g.putAt('sarkis', 'church', -0.8, 12.2, 0); g.putAt('salam', 'church', 1.6, 13, 0); g.sound.song('grey'); });
  await g.say([J('زين. كلنا هنا. ماكو مي.', 'firm', { c: 'both' }), SK('…أسمعه.', 'surprise', { c: 'close' }), SL('هاي شنو؟ هذا الصوت؟', 'worried'), A('هذا الحايط الرابع.', 'worried', { c: 'close' }), R('عدّوا روحكم. منو ناقص؟', 'firm', { c: 'both' }), A('عمو حنّا.', 'surprise', { c: 'close' }), SK('شفته نازل صوب الخرابة. بلا فانوس. وراه چلبك.', 'worried', { c: 'both' }), R('…سنوكي.', 'hurt', { c: 'close', away: true })]);
}

/* ── 10 · جوّه المي ── */
const lost = {
  id: 'lost', title: ['سنوكي ينبح بالظلمة', 'هسكي تعرف الدرب'], line: ['حنّا نزل وحده يفتح اللي سدّه. وسنوكي ما خلّاه وحده.', 'ثلاث آبار قديمة فوگ السرداب. هسكي تشم وحدة بيهن.'],
  memory: ['لگيت حنّا بالظلمة، وسنوكي حاط راسه بحضنه. ما نبح حتى يطلع. نبح حتى أجي.', 'من فوگ البير نزّلت فانوس، وطلع الضو بوجه ريان.'],
  ryan: [async (g, T) => {
    const S = T.S, U = S.under; await bring(g, 'hanna');
    await open(g, () => { S.down({ ryan: [13, 10, Math.PI] }); away(g, 'anji', 'husky', 'hanna'); g.put('snooki', ...U.at(4, 10, 0.7, 0.4), 0); g.dogStay('snooki', 'lie'); U.water(0.3); U.light([[...U.at(13, 10), 0.7]]); g.torch = true; g.time2(22.6, 'rain'); g.sound.song(null); });
    await T.card(); g.pace = 0.8;
    const [bx, bz] = U.at(10, 8), beam = T.keep(g.build((b, f) => { b.box(f, 0, 0, 0.32, 2.3, 0.35, 0.75, col('#46301f'), K.wood); b.box(f, 0.4, 0.2, 0.25, 2.1, 0.8, 1.15, col('#5b3f28'), K.wood); }, { x: bx, z: bz, y: 0, space: 'under' })), wall = { x: bx, z: bz, yaw: 0, w: 0.6, d: 2.4, h: 1.2 }; U.extra.add(wall);
    await g.say([R('سنوكي!! …اسكت، ريان. اسمع.', 'worried', { c: 'close', away: true })]);
    await beats(g, { n: 4, at: [bx + 0.9, bz], r: 2, period: 1.9, space: 'under', label: 'ارفع!', what: 'الخشبة', goal: 'خشبة سادّة الممر. ارفعها', hints: ['المي يرفعها وياك. استنّى الموجة.', 'اضغط من يصير المؤشر أخضر.'], hit: async (n) => { beam.move(bx, bz, n * 0.32); if (n === 2) g.sound.play('bark', { deep: true }); } }); beam.remove(); U.extra.delete(wall); g.sound.play('splash'); T.save();
    let deep = 0.3; const rise = g.each((dt) => { deep = Math.min(0.5, deep + dt * 0.0025); U.water(deep); });
    try { await listen(g, { at: U.at(4, 10), name: 'سنوكي', sound: (d) => g.sound.play('bark', { deep: true, v: Math.max(0.2, 1 - d / 30) }), space: 'under', far: 30, goal: 'اتبع صوت سنوكي', hints: ['المفرق بيه ثلاث دروب. لف وشوف من وين يعلى الصوت.', 'بالمفرق على طول لليسار، وبعدين انزل للغرفة الزغيرة.'], label: 'سنوكي!' }); } finally { rise(); }
  }, async (g, T) => {
    const S = T.S, U = S.under; await bring(g, 'hanna');
    if (T.resumed) await open(g, () => { S.down({ ryan: [5, 10, -Math.PI / 2] }); away(g, 'anji', 'husky'); g.put('snooki', ...U.at(4, 10, 0.7, 0.4), 0); U.water(0.45); g.torch = true; g.time2(22.8, 'rain'); });
    g.actors.hanna.space = 'under'; g.put('hanna', ...U.at(4, 10, -0.5, 0.3), Math.PI / 2); U.light([[...U.at(4, 10), 0.6], [...U.at(11, 3), 1.1, 2.4]]); await g.facing('hanna', 'ryan'); g.pace = 1;
    await g.say([HN('ريان. وليدي. ارجع.', 'tired', { c: 'both' }), R('إي. وإنت وياي.', 'firm'), HN('أني سدّيتها. أني أفتحها. هاي مو شغلتكم.', 'hurt', { c: 'close' }), R('عمو… عجلة وحدة ما تفتحها. يونان سوّاها بعجلتين. حتى محد يشيلها وحده.', 'soft', { c: 'close', wait: 0.5 }), HN('…هاي ما گالي ياها.', 'surprise', { c: 'close' }), R('يمكن چنت زغير. هسه أني أگولك ياها.', 'soft', { c: 'both' })]);
    g.actors.hanna.follow = { of: 'ryan', side: 0.8, back: 0.7, gap: 1.2 }; g.dogFollow('snooki'); g.pace = 0.75; U.light([[...U.at(6, 8), 0.5], [...U.at(8, 6), 0.55], [...U.at(11, 4), 0.8], [...U.at(11, 2), 1.5, 2.4]]);
    await g.tell([A('ريان!! أسمعكم! أني فوگ البير! اتبعوا الضو!', 'firm')]); const p = U.at(11, 2);
    g.goal('طلّع حنّا للضو', p, ['مو من الدرج، الممر غرگ. أكو بير مفتوح بالجهة الثانية.', 'من المفرق لفوگ، وبعدين يمين لآخر الممر.']); await g.until(() => !g.busy && g.dist('ryan', p) < 2.2); g.goal(null); await abreast(g, 'hanna'); g.pace = 1; await outside(g, T);
  }],
  anji: [async (g, T) => {
    const S = T.S, wells = [[-14, -5], [-10, 12], [13, 9]], W = wells.map((p) => S.at('workshop', ...p));
    await open(g, () => { g.time2(22.6, 'rain'); T.solo('workshop', 0, 9, Math.PI); g.torch = true; g.sound.song(null); });
    const lids = W.map(([x, z]) => { T.keep(g.build((b) => { b.tube(0, -0.3, 0.6, 0, 1, 0.95, 14, col('#97866a'), K.stone); b.tube(0, 0.1, 0.5, 0, 0.8, 0.8, 14, col('#0f0e0d'), K.paint, { cap: true }); }, { x, z, solid: { r: 1, h: 0.7 } })); return T.keep(g.build((b, f) => b.box(f, 0, 0, 1.5, 1.5, 0.6, 0.68, col('#5b3f28'), K.wood), { x, z })); });
    await T.card();
    await g.say([A('ريان نزل من الدرج، وغرگ الدرج وراه.', 'worried', { away: true }), A(`${g.names('husky')}. هاي چفية عمو حنّا. وين؟ وين هو؟`, 'soft', { c: 'both', to: 'husky' })]);
    await sniff(g, { dog: 'husky', at: W[0], r: 2.4, goal: `${g.names('husky')} تشم من فوگ. وياها`, hints: ['ثلاث آبار حول الورشة. المؤشر يگول شگد قريبة الريحة.', 'البير اللي ورا الورشة، بالجهة اليسار.'], label: 'هنا! انصتي' });
    await g.say([A('سنوكي! أسمعه! جوّه!', 'surprise', { c: 'close', away: true })]); T.save();
    await beats(g, { n: 3, at: W[0], r: 2.6, period: 1.6, label: 'ارفعي الغطا!', what: 'الخشب', goal: 'شيلي الخشب عن البير', hints: ['الخشب متشبّع مي. دفعات، مو مرة وحدة.', 'اضغطي من يصير المؤشر أخضر.'], hit: async () => { g.sound.play('house'); } }); lids[0].remove();
  }, async (g, T) => {
    const S = T.S, at = S.at('workshop', -14, -5); if (T.resumed) await open(g, () => { g.time2(22.8, 'rain'); T.solo('workshop', -11, -3, -Math.PI / 2); g.torch = true; });
    if (T.resumed) T.keep(g.build((b) => { b.tube(0, -0.3, 0.6, 0, 1, 0.95, 14, col('#97866a'), K.stone); b.tube(0, 0.1, 0.5, 0, 0.8, 0.8, 14, col('#0f0e0d'), K.paint, { cap: true }); }, { x: at[0], z: at[1], solid: { r: 1, h: 0.7 } }));
    const lamp = T.keep(g.prop('lantern', { x: at[0], z: at[1], y: g.space.floor(...at) + 0.6, on: true, s: 1.4 }));
    await g.say([A('ينبح، ويوگف. ينبح، ويوگف. خايف يتحرك من يم عمو حنّا.', 'think', { away: true })]);
    const i = await g.choose(['تصفرين نفس صفرة ريان', 'تغنين غنية المطبخ', 'تصيحين: سنوكي! بسكت!']); T.pick('call', i);
    await g.direct(async () => { g.sound.play(i === 0 ? 'whistle' : i === 1 ? 'ring' : 'boing', { f: 523 }); await g.sleep(0.8); g.sound.play('bark', { deep: true }); await g.sleep(0.6); g.sound.play('bark', { deep: true }); });
    await g.say([A(['عرفها! يرد!', 'سكت… حتى يسمع. زين. هسه يعرف وين أني.', 'طبعاً. الفيضان ما يهمه. البسكت يهمه.'][i], ['smile', 'soft', 'laugh'][i], { c: 'close', away: true }), R('أنجي!! لگيتهم! اثنينهم! وين الضو؟!', 'firm', { away: true }), A('هنا! اتبعوا الفانوس! أنزّله إلكم!', 'firm', { c: 'close' })]);
    lamp.move(at[0], at[1], g.space.floor(...at) - 0.2); const who = [[A('إيد. أشوف إيد! عمو، لزمها!', 'surprise')], [HN('على كيفچ، بتي. أني ثگيل من الذنب، مو من الأكل.', 'tired')], [], [A('سنوكي! لا تلحسني! ساعدني!', 'laugh')], []];
    await beats(g, { n: 5, at, r: 2.6, period: 1.8, label: 'اسحبي الحبل!', what: 'الحبل', goal: 'طلّعيهم واحد واحد', hints: ['من يدزّ ريان من جوّه، إنتِ تسحبين.', 'اضغطي من يصير المؤشر أخضر.'], hit: async (n) => { if (who[n - 1].length) await g.tell(who[n - 1]); }, miss: async () => { await g.tell([R('عادي! مسكته! مرة ثانية!', 'firm')]); } });
    await outside(g, T);
  }],
};
async function outside(g, T) {
  const S = T.S; await bring(g, 'hanna'); await open(g, () => { S.above(); g.time2(23, 'rain'); T.pair('workshop', -10, -2, 0); g.put('hanna', ...S.at('workshop', -11.6, 0.4), Math.PI / 2); g.torch = false; g.sound.song('grey'); }); await g.facing('hanna', g.who);
  await g.say([A('عمو، ليش وحدك؟', 'hurt', { c: 'both' }), HN('لأن من چان عمري تسعة، چنت وحدي.', 'sad', { c: 'close', wait: 0.7 }), R('مو هسه.', 'soft', { c: 'close' }), HN('…عجلتين. وحدة جوّه عند الساعة، ووحدة بالبستان. لازم سوة. ويونان چان يغني حتى نعرف الدور.', 'think', { c: 'both', g: 'explain' }), A('تتذكر الغنية؟', 'soft'), HN('بتي. خمسين سنة أحاول أنساها.', 'smile', { c: 'close' })]);
}

/* ── 11 · عجلتين ── */
export const WATER = [['للساعة. خل تدگ مرة، والناس تسمع.', 'clock'], ['للبستان والبيوت، مثل ما سوّى يونان.', 'homes'], ['نص بنص. وإذا دگت هادئ، خل تدگ هادئ.', 'half']];
const decide = async (g, T) => {
  const other = T.got('turn'), hand = g.who === 'ryan' ? R : A, mate = g.who === 'ryan' ? A : R;
  g.sound.song('still'); await g.say([HN('المي بإيدكم. الثلج هالسنة يكفي… بس مو للاثنين كامل. وين توديه؟', 'think', { c: g.space.name === 'under' ? 'mid' : 'both', away: true }), hand('هاي اللي وگف عندها يونان.', 'soft', { c: 'close', away: true })]);
  const i = await g.choose(WATER.map(([t]) => t), { title: 'وين يروح مي الثلج؟' }); T.pick('water', WATER[i][1]); T.pick('waterN', i);
  await g.say([hand(['للساعة. كافي سكوت.', 'للبيوت. الساعة تعرف تستنّى.', 'نص بنص. ما أريد أحد يندم مرة ثانية.'][i], 'firm', { c: 'close', away: true }), ...(other === undefined ? [mate(g.her(['أني وياك. شنو ما تختار.', 'أني وياچ. شنو ما تختارين.']), 'soft', { away: true })] : [mate(other === i ? 'نفس اللي ببالي. بالضبط.' : g.her(['أني چنت أگول غير شي. بس أصدگ إيدك.', 'أني چنت أگول غير شي. بس أصدگ إيدچ.']), other === i ? 'smile' : 'soft', { away: true })])]); T.S.redo();
};
const turn = {
  id: 'turn', title: ['عجلة جوّه', 'عجلة بالبستان'], line: ['المي لصدرك، والعجلة ما تنفتح إلا وياها.', 'غنية ولد عمره تسعة، وبيها دور البوابات.'],
  memory: ['وزنت المي بعجلتين حتى سكت. وهي چانت فوگ تدوّر وياي، على نفس الغنية.', 'حنّا غنى، وأني دوّرت. الثالثة، الأولى، الرابعة…'],
  sign: (T) => T.picks.waterN ?? 0,
  ryan: [async (g, T) => {
    const S = T.S, U = S.under, V = U.at(5, 1, 0.3, 0.6), C = U.at(1, 2, 0.3, 0); await open(g, () => { S.down({ ryan: [4, 3, Math.PI] }); away(g, 'anji', 'snooki', 'husky'); U.water(0.75); U.light([[...U.at(3, 1), 1, 2], [...U.at(1, 2), 0.7], [...U.at(5, 2), 0.7]]); g.time2(23.6, 'rain'); g.sound.song(null); });
    await T.card(); g.pace = 0.8;
    await g.say([R('أنجي؟ تسمعيني من الماسورة؟', 'worried', { c: 'close', away: true }), A('أسمعك وأسمع المي وراك. ابدي إنت. أني أدوّر وياك.', 'firm', { away: true })]);
    let y = 0.75; const calls = [[A('أول وحدة انفتحت!', 'firm')], [], [A('لا توگف! لا توگف!', 'worried')], [], [A('ينزل! ريان، هنا ينزل!', 'surprise')], []];
    await beats(g, { n: 6, at: V, r: 2.1, period: 1.5, space: 'under', label: 'دوّر!', what: 'العجلة', goal: 'افتح العجلة الحمرا ويا دگاتها', hints: ['كل دورة إلك، دورة إلها. اسمع الإيقاع.', 'اضغط من يصير المؤشر أخضر.'], hit: async (n) => { y = Math.max(0.35, y - 0.06); U.water(y); U.turn(0.08 * n); if (calls[n - 1].length) await g.tell(calls[n - 1]); }, miss: async () => { y = Math.min(0.85, y + 0.04); U.water(y); } });
    T.save(); await g.tell([HN('هسه أصعب شي: لا تخليها تركض، ولا تخليها توگف.', 'think')]);
    await steady(g, { less: { id: 'less', at: V, label: 'سد شوية' }, more: { id: 'more', at: C, label: 'افتح الساگية' }, what: 'الدولاب', space: 'under', goal: 'خلي الدولاب موزون: العجلة عاليمين، والساگية عاليسار', hints: ['هواي مي؟ سد من العجلة الحمرا. قليل؟ افتح الساگية بالجهة الثانية.', 'اوگف بالنص حتى توصل لأي وحدة بسرعة. الدولاب لازم يبقى أخضر.'], half: () => { g.tell([A('زين! هيچ! خليها هيچ!', 'smile')]).catch(() => {}); } });
    U.water(0.15); U.turn(0.5); g.pace = 1; g.sound.play('clue');
  }, async (g, T) => { const U = T.S.under; if (T.resumed) await open(g, () => { T.S.down({ ryan: [4, 3, Math.PI] }); away(g, 'anji', 'snooki', 'husky'); U.water(0.15); U.turn(0.5); U.light([[...U.at(3, 1), 1.1, 2], [...U.at(1, 2), 0.7], [...U.at(5, 2), 0.7]]); g.time2(23.9, 'rain'); }); await decide(g, T); }],
  anji: [async (g, T) => {
    const S = T.S; await bring(g, 'hanna', 'marius'); await open(g, () => { g.time2(23.6, 'rain'); T.solo('orchard', 0, 5, Math.PI); g.put('hanna', ...S.at('orchard', 2.2, 5.5), Math.PI); g.put('marius', ...S.at('orchard', -4.5, 5), Math.PI); g.torch = true; g.sound.song(null); });
    await T.card(); const spots = GATE_AT.map(([x, z]) => S.at('orchard', x, z));
    await g.say([MR('أني أمسك الحايط. حرفياً. لا تسألين.', 'firm', { c: 'both' }), A('ماريوس!', 'worried'), MR('دوّري، أنجي!', 'firm', { c: 'close' }), HN('أغني، وإنتِ تدورين. مثل ما چنا.', 'soft', { c: 'both' })]);
    const lines = ['«الثالثة تفتح عينها، الأولى تمد إيدها، والرابعة تگول إي»', '«الثانية تستحي، الأولى ترجع لها، والثالثة تلحگ وياها»', '«الرابعة مرتين تدگ، والثانية تسد الباب»'];
    await order(g, { at: spots, seq: SUNG, by: 3, label: (k) => `دوّري البوابة ${nth[k]}`, goal: 'دوّري البوابات على غنية حنّا', hints: ['البوابة الأولى أقصى اليسار من توگفين يم الزيتون وتباوعين عالساگية.', 'بالترتيب: ٣، ١، ٤ … ٢، ١، ٣ … ٤، ٤، ٢.'], say: async (_, i) => { await g.say([HN(lines[i], 'think', { c: 'close', away: true })]); g.hud.toast(lines[i], 'hint', 9000); }, wrong: async () => { await g.tell([HN('لا، لا. من بداية البيت، بتي.', 'soft')]); }, moved: async (_, ok) => { g.sound.play(ok ? 'splash' : 'bonk'); if (ok) g.cam.shake?.(0.12); } });
    T.save(); await g.say([MR('الحايط سكت. أني أعيش هنا هسه.', 'tired', { c: 'both' }), R('أنجي! الدولاب يدور! وحده يدور!', 'surprise', { away: true })]);
  }, async (g, T) => { await bring(g, 'hanna'); if (T.resumed) await open(g, () => { g.time2(23.9, 'rain'); T.solo('orchard', 0, 5, Math.PI); g.put('hanna', ...T.S.at('orchard', 2.2, 5.5), Math.PI); g.torch = true; }); else g.actors.hanna.space = 'world'; await decide(g, T); }],
};

/* ── 12 · يوم المي ── */
export const TELLING = ['نگولها إحنا. هسه، گدام الكل.', 'هاي مو إلنا. حنّا يحچي إذا يريد.'];
const ring = {
  id: 'ring', title: ['ثمن علامات', 'گبل المي بخطوة'], line: ['القرص صار واحد. والساعة تنتظر أحد يقراها صح.', 'المي نازل للساعة، والساگية بيها خمسين سنة أوراگ.'],
  memory: ['دگت مرة وحدة. وصبري بچى. وگال الجو مغبر.', 'ركضت گبل المي، ووصلنا سوة. وبعدين دگت.'],
  sign: (T) => T.picks.telling ?? 0,
  ryan: [async (g, T) => {
    const S = T.S, U = S.under; await open(g, () => { S.down({ ryan: [3, 3, Math.PI] }); away(g, 'anji', 'husky'); g.put('snooki', ...U.at(2, 3), Math.PI); g.dogStay('snooki', 'sit'); U.water(0.06); U.light([[...U.at(3, 1), 1.2, 2], [...U.at(1, 2), 0.7], [...U.at(5, 2), 0.7]]); g.time2(5.6, 'after'); g.sound.song('still'); });
    await T.card(); await g.say([R('نصّي ونصها. أول مرة يصيرون قرص واحد.', 'soft', { c: 'close', away: true }), R('ثمن علامات. ومنين أبدي؟ …منين يبدي النهار، سنوكي؟', 'think', { to: 'snooki' })]); const at = U.at(4, 1, 0.6, 0.5);
    await solve(g, { id: 'dial', at, r: 2.2, label: 'ركّب القرص', space: 'under' }, () => dial(g, { title: 'القرص الكامل', kicker: 'ساعة المي', order: WHOLE, ask: 'اضغط العلامات مثل ما تقراهن الساعة: من فوگ، وياها تدور.', done: 'صارت الساعة تعرف وين هي.', pic: `<div class="w-turn w-two">${halfDisc(-1, HERS, NOTCH_HERS)}${halfDisc(1, HIS, NOTCH_HIS)}</div>`, help: ['النهار يبدي بالشمس. بعدها انزل بنصّك اليمين، واصعد بنصها اليسار.', 'شمس، مي، مفتاح، جرس، وبعدين من جوّه لفوگ: أثر الچلب، ورقة، عين، گمر.'] }));
    T.save(); const bell = U.at(1, 1, 0.4, 0.6); await beats(g, { n: 3, at: bell, r: 2.2, period: 1.9, space: 'under', label: 'ارفع الثقل!', what: 'الثقل', goal: 'ارفع ثقل الجرس لمكانه', hints: ['الجرس عاليسار، وثقله نازل بالمي.', 'اضغط من يصير المؤشر أخضر.'], hit: async (n) => { g.sound.play('ring', { f: 196 + n * 30 }); } }); await g.tell([R('كلشي بمكانه. باقي المي.', 'soft')]);
  }, async (g, T) => { await dawn(g, T); }],
  anji: [async (g, T) => {
    const S = T.S; await open(g, () => { g.time2(5.6, 'after'); T.solo('workshop', 29.5, -9.5, -Math.PI / 2); g.sound.song('road'); });
    await T.card(); await g.say([A('خمسين سنة أوراگ بالساگية. وإذا وگف المي هنا، يروح للحايط من جديد.', 'think', { away: true }), A(`${g.names('husky')}. سباق. إنتِ وأني والمي.`, 'tease', { c: 'both', to: 'husky' })]);
    const path = [[27, -11], [24, -6], [30, 4], [22, 12], [10, 13], [5, 7]].map((p) => S.at('workshop', ...p));
    const wipe = await ahead(g, { path, dams: [0.16, 0.34, 0.52, 0.7, 0.88], label: 'نظّفي الساگية', goal: 'اسبگي المي: نظّفي الساگية گدامه', hints: ['المي يوگف وين ما أكو أوراگ. روحي للكومة الجاية گبله.', 'امشي ويا خط الساگية، والعلامة على أول كومة.'], cleared: (n) => { if (n === 3) g.tell([A(`ثلاثة! ${g.names('husky')}، إنتِ ما نظّفتي شي! إنتِ بس بللتيني!`, 'laugh')]).catch(() => {}); }, waits: () => { g.tell([A('استنّى، استنّى! جاية!', 'worried')]).catch(() => {}); } }); T.keep({ remove: wipe }); await g.tell([A('وصل. وصلنا.', 'soft')]);
  }, async (g, T) => { await dawn(g, T); }],
};
const dawn = async (g, T) => {
  await bring(g, 'hanna', 'jojo', 'sarkis', 'salam'); const S = T.S, book = T.picks, hers = g.who === 'anji';
  await open(g, () => { S.above(); g.time2(6.1, 'after'); T.pair('workshop', 0.6, 6.4, Math.PI); g.put('hanna', ...S.at('workshop', -1.4, 6), Math.PI); [['jojo', -3.4, 8], ['sarkis', -2, 8.8], ['salam', 2.8, 8.6]].forEach(([id, x, z]) => g.put(id, ...S.at('workshop', x, z), Math.PI)); g.sound.song(null); });
  await g.direct(async () => { const [x, z] = S.at('workshop', 0, 1), y = g.space.floor(x, z); g.shot({ abs: true, from: [x + 7, y + 3.4, z + 15], to: [x + 4, y + 2.6, z + 12], look: [x, y + 1.6, z], time: 9, fov: 44 }, { ease: 0.6 }); await g.sleep(2.4); for (let i = 0; i < 3; i++) { g.sound.play('tick'); await g.sleep(0.9); } const n = book.water === 'half' ? 1 : 2; for (let i = 0; i < n; i++) { g.sound.play('ring', { f: 196 }); g.sound.play('ring', { f: 294 }); g.sound.play('ring', { f: 392 }); await g.sleep(2); } });
  g.hud.place('يوم المي', true);
  await g.say([SK('…هذا الصوت. چنت أحسبه حلم من چنت زغير.', 'surprise', { c: 'mid' }), J(book.water === 'homes' ? 'والساگية مال بيتي بيها مي. من وين هذا المي؟' : 'وهذا شنو؟ يعني ماكو ذهب؟', 'think', { c: 'close' }), A('هذا مي الثلج، عمو. وأكو أحد سدّه مرة، حتى بيوتكم تشرب.', 'soft', { c: 'both' }), J('منو؟', 'surprise', { c: 'close', wait: 0.6 })]);
  const i = await g.choose(TELLING, { title: 'منو يحچي؟' }); T.pick('telling', i);
  if (i === 0) await g.say([(hers ? A : R)('يونان. سنة القحط. سدّ ساعته بإيده، وانطى ميها إلكم. وإنتوا گلتوا حرامية، وگلتوا سافر.', 'firm', { c: 'both' }), SL('…خمسين سنة؟', 'hurt', { c: 'close' }), J('أني اللي گلت حرامية.', 'sad', { c: 'close', away: true, wait: 0.8 }), HN(hers && book.promise === 0 ? 'وعدتيني ما تگولين، بتي. وزين ما وفيتي. چان لازم أحد يگولها.' : 'چان لازم أحد يگولها.', 'soft', { c: 'close' }), HN('والولد اللي ساعده… أني.', 'sad', { c: 'both', wait: 0.6 })]);
  else await g.say([(hers ? A : R)('هاي حچاية أحد ثاني. وهو هنا.', 'soft', { c: 'both' }), HN('…', 'sad', { c: 'close', away: true, wait: 1 }), HN('يونان الساعاتي. وأني چنت الولد اللي يشيل مفاتيحه.', 'firm', { c: 'both' }), HN('سدّها حتى بيوتكم تشرب. وگالي لا تگول، حتى ما تستحون. وأني سكتت، وإنتوا حچيتوا.', 'hurt', { c: 'close', wait: 0.8 }), J('أني اللي گلت حرامية.', 'sad', { c: 'close', away: true })]);
  const same = T.got('turn') !== undefined && T.got('turn') === T.picks.waterN;
  await g.say([J('حنّا. الكرسي الزغير، مكسورة رجله. أني عندي خشب زين.', 'soft', { c: 'both', wait: 0.4 }), HN('…جيبه. وجيب وياك چاي.', 'smile', { c: 'both' }), SK('وأني خبز. الخمير عاش!', 'smile', { c: 'mid' })]);
  await g.black(async () => { away(g, 'jojo', 'sarkis', 'salam', 'hanna'); g.put('ryan', ...S.at('workshop', 0.9, -1.3), Math.PI + 0.4); g.put('anji', ...S.at('workshop', -0.5, -1.2), Math.PI - 0.5); g.sound.song('warm'); });
  await g.say([A('تدري شنو أحسن شي بيها؟ ما تدگ إلا إذا ذاب شي.', 'soft', { c: 'both' }), R('إحنا هم هيچ.', 'smile', { c: 'close' }), ...(same ? [A('واخترنا نفس الشي. بلا ما نتفق.', 'smile', { c: 'close' }), R('إحنا اتفقنا من زمان. بس نسينا نگول.', 'soft', { c: 'close' })] : [A('ولو چنت وحدي، چان بعدني أقرا علامات.', 'soft'), R('ولو چنت وحدي، چان بعدني أحفر ويا سنوكي.', 'laugh', { c: 'close' })]), A('ريان. شوف ظهر الدولاب.', 'surprise', { c: 'close', away: true }), R('علامة تاسعة. مو من الثمانية.', 'think', { c: 'close', away: true }), A('«الساعة الثانية فوگ، وين ما ينام الثلج».', 'surprise', { away: true, wait: 0.6 }), R('…باچر.', 'tired', { c: 'both' }), A('باچر.', 'laugh', { c: 'both' })]);
    await g.card({ kicker: 'ساعة المي', title: 'دگت', text: ['يونان سدّها مرة حتى الناس تشرب.', book.water === 'homes' ? 'وهالسنة، البيوت شربت أول، والساعة استنّت دورها ودگت.' : book.water === 'half' ? 'وهالسنة انقسم المي نص بنص، ودگت مرة وحدة، هادئة، وكلهم سمعوها.' : 'وهالسنة دگت بصوتها الكامل، ومحد بالشارع حچى.', i ? 'وحنّا حچاها بنفسه.' : 'والقرية عرفت، واعتذرت على طريقتها: خشب وچاي وخبز.'].join(' '), ms: 9000 });
};

export const ARC3 = [wake, lost, turn, ring];
