/**
 * «لمّة»: the village's own little app of posts. Fiction from end to end: everybody in it is written, nothing in it leaves the
 * device, and it is no other company's app under another name. What it shows follows what happened in the game.
 */

/** by: who posts; when: is it true yet? (w: the save, o: the player's own progress, c: { night, weather, day }) */
export const POSTS = [
  { id: 'bread', by: 'فرن العم حنّا', t: 'صمون اليوم طلع. اللي يوصل بعد السبعة ياكل ريحته بس.', when: () => true, n: 41 },
  { id: 'snow', by: 'نشرة الحارة', t: 'ثلج الليلة على الجبل. اللي عنده سيارة يغطيها، واللي عنده كلب يلحگه.', when: (w, o, c) => ['snow', 'heavy'].includes(c.weather), n: 63 },
  { id: 'snow-man', by: 'ثلجان', t: 'تمرين الصبح: واگف. تمرين الظهر: واگف. تمرين المسا: ذايب شوية.', when: () => true, n: 118 },
  { id: 'lost', by: 'العم جوجو', t: 'ضاعت كفوفي. اللي يلگاها لا يلبسها.', when: (w, o) => !o.done('gloves'), n: 12 },
  { id: 'found', by: 'العم جوجو', t: 'رجعن كفوفي. الثالثة أحلاهن. شكراً للي يعرف نفسه.', when: (w, o) => o.done('gloves'), n: 77 },
  { id: 'hot', by: 'فرن العم حنّا', t: 'اليوم الصمون وصل للكنيسة ركض. وناقص وحدة. ما أسأل.', when: (w, o) => o.done('bread'), n: 84 },
  { id: 'fox', by: 'نشرة الحارة', t: 'أكو ثعلب بالقرية يسرق كرات بس. الشرطة ما تتدخل.', when: (w, o) => o.done('tracks'), n: 203 },
  { id: 'lamps', by: 'سوگ القوش', t: 'منو شغّل الفوانيس بترتيبها؟ من سنين محد عرفها.', when: (w, o) => o.done('lamps'), n: 156 },
  { id: 'down', by: 'ثلجان', t: 'اليوم وگعت. مو ضعف. تواضع.', when: (w, o) => (o.stats.wins ?? 0) > 0, n: 231 },
  { id: 'prank', by: 'نشرة الحارة', t: 'تنبيه: أكو علب هدايا بالدرب. لا تفتحوها. لا تدوسوها. لا تثقون بأحد.', when: (w, o) => (o.stats.pranks ?? 0) >= 3, n: 99 },
  { id: 'star', by: 'مرصد المطل', t: 'شهاب البارحة. شافه واحد بس. اللي شافه يعرف.', when: (w, o) => o.done('star'), n: 311 },
  { id: 'feast', by: 'الكنيسة', t: 'الجرس يندگ الساعة ستة. اللي نايم يصير صاحي.', when: (w) => w.done.includes('here'), n: 140 },
];
const COMMENTS = ['حلوة هاي!', 'وين هذا المكان؟', 'خلوني أجيكم.', 'الثلج يليگلكم.', 'هاي مو صورة، هاي ذكرى.'];
export const feedOf = (w, o, c) => POSTS.filter((p) => p.when(w, o, c));
/** Kept: which are liked, and which picture of the album is up (its place in time, never the picture itself). */
export const cleanFeed = (raw) => { const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; return { like: [...new Set((Array.isArray(o.like) ? o.like : []).filter((x) => POSTS.some((p) => p.id === x)))], mine: (Array.isArray(o.mine) ? o.mine : []).filter((x) => x && typeof x.k === 'string' && x.k.length < 40 && typeof x.t === 'string').slice(-6).map((x) => ({ k: x.k, t: x.t.slice(0, 60), n: Number.isInteger(x.n) ? Math.min(999, Math.max(0, x.n)) : 0 })) }; };
/** A short name for a picture, the same every time, so that the post finds it in the album again. */
export const keyOf = (s) => { let x = 7; const t = s.src; for (let i = 0; i < t.length; i += Math.max(1, Math.floor(t.length / 400))) x = (x * 31 + t.charCodeAt(i)) % 2147483647; return `s${x}`; };
export const commentOf = (k, i = 0) => COMMENTS[(Number(k.slice(1)) + i) % COMMENTS.length];
