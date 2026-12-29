/**
 * The small tasks of the village. Data only: play/quests.js plays them. They stand beside the story and never in it: no
 * chapter waits for one, none changes what happened, and what a line says about the two of them was already so.
 *
 * type: side · explore · puzzle · timed · secret · prank · spar · bond · coop
 * steps, one after the other:
 *   go    { at, r }                       be there                 stay { at, r, s }   be there and keep still
 *   talk  { who | at, label, lines }      somebody, or something   find { spots, look, label, dog }   each of several things
 *   stat  { stat, n }                     done that often, from now on (play/grow.js counts)
 *   ask   { at, label, title, options, right, wrong }              one choice is right
 *   order { at, label, title, options, right, wrong }              the right one after the other
 *   run   { gates, s }                    through them on foot before the time is over
 *   real  { kind, title, words, say }     out of the game, to the real person (play/real.js); done when the player says so
 * `text` is the goal, `hint` what helps. A pair [for him, for her] where the words differ. `s` in a line: a name, 'me' or 'mate'.
 */
export const TYPES = { side: 'جانبية', explore: 'استكشاف', puzzle: 'لغز', timed: 'بوقت', secret: 'سرية', prank: 'مقالب', spar: 'حلبة', bond: 'بيناتكم', coop: 'لاثنين', real: 'برّه اللعبة' };

export const QUESTS = [
  { id: 'legs', type: 'explore', title: 'رجلين جديدة', text: ['الثلج نزل، والحديقة صارت ملعب. جرّب شنو تگدر رجليك تسوي.', 'الثلج نزل، والحديقة صارت ملعب. جرّبي شنو تگدر رجليچ تسوي.'], site: 'garden', xp: 30, steps: [
    { do: 'stat', stat: 'leaps', n: 3, text: ['اقفز ثلاث مرات', 'اقفزي ثلاث مرات'], hint: ['مسافة بالكيبورد، أو زر السهم لفوگ.', 'مسافة بالكيبورد، أو زر السهم لفوگ.'] },
    { do: 'stat', stat: 'vaults', n: 1, text: ['تخطّى حاجز وإنت تركض', 'تخطّي حاجز وإنتِ تركضين'], hint: ['اركض على دچة أو سياج واطي، واقفز يمه.', 'اركضي على دچة أو سياج واطي، واقفزي يمه.'] },
    { do: 'talk', at: 'trainer', r: 2.6, label: 'سلّم على ثلجان', text: 'ثلجان، رجل الثلج بالحديقة', hint: 'واگف بالحديقة الجوانية، وبإيده قفازات حمر.', lines: [{ s: 'me', m: 'surprise', t: 'هذا… لابس قفازات؟' }, { s: 'me', m: 'laugh', t: 'زين يا ثلجان. نشوف منو يوگع أول.' }] },
  ] },
  { id: 'gloves', type: 'side', title: 'كفوف العم جوجو', text: 'العم جوجو ضيّع كفوفه وهو يدور على الجريدة. كل فردة بمكان، والبرد ما ينتظر.', site: 'garden', xp: 45, steps: [
    { do: 'talk', who: 'jojo', label: 'شبيك عمو؟', text: 'احچي ويا العم جوجو', hint: 'يم بيت الحديقة، بالنهار بس.', lines: [{ s: 'jojo', m: 'think', t: 'ضيّعت كفوفي. ثلاثة.' }, { s: 'me', m: 'confused', t: 'ثلاثة كفوف؟' }, { s: 'jojo', m: 'smile', t: 'وحدة احتياط. إنتو الشباب ما تفتهمون بالتخطيط.' }] },
    { do: 'find', look: 'glove', label: 'فردة كفوف!', text: 'لگي الكفوف الثلاثة', hint: 'مشى من بيته للكنيسة، وگعد گدام المدرسة.', spots: [['garden', 9.4, 20.6], ['church', -6.2, 15.4], ['school', 5.2, 14.6]] },
    { do: 'talk', who: 'jojo', label: 'رجّع الكفوف', text: 'رجّع الكفوف للعم جوجو', hint: 'يم بيت الحديقة، بالنهار بس.', lines: [{ s: 'me', m: 'smile', t: 'عمو، هاي الثلاثة. وحدة منهن وردية.' }, { s: 'jojo', m: 'laugh', t: 'الوردية هي الأصلية!' }] },
  ] },
  { id: 'bread', type: 'timed', title: 'الصمون حار', text: 'العم حنّا يريد الصمون يوصل للكنيسة وهو بعده يطلع بخار. على الرجلين، مو بالسيارة.', site: 'market', xp: 50, steps: [
    { do: 'talk', who: 'hanna', label: 'محتاج مساعدة عمو؟', text: 'احچي ويا العم حنّا بالسوگ', hint: 'يم بسطته بسوگ القوش.', lines: [{ s: 'hanna', m: 'worried', t: 'الصمون يبرد، ورجلي ما تساعدني.' }, { s: 'hanna', m: 'smile', t: ['توصله للكنيسة وهو حار؟ والسيارة لا، تدوّخ الصمون.', 'توصليه للكنيسة وهو حار؟ والسيارة لا، تدوّخ الصمون.'] }] },
    { do: 'run', on: 'bread', s: 150, text: ['وصّل الصمون للكنيسة قبل ما يبرد', 'وصّلي الصمون للكنيسة قبل ما يبرد'], hint: ['ضغطتين على الركض وتمسك: أسرع. بس خلّي نفَس للآخر.', 'ضغطتين على الركض وتمسكين: أسرع. بس خلّي نفَس للآخر.'], gates: [['church', 0, 24]] },
    { do: 'talk', at: ['church', 0, 21], label: 'خلّي الصمون يم الباب', text: 'خلّي الصمون يم باب الكنيسة', lines: [{ s: 'me', m: 'smile', t: 'بعده حار. ووحدة ناقصة… الطريق طويل.' }] },
  ] },
  { id: 'tracks', type: 'explore', title: 'آثار ما إلها صاحب', text: 'أكو أثر رجل صغيرة بالثلج، تطلع من سياج الحديقة وتروح… وين؟', site: 'garden', xp: 60, find: true, steps: [
    { do: 'talk', at: ['garden', -17.5, 12], label: 'أثر بالثلج', text: 'الأثر يم سياج الحديقة', hint: 'جهة اليسار من البوابة، من جوّه.', lines: [{ s: 'me', m: 'think', t: 'أربع أصابع، وصغيرة. مو سنوكي، ومو الهاسكي.' }] },
    { do: 'find', look: 'track', order: true, dog: true, label: 'أثر ثاني', text: 'اتبع الأثر', hint: 'الكلب يشم گبلك. باوع وين يوگف.', spots: [['garden', -26, 22], ['garden', -34, 34], ['garden', -44, 40]] },
    { do: 'talk', at: ['garden', -50, 47], label: 'شنو بالجحر؟', text: 'الأثر يوگف هنا', lines: [{ s: 'me', m: 'surprise', t: 'ثعلب صغير… وبجحره كومة كرات. هاي كرات سنوكي!' }, { s: 'me', m: 'laugh', t: 'خليها عنده. بالعيد الكل ياخذ هدية.' }] },
  ] },
  { id: 'lamps', type: 'puzzle', title: 'فوانيس السوگ', text: 'ثلاث فوانيس بالسوگ ما تشتغل إلا بترتيبها. وصاحبها كتب الترتيب بلسانه الملتوي.', site: 'market', xp: 55, steps: [
    { do: 'order', at: ['market', -3.4, 11.4], look: 'lanterns', label: ['اقرا اللوحة وشغّلها', 'اقري اللوحة وشغّليها'], title: 'أول، بعدين، بالأخير', text: 'شغّل فوانيس السوگ بترتيبها', hint: ['الأخضر مو آخر، ومو أول. يعني؟', 'الأخضر مو آخر، ومو أول. يعني؟'], note: 'اللوحة: «الأحمر ما يحب يكون أول. الأزرق دايماً گبل الأخضر. والأخضر ما يبقى للأخير.»', options: ['الأحمر', 'الأزرق', 'الأخضر'], right: [1, 2, 0], wrong: 'انطفت كلها. اقرا اللوحة مرة ثانية.' },
    { do: 'talk', at: ['market', -3.4, 11.4], label: 'باوع عليها', text: 'الفوانيس اشتغلت', lines: [{ s: 'me', m: 'smile', t: 'السوگ كله صار لونه عيد.' }] },
  ] },
  { id: 'star', type: 'secret', title: 'شي ما يشوفه كل واحد', text: 'المطل بالليل، بلا سيارة وبلا حچي. اللي يصبر يشوف.', site: 'lookout', xp: 70, secret: true, steps: [
    { do: 'stay', at: ['lookout', 0, 7], r: 5, s: 14, night: true, text: ['اوگف بالمطل بالليل، ساكت', 'اوگفي بالمطل بالليل، ساكتة'], hint: 'بالليل بس. بلا حركة، وعيونك للسما.', stat: 'nights', show: 'star' },
  ] },
  { id: 'joker', type: 'prank', title: 'أستاذ المقالب', text: 'ثلاث مقالب. بس الشاطر اللي ما ينشاف.', site: 'garden', xp: 40, steps: [
    { do: 'stat', stat: 'pranks', n: 3, text: 'سوّي ثلاث مقالب', hint: 'Y بالكيبورد، أو زر المقالب. من ورا وبلا ركض: ما يحسّون.' },
  ] },
  { id: 'spar1', type: 'spar', title: 'أول جولة', text: ['ثلجان يگول إنت ما تگدر توگعه. هو گالها بعيونه.', 'ثلجان يگول إنتِ ما تگدرين توگعيه. هو گالها بعيونه.'], site: 'garden', xp: 40, steps: [
    { do: 'stat', stat: 'lessons', n: 1, over: 'spar-combo', text: ['خلّص أول درس ويا ثلجان', 'خلّصي أول درس ويا ثلجان'], hint: 'احچي ويا ثلجان بالحديقة، واختار «الدروس».' },
    { do: 'stat', stat: 'wins', n: 1, text: ['اربح مباراة', 'اربحي مباراة'], hint: ['اصبر لحد ما يخلص هو ضربته، وبعدين اضرب.', 'اصبري لحد ما يخلص هو ضربته، وبعدين اضربي.'] },
  ] },
  { id: 'spar2', type: 'spar', title: 'العنيد', text: 'ثلجان عنده وجه ثاني. وهذا ما يضحك.', site: 'garden', xp: 90, after: 'spar1', steps: [
    { do: 'stat', best: 'spar-hard', n: 1, text: ['اربح ثلجان «العنيد»', 'اربحي ثلجان «العنيد»'], hint: ['يصد هواي: المسكة تفتح الصد. ومن يرفع إيده، راوغ.', 'يصد هواي: المسكة تفتح الصد. ومن يرفع إيده، راوغي.'] },
  ] },
  { id: 'lap', type: 'timed', title: 'لفّة السياج', text: 'لفّة كاملة حول الحديقة، والحواجز ما تنحسب عذر.', site: 'garden', xp: 55, after: 'legs', steps: [
    { do: 'run', s: 62, text: 'لفّة حول الحديقة قبل الوقت', hint: ['النفَس أهم من السرعة: اركض عادي بالطويل، وبأقصى سرعة بالأخير.', 'النفَس أهم من السرعة: اركضي عادي بالطويل، وبأقصى سرعة بالأخير.'], gates: [['garden', 0, 27], ['garden', 27, 24], ['garden', 30, -2], ['garden', 27, -26], ['garden', -2, -30], ['garden', -28, -25], ['garden', -30, 2], ['garden', -26, 25], ['garden', 0, 27]] },
  ] },
  { id: 'nose', type: 'side', title: 'خشم ما يغلط', text: ['صاحبك أبو أربع رجلين يشم شي بساحة الكنيسة. امشِ وراه.', 'صاحبچ أبو أربع رجلين يشم شي بساحة الكنيسة. امشي وراه.'], site: 'church', xp: 50, steps: [
    { do: 'find', look: 'mound', dog: true, order: true, label: ['احفر ويا الكلب', 'احفري ويا الكلب'], text: ['امشِ ورا الكلب واحفروا', 'امشي ورا الكلب واحفروا'], hint: ['تقرّب من العلامة، وهو يركض گدامك للمكان الصحيح.', 'تقرّبي من العلامة، وهو يركض گدامچ للمكان الصحيح.'], spots: [['church', 12.6, 12.8], ['church', -13.2, 4.2], ['church', 6.4, -16.8]], found: ['صفّارة قديمة', 'زر معطف، نحاس', 'ورقة ملفوفة: «منو يلگاها، يضحك هذا اليوم»'] },
  ] },
  { id: 'note-r', type: 'bond', only: 'ryan', title: 'ورقة بجيب الجاكيت', text: 'أكو حچي ينگال أحسن بالورق. وأنجي دايماً تحط إيدها بجيبها اليمين.', site: 'garden', xp: 45, steps: [
    { do: 'ask', at: ['garden', -4.6, 9.6], label: 'اكتب الورقة', title: 'شنو تكتب؟', text: 'اكتب ورقة صغيرة لأنجي، يم الدچة', any: true, keep: 'note', options: ['«الجو بارد. إنتِ لا.»', '«خليتلچ آخر صمونة. صدگ.»', '«إذا ضعتِ بالثلج، اتبعي ضحكتي.»'] },
    { do: 'talk', who: 'anji', solo: true, label: 'خلّيها بجيبها', text: 'خلّي الورقة بجيب أنجي', hint: 'وهي يمك. وبلا ما تحس.', lines: [{ s: 'me', m: 'smile', t: 'لا شي. بس چان أكو ثلج على كتفچ.' }, { s: 'mate', m: 'think', t: 'ريان… شنو حطيت بجيبي؟' }, { s: 'me', m: 'laugh', t: 'ثلج.' }] },
  ] },
  { id: 'note-a', type: 'bond', only: 'anji', title: 'الصورة اللي ما يعرف بيها', text: 'ريان يصوّر الكل، ومحد يصوره. اليوم دورچ.', site: 'garden', xp: 45, steps: [
    { do: 'stat', stat: 'photos', n: 1, text: 'صوّري لقطة بالقرية', hint: 'P بالكيبورد، أو «كاميرا» من القائمة. أحسنها من ما يدري.' },
    { do: 'ask', at: ['garden', -4.6, 9.6], label: 'اكتبي على ظهر الصورة', title: 'شنو تكتبين؟', text: 'اكتبي شي على ظهرها، يم الدچة', any: true, keep: 'note', options: ['«هيچ شكلك وإنت تفكر بالأكل.»', '«هاي حتى تتذكر: چنت فرحان.»', '«المصوّرة: أني. الموديل: ما يدري.»'] },
    { do: 'talk', who: 'ryan', solo: true, label: 'انطيه الصورة', text: 'انطي الصورة لريان', hint: 'من يكون يمچ.', lines: [{ s: 'mate', m: 'surprise', t: 'هاي شوكت؟!' }, { s: 'me', m: 'laugh', t: 'من چنت تحچي ويا الكلب وتنتظره يجاوبك.' }, { s: 'mate', m: 'smile', t: 'جاوبني. بس إنتِ ما سمعتِ.' }] },
  ] },
  { id: 'hat', type: 'side', title: 'طاقية ثلجان الثانية', text: 'ثلجان عنده طاقية وحدة، والريح خبيثة. يگولون أكو وحدة قديمة بمخزن المدرسة.', site: 'school', xp: 40, after: 'legs', steps: [
    { do: 'find', look: 'hat', label: 'طاقية قديمة', text: 'دوّر الطاقية حول المدرسة', hint: 'مو گدام المدرسة. ورا.', spots: [['school', 8.8, -14.6]] },
    { do: 'talk', at: 'trainer', r: 2.6, label: ['لبّسه الطاقية', 'لبّسيه الطاقية'], text: ['رجّعها لثلجان', 'رجّعيها لثلجان'], hint: 'بالحديقة الجوانية.', lines: [{ s: 'me', m: 'laugh', t: 'طاقيتين على راس واحد. هسه صرت مدير.' }] },
  ] },
  { id: 'voice', type: 'real', title: 'صوت، مو نص', text: ['دگ على أنجي الحقيقية، واسألها سؤال ما سألته گبل. على كيفك، وبوگتك.', 'دگي على ريان الحقيقي، واسأليه سؤال ما سألتيه گبل. على كيفچ، وبوگتچ.'], site: 'garden', xp: 50, steps: [
    { do: 'real', kind: 'call', title: 'مكالمة حقيقية', text: ['دگ على أنجي', 'دگي على ريان'], hint: 'من الدفتر أو التلفون: «هسه». وإذا مو وگتها، خليها لبعدين.', words: ['سؤال مقترح: «شنو أول شي تتذكريه بهالشتا؟»', 'سؤال مقترح: «شنو أول شي تتذكره بهالشتا؟»'] },
  ] },
  { id: 'words', type: 'real', title: 'ثلاث كلمات', text: ['ثلاث كلمات بس، توصل لأنجي الحقيقية. إنت تختارها، وإنت ترسلها.', 'ثلاث كلمات بس، توصل لريان الحقيقي. إنتِ تختاريها، وإنتِ ترسليها.'], site: 'garden', xp: 40, steps: [
    { do: 'real', kind: 'text', title: 'ثلاث كلمات', text: ['ارسل ثلاث كلمات لأنجي', 'ارسلي ثلاث كلمات لريان'], hint: 'من الدفتر أو التلفون: «هسه».', words: 'النص مقترح، وينتغير كله.', say: ['باچر نشوف الثلج؟', 'باچر نشوف الثلج؟'] },
  ] },
  { id: 'team', type: 'coop', title: 'اثنين أحسن', text: 'نشاطين سوة، كل واحد من جهازه: مباراة، حرب مقالب، سباق، أو كنز.', site: 'garden', xp: 120, steps: [
    { do: 'stat', stat: 'together', n: 2, text: 'خلّصوا نشاطين سوة', hint: 'من تلفون الحديقة: «نلعب»، وبعدين «نتحدّى». الثاني لازم يوافق.' },
  ] },
];
