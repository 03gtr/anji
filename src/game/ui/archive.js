/**
 * «الحچايات السابقة»: the way to everything that came before the winter. It is a door and nothing more: the stories, their order,
 * their saves, endings and replays stay where they were, in the map, the journal and the scenes.
 */
import { esc, ICONS } from './dom.js';
import { num } from './format.js';
import { confirmBox } from './menus.js';
import { ACTS, currentObjective } from '../data/chapters.js';
import { REGIONS, WORLDS, regionOf } from '../data/worlds.js';
import { check } from '../core/conditions.js';
import { journalEntries } from '../progression/journal-index.js';

const NAMES = { garden: 'سنوكي والصانع المفقود', deep: 'الحديقة العميقة', s2: 'ملف الدائرة المغلقة', s3: 'أصداء الـV8' };

/** One entry for each page of the old map, in the order they were told. */
export function shelves(game) {
  const entries = journalEntries(game), home = new Map(WORLDS.map((w) => [w.id, regionOf(w)]));
  return REGIONS.map((r) => {
    const places = WORLDS.filter((w) => regionOf(w) === r.id);
    const open = r.id === 'garden' ? game.flag('map-open') : places.some((w) => check(w.unlock, game));
    const parts = r.id === 'garden'
      ? ACTS.map((a) => a.objectives.every((o) => check(o.done, game)))
      : entries.filter((e) => e.category === 'main' && e.worlds.some((w) => home.get(w) === r.id)).map((e) => e.status === 'complete');
    return { id: r.id, name: NAMES[r.id], open, done: parts.filter(Boolean).length, all: parts.length, locked: places.find((w) => w.locked)?.locked ?? '' };
  });
}

export function openArchive(app) {
  const { game } = app;
  const started = game.flag('intro-done');
  return app.overlays.open(
    (el, { close, scope }) => {
      const row = (s) => `<li class="shelf ${s.open ? '' : 'is-locked'}"><div><h3>${esc(s.name)}</h3><p>${
        s.open ? (s.done >= s.all ? '✓ مكتملة. تگدرين ترجعيلها بأي وقت.' : `${num(s.done)} من ${num(s.all)} فصول`) : s.id === 'garden' ? (started ? 'بديتيها.' : 'من هنا بدت كل الحچايات.') : esc(s.locked)
      }</p></div>${s.open ? `<button type="button" class="btn btn-ghost btn-small" data-region="${s.id}">${s.done >= s.all ? 'ارجعيلها' : 'افتحيها'}</button>` : ''}</li>`;
      el.innerHTML = `<section class="panel archive">
        <header class="panel-head"><h2 tabindex="-1">الحچايات السابقة</h2>
          <button type="button" class="icon-btn" data-close aria-label="إغلاق">${ICONS.close}</button></header>
        <div tabindex="0" class="panel-scroll">
          ${started ? `<div class="stack"><button type="button" class="btn btn-primary" data-act="continue" data-autofocus>كمّلي من وين ما وگفتي</button><p class="title-objective">${esc(currentObjective(game).text)}</p></div>` : '<p class="muted">حچايات الحديقة قبل الشتا، كاملة وبترتيبها. حفظها وحده، وما يأثر على الشتا.</p>'}
          <ol class="shelves">${shelves(game).map(row).join('')}</ol>
          <div class="stack">
            ${game.flag('map-open') ? '<button type="button" class="btn btn-ghost" data-act="map">الخريطة</button>' : ''}
            ${started ? '<button type="button" class="btn btn-ghost" data-act="journal">الدفتر: المهمات والذكريات والنهايات</button>' : ''}
            <button type="button" class="btn ${started ? 'btn-ghost' : 'btn-primary'}" data-act="new" ${started ? '' : 'data-autofocus'}>${started ? 'من الأول' : 'ابدي من أول حچاية'}</button>
          </div>
        </div></section>`;
      scope.on(el.querySelector('[data-close]'), 'click', () => close());
      scope.on(el, 'click', async (e) => {
        const b = e.target.closest('[data-act], [data-region]');
        if (!b) return;
        app.audio.play('tap');
        if (b.dataset.region) return void app.ui.openMap({ region: b.dataset.region });
        const act = b.dataset.act;
        if (act === 'map') app.ui.openMap();
        else if (act === 'journal') app.ui.openJournal();
        else if (act === 'continue') {
          const loc = game.resumeLocation(); // a season's place when she was last there
          close();
          app.go(loc.scene || 'garden', { spawnX: loc.x ?? undefined });
        } else if (act === 'new') {
          if (started) {
            const ok = await confirmBox(app, {
              title: 'الحچايات السابقة من الأول؟',
              text: 'راح يبدي كل شي من الأول وينمسح تقدم الحچايات السابقة. تقدم الشتا ما يتأثر. (تگدرين تاخذين نسخة احتياطية من الإعدادات.)',
              yes: 'ابدي من جديد',
              danger: true,
            });
            if (!ok) return;
          }
          close();
          app.newGame();
        }
      });
    },
    { className: 'overlay-panel', dismissible: true, label: 'الحچايات السابقة' },
  );
}
