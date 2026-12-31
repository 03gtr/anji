/**
 * «نص القرص»: February, and the snow lets go of something. Each of them finds one half, on a different morning walk, and neither
 * half says anything alone. The workshop, the box with two locks, three old men with three stories, and what is under the floor.
 */
import { open, doAll, crouch, teach, walked, looked } from '../story/kit.js';
import { against } from '../ui/papers.js';
import { L, bring, byLight, call, chase, mirrors, see, sniff, solve } from './acts.js';
import { cipher, halfDisc, inspect, rings, sortByEar, tune } from './sheets.js';

const R = L('ryan'), A = L('anji'), HN = L('hanna'), J = L('jojo'), SK = L('sarkis'), SL = L('salam');
/** The eight marks round the whole disc, in their true order: his half is the right-hand one, hers the left. */
export const HIS = [0, 2, 4, 6], HERS = [1, 5, 3, 7], NOTCH_HIS = [2, 4, 1, 3], NOTCH_HERS = [3, 1, 4, 2];
/** Four rings; each shows the mark whose notches are the number the other half gives: his 1, 2 and her 1, 2. */
export const LOCK = [4, 0, 5, 7];
export const SONG = [0, 2, 1, 4, 3, 1];
/** What three stones say: a word everybody knows, in Yonan's marks. ب ا ب · د ر ب · س د ر */
export const STONES = [{ word: 'باب', marks: [6, 0, 6], at: 'فوگ باب الكنيسة' }, { word: 'درب', marks: [4, 2, 6], at: 'بحايط المدرسة' }, { word: 'سدر', marks: [3, 4, 2], at: 'بدچة السوگ' }];
export const WORD = [3, 2, 4, 0, 6], PLAIN = ['س', 'ر', 'د', 'ا', 'ب'];
export const FIELD = { w: 6, h: 5, from: [-1, 2], dir: [1, 0] }, STAND = { '1,2': 1, '1,0': 1, '4,0': 0, '4,2': 0, '1,4': 0, '4,4': 0 }, AIMS = ['3,0', '2,4', '4,1'];

const away = (g, ...ids) => ids.forEach((id) => { g.actors[id].space = 'away'; });
const he = (g, a, b) => g.her([a, b]);

/* ── 1 · شي جوّه الثلج ── */
const thaw = {
  id: 'thaw', title: ['سنوكي لگى شي', 'هسكي باگت شي'], line: ['سنوكي من الفجر يحفر، وما يرضى يفطر.', 'صندوگ عتيگ بالسوگ، وحرامية بأربع رجلين.'],
  memory: ['نص قرص نحاس، طلع من جوّه ثلج شباط. سنوكي لگاه، وأني بس حفرت.', 'هسكي ركضت بيه نص السوگ. وعمو حنّا أول مرة أشوفه يسكت.'],
  sign: () => 0,
  ryan: [async (g, T) => {
    const spots = [g.spot('garden', -9, 15), g.spot('garden', 10.5, 15.5), g.spot('garden', 7, 18.5)];
    await open(g, () => { g.time2(7.2, 'after'); T.solo('garden', 1, 12.4, Math.PI); g.sound.song('still'); });
    await T.card();
    await g.say([R('سنوكي. الفطور صار ثلج ثاني.', 'tease', { c: 'both', to: 'snooki' }), R('شنو؟ شنو أكو جوّه؟', 'think', { g: 'explain', to: 'snooki' })]);
    teach(g, ['walk', walked(g)], ['look', looked(g)]);
    const finds = [['فردة جواريب. زرگة. مالتي.', 'هاي چنت أدوّرها من كانون.'], ['طابة. مو هاي اللي ضيّعناها بليلة العيد؟', 'لا تباوعلي هيچ. كمّل.']];
    for (let i = 0; i < 3; i++) {
      await sniff(g, { at: spots[i], goal: i ? 'سنوكي بعده يشم. وياه' : 'امشِ بالحديقة وشوف وين يوديك أنف سنوكي', hints: ['المؤشر فوگ يگول شگد قريبة الريحة. لف، وشوف من يزيد.', ['يم الدچة، يسار الممر.', 'الجهة الثانية، يم الكراج.', 'يم السياج، بآخر الحديقة عاليمين.'][i]], label: 'احفر هنا' });
      await g.direct(async () => { await crouch(g, 'ryan', 1.2); g.sound.play('throw'); if (i < 2) await g.say([R(finds[i][0], 'smile', { away: true }), R(finds[i][1], 'tease', { to: 'snooki' })]); });
      T.save();
    }
    g.sound.play('ring', { f: 392 });
    await g.say([R('…هذا مو مالنا.', 'surprise', { c: 'close', away: true })]);
  }, async (g, T) => {
    if (T.resumed) await open(g, () => { g.time2(7.8, 'after'); T.solo('garden', 7, 17.6, 0); });
    await inspect(g, { title: 'نص قرص نحاس', sides: [{ pic: halfDisc(1, HIS, []), t: 'أربع علامات: شمس، مي، مفتاح، جرس. ومگصوص من النص، گصة مرتبة. أحد گصّه بگصد.' }, { pic: halfDisc(1, HIS, NOTCH_HIS), t: 'من تمسح الطين: جوّه كل علامة نقاط. ثنتين، أربعة، وحدة، ثلاثة.' }, { pic: halfDisc(1, [], []), t: 'وعلى الظهر، بخط مگطوع: «يونان… نص الساعة عند اللي يسمعها، ونصها…»' }], ok: 'لفّه بالچفية' });
    g.goal('سنوكي حاط أذنه عالگاع', () => g.pos('snooki'), ['روح يمه وانصت.', 'سنوكي واگف يم السياج. قرّب واضغط.']);
    g.dogStay('snooki', 'lie');
    await g.use({ id: 'ear', at: () => g.pos('snooki'), r: 2.2, label: 'انصت وياه' }); g.goal(null);
    await g.direct(async () => { await crouch(g, 'ryan', 0.6); g.sound.song(null); for (let i = 0; i < 4; i++) { g.sound.play('tick'); await g.sleep(1.05); } });
    await g.say([R('…سمعت؟', 'surprise', { c: 'close', to: 'snooki' }), R('الگاع تدگ. مثل ساعة.', 'think', { away: true })]);
    await call(g, 'anji', [R('أنجي. لا تضحكين. سنوكي لگى نص شي، والحديقة بيها ساعة.', 'worried'), A('ما أضحك. أني بإيدي النص الثاني.', 'surprise'), R('…شلون؟', 'surprise'), A(`${g.names('husky')} باگته من عمو حنّا. قصة طويلة. نتلاگى يم البيت، بالخرابة.`, 'laugh'), R('يا خرابة؟', 'think'), A('الظهر مال نصّي بيه رسمة. اقلبه، وشوف وين تصير الحديقة.', 'soft')]);
  }],
  anji: [async (g, T) => {
    await bring(g, 'hanna');
    await open(g, () => { g.time2(9.1, 'after'); g.putAt('hanna', 'market', -6.6, -4.4, 0); T.solo('market', -3.6, 3.6, Math.PI); g.sound.song('warm'); });
    await T.card();
    const boxes = [[-8.4, -2.2], [-4.4, -1.8]].map(([x, z], i) => { const [wx, wz] = g.spot('market', x, z); return { id: `box${i}`, at: [wx, wz], label: 'شيلي الصندوگ', o: T.keep(g.prop('crate', { x: wx, z: wz, yaw: i })) }; });
    await g.say([HN('أنجي! جيتي بوگتچ. المحل چبير عليّ هالسنة، أريد أفرّغ الزاوية قبل الربيع.', 'smile', { c: 'both' }), A('الربيع بعيد، عمو.', 'smile'), HN('الثلج يذوب، بتي. الربيع يبدي من جوّه.', 'soft')]);
    teach(g, ['walk', walked(g)], ['act', () => !boxes.every((b) => g.things.has(b.id))]);
    await doAll(g, boxes.map((b) => ({ ...b, go: async (n) => { g.sound.play('throw'); b.o.remove(); await g.say([[HN('خفيف هذا؟ بيه خمسين سنة مسامير.', 'laugh', { c: 'both' })], [A('عمو، وهذا الملفوف بچيس خام شنو؟', 'think'), HN('…وين چان هذا؟', 'surprise', { c: 'close' })]][n - 1]); } })), (left) => g.goal('ساعدي عمو حنّا يفرّغ الزاوية', left[0].at, ['صندوگين يم المحل.', 'امشي للعلامة، ومن يطلع الزر اضغطيه.']));
    g.put('husky', ...g.spot('market', -4.8, 0.6), 0); g.sound.play('bark', { deep: false });
    await g.say([HN(`${g.names('husky')}! لا! مو هذا!`, 'worried', { c: 'close' }), A(`${g.names('husky')}!! رجّعيه!`, 'surprise', { to: 'husky' })]); 
    const n = await chase(g, { path: [[-9, 8], [2, 9.5], [9, 4], [8.5, -4], [1, 6.5], [-7, 4]].map((p) => g.spot('market', ...p)), goal: `${g.names('husky')} تحسبها لعبة. رجّعي اللفة منها`, hints: ['تركضين، تركض. جرّبي غيرها.', 'امشي عليها يواش بلا ركض، ومن تقربين يطلع الزر.'], label: 'امسكيها' });
    await g.say([A(n > 3 ? 'خـ… خلصت. فزتي إنتِ. انطيني ياها.' : 'ها. ما ركضت وراچ، فما لگيتي شي تركضين منه.', n > 3 ? 'tired' : 'tease', { c: 'both', to: 'husky' })]);
  }, async (g, T) => {
    await bring(g, 'hanna');
    if (T.resumed) await open(g, () => { g.time2(9.6, 'after'); g.putAt('hanna', 'market', -6.6, -4.4, 0); T.solo('market', -4.6, -1, Math.PI); }); else g.actors.hanna.space = 'world';
    await inspect(g, { title: 'اللي جوّه الچيس', sides: [{ pic: halfDisc(-1, HERS, []), t: 'نص قرص نحاس. گمر، عين، ورقة، وأثر چلب. مگصوص من النص.' }, { pic: halfDisc(-1, HERS, NOTCH_HERS), t: 'ونقاط صغار: ثلاثة، وحدة، أربعة، ثنتين.' }, { pic: '<svg viewBox="0 0 200 200" class="w-disc"><path d="M30 160h60v-50h50v50h30M60 110l25-22 25 22M140 60q14 10 0 26M150 50q24 18 0 46" fill="none" stroke="#a8843f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>', t: 'وعلى الظهر رسمة: بيت بحديقة، ويم البيت حيطان أربعة. ومنها طالع صوت.' }], ok: 'رجّعيه لعمو حنّا' });
    g.goal('رجّعي اللفة لعمو حنّا', () => g.pos('hanna'), ['هو واگف يم محله.', 'امشي لعمو حنّا واضغطي الزر.']);
    await g.use({ id: 'hanna', at: () => g.pos('hanna'), r: 2.6, label: 'انطيها لعمو حنّا' }); g.goal(null);
    await g.facing('hanna', 'anji');
    await g.say([A(`هذا مالك، عمو. آسفة على ${g.names('husky')}.`, 'soft', { c: 'both' }), HN('…خمسين سنة ما انفتح هذا الچيس.', 'sad', { c: 'close', away: true, wait: 0.8 }), A('شنو هو؟', 'think'), HN('ساعة. چانت ساعة.', 'soft', { c: 'close' }), HN('أخذيه، بتي. يمكن چلبتچ تعرف أحسن مني.', 'soft'), A('والنص الثاني؟', 'think'), HN('ما أدري وين. وهاي الصدگ.', 'calm', { away: true })]);
    const i = await g.choose(['عمو، منو يونان؟', '(ما تسألين. وجهه يگول بعدين)']); T.pick('askHanna', i === 0);
    await g.say(i === 0 ? [HN('منو گالچ هالاسم؟', 'surprise', { c: 'close' }), A('مكتوب بالحافة. صغير.', 'soft'), HN('…چان يصلّح ساعات. روحي هسه، بتي. الجو يبرد.', 'sad', { away: true })] : [HN('مشكورة، أنجي.', 'soft', { c: 'close' }), A('على شنو؟', 'smile'), HN('على اللي ما سألتيه.', 'soft')]);
    await call(g, 'ryan', [A(`ريان. لا تضحك. ${g.names('husky')} باگت نص ساعة من عمو حنّا.`, 'worried'), R('ما أضحك. سنوكي لگى النص الثاني بالحديقة.', 'surprise'), A('…لا.', 'surprise'), R('والگاع تدگ، أنجي. أذني عليها هسه.', 'think'), A('أكو رسمة على الظهر: حيطان أربعة يم بيت الحديقة. تعال نروح.', 'smile')]);
  }],
};

/* ── 2 · الصندوگ أبو قفلين ── */
const setBox = (g, T) => { const [x, z] = T.S.at('workshop', 2.7, -1.75); return [x, z]; };
const BOTH = (g, T, who, x, z, yaw) => { const o = who === 'ryan' ? 'anji' : 'ryan'; T.pair('workshop', x, z, yaw); g.put(o, ...T.S.at('workshop', -1.6, 1.6), Math.PI); };
const boxOpens = async (g) => {
  g.sound.play('doorOpen'); g.sound.play('clue');
  await g.say([
    R('انفتح. الاثنين سوة.', 'surprise', { c: 'both' }), A('قفل بإيدك وقفل بإيدي. منو يسوي هيچ صندوگ؟', 'think'),
    R('واحد يريد شخصين يجون سوة. مو واحد يجي وحده.', 'soft', { c: 'close' }), A('دفتر. ومفتاح چبير. وورقة…', 'smile', { c: 'close', away: true }),
    A('«اللي يفتح هذا، يعرف شلون يسمع لغيره. زين. هاي أول شغلة بالساعة.»', 'soft', { away: true, wait: 0.5 }), R('«الثانية: لا تصدگون شنو گالوا عني.»', 'think', { c: 'close', away: true }),
    A('هاي شكلها رسالة إلنا.', 'tease', { c: 'both' }), R('وأني أكره أول شهر ما بيه لغز.', 'laugh'),
  ]);
};
const halves = {
  id: 'halves', title: ['الصندوگ أبو قفلين', 'خمس مواسير والهوا'], line: ['يم بيت الحديقة خرابة محد يسأل عليها. وبيها صندوگ.', 'الورشة چانت تغني. وحدة من المواسير مو بمكانها.'],
  memory: ['قفلي ينفتح بنصها، وقفلها ينفتح بنصّي. أحد سوّاه هيچ بگصد.', 'رجّعنا للورشة لحنها، وانفتح الصندوگ. قفل بإيده وقفل بإيدي.'],
  ryan: [async (g, T) => {
    await open(g, () => { g.time2(10.4, 'clear'); T.pair('garden', 0, -5); g.sound.song('still'); });
    await T.card(); const S = T.S; let n = 0;
    g.goal('يم بيت الحديقة، أكو حيطان عتيگة', S.at('workshop', 0, 5), ['ثمانين متر من بيت الحديقة.', 'اتبع العلامة، بعيد عن الشارع.']);
    await g.until(() => g.dist('ryan', S.at('workshop')) < 9); g.goal(null); g.hud.place('ورشة يونان', true);
    await see(g, S.at('workshop', 0, -2), { y: 1.6, from: 9, up: 3, time: 3.6, fov: 48 });
    await g.say([R('سنة كاملة هنا، وما شفتها.', 'surprise', { away: true })]);
    const seen = { wheel: 'دولاب بأسنان، أطول من صدري. وبيه سن ناقص.', bench: 'صندوگ عالطاولة. حزام نحاس وقفلين. واحد أربع حلقات، والثاني… ما بيه فتحة. بيه أذن.', chair: 'كرسي واحد. ويمه كرسي زغير، مال ولد.' }, at = { wheel: [0.4, -2.2], bench: [2.7, -1.6], chair: [-2.8, 1.6] };
    await doAll(g, Object.keys(seen).map((id) => ({ id, at: S.at('workshop', ...at[id]), label: { wheel: 'شوف الدولاب', bench: 'شوف الطاولة', chair: 'شوف الكرسي' }[id], go: async () => { n++; await g.say([R(seen[id], id === 'chair' ? 'soft' : 'think', { away: true })]); if (id === 'chair') T.pick('smallChair', true); } })), (left) => g.goal('دوّر بالورشة', left[0].at, ['ثلاث أشياء تستاهل نظرة.', 'الدولاب بالحايط، والطاولة، والكرسي.']));
  }, async (g, T) => {
    if (T.resumed) await open(g, () => { g.time2(10.9, 'clear'); }); BOTH(g, T, 'ryan', 1.6, -0.6, Math.PI); const known = T.got('thaw') !== undefined;
    await g.say([A(`جبت النص مالي. و${g.names('husky')} تعتذر.`, 'smile', { c: 'both' }), R('الحلقات أربعة. يمها محفور: «نقاطي تختار علامتك، ونقاطك تختار علامتي».', 'think', { g: 'explain' }), A(known ? 'هاي سهلة. گلتلك علاماتي بالتلفون: أثر الچلب نقطتين، والعين وحدة.' : 'يعني لازم نقرا اثنينّا. نقاطي: الگمر ثلاثة، العين وحدة، الورقة أربعة، أثر الچلب ثنتين.', 'smile')]);
    await solve(g, { id: 'lock', at: setBox(g, T), r: 2, label: 'شوف قفل الحلقات' }, () => rings(g, {
      title: 'أربع حلقات', kicker: 'ورشة يونان', names: ['حلقة ريان ١', 'حلقة ريان ٢', 'حلقة أنجي ١', 'حلقة أنجي ٢'], answer: LOCK, held: known ? [2, 3] : [],
      ask: known ? 'حلقتين أنجي انحطن من إشارتها. ظلت حلقاتك: ١ هي العلامة أم النقطة الوحدة بنصّك، و٢ أم النقطتين.' : 'كل حلقة عليها رقم. رقم الحلقة يصير عدد النقاط جوّه العلامة.', help: ['حلقاتك من نصّك: شمس نقطتين، مي أربعة، مفتاح وحدة، جرس ثلاثة. وحلقاتها من نصّها.', 'بالترتيب: المفتاح، الشمس، العين، أثر الچلب.'], wrong: 'الحلقات ترجع وتطگ.' }));
    await g.say([R('مالي انفتح. وهذا أبو الأذن؟', 'smile', { c: 'both' }), A('هذا يسمع. خليلي ياه.', 'firm')]);
    await g.direct(async () => { g.put('anji', ...T.S.at('workshop', 2.4, 1.6), Math.PI / 2); g.frame('anji', null, 'mid', { ease: 0.8 }); for (const n of SONG) { g.sound.play('ring', { f: [523, 587, 659, 784, 880][n] }); await g.sleep(0.42); } }); await boxOpens(g);
  }],
  anji: [async (g, T) => {
    await open(g, () => { g.time2(10.4, 'clear'); T.solo('garden', 0, -5); g.sound.song('still'); });
    await T.card(); const S = T.S;
    g.goal('الحيطان اللي بالرسمة', S.at('workshop', 0, 5), ['يم بيت الحديقة، بعيد عن الشارع.', 'اتبعي العلامة ثمانين متر.']);
    await g.until(() => g.dist('anji', S.at('workshop')) < 9); g.goal(null); g.hud.place('ورشة يونان', true);
    await see(g, S.at('workshop', 3.2, 1.9), { y: 1.7, from: 5, up: 1.9, time: 3.4 });
    await g.say([A('خمس مواسير نحاس، والهوا يدگهن. بس اللحن أعوج.', 'think', { away: true }), A('أحد لعب بيهن. أو ولد زغير رجّعهن بالغلط.', 'smile', { away: true })]);
    const freq = [880, 784, 659, 587, 523];
    await solve(g, { id: 'pipes', at: S.at('workshop', 2.5, 1.9), r: 1.9, label: 'رتّبي المواسير' }, () => sortByEar(g, { title: 'خمس مواسير', kicker: 'ورشة يونان', ask: 'من أرفع صوت لأغلظ صوت. دگي على وحدة، واسمعيها، وبدّليها ويا جارتها.', start: [2, 0, 4, 1, 3], right: [0, 1, 2, 3, 4], freq, help: ['القصيرة صوتها رفيع. ابدي من أرفع وحدة.', 'رتّبيهن من الأقصر للأطول.'] }));
    T.save();
  }, async (g, T) => {
    if (T.resumed) await open(g, () => { g.time2(10.9, 'clear'); }); BOTH(g, T, 'anji', 1.6, -0.6, Math.PI);
    await g.say([R('منو يعزف؟', 'surprise', { c: 'both' }), A('الهوا. أني بس رتّبته.', 'tease'), R('قفل بأربع حلقات إلي. وهذا الثاني بيه أذن محفورة، وما بيه فتحة.', 'think', { g: 'explain' }), A('لأن هذا ما ينفتح. هذا يسمع.', 'smile', { c: 'close' })]);
    await g.direct(async () => { for (const n of SONG) { g.sound.play('ring', { f: [523, 587, 659, 784, 880][n] }); await g.sleep(0.5); } });
    await solve(g, { id: 'song', at: setBox(g, T), r: 2, label: 'اسمعي القفل' }, () => tune(g, { title: 'اللحن اللي تعرفه الورشة', kicker: 'القفل أبو الأذن', ask: 'الهوا يدگ، وإنتِ تردّين عليه. كل مرة نغمة زيادة.', seq: SONG, from: 3, names: ['الغليظة', 'الثانية', 'الوسطانية', 'الرابعة', 'الرفيعة'], help: ['تضوي الماسورة ويا صوتها: تابعيها بعينچ.', 'الغليظة، الوسطانية، الثانية، الرفيعة، الرابعة، الثانية.'] }));
    const known = T.got('thaw') !== undefined; await g.say([R(known ? 'وأني حلقاتي خلصن من زمان. انطيتيني نقاطچ من البداية.' : 'وأني أدوّر حلقاتي. نقاطچ مرة ثانية؟', 'smile', { c: 'both' }), ...(known ? [] : [A('الگمر ثلاثة، العين وحدة، الورقة أربعة، أثر الچلب ثنتين.', 'smile')]), R('المفتاح. الشمس. العين. أثر الچلب…', 'think', { away: true })]); g.sound.play('tick'); await g.sleep(0.4);
    await boxOpens(g);
  }],
};

/* ── 3 · ثلاث حچايات ── */
const tales = {
  id: 'tales', title: ['ثلاث حچايات عن ساعة', 'كلمة بالعلامات'], line: ['ثلاثة يعرفون ليش سكتت الساعة. وكل واحد يعرف شي ثاني.', 'دفتر يونان مكتوب بالعلامات. والقرية تعرف تقراه، بس نست.'],
  memory: ['الحرامية، والبرد، والسفر: ثلاث حچايات وكلها غلط. الساعة محد كسرها. أحد سدّها.', 'باب، درب، سدر. ثلاث كلمات بالحيطان علّمتني كلمة رابعة: سرداب.'],
  ryan: [async (g, T) => {
    await bring(g, 'sarkis', 'salam', 'jojo');
    await open(g, () => { g.time2(14.2, 'cloudy'); T.solo('garden', 6, 22, 0); g.park('zefiro', 'garden', { shift: 9 }); g.putAt('sarkis', 'market', 5.4, 2.4, Math.PI); g.putAt('salam', 'fuel', 3.6, 6, 0); g.putAt('jojo', 'garden', -8, 23.4, 0); g.sound.song('warm'); });
    await T.card();
    await g.say([R('الدفتر يگول: لا تصدگون شنو گالوا عني. لعد خل نسمع شنو گالوا.', 'smile', { away: true })]);
    teach(g, ['drive', () => Boolean(g.car) && Math.abs(g.car.d.v) > 4]);
    const say = {
      jojo: [J('يونان؟ حرامية! شالوا الذهب من جوّه الساعة بالليل. أني أگولك.', 'firm', { c: 'both', g: 'explain' }), R('شفتهم، عمو؟', 'think'), J('…سمعت بيهم.', 'calm', { c: 'close', away: true })],
      sarkis: [SK('جمدت. برد قوي، المي صار ثلج، ودولابها طگ من النص. هيچ گالوا.', 'calm', { c: 'both' }), R('بيا شهر؟', 'think'), SK('والله… چنت آكل بطيخ. يعني تموز؟ لا. ما أدري.', 'surprise', { c: 'close' })],
      salam: [SL('سافر الرجال. لمّ عدته ومفاتيحه ومشى، وسكتت وراه.', 'calm', { c: 'both' }), R('أخذ المفتاح وياه؟', 'think'), SL('أكيد. واحد يعوف مفتاح ساعته؟', 'smile')],
    };
    const left = new Set(['jojo', 'sarkis', 'salam']);
    while (left.size) {
      g.goal(`${he(g, 'اسمع', 'اسمعي')} الحچاية من اللي يعرفها (${(3 - left.size).toLocaleString('ar-IQ')}/٣)`, () => (left.size ? g.pos([...left].sort((a, b) => g.dist('ryan', a) - g.dist('ryan', b))[0]) : null), ['جوجو يم البيت. سركيس بالسوگ. وسلام بالبنزين.', 'المشي بعيد: خذ زفيرو، والعلامة تدلّك على الأقرب.']);
      const hit = await Promise.race([...left].map((id) => g.use({ id: `ask-${id}`, at: () => g.pos(id), r: 2.8, label: `اسأل ${g.names(id)} عن يونان` }).then(() => id)));
      for (const id of left) g.drop(`ask-${id}`); left.delete(hit); g.goal(null); await g.facing(hit, 'ryan'); await g.say(say[hit]);
    }
  }, async (g, T) => {
    if (T.resumed) await open(g, () => { g.time2(16, 'cloudy'); T.solo('workshop', 1.4, 0.6, Math.PI); });
    else await g.black(async () => { g.time2(16.4, 'cloudy'); T.solo('workshop', 1.4, 0.6, Math.PI); g.settle(g.me.x, g.me.z); });
    await g.say([R('ثلاثة، وكل واحد متأكد. والورشة گدامي. هي تحچي أحسن.', 'think', { away: true })]);
    await solve(g, { id: 'table', at: T.S.at('workshop', 2.7, -1.6), r: 2, label: 'حط الحچي يم اللي انلگى' }, () => against(g, {
      title: 'شنو صار بساعة يونان؟', says: [{ id: 'thief', by: 'العم جوجو', t: 'حرامية شالوا الذهب من جوّه الساعة' }, { id: 'cold', by: 'سركيس', t: 'جمدت بالبرد وطگ الدولاب' }, { id: 'left', by: 'سلام', t: 'أخذ مفتاحه وسافر' }],
      finds: [{ id: 'key', t: 'مفتاح الساعة چان جوّه الصندوگ أبو قفلين' }, { id: 'melon', t: 'سركيس يتذكر چان ياكل بطيخ ذاك اليوم' }, { id: 'brass', t: 'الدولاب نحاس عتيگ، وبعده بمكانه، ومحد لمسه' }],
      pairs: { thief: 'brass', cold: 'melon', left: 'key' }, why: { thief: 'لو حرامية، چان أول شي شالوه النحاس.', cold: 'البطيخ بتموز. ماكو ثلج بتموز.', left: 'اللي يسافر ويا مفتاحه ما يخليه بصندوگ وراه.' },
      hints: { thief: ['شنو ياخذ حرامي من ورشة؟', 'شوف اللي بعده بمكانه.'], cold: ['بيا موسم ينباع البطيخ؟', 'كلام سركيس يكذّب سركيس.'], left: ['وين لگينا المفتاح؟', 'الصندوگ أبو قفلين.'] },
    }));
    await g.say([R('محد كسرها. ومحد باگها. وهو ما راح.', 'firm', { c: 'close', away: true }), R('أحد سدّها بإيده. وسكت.', 'think', { away: true, wait: 0.6 })]);
    await call(g, 'anji', [R('الساعة ما خربت. انسدت.', 'think'), A('وأني قريت الكلمة. خمس حروف: سرداب.', 'surprise'), R('…جوّه الورشة.', 'surprise'), A(`${g.names('husky')} گاعدة عليه من الصبح، وإحنا نگلها گومي.`, 'laugh')]);
  }],
  anji: [async (g, T) => {
    await open(g, () => { g.time2(14.2, 'cloudy'); T.solo('church', -4, 14, Math.PI); g.park('hers', 'church', { shift: 4 }); g.sound.song('still'); });
    await T.card();
    await g.say([A('دفتر كامل بالعلامات. ولا حرف.', 'think', { away: true }), A('بس شايفة هاي العلامات. فوگ باب الكنيسة. كل عمري أدخل من جوّاها.', 'surprise', { away: true, wait: 0.4 })]);
    const at = { church: g.spot('church', 0, 9.6), school: g.spot('school', 4, 12), market: g.spot('market', 4, 6) }, words = { church: 'ثلاث علامات فوگ الباب: جرس، شمس، جرس. وتحتها محفور: «باب».', school: 'بحايط المدرسة: مفتاح، مي، جرس. والأولاد كاتبين جوّاها: «درب».', market: 'على دچة السوگ، يم الشجرة: ورقة، مفتاح، مي. وهاي الشجرة… سدر.' };
    teach(g, ['drive', () => Boolean(g.car) && Math.abs(g.car.d.v) > 4]);
    await doAll(g, Object.keys(at).map((id) => ({ id: `stone-${id}`, at: at[id], label: 'اقري الحجر', go: async () => { g.actors.anji.h.gesture('glance'); g.sound.play('pick'); await g.say([A(words[id], 'think', { away: true, c: 'close' })]); T.save(); } })), (left, n) => g.goal(`علامات يونان بالحيطان (${n.toLocaleString('ar-IQ')}/٣)`, () => [...left].sort((a, b) => g.dist('anji', a.at) - g.dist('anji', b.at))[0]?.at, ['الكنيسة، والمدرسة، والسوگ.', 'المشي بعيد؟ سيارتچ يم الكنيسة. والعلامة تدلّچ عالأقرب.']), { r: 3 });
  }, async (g, T) => {
    if (T.resumed) await open(g, () => { g.time2(16, 'cloudy'); }); T.solo('workshop', 1.4, 0.6, Math.PI); g.settle(g.me.x, g.me.z);
    if (!T.resumed) await g.black(async () => { g.time2(16.4, 'cloudy'); });
    g.dogStay('husky', 'lie'); g.put('husky', ...T.S.at('workshop', -2.4, -1.4), 0.6); g.dogStay('husky', 'lie');
    await call(g, 'lama', [L('lama')('أنجي، بعدچ ويا الدفتر؟ اليوم كله تكتبين شموس وگمار.', 'tease'), A('لمى، إنتِ تعرفين تحسبين أحسن مني. إذا نعرف ثلاث كلمات، نگدر نقرا الرابعة؟', 'think'), L('lama')('إذا بيهن نفس الحروف، إي. وربيع يگول…', 'think'), L('rabi')('أني ما گلت شي! بس ليش كل واحد يگول «ربيع» يقصد الموسم؟', 'worried'), A('سلّمي على الموسم.', 'laugh')]);
    await solve(g, { id: 'book', at: setBox(g, T), r: 2, label: 'افتحي الدفتر' }, () => cipher(g, { title: 'أول كلمة بالدفتر', kicker: 'خط يونان', ask: 'كل علامة حرف. خذي الحروف من الكلمات الثلاثة، واكتبي الرابعة.', known: STONES, word: WORD, letters: ['ا', 'ب', 'د', 'ر', 'س', 'م'], solved: PLAIN, help: ['الورقة أول حرف بكلمة «سدر». إذن الورقة هي السين.', 'س، ر، د، ا، ب.'] }));
    await g.say([A('سرداب.', 'surprise', { c: 'close', away: true }), A(`${g.names('husky')}. حبيبتي. گومي لحظة.`, 'tease', { to: 'husky' })]);
    g.dogStay('husky', 'stand'); await g.walk('husky', ...T.S.at('workshop', -0.6, 0.8), { timeout: 5 }); await see(g, T.S.at('workshop', -2.4, -1.4), { y: 0.1, from: 2.4, up: 1.6, time: 2.4 });
    await call(g, 'ryan', [A(`لگيته. جوّه الورشة. أكو باب بالگاع، و${g.names('husky')} چانت نايمة عليه.`, 'surprise'), R('وأني عرفت شغلة: الساعة ما خربت. أحد سدّها بإيده.', 'think'), A('لعد اللي سدّها، سدّها من جوّه.', 'think')]);
  }],
};

/* ── 4 · ضو من فوگ ── */
const clockRoom = async (g, T, mine) => {
  const U = T.S.under;
  await g.black(async () => { T.S.down({ ryan: [2, 3, Math.PI], anji: [4, 3, Math.PI] }); U.light([[...U.at(3, 1), 1.2, 2], [...U.at(1, 2), 0.7], [...U.at(5, 2), 0.7]]); g.put('ryan', ...U.at(2, 3, 0.6, -0.4), Math.PI); g.put('anji', ...U.at(4, 3, -0.8, -0.4), Math.PI); g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI); });
  g.sound.song('still'); g.hud.place('ساعة المي', true);
  await see(g, U.at(3, 1, 0, -0.5), { y: 1.3, from: 5, up: 1.5, time: 4, fov: 50, side: 0 });
  await g.say([mine ? A('ريان… هاي ساعة تشتغل بالمي.', 'surprise', { c: 'both' }) : R('أنجي… هاي ساعة تشتغل بالمي.', 'surprise', { c: 'both' }), R('عين المي تجي من الجبل، تدوّر الدولاب، وهو يدگ الجرس. مرة بالسنة. من يذوب الثلج.', 'think', { g: 'explain' }), A('يوم المي. مكتوب: «أول فجر يوصل بيه مي الثلج».', 'soft', { away: true })]);
  g.goal('العجلة الحمرا يم الحايط', U.at(5, 1, 0.3, 0.2), ['يم الساعة، عاليمين.', he(g, 'روح للعجلة الحمرا واضغط.', 'روحي للعجلة الحمرا واضغطي.')]);
  await g.use({ id: 'valve', at: U.at(5, 1, 0.3, 0.2), r: 2.2, label: 'شوف العجلة', space: 'under' }); g.goal(null);
  await g.say([mine ? A('مسدودة. ومربوطة بسلك. بترتيب.', 'think', { c: 'close', away: true }) : R('مسدودة. ومربوطة بسلك. بترتيب.', 'think', { c: 'close', away: true }), A('وشوف هنا. جوّه العجلة. طبعة إيد بالطين.', 'surprise', { c: 'both' }), R('إيد زغيرة. مال ولد.', 'soft', { c: 'close' }), A('وحرف محفور. «ح».', 'surprise', { c: 'close', wait: 0.6 })]);
  g.sound.play('tick'); await g.sleep(1); g.sound.play('tick'); U.turn(0.05);
  await g.say([R('الدولاب تحرّك. شعرة.', 'surprise', { away: true }), R('خمسين سنة مسدودة، والمي بعده يدز الباب.', 'worried', { c: 'both' }), A('يونان ما چان وحده بهاي الغرفة. وأحد من القرية يعرف كلشي… وساكت.', 'think', { c: 'close' })]);
};
const below = {
  id: 'below', title: ['ضو من فوگ', 'جوّه الورشة'], line: ['هي جوّه بالظلمة، وإنت عندك شمس وست مرايات.', 'سرداب بلا ضو. وريان فوگ عنده مرايات.'],
  memory: ['وديت الشمس لجوّه، مراية مراية، حتى وصلت لأنجي.', 'مشيت بالظلمة على ضو ينطيني ياه ريان. وبآخر الدرب، ساعة.'],
  ryan: [async (g, T) => {
    await open(g, () => { g.time2(11, 'clear'); T.pair('workshop', 5.6, 1.2, Math.PI / 2); g.put('anji', ...T.S.at('workshop', -1.4, 0.4), Math.PI); g.sound.song('still'); });
    await T.card();
    await g.say([R('الفانوس ينطفي جوّه. ماكو هوا كافي.', 'worried', { c: 'both' }), A('لعد لا تنطيني نار. انطيني شمس.', 'smile'), R('…المرايات اللي يم الحايط. وثلاث فتحات بالگاع.', 'surprise', { g: 'open' }), A('أول فتحة، بعدين الثانية، بعدين الثالثة. وأني أمشي وياها. إذا طولت، أگعد وأغني.', 'tease'), R('لا. لا تغنين. أستعجل.', 'laugh')]);
    away(g, 'anji', 'husky'); g.sound.play('house');
    const lines = [[A('وصلني! أشوف إيدي. وأشوف… عنكبوت. زين. نكمّل.', 'laugh')], [A('الدرب ينگسم ثلاثة. الضو مالك وياي. لا توگف.', 'soft')], [A('ريان. ريان! انزل. لازم تشوف هذا.', 'surprise')]];
    await mirrors(g, { origin: T.S.at('workshop', 8, -8), field: FIELD, state: { ...STAND }, aims: AIMS, label: 'دير المراية', limit: 75, goal: (n) => `ودّي الضو للفتحة ${['الأولى', 'الثانية', 'الثالثة'][n]}`, hints: ['الضو يجي من الغرب، وينكسر عند كل مراية. دير وحدة وشوف وين راح.', 'امشِ ويا الشعاع من بدايته: دير أول مراية ما توديه لجهة الفتحة.'], late: async () => { await g.tell([A('بعدني هنا. گاعدة. لا تستعجل، بس… لا تطوّل.', 'tired')]); }, reached: async (n) => { T.save(); await g.tell(lines[n]); } });
  }, async (g, T) => { await open(g, () => { g.time2(12, 'clear'); T.solo('workshop', 0, 1.8, Math.PI); });
    g.goal('انزل لأنجي', T.S.at('workshop', -2.4, -1.4), ['باب السرداب بالزاوية.', 'جوّه الورشة، يسار، بالگاع.']); await g.use({ id: 'hatch', at: T.S.at('workshop', -2.4, -0.6), r: 2, label: 'انزل للسرداب' }); g.goal(null); g.sound.play('house'); await clockRoom(g, T, false); }],
  anji: [async (g, T) => {
    const U = T.S.under;
    await open(g, () => { g.time2(11, 'clear'); T.pair('workshop', -0.6, 0.6, Math.PI); g.put('ryan', ...T.S.at('workshop', 1.6, 0.6), -Math.PI / 2); g.sound.song('still'); });
    await T.card();
    await g.say([R('الفانوس ينطفي جوّه. ماكو هوا كافي.', 'worried', { c: 'both' }), A('لعد لا تنطيني نار. انطيني شمس. وراك مرايات.', 'smile'), R('أدير الضو من فتحة لفتحة. وعلامتي ثلاث رمشات. غير هيچ لا تتبعين.', 'firm', { c: 'close' }), A('ثلاث رمشات. وإذا خفت، أغني.', 'tease')]);
    g.goal('انزلي للسرداب', T.S.at('workshop', -2.4, -1.4), ['باب خشب بالگاع، بزاوية الورشة.', 'جوّه الورشة، يسار الدولاب.']); await g.use({ id: 'hatch', at: T.S.at('workshop', -2.4, -0.6), r: 2.2, label: 'انزلي للسرداب' }); g.goal(null);
    await g.black(async () => { T.S.down({ anji: [13, 11, Math.PI] }); away(g, 'ryan', 'snooki', 'husky'); g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI); }); g.sound.play('house');
    await byLight(g, U, { way: [[13, 10], [13, 8], [11, 8], [8, 8], [8, 6], [7, 5], [4, 5], [3, 4]], lures: { 3: [[6, 8], [8, 10]] }, goal: 'امشي ويا ضو ريان: ثلاث رمشات', hints: ['لا تطولين بالظلمة. اوگفي بالضو، وباوعي وين يرمش.', 'الضو اللي يلمع بلا رمش هو مي. مال ريان يرمش ثلاثة ويوگف.'], lost: async () => { await g.tell([A('لا. لا. رجعت للضو. زين. مرة ثانية.', 'worried')]); }, stop: async (i) => { T.save(); if (i === 3) await g.tell([A('ثلاث دروب. ضوين يلمعون، وواحد يرمش…', 'think')]); if (i === 5) await g.tell([A('أسمع مي. وأسمع دگة.', 'surprise')]); } });
    await g.say([A('ريان! انزل. لازم تشوف هذا!', 'surprise', { c: 'close', away: true })]);
  }, async (g, T) => { await clockRoom(g, T, true); }],
};

export const ARC1 = [thaw, halves, tales, below];
