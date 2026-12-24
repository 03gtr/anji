/** Small conversations that belong to places. Each waits for its place, and happens once for the memory, then whenever they like. */
const day = (g) => g.sky.night < 0.3, dark = (g) => g.sky.night > 0.6, white = (g) => g.sky.state.w.cover > 0.4, after = (id) => (g) => g.w.done.includes(id);
const R = (t, m = 'calm', o = {}) => ({ s: 'ryan', t, m, ...o }), A = (t, m = 'calm', o = {}) => ({ s: 'anji', t, m, ...o });
/** seats: [site, bench x, bench z, bench yaw] in the site's frame. */
export const SEATS = {
  path: ['garden', -5.4, 9.5, Math.PI / 2, 'دچة الممر'], pergola: ['garden', -12.3, -8.2, 0, 'دچة العريشة'], church: ['church', -9, 8, 0, 'دچة الكنيسة'],
  squareL: ['meeting', -6.5, 1.5, 0.5, 'دچة الساحة'], school: ['school', 11, 4, 0, 'دچة المدرسة'], work: ['work', -7, 4, 0, 'دچة الشغل'], telskof: ['telskofChurch', -9, 8, 0, 'دچة كنيسة تلسقف'], club: ['club', -7, 4, 0, 'دچة النادي'],
};
export const TALKS = [
  { id: 'path-1', seat: 'path', title: 'دچة الممر', lines: [A('هالدچة تعرف عنا هواي.'), R('الحمد لله ما تحچي.', 'smile'), A('تصرّ. نفس الشي.', 'tease')] },
  { id: 'path-2', seat: 'path', when: after('here'), title: 'مثل ذيچ الليلة', lines: [A('گعدت هنا وحدي هواي، بهذاك الشتا.', 'soft'), R('وأني چنت أشوف هالضو من فوگ.', 'soft'), A('لو تدري شگد چان يفرق، لو عرفت.', 'calm', { wait: 0.6 }), R('هسه عرفتي.', 'soft')] },
  { id: 'pergola-1', seat: 'pergola', when: dark, title: 'تحت العريشة', lines: [R('شنو تسمعين؟'), A('ولا شي. الثلج ياكل الصوت.', 'smile'), R('…', 'smile', { wait: 1 }), A('هسه إنت تسمعه هم.', 'smile')] },
  { id: 'church-1', seat: 'church', title: 'جرس القرية', lines: [A('من چنت أسمع الجرس أعرف الساعة. هسه أعرف الجو.', 'calm'), R('شلون؟'), A('لمن يصير بعيد، يعني راح تثلج.', 'smile')] },
  { id: 'square-1', seat: 'squareL', when: after('jojo'), title: 'نفس الساحة', lines: [R('كل ما أوصل هنا أمشي أبطأ.', 'soft'), A('وأني هم.', 'smile'), R('تتذكرين؟', 'smile'), A('أتذكر. خليها إلنا.', 'soft')] },
  { id: 'school-1', seat: 'school', when: day, title: 'باب المدرسة', lines: [A('كل مدرسة بالشتا ريحتها نفطية وطباشير.', 'smile'), R('وبرتقال على الصوبة.', 'smile'), A('إي! قشره. ريحة العالم كله.', 'laugh')] },
  { id: 'work-1', seat: 'work', title: 'قبل الدوام', lines: [R('شلون يومچ؟'), A('هسه يبدي. اسألني بنهايته.', 'smile'), R('راح أسأل.', 'soft'), A('أعرف. هاي الحلوة بيها.', 'soft')] },
  { id: 'telskof-1', seat: 'telskof', title: 'تلسقف', lines: [A('الطريق لهنا طويل، بس أحبه.'), R('شنو تسوين بيه؟'), A('أفكر. السيارة أحسن مكان للتفكير، ما يقاطعك أحد.', 'think'), R('وهسه؟', 'smile'), A('هسه أحد يقاطعني، وما أمانع.', 'tease')] },
  { id: 'club-1', seat: 'club', title: 'ساحة النادي', lines: [R('أول ما رجعت أركض، ركضت من هنا.', 'calm'), A('لوين؟'), R('لهناك. للعمود الثاني.', 'smile'), A('هذا مو ركض، هذا مشوار عمود.', 'laugh'), R('چان أبعد عمود بالدنيا.', 'soft', { wait: 0.5 })] },
  { id: 'path-3', seat: 'path', when: after('calm'), title: 'اللي يدگون الباب', lines: [A('سركيس دگ الباب اليوم. ثلاث مرات، حتى يتأكد.', 'laugh'), R('وفتحتي؟', 'smile'), A('من أول دگة. خليته يكمل، چان مستانس.', 'smile')] },
  { id: 'school-2', seat: 'school', when: after('calm'), title: 'بعد ذيچ العصرية', lines: [A('كل ما أگعد هنا أتذكر إنك جيت.', 'soft'), R('وأني أتذكر إنچ دگيتي.', 'soft'), A('أصعب شي بيها چان الرقم الأول.', 'calm', { wait: 0.5 }), R('أدري. لهذا رديت من أول رنّة.', 'smile')] },
  { id: 'pergola-2', seat: 'pergola', when: after('calm'), title: 'كلام الناس', lines: [A('لو رجعوا حچوا؟', 'think'), R('إحنا وين نكون وكتها؟', 'calm'), A('هنا. نشرب چاي.', 'smile'), R('لعد خلي يحچون، والچاي لا يبرد.', 'tease')] },
  { id: 'church-2', seat: 'church', when: after('chain'), title: 'شلون تعرفين', lines: [A('شلون أعرف الكلمة الصحيحة من غيرها؟', 'think'), R('شنو سويتي ذاك اليوم بالسوگ؟', 'calm', { wait: 0.5 }), A('سألت. واحد واحد.', 'calm'), R('لعد تعرفين.', 'soft')] },
];
/** Said while driving together in the open world. */
export const ROAD = [
  [A('أبطأ شوية، أريد أشوف الأضوية.', 'smile'), R('حاضر. حتى زفيرو يحب يباوع.', 'smile'), A('شفت؟ يتعلم.', 'tease')],
  [A('غيّر الأغنية.', 'calm'), R('هاي مو أغنية، هذا الماطور.', 'smile')],
  [R('تعبانة؟', 'calm'), A('لا. بس ساكتة. أكو فرق.', 'soft')],
  [A('كل شتا أگول هالسنة ما أبرد. وكل شتا أكذب.', 'laugh')],
  [R('لو نكمل عالطريق، وين نوصل؟', 'think'), A('للبيت، لو درنا.', 'smile')],
];
export const talkFor = (g, seat) => { const l = TALKS.filter((t) => t.seat === seat && (!t.when || t.when(g))); return l.find((t) => !g.w.seen.includes(t.id)) ?? l[Math.floor(g.time) % (l.length || 1)]; };
void white;
