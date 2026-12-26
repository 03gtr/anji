/**
 * Chapter 6, «حچي الجيران»: January. The player is Anji. The lantern was not the only thing that was said for her: she finds
 * the others herself, one place at a time, rings Ryan when it is heavy, and decides, calmly, what to do about it.
 *
 * All of it is village fiction (a rumour about a move, a list for the lantern wall, who may knock on whose door). Nobody here
 * stands for anybody. Jojo says how a story grows in his mouth; why he does it is not something the game claims to know.
 */
import { arrive, benchSpot, sitOn } from './kit.js';
import { chain, oddLine } from '../ui/papers.js';

const MEN = { hanna: { from: 'jojo', bare: true, dye: '#7f9bb0' }, salam: { from: 'jojo', bare: true, dye: '#6d5a43' }, sarkis: { from: 'jojo', bare: true, dye: '#8d8a80' } };
const cast = async (g, ...ids) => { for (const id of ids) await g.bring(id, MEN[id] ?? {}); };
const A = (t, m = 'calm', o = {}) => ({ s: 'anji', t, m, ...o }), R = (t, m = 'calm', o = {}) => ({ s: 'ryan', t, m, ...o }), J = (t, m = 'calm', o = {}) => ({ s: 'jojo', t, m, ...o });
const alone = (g) => { for (const id of ['ryan', 'snooki']) { g.actors[id].follow = null; g.actors[id].space = 'away'; } };

export const boxes = {
  id: 'boxes', chapter: 'c6', title: 'صناديق', kicker: 'الفصل السادس', manual: true,
  async play(g) {
    await cast(g, 'salam', 'jojo');
    await g.loadCar('van', { from: 'hers', colour: '#76817d' });
    let pile = [];
    try {
      const [bx, bz] = g.spot('garden', 1.6, 22.4);
      await g.black(async () => {
        g.time2(9.4, 'after'); g.park('hers', 'garden', { shift: -9 }); g.park('zefiro', 'ryanHome', { shift: 2 });
        g.setWho('anji'); g.putAt('anji', 'garden', 0, 12.5, 0); alone(g); g.actors.jojo.space = 'away';
        g.putAt('husky', 'garden', -1.2, 11.6, 0); g.dogFollow('husky');
        g.park('van', 'garden', { shift: 5 }); g.putAt('salam', 'garden', 0.2, 23, Math.PI);
        pile = [0, 1, 2].map((i) => g.prop('crate', { x: bx, z: bz, y: g.space.floor(bx, bz) + i * 0.36, yaw: 0.2 + i * 0.14, w: 0.8, d: 0.55, hh: 0.34 }));
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
      });
      g.sound.song('warm');
      await g.card({ kicker: 'الفصل السادس · كانون الثاني', title: 'حچي الجيران', ms: 2400 });
      g.goal('أحد يدگ باب الحديقة', () => g.pos('salam'), 'الباب الچبير، بآخر الممر. سلام واگف برّه.');
      await g.use({ id: 'salam', at: () => g.pos('salam'), r: 2.7, label: 'شوفي سلام شيريد' });
      g.goal(null);
      await g.facing('anji', 'salam'); await g.facing('salam', 'anji');
      await g.say([
        { s: 'salam', m: 'smile', t: 'صباح الخير! جبتلكم صناديق. قوية، مال برتقال.', c: 'both' },
        A('صباح النور. صناديق… لشنو؟', 'think'),
        { s: 'salam', m: 'calm', t: 'للنقل. حتى ما تدورون.' },
        A('أي نقل؟', 'surprise', { c: 'close' }),
        { s: 'salam', m: 'worried', t: 'مو… راح تتركون البيت؟ السوگ كله يگول. حتى گالوا أكو ناس ماخذيه.' },
      ]);
      const i = await g.choose(['محد منا رايح لأي مكان.', 'منو گالك هالحچي؟']);
      await g.say([
        ...(i === 0 ? [{ s: 'salam', m: 'surprise', t: 'لا؟! وأني من البارحة أگول الله وياهم.', c: 'close' }] : [{ s: 'salam', m: 'think', t: 'منو؟ … والله محد. چان حچي بالسوگ، مثل الجو.', c: 'close' }]),
        A('سلام. إحنا باقين.', 'firm'),
        { s: 'salam', m: 'sad', t: 'إي. لعد أني وزّعت الخبر على ثلاث بيوت.', wait: 0.4 },
        { s: 'salam', m: 'soft', t: 'الصناديق خليهن. يفيدن للبرتقال. وأني رايح أصلّح اللي گلته.', away: true },
      ]);
      g.clue('boxes', 'السوگ يگول راح تتركون البيت');
      g.walk('salam', g.cars.van.d.x + 1.7, g.cars.van.d.z, { timeout: 6 }).then(() => { g.actors.salam.space = 'away'; }, () => {});
      // the day before yesterday, at the same gate
      await g.sleep(0.6);
      await g.say([A('البيت؟ بس أول البارحة…', 'think', { c: 'close', away: true })]);
      await g.black(async () => {
        g.cars.van.root.visible = false; pile.forEach((p) => p.remove()); pile = [];
        g.actors.salam.space = 'away'; g.time2(16.8, 'cloudy');
        g.actors.jojo.space = 'world'; g.putAt('jojo', 'garden', 0.3, 23.2, Math.PI); g.putAt('anji', 'garden', 0, 20.8, 0);
      }, { ms: 700 });
      g.hud.place('أول البارحة');
      await g.say([
        J('هاي وين رايحين بهالسنة الجديدة، إنتو؟', 'smile', { c: 'both' }),
        A('ولا مكان، عمو. سنة كاملة بهالبيت. أريد أشوفه بكل فصوله.', 'smile'),
        J('إي. خوش… خوش.', 'smile', { wait: 0.5 }),
      ]);
      await g.black(async () => { g.actors.jojo.space = 'away'; g.time2(9.8, 'after'); g.putAt('anji', 'garden', 0, 20.8, 0); }, { ms: 700 });
      await g.say([
        A('گلتها بلساني. سنة كاملة.', 'think', { c: 'close', away: true }),
        A('يمكن فهم غلط. يمكن أحد ثاني. ما أريد أتخيل… أريد أعرف.', 'firm', { c: 'close', away: true }),
      ]);
      g.clue('stay', 'گلتيها بنفسچ: سنة كاملة بهالبيت');
      await g.fade(true, 700);
    } finally { pile.forEach((p) => p.remove()); g.unloadCar('van'); }
  },
};

export const chainScene = {
  id: 'chain', chapter: 'c6', title: 'منو گال؟',
  async play(g) {
    await cast(g, 'hanna', 'salam', 'sarkis');
    await g.loadCar('van', { from: 'hers', colour: '#76817d' });
    try {
      await g.black(async () => {
        g.time2(10.6, 'after'); g.setWho('anji'); alone(g); g.park('zefiro', 'ryanHome', { shift: 2 });
        g.putAt('hanna', 'market', -6.6, -4.4, 0); g.putAt('sarkis', 'market', 6.8, -4.6, 0); g.putAt('salam', 'market', 11.6, 7.4, -2.2);
        g.park('van', 'market', { shift: 8 }); g.park('hers', 'market', { shift: -6 });
        g.putAt('anji', 'market', -1, 9.6, Math.PI); g.putAt('husky', 'market', -2.1, 9.9, Math.PI); g.dogFollow('husky');
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw);
      });
      g.sound.song('road');
      const heard = new Set();
      const talk = {
        salam: ['اسألي سلام', async () => {
          await g.say([A('سلام، بس گلي: منو وصّل الخبر إلك؟', 'calm', { c: 'both' }), { s: 'salam', m: 'think', t: 'سركيس. البارحة الظهر. لفّ الخبزة وگالها وياها.' }, { s: 'salam', m: 'soft', t: 'صلّحت بيتين. باقي واحد، والباب ما ينفتح.' }]);
        }],
        sarkis: ['اسألي سركيس الخباز', async () => {
          await g.say([
            { s: 'sarkis', m: 'surprise', t: 'أنجي! زمان. هلا بيچ.', c: 'both' },
            A('هلا عمو سركيس. سمعت إنه إحنا رايحين؟', 'calm'),
            { s: 'sarkis', m: 'calm', t: 'سمعتها من حنّا البارحة، أول ما فتحت الفرن. وزعلت، گلت حتى ما راح تودّعنا.' },
            { s: 'sarkis', m: 'soft', t: 'بس گلت طبيعي. من زمان گالوا إنچ ما تحبين أحد يدگ بابچ. فبطّلنا ندگ.', wait: 0.5 },
            A('منو گال؟', 'hurt', { c: 'close' }),
            { s: 'sarkis', m: 'think', t: 'ما أتذكر. هيچي… انعرفت.' },
            A('أني چنت أنتظر أحد يدگ.', 'sad', { c: 'close', wait: 0.8 }),
            { s: 'sarkis', m: 'sad', t: '…', wait: 0.6 },
            { s: 'sarkis', m: 'soft', t: 'خذي. حارة. وباچر أدگ الباب بنفسي.' },
          ]);
          g.clue('knock', 'گالوا للناس إنچ ما تحبين أحد يدگ بابچ');
        }],
        hanna: ['اسألي العم حنّا', async () => {
          await g.say([
            { s: 'hanna', m: 'sad', t: 'أدري علمود شنو جاية. عيب، بعد كل هالعمر.', c: 'both' },
            A('ما عندي عتب، عمو. أريد أعرف شلون وصلتك.', 'calm'),
            { s: 'hanna', m: 'calm', t: 'البارحة الصبح، قبل ما يفتح أحد. چان گاعد يمي يشرب چاي، وگال: «أنجي گالتلي بنفسها».' },
            A('منو چان گاعد يمك؟', 'think', { c: 'close' }),
            { s: 'hanna', m: 'worried', t: 'جوجو.', wait: 0.7 },
          ]);
        }],
      };
      while (heard.size < 3) {
        const left = Object.keys(talk).filter((k) => !heard.has(k));
        g.goal(`اسألي بالسوگ (${heard.size.toLocaleString('ar-IQ')} من ٣)`, () => g.pos(left[0]), ['حنّا يم محله، وسركيس يم بسطته، وسلام يم سيارته.', 'مو مهم منو أول. المهم كل واحد منو سمع.']);
        const k = await Promise.race(left.map((id) => g.use({ id: `ask-${id}`, at: () => g.pos(id), r: 2.6, label: talk[id][0] }).then(() => id)));
        for (const id of left) g.drop(`ask-${id}`);
        heard.add(k); g.goal(null);
        await g.facing(k, 'anji'); await g.facing('anji', k); await talk[k][1]();
      }
      let ok = false;
      const [cx, cz] = g.spot('market', 8.6, 6.4);
      while (!ok) {
        ok = await chain(g, {
          title: 'الحچاية منين بدت؟', ask: 'رتّبي منو گالها أول، لحد ما وصلت لبابچ.',
          items: [{ id: 'salam', by: 'سلام', t: 'سمعتها البارحة الظهر، ويا الخبز.' }, { id: 'hanna', by: 'حنّا', t: 'سمعتها قبل ما يفتح أحد.' }, { id: 'three', by: 'ثلاث بيوت', t: 'سمعوها من سلام.' }, { id: 'jojo', by: 'جوجو', t: '«أنجي گالتلي بنفسها».' }, { id: 'sarkis', by: 'سركيس', t: 'سمعتها أول ما فتحت الفرن.' }],
          order: ['jojo', 'hanna', 'sarkis', 'salam', 'three'],
          nudges: ['دوري على الوحيد اللي ما سمعها من أحد بالسوگ.', 'الفرن يفتح قبل الظهر، وحنّا يگعد قبل الفرن.', 'الأخير هو اللي ما نقلها لأحد بعده.'],
          done: 'كل واحد سمعها من أحد. إلا واحد، گال سمعها منچ.',
        });
        if (!ok) { g.goal('ارجعي للحچاية من تحبين', [cx, cz], 'يم لوحة السوگ.'); await g.use({ id: 'again', at: [cx, cz], r: 2.4, label: 'رتّبي الحچاية' }); g.goal(null); }
      }
      g.clue('source', 'أربعة سمعوها من غيرهم، وواحد گال: منچ');
      await g.say([A('أني گلتله: باقين. ووصلت للسوگ: رايحين.', 'think', { away: true, c: 'close' }), { s: 'hanna', m: 'worried', t: 'أنجي… أكو شي ثاني. بالمدرسة. ما أريد أحچي عن أحد. شوفي لوحة الفوانيس مال قبل سنتين، بعينچ.', c: 'mid' }]);
      g.goal('روحي للمدرسة', 'school', ['سيارتچ يم السوگ. اتبعي الخط البرتقالي.', 'اللوحة الخشب يم باب المدرسة.']);
      await arrive(g, 'school');
      const [sx, sz] = g.spot('school', 7.4, 5.4);
      g.goal('لوحة الفوانيس القديمة', [sx, sz], 'يم الدچة، يمين الباب.');
      ok = false;
      while (!ok) {
        await g.use({ id: 'wall', at: [sx, sz], r: 2.8, label: 'اقري القائمة' });
        const row = (name, note, hand) => [{ t: name }, { t: note, hand }];
        ok = await oddLine(g, { head: 'حايط الفوانيس · شتا قبل سنتين', odd: 3, rows: [row('الشمع', 'أجي · سركيس', 'b'), row('السلّم والحبل', 'حاضر · سلام', 'c'), row('الترتيب بين المدرسة والسوگ', 'نعم · حنّا', 'a'), row('تصميم الحايط: أنجي (بإجماع الكل)', 'تعتذر، ما عدها وگت', 'd'), row('الأطفال', 'كلهم يجون · المعلمة', 'a')],
          ask: 'كل واحد وقّع يم اسمه. أكو سطر مو مثلهم.', nudges: ['شوفي منو كتب، مو بس شنو انكتب.', 'أكو اعتذار بلا توقيع صاحبه.'] });
      }
      g.goal(null);
      g.clue('wall', 'اختاروچ لحايط الفوانيس، وانكتب «تعتذر» بغير خطچ');
      g.sound.song('grey');
      await g.say([
        A('بإجماع الكل.', 'surprise', { c: 'close', away: true }),
        A('محد گالي. وأني تصورت محد تذكرني.', 'hurt', { c: 'close', away: true, wait: 1 }),
      ]);
      g.dogStay('husky', 'sit');
      if (g.who === 'ryan') g.goal('اگعد يم أنجي', g.spot('school', 11, 4.8), 'الدچة يم الباب.'); else g.goal('دگي على ريان، أو اگعدي شوية', g.spot('school', 11, 4.8), 'الدچة يم الباب. ريان بالبيت، والتلفون بجيبچ.');
      await g.use({ id: 'sit', at: g.spot('school', 11, 4.8), r: 2, label: 'اگعدي' });
      g.goal(null);
    } finally { g.unloadCar('van'); }
  },
};

/** She rings; he listens. He comes by the real road. What happens next is hers to choose, and every choice is a good one. */
export const calm = {
  id: 'calm', chapter: 'c6', title: 'بهدوء',
  async play(g) {
    await cast(g, 'jojo');
    const his = g.self === 'ryan'; // on his device it is his telephone that rings, and he who drives
    await g.black(async () => {
      g.time2(15.6, 'cloudy'); g.setWho('anji'); alone(g); g.split = his; g.actors.jojo.space = 'away';
      g.park('hers', 'school', { shift: -8 });
      await sitOn(g, 'anji', 'school', 0.9, { walk: false }); g.actors.anji.h.feel({ sad: 0.5 });
      const [hx, hz, hy] = benchSpot('school', 0.9); g.put('husky', hx + Math.sin(hy) * 1.05, hz + Math.cos(hy) * 1.05, hy + Math.PI); g.dogStay('husky', 'lie');
      if (his) { g.park('zefiro', 'ryanHome', { shift: 2 }); g.putAt('ryan', 'ryanHome', 0.1, 6, 0); }
      g.settle(g.me.x, g.me.z);
      if (his) { g.cam.mode('walk', { time: 0 }); g.cam.recentre(g.me.yaw); } else wide(g, 0);
    });
    g.sound.song('still');
    // there is no hurry: she may sit as long as she likes
    if (his) { const still = g.still(); await g.sleep(3); for (;;) { const taken = await g.rung('anji'); still(); if (taken) break; await g.sleep(6); } } else { // a chapter that was left while it rang does not ring on
    while ((await g.choose(['دگي على ريان', 'اگعدي شوية بعد'])) === 1) await g.direct(async () => { wide(g, 2); g.actors.husky.h.lookAt(g.headOf('anji')); await g.sleep(5); });
    await g.ring('ryan');
    }
    await g.direct(async () => {
      if (his) g.frame('ryan', null, 'close'); else close(g, 0.4);
      await g.say([R('هلا أنجي.'), A('إنت مشغول؟', 'sad', { away: true }), R('لا. گولي.'), A('أريد أحچي. ما أريد حل… بس أحچي.', 'sad', { away: true, wait: 0.7 }), R('وين إنتِ؟'), A('دچة المدرسة.', 'calm', { away: true }), R('أني بالطريق.')], { keep: true });
    });
    const line = await g.choose(['ابقى عالخط.', 'سد، بس تعال.']);
    g.w.picks.line = line === 0;
    if (line === 1) g.hang();
    else g.safe(g.tell([{ s: 'ryan', wait: 2, t: 'باقي. ما لازم تحچين شي.' }, { s: 'ryan', wait: 5, t: 'هذا صوت زفيرو، لا تخافين.' }]));
    if (his) {
      const [bx, bz, by] = benchSpot('school', -0.9);
      g.goal('روح لأنجي', 'school', ['اركب زفيرو واتبع الخط البرتقالي.', 'هي على دچة المدرسة.']);
      await arrive(g, 'school');
      g.goal('أنجي على الدچة', [bx, bz], 'الدچة يم باب المدرسة.');
      await g.use({ id: 'beside', at: [bx + Math.sin(by) * 0.8, bz + Math.cos(by) * 0.8], r: 2.1, label: 'اگعد يمها' });
      g.goal(null); g.split = false;
    } else { wide(g, 1.2); await g.comes('anji', { car: 'zefiro', from: 190, walk: 1.7 }); }
    g.hang();
    await g.direct(async () => { wide(g, 1); await sitOn(g, 'ryan', 'school', -0.9); await g.sleep(1.6); });

    // he listens: she says it in whatever order it comes
    const say = {
      boxes: ['الصناديق', [A('سلام جابلي صناديق. حتى أنتقل من بيتي.', 'think'), R('…مال برتقال؟', 'calm', { wait: 0.4 }), A('مال برتقال. (تضحك، وبعدين لا.)', 'smile'), R('يعني حتى الإشاعة بهالقرية تجيب فايدة.', 'tease'), A('بس وجعتني.', 'sad'), R('أدري.', 'soft', { wait: 0.6 })]],
      knock: ['الباب اللي محد دگه', [A('گالوا للناس إني ما أحب أحد يجيني. وأني كل يوم أسمع الشارع وأگول هسه أحد يدگ.', 'hurt'), R('شگد بقيتي تنتظرين؟', 'calm', { wait: 0.8 }), A('وگت طويل.', 'sad', { wait: 0.4 }), R('ما چان بيچ شي. الباب چان مسدود من برّه.', 'soft')]],
      wall: ['حايط الفوانيس', [A('اختاروني. بالإجماع. وأحد كتب عني «تعتذر».', 'hurt'), R('شنو چنتي تسوين بيه، لو گالولچ؟', 'soft', { wait: 0.6 }), A('…أزرگ وذهبي. وبالنص فراغ، للي ما وصل فانوسه.', 'soft', { wait: 0.7 }), R('هذا بعده بيچ. محد گدر يعتذر عنه.', 'soft')]],
    };
    const left = Object.keys(say);
    while (left.length) {
      const i = await g.choose([...left.map((k) => say[k][0]), ...(left.length < 3 ? ['يكفي حچي'] : [])], { title: 'منين تبدين؟' });
      if (i >= left.length) break;
      const [k] = left.splice(i, 1);
      await g.direct(async () => { close(g, 1); await g.say(say[k][1], { keep: true }); });
    }
    g.w.picks.told = 3 - left.length;
    await g.direct(async () => {
      close(g, 1);
      await g.say([A('وحدة منهن أعرف منين طلعت. والباقي… عندي سؤال، مو جواب.', 'think', { wait: 0.8 }), A('ليش واحد يسوي هيچي، ريان؟', 'sad')], { keep: true });
      close(g, 1.2, -1);
      await g.say([
        R('ما أعرف شنو بگلبه. وما أريد أحچي عنه بمكانه.', 'calm', { wait: 0.8 }),
        R('بس أنجي… مو كل الناس تتمنى الخير للغير. أكو ناس من تشوف غيرها يتقدم، بدل ما تفرحله، تقلل منه، أو تنقل عنه كلام مو صحيح.', 'calm'),
      ], { keep: true });
      close(g, 1);
      await g.say([A('وبعض الكلام يبقى سنين.', 'sad')], { keep: true });
      close(g, 1, -1);
      await g.say([R('إي. بعض الكذبات تخرب علاقات، وتغير مستقبل ناس.', 'tired', { wait: 0.4 }), R('بس مو كل كلمة تنحچي لازم تصدقينها. ومو كل شخص يأذيچ يستحق ياخذ من راحتچ.', 'soft', { wait: 0.4 })], { keep: true });
      wide(g, 1.6);
      await g.sleep(2.4);
      await g.say([A('زين وأني شنو أسوي هسه؟', 'think')], { keep: true });
      close(g, 1, -1);
      await g.say([R('اللي يريحچ إنتِ. لا أكسر باب، ولا أگولچ اسكتي.', 'calm'), R('أسمعچ، وأفهمچ، وأبقى وياچ لحد ما نعرف كلشي بهدوء.', 'soft')], { keep: true });
    });
    const pick = await g.choose(['أحچي وياه، وحدي.', 'نروح سوة. بس أني أحچي.', 'مو اليوم.'], { title: 'القرار إلچ' });
    g.w.picks.calm = pick;
    await g.direct(async () => { close(g, 1, -1); await g.say([[R('أني يم السيارة. مو بعيد، ومو يمكم.', 'calm')], [R('وياچ. وما أحچي حرف.', 'calm')], [R('زين. الحقيقة ما تبرد. من تحبين.', 'soft')]][pick], { keep: true }); });

    if (pick < 2) {
      await g.black(async () => {
        g.time2(16.4, 'cloudy');
        for (const id of ['anji', 'ryan']) if (g.actors[id].h.state.pose === 'sit') g.actors[id].h.pose('stand', { time: 0.01 });
        g.park('hers', 'meeting', { shift: -8 }); g.park('zefiro', 'meeting', { shift: 2 });
        g.actors.jojo.space = 'world'; await sitOn(g, 'jojo', 'squareL', 0.6, { walk: false });
        g.putAt('anji', 'meeting', 1, 11, Math.PI); g.putAt('husky', 'meeting', 2, 11.6, Math.PI); g.dogFollow('husky');
        g.actors.ryan.follow = null; if (pick === 0) g.putAt('ryan', 'meeting', 5.5, 14.5, Math.PI); else { g.putAt('ryan', 'meeting', 2, 12, Math.PI); g.actors.ryan.follow = { of: 'anji', side: 0.95, back: 1.1, gap: 1.9 }; }
        g.split = his && pick === 0; // she wants to speak to him by herself: he stays by the car
        g.settle(g.me.x, g.me.z); g.cam.mode('walk', { time: 0 }); g.cam.recentre(Math.PI + g.SITES.meeting.yaw);
      });
      g.sound.song('grey');
      if (g.split) { const [jx, jz] = g.pos('jojo'); await g.sleep(1.5); await g.walk('anji', jx, jz, { near: 2, timeout: 14 }); } else {
      g.goal('العم جوجو بمكانه', () => g.pos('jojo'), 'على الدچة، يم الشجرة. على كيفچ.');
      await g.use({ id: 'jojo', at: () => g.pos('jojo'), r: 2.7, label: 'سلّمي عليه' });
      }
      g.goal(null);
      await faceJojo(g);
    }
    // home, with oranges
    await g.black(async () => {
      g.split = false; g.time2(18.6, 'snow');
      g.park('zefiro', 'garden', { shift: 9 }); g.park('hers', 'garden', { shift: -9 }); g.actors.jojo.space = 'away'; g.actors.snooki.space = 'world';
      for (const id of ['anji', 'ryan']) if (g.actors[id].h.state.pose === 'sit') g.actors[id].h.pose('stand', { time: 0.01 });
      g.actors.ryan.follow = null; g.putAt('anji', 'garden', -0.7, 13, 0.6); g.putAt('ryan', 'garden', 0.9, 13.4, -0.9); g.putAt('snooki', 'garden', 2, 12.4, -0.8); g.putAt('husky', 'garden', -1.9, 12.6, 0.8); g.dogStay('snooki', 'sit'); g.dogStay('husky', 'sit');
      g.settle(g.me.x, g.me.z);
    }, { ms: 700 });
    const [px, pz] = g.spot('garden', 0.2, 14.6), pile = [0, 1].map((i) => g.prop('crate', { x: px, z: pz, y: g.space.floor(px, pz) + i * 0.36, yaw: 0.3 + i * 0.2, w: 0.8, d: 0.55, hh: 0.34 }));
    try {
      g.sound.song('warm');
      await g.facing('ryan', 'anji');
      await g.say([
        R('شنو نسوي بالصناديق؟', 'smile', { c: 'both' }),
        A('نزرع بيهن. نعناع، وثنين برتقال. وإذا أحد سأل…', 'smile'),
        R('…نگله إي، دا ننتقل. للربيع.', 'tease'),
        A('حنّا گال الحايط إلي السنة الجاية. إذا أريد.', 'soft', { wait: 0.6 }),
      ]);
      const w = await g.choose(['أريده. أزرگ وذهبي.', 'أفكر بيها على كيفي.']);
      g.w.picks.wall = w === 0;
      await g.say([w === 0 ? R('والفراغ اللي بالنص؟', 'smile') : R('الحايط ما يركض.', 'smile'), w === 0 ? A('يبقى. هذا أحلى شي بيه.', 'smile') : A('وأني هم بطّلت أركض.', 'soft')]);
      if (!g.w.memories.includes('oranges')) g.remember('oranges');
      await g.card({ title: 'مو كل كلمة تنحچي تصير حقيقة.', text: 'أكو ناس تعرف منو إنتِ، من غير ما تسأل السوگ.', ms: 5200 });
      await g.fade(true, 900);
    } finally { pile.forEach((p) => p.remove()); }
  },
};

/** What she says to him, and what he can say back. Also held in the open world, if she chose «not today». */
export async function faceJojo(g) {
  await g.facing('anji', 'jojo');
  await g.say([
    A('مساء الخير، عمو.', 'calm', { c: 'both' }),
    J('هلا أنجي. شلون البيت؟', 'smile'),
    A('البيت باقي. وإحنا بيه.', 'calm'),
    J('…وصلچ الحچي.', 'worried', { c: 'close' }),
    A('وصلتني صناديق.', 'calm', { wait: 0.4 }),
    J('أني بس گلت «يمكن».', 'tired', { away: true, c: 'close' }),
  ]);
  const i = await g.choose(['گلتلك بلساني: سنة كاملة.', 'وحايط الفوانيس، هم چان «يمكن»؟']);
  await g.say([
    i === 0 ? J('گلتيها. وأني سمعتها.', 'sad', { c: 'close', away: true }) : J('…حتى هاي لگيتيها.', 'sad', { c: 'close', away: true, wait: 0.6 }),
    J('الحچاية تبدي زغيرة. وتكبر بلساني. وباچر الناس تحچيها أحسن مني. ما عندي عذر.', 'tired', { c: 'close', away: true, wait: 0.5 }),
    A('وأني اللي أدفع حگها.', 'calm', { c: 'close' }),
    J('إي.', 'sad', { c: 'close', wait: 1 }),
    A('ما أريد اعتذار گدام الناس. أريد شغلتين.', 'firm'),
    A('اللي گلته، تصلّحه إنت، باسمك. وإذا سألوك عني وما تعرف… گول ما أعرف.', 'firm', { c: 'close' }),
    J('«ما أعرف». تدرين شگد ثگيلة؟', 'sad', { c: 'close', wait: 0.6 }),
    A('أدري. بس أخف من اللي شلته أني.', 'calm', { c: 'close' }),
    J('أصلّحه. باچر الصبح، قبل ما يفتح السوگ.', 'tired'),
  ]);
  const j = await g.choose(['هذا يكفيني.', 'الثقة تريد وگت، عمو.']);
  await g.say([j === 0 ? J('كثير منچ.', 'sad') : J('أعرف. هاي أعرفها.', 'sad'), A('تصبح على خير.', 'calm', { away: true })]);
  g.clue('mended', 'جوجو گال يصلّح اللي گاله، باسمه');
  if (!g.w.seen.includes('jojo-told')) g.w.seen.push('jojo-told');
  if (g.running === 'calm') await g.direct(async () => { await g.walkTo('anji', 'meeting', 3.4, 12.4, { timeout: 8 }); await g.sleep(0.4); if (g.actors.ryan.space === 'world') { await g.facing('ryan', 'anji'); await g.say([R('شلونچ؟', 'soft'), A('أخف.', 'soft', { wait: 0.7 })]); } });
}

const wide = (g, ease) => { const [x, z, yaw] = benchSpot('school', 0), y = g.space.floor(x, z), s = Math.sin(yaw), c = Math.cos(yaw); g.shot({ abs: true, from: [x + s * 4.4 + c * 1.6, y + 1.5, z + c * 4.4 - s * 1.6], to: [x + s * 3.7 + c * 1.3, y + 1.45, z + c * 3.7 - s * 1.3], look: [x, y + 0.95, z], time: 14, fov: 40 }, { ease }); };
/** From in front of the bench, on one of the two: k 1 her, −1 him. */
const close = (g, ease, k = 1) => { const yaw = benchSpot('school', 0)[2], p = g.headOf(k === 1 ? 'anji' : 'ryan'), s = Math.sin(yaw), c = Math.cos(yaw); g.shot({ abs: true, from: [p.x + s * 1.35 - c * 0.45 * k, p.y + 0.04, p.z + c * 1.35 + s * 0.45 * k], look: [p.x, p.y - 0.07, p.z], fov: 34 }, { ease }); };
