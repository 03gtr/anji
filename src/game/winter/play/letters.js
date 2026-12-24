/**
 * What people write to Anji, and what they answer. All of it was written by hand; nothing here is made up on the spot.
 *
 * A letter: { id, from?, when(c), t: [variants], r: [reply ids], big?: true when it belongs to something that just happened }.
 * `c`: { hour, day, date, done(id), last, weather, night, together, plan, needs, gap (game days since the last word),
 * calls, told (she has spoken to the neighbour), wall and year (what she chose), shift (she worked today), nye (the last evening of the year is ready to begin), away (she has not opened the winter for a while: said gently, without asking where she was) }.
 * Rules: no guilt, no counting of minutes, no knowing what she does outside the winter, no pressure to answer.
 */
const at = (a, b) => (c) => (a < b ? c.hour >= a && c.hour < b : c.hour >= a || c.hour < b);
const and = (...f) => (c) => f.every((x) => x(c));
const after = (id) => (c) => c.done(id), fresh = (id) => (c) => c.last === id;

export const LETTERS = [
  // things that just happened
  { id: 'after-here', big: true, when: fresh('here'), t: ['الفانوس بعده ضاوي. شفته من الشباچ قبل شوية.', 'ما أريد أگول شي عن الليلة. بس حبيت تعرفين إني بعدني صاحي.'], r: ['ok', 'tired', 'thanks'] },
  { id: 'after-feast', big: true, when: fresh('feast'), t: ['سنوكي نام جوّه الشجرة. ما عنده نية يطلع.', 'أحلى عيد من سنين. وحتى الأكل طلع يتاكل.'], r: ['ok', 'laugh', 'meet'] },
  { id: 'after-newyear', big: true, when: fresh('newyear'), t: ['أول رسالة بالسنة الجديدة. خليها إلچ.', 'أذني بعدها تصفر من الألعاب النارية. تستاهل.'], r: ['ok', 'laugh', 'meet'] },
  { id: 'after-boxes', big: true, when: fresh('boxes'), t: ['سلام يگول جابلنا صناديق برتقال؟ شنو الموضوع؟'], r: ['rumour', 'later', 'help'] },
  { id: 'after-chain', big: true, when: fresh('chain'), t: ['إذا تريدين أحد يسمع، تلفوني يمي.'], r: ['help', 'later', 'ok'] },
  { id: 'after-calm', big: true, when: and(fresh('calm'), (c) => c.told), t: ['اللي سويتيه اليوم يريد قوة. وسويتيه بهدوء، وهاي أقوى.'], r: ['thanks', 'tired', 'meet'] },
  // she may have left that talk for another day, and that is as good
  { id: 'after-calm-later', big: true, when: and(fresh('calm'), (c) => !c.told), t: ['اليوم چان ثگيل. وما لازم يخلص اليوم.'], r: ['thanks', 'tired', 'meet'] },
  { id: 'after-calm-mint', when: and(at(8, 21), after('calm')), t: ['النعناع انزرع. الصناديق صارت أحلى من شغلها الأصلي.'], r: ['laugh', 'ok', 'meet'] },
  { id: 'after-calm-2', when: and(after('calm'), (c) => c.told && c.last !== 'calm'), t: ['سركيس سألني إذا يگدر يدگ بابچ العصر. گلتله اسألها هي.', 'مريت على لوحة السوگ. مكتوب بيها: «البيت باقي». بخط جوجو.'], r: ['laugh', 'ok', 'more'] },

  // the last evening of the year, and the first morning
  { id: 'nye', big: true, when: and(at(9, 23), (c) => c.nye), t: ['الترمز جاهز، والبطانية بالسيارة. المطل ينتظر آخر ليلة بالسنة.'], r: ['nye', 'later', 'laugh'] },
  { id: 'newyear-day', big: true, when: (c) => c.date.newyear && c.done('newyear'), t: ['أول يوم بالسنة. بعده ما مكتوب عليه شي.'], r: ['ok', 'meet', 'laugh'] },
  { id: 'promise', when: and(after('newyear'), (c) => c.year === 0 && c.last !== 'newyear'), t: ['وعدتچ بشي واحد: ما أسكت. فهاي رسالة بلا سبب.'], r: ['thanks', 'laugh', 'ok'] },

  // mornings
  { id: 'm1', when: at(6, 10), t: ['صباح الخير. الشباچ عندي كله ثلج من برّه.', 'صباح النور قبل لا تگولينها.'], r: ['ok', 'tired', 'meet'] },
  { id: 'm2', when: at(6, 10), t: ['لا تنسين تاكلين شي. أعرفچ تنشغلين وتنسين.', 'خبز سركيس طلع هسه. أگولها وأسكت.'], r: ['ate', 'later', 'thanks'] },
  { id: 'm3', when: and(at(6, 10), (c) => c.date.off), t: ['اليوم عطلة. ما عندي خطة، وهاي أحلى خطة.', 'عطلة. زفيرو يسأل عنچ.'], r: ['meet', 'tired', 'laugh'] },
  { id: 'm4', when: and(at(6, 10), (c) => c.weather === 'heavy'), t: ['الطريق اليوم مو زين. إذا تطلعين، على كيفچ.', 'عاصفة. أحسن يوم للصوبة والچاي.'], r: ['ok', 'thanks', 'more'] },
  { id: 'm5', when: and(at(6, 9.5), (c) => !c.date.off && !c.date.feast && !c.date.newyear), t: ['رايح للشغل. إذا احتجتي شي دزيلي، أرد من أفضى.', 'يوم شغل طويل. بس العصر إلي.'], r: ['ok', 'meet', 'luck'] },
  { id: 'm6', when: and(at(6, 9), (c) => c.plan === 'run'), t: ['ركضت لحد العمود الخامس. السادس باچر.', 'سنوكي ركض وياي نص الطريق، وبعدين گرر يگعد.'], r: ['laugh', 'luck', 'ok'] },
  { id: 'm7', when: and(at(6, 11), (c) => c.date.feast), t: ['صباح العيد. أول واحد يصحى يسوي الگهوة. صحيت.', 'عيد سعيد، أنجي.'], r: ['ok', 'meet', 'laugh'] },

  // the middle of the day
  { id: 'd1', when: at(11, 16), t: ['شلونچ اليوم؟ شنو أخبارچ؟', 'مجرد سلام بنص النهار.'], r: ['ok', 'tired', 'help'] },
  { id: 'd2', when: at(11, 16), t: ['مرّيت بمكان ذكرني بيچ. أحچيلچ عنه من نلتقي.', 'لگيت شي صغير بالسوگ يشبهچ. أحچيلچ عنه من نلتقي.'], r: ['more', 'meet', 'laugh'] },
  { id: 'd3', when: and(at(12, 15), (c) => c.needs.food < 0.42), t: ['العم حنّا يسأل إذا متغدية. وأني هم أسأل.', 'وگت الغدا. هاي مو نصيحة، هاي حقيقة.'], r: ['ate', 'meet', 'later'] },
  { id: 'd4', when: and(at(11, 16), (c) => c.weather === 'clear' || c.weather === 'after'), t: ['اليوم الجو حلو. شرايچ نطلع بالسيارة؟', 'الشمس طلعت على الثلج. الجبل كله يلمع.'], r: ['meet', 'later', 'ok'] },
  { id: 'd5', when: and(at(9, 13.4), (c) => c.plan === 'work'), t: ['بريك خمس دقايق. واحد منهن إلچ.', 'الشغل اليوم مثل طابور الفرن: ما يخلص.'], r: ['luck', 'laugh', 'ok'] },
  { id: 'd6', when: and(at(11, 17), after('market')), t: ['العم حنّا غلبني بالطاولي. ثلاث مرات. لا تگولين لأحد.', 'حنّا يسلّم. ويگول الگهوة عليه المرة الجاية.'], r: ['laugh', 'ok', 'meet'] },

  // after work and evenings
  { id: 'e1', when: and(at(15.5, 19), (c) => c.shift), t: ['شلون چان يومچ بالشغل؟', 'خلص الدوام؟ شلون چان؟'], r: ['ok', 'tired', 'more2'] },
  { id: 'e1b', when: and(at(15.5, 19), (c) => !c.shift), t: ['شلون چان يومچ؟', 'العصر حلو. شلونچ بيه؟'], r: ['ok', 'tired', 'meet'] },
  { id: 'e2', when: at(16, 20), t: ['إذا عندچ وگت، خلينا نطلع نتمشى.', 'أريد أمشي بلا وجهة. تجين؟'], r: ['meet', 'later', 'tired'] },
  { id: 'e3', when: and(at(16, 19), (c) => c.plan === 'drive'), t: ['أني بالمطل. القرية تبين كلها بگد كف الإيد.', 'الطريق فاضي وزفيرو مستانس. ناقص واحد.'], r: ['meet', 'ok', 'laugh'] },
  { id: 'e4', when: at(19, 23), t: ['الليلة هادية. حتى سنوكي ساكت.', 'أسمع الثلج من هنا. إنتِ هم؟'], r: ['ok', 'tired', 'more'] },
  { id: 'e5', when: and(at(19, 23), (c) => c.plan === 'evening' || c.plan === 'friends'), t: ['الربع يگولون أضحك وحدي بالتلفون. گلتلهم سلّموا عليها.', 'سويت چاي لاثنين بالغلط. أو مو بالغلط.'], r: ['laugh', 'meet', 'ok'] },
  { id: 'e6', when: and(at(20, 24), (c) => c.needs.sleep < 0.42), t: ['إذا نعستي نامي. الأخبار تنتظر لباچر.', 'الوگت صار متأخر، والفراش ما يزعل من أحد.'], r: ['night', 'ok', 'more'] },
  { id: 'e7', when: at(21, 23.2), t: ['تصبحين على خير، من هسه. حتى لو سهرتي.', 'قبل لا أنام: چان يوم زين. أريدچ تعرفين.'], r: ['night', 'thanks', 'ok'] },
  { id: 'e8', when: and(at(17, 23), (c) => c.weather === 'heavy'), t: ['الكهرباء راحت دگيگة ورجعت. ضوّيت فانوس احتياط.', 'العاصفة تدگ الشباچ. گلتلها ماكو مكان، البيت مليان سنوكي.'], r: ['laugh', 'ok', 'thanks'] },

  // the dogs
  { id: 'p1', when: at(9, 21), t: ['سنوكي گاعد يم الباب من الصبح. أعتقد ينتظر صديقته.', 'سنوكي سرق جورب. ما راح أگول منو صاحبه.'], r: ['laugh', 'meet', 'dogs'] },
  { id: 'p2', when: at(15, 19), t: ['نسوي سباق للكلاب؟ أعرف منو يخسر، وما يهمه.', 'سنوكي تعلم «انتظر». سواها ثلاث ثواني.'], r: ['meet', 'laugh', 'dogs'] },
  { id: 'p3', when: at(9, 20), t: ['سنوكي لگى كرة ثلج وضمها جوّه البيت. هسه عدنا بحيرة.', 'سنوكي نبح على رجل الثلج، وبعدين اعتذرله.'], r: ['laugh', 'dogs', 'meet'] },

  // when a while has passed
  { id: 'g1', when: (c) => c.gap >= 1.2, t: ['أنجي، وين مختفية؟ طمنيني عنچ. من تحبين.', 'صار يوم ما حچينا. ماكو شي مستعجل، بس سلام.'], r: ['ok', 'busy', 'help'] },
  { id: 'g2', big: true, when: (c) => c.away, t: ['هلا بيچ. الحديقة على حالها، وسنوكي أسمن شوية.', 'زمان! كلشي بمكانه. حتى الثلج.'], r: ['ok', 'more', 'meet'] },

  // always true
  { id: 'a1', when: () => true, t: ['إذا احتجتي أي شي دزيلي. أني موجود.', 'ماكو سبب لهالرسالة. وهذا سببها.'], r: ['thanks', 'ok', 'help'] },
  { id: 'a2', when: at(10, 22), t: ['سؤال مهم: برتقال لو رمان؟', 'لازم أحد يحسم: الشاي قبل الگهوة لو بعدها؟'], r: ['fun', 'laugh', 'later'] },
  { id: 'a3', when: at(10, 22), t: ['گريت جملة حلوة وضيّعتها. إذا لگيتها أدزها.', 'اليوم تعلمت شي: لا تفتح صندوق زفيرو بالمطر.'], r: ['laugh', 'more', 'ok'] },

  // other people, now and then
  { id: 's1', from: 'salam', when: and(at(9, 18), after('calm')), t: ['أنجي، عندي بعد أربع صناديق. للنعناع أقصد!', 'صلّحت البيت الثالث. الباب انفتح أخيراً.'], r: ['laugh', 'thanks'] },
  { id: 's2', from: 'salam', when: and(at(9, 18), after('storm'), (c) => !c.done('boxes')), t: ['الطريق مال المطل مفتوح. نظّفته بيدي. تقريباً.'], r: ['thanks', 'ok'] },
  { id: 'h1', from: 'hanna', when: and(at(9, 17), after('market')), t: ['أنجي، سركيس علّمني أكتب رسايل. هاي أول وحدة.', 'وصل الجوز الجديد. حاجزلچ كيس.'], r: ['laugh', 'thanks'] },
  { id: 'h2', from: 'hanna', when: and(at(9, 17), after('calm'), (c) => c.day >= 14 && c.wall), t: ['حايط الفوانيس يسلّم عليچ. فارغ، وينتظر أزرگ وذهبي.'], r: ['thanks', 'more', 'later'] },
  { id: 'k1', from: 'sarkis', when: and(at(7, 13), after('calm')), t: ['دگيت الباب ومحد رد. خليت الخبز يم الباب. هالمرة دگيت صدگ!', 'باچر أسوي كعك. أدگ لو أدز رسالة؟'], r: ['laugh', 'thanks'] },
];

/** The words on the button, what happens (`go`), and what comes back: by who writes, then by how things stand. */
export const REPLIES = {
  ok: { t: 'أني زينة.', a: { asleep: [''], busy: ['هذا اللي أريد أسمعه. أرجعلچ بعد الشغل.', 'زين. كمّلت يومي.'], any: ['الحمد لله. هذا يكفي لليوم كله.', 'زين. خليچ هيچي.', 'فرحت. وإذا تغير، هم گولي.'] } },
  help: { t: 'محتاجة مساعدتك.', go: 'call', a: { any: ['دگي عليّ هسه. أو أني أدگ.', 'أني وياچ. دگيلي.'] } },
  meet: { t: 'خلينا نلتقي.', go: 'meet', a: { busy: ['ما أگدر هسه، الشغل ماسكني. العصر أكيد. اختاري المكان.'], asleep: [''], any: ['وين؟ گولي المكان وأوصل قبلچ.', 'يلا. إنتِ اختاري وين.'] } },
  tired: { t: 'تعبانة.', a: { busy: ['لعد ارتاحي. العالم يمشي نص ساعة بدونچ.'], any: ['لا تسوين شي هسه. حتى الرد مو لازم.', 'ارتاحي. الباقي يتأجل، وإذا ما يتأجل أسويه أني.', 'تعب يوم لو تعب أيام؟ مو لازم تجاوبين. بس ارتاحي.'] } },
  more: { t: 'احچيلي بعد.', a: { any: ['ما عندي نهاية للقصة. بس أحب أحچيها إلچ.', 'الباقي أحچيه وجه لوجه. أحلى.', 'بعد؟ زين: سنوكي متورط بالموضوع.'] } },
  more2: { t: 'يوم طويل، بس خلص.', a: { any: ['أحسن شي بيه إنه خلص. تعشيتي؟', 'خلص. هسه الوگت إلچ.'] } },
  rumour: { t: 'إشاعة. أحچيلك بعدين.', a: { any: ['من تحبين. أني وياچ، والبيت بمكانه.', 'زين. ما أسأل السوگ، أنتظرچ إنتِ.'] } },
  nye: { t: 'يلا. نصعد هسه.', go: 'story', a: { any: ['دا أشغّل السيارة.'] } },
  found: { t: 'شوف شنو لگينا بالثلج!', a: { any: ['لا تگولين! خليه بمكان أشوفه.', 'هاي صارت مجموعة. نحتاج رف.', 'أحسن من كل اللي لگيته أني اليوم: مفتاحي، وچان بجيبي.'] } },
  later: { t: 'أدگ عليك بعدين.', a: { any: ['براحتچ. ما أروح مكان.', 'من تحبين.', 'زين. ولو نسيتي هم عادي.'] } },
  thanks: { t: 'شكراً إنك هنا.', a: { any: ['وين أكون غير هنا.', 'هاي أسهل شغلة عندي.', 'العفو. شكراً إنچ تگوليها.'] } },
  laugh: { t: 'ههههه', a: { any: ['سمعتها من هنا.', 'هذا هدفي. شكراً.', 'اضحكي، بس لا تگولين لأحد.'] } },
  ate: { t: 'أكلت، لا تخاف.', a: { any: ['ما خفت. تأكدت.', 'صدگ؟ زين صدگ.', 'عاشت إيدچ على نفسچ.'] } },
  luck: { t: 'الله يعينك.', a: { any: ['صار أسهل هسه.', 'بهالدعوة يخلص قبل وگته.'] } },
  night: { t: 'تصبح على خير.', a: { any: ['وإنتِ من أهل الخير.', 'أحلام هادية.', 'نامي زين. باچر هنا.'] } },
  busy: { t: 'چنت مشغولة.', a: { any: ['أدري الدنيا تاخذ. المهم إنچ زينة.', 'ماكو عذر لازم. هلا بيچ.'] } },
  dogs: { t: `بوسلي سنوكي.`, a: { any: ['وصلت. هز ذيله مرة وحدة، يعني هواي.', 'صار. هو يگول وحدة ثانية.'] } },
  fun: { t: 'الثاني. طبعاً.', a: { any: ['كنت أعرف. ربحت الرهان ويا سنوكي.', 'جواب خطير. نناقشه وجه لوجه.'] } },
};
const OTHERS = { salam: ['حاضر أنجي!', 'على راسي.'], hanna: ['👍 هاي شلون انكتبت وحدها؟', 'سلمي على ريان.'], sarkis: ['على عيني.', 'الله يخليچ.'] };

const pick = (l, seed) => l[Math.abs(Math.floor(seed)) % l.length];
/**
 * The next thing somebody would write now, or null. What just happened comes first; nothing comes back until everything else
 * that fits has been said. `sent`: ids in the order they went out. `seed` chooses between ways of saying it.
 */
export function nextLetter(c, sent = [], seed = 0) {
  // he does not write while he stands beside her, or while he sleeps
  const fits = LETTERS.filter((l) => (l.from || (!c.together && c.reach !== 'asleep')) && l.when(c));
  const news = fits.find((l) => l.big && !sent.includes(l.id));
  const l = news ?? (() => {
    const old = (x) => sent.lastIndexOf(x.id), rest = fits.filter((x) => !x.big), low = Math.min(...rest.map(old));
    const pool = rest.filter((x) => old(x) === low);
    // never the same letter twice within the last dozen
    return low >= 0 && sent.length - low < 12 ? null : pick(pool, seed);
  })();
  if (!l) return null;
  const times = sent.filter((x) => x === l.id).length;
  return { id: l.id, from: l.from ?? 'ryan', t: l.t[times % l.t.length], r: l.r };
}
/** What is written back. An empty string means nobody is awake to write. */
export function answer(from, reply, c, seed = 0) {
  if (from !== 'ryan') return pick(OTHERS[from] ?? ['هلا.'], seed);
  const a = REPLIES[reply].a, l = a[c.reach] ?? (c.reach === 'asleep' ? [''] : a.any);
  return pick(l, seed);
}
/** Said the first minute she is reachable after ringing or writing to somebody asleep. */
export const WOKE = ['صباح الخير. شفت رسالتچ أول ما فتحت عيني.', 'چنت نايم! كلشي زين؟', 'صحيت على اسمچ بالشاشة. أحلى منبّه.'];
