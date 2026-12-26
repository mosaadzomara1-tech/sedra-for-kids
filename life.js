/* «ماذا أفعل؟» (مواقف الأمان) و«احكِ القصة» (ترتيب صور الحكاية وإعادة حكيها).
   المواقف في content.json (safe) والقرارات في logic.js. الموقف بيتعرض بهدوء: بلا تخويف وبلا صوت إنذار. */
(function (root) {
  'use strict';

  function create(api) {
    const { SK, $, $$, view, esc, D, go, play } = api;
    let alive = null;
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); });
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); };
    const say = (list, then) => { const me = alive; play(list, then && (() => { if (alive === me && me) then(); })); };
    const items = () => api.C().safe;

    /* ── قائمة المواقف ── */
    function safe() {
      open();
      api.setTitle('ماذا أفعل؟');
      const done = api.P().safe;
      view.innerHTML = api.C().safe_groups.map((g) => `<div class="row-title">${esc(g.title)}</div>
        <div class="grid cs sf-grid">${items().filter((x) => x.group === g.id).map((x) => `<button class="cell ${done[x.id] ? 'done' : ''}" data-go="safe-i/${x.id}" aria-label="${esc(x.scene)}"><span class="bigc">${x.pic}</span></button>`).join('')}</div>`).join('');
      say('ui/sf_ask');
    }

    /* ── الموقف: تصرّفان، والطفل يختار ويسمع السبب ── */
    function safeItem(id) {
      const x = items().find((y) => y.id === id);
      if (!x) return go('safe');
      open();
      api.setTitle('ماذا أفعل؟');
      const pair = SK.shuffle([['y', x.good], ['n', x.bad]], api.rnd), scene = `sf/${id}`;
      const ask = () => say([scene].concat(pair.map(([k]) => `sf/${id}_${k}`)));
      view.innerHTML = `<div class="card center"><div class="story-emo pic">${x.pic}</div><p class="story-text">${esc(x.scene)}</p>
          <div class="ears"><button class="btn round" id="again" aria-label="اسمع مرة أخرى">🔊</button></div></div>
        <div class="opts two">${pair.map(([k, [e, t]]) => `<button class="opt act" data-k="${k}"><span class="emo">${e}</span><span>${esc(t)}</span></button>`).join('')}</div><div id="why"></div>`;
      $('#again').onclick = ask;
      let over = false;
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (over) return;
        if (b.dataset.k === 'n') { b.classList.add('no'); api.softTone(); api.wrongHint(b, 2, $('.opt[data-k="y"]', view)); say(['ui/sf_no', `sf/${id}_w`]); return; }
        over = true; b.classList.add('ok'); api.buzz();
        const p = api.P(), first = !p.safe[id];
        p.safe[id] = SK.dateKey(new Date()); api.save(); if (first) api.addStars(1);
        const list = items(), n = list.find((y) => !p.safe[y.id]) || list[(list.indexOf(x) + 1) % list.length];
        $('#why').innerHTML = `<div class="lesson">💡 ${esc(x.why)}</div><div class="nav"><button class="btn ghost" data-go="safe">كل المواقف</button><button class="btn big" data-go="safe-i/${n.id}">موقف آخر ←</button></div>`;
        $('#why').scrollIntoView({ block: 'nearest', behavior: api.calm() ? 'auto' : 'smooth' });
        after(250, () => say(['ui/sf_yes', `sf/${id}_w`]));
      }));
      ask();
    }

    /* ── احكِ القصة: رتّب الصور، ثم احكها بكلماتك ── */
    function retell(id) {
      const st = api.C().stories.find((s) => s.id === id);
      if (!st) return go('stories');
      open();
      api.setTitle(st.title);
      const pics = SK.retellPics(st), order = SK.shuffle(pics.map((_, k) => k), api.rnd);
      let at = 0, wrong = 0;
      view.innerHTML = `<div class="card center"><h2>${esc(st.title)}</h2>
          <div class="rseq" id="to">${pics.map((_, k) => `<div class="slot2"><b>${D(k + 1)}</b></div>`).join('')}</div>
          <p class="note" id="tip">أيّ صورة حدثت أولاً؟</p></div>
        <div class="rseq" id="fr">${order.map((k) => `<button class="spic" data-k="${k}" aria-label="صورة من القصة">${pics[k].pic}</button>`).join('')}</div><div id="end"></div>`;
      const slots = $$('.slot2', view);
      $$('#fr .spic', view).forEach((b) => (b.onclick = () => {
        if (b.disabled) return;
        const k = +b.dataset.k;
        if (k !== at) { wrong += 1; api.softTone(); api.pop(b); if (SK.hintLevel(wrong) === 'show') $(`#fr .spic[data-k="${at}"]`, view).classList.add('hint'); return; }
        wrong = 0; b.disabled = true; b.classList.remove('hint'); b.classList.add('gone');
        const s = slots[k], part = `story/${id}_${pics[k].i}`;
        s.innerHTML = `<button class="spic" aria-label="اسمع هذا الجزء">${pics[k].pic}</button>`; s.firstElementChild.onclick = () => { api.pop(s); say(part); };
        api.pop(s); api.sfx('step'); at += 1;
        if (at < pics.length) { $('#tip').textContent = 'وماذا حدث بعد ذلك؟'; say(part); return; }
        $('#tip').textContent = 'المس أي صورة لتتذكّر جزءها.'; $('#fr').remove();
        say([part, 'ui/st_tell']);
        $('#end').innerHTML = `<div class="card center"><div class="story-emo">🗣️</div><h2>الآن احكِها أنت</h2><p class="note">احكِ القصة بكلماتك لماما أو بابا، وانظر إلى الصور.</p></div>
          <div class="nav"><button class="btn ghost" data-go="stories">📚 حكايات</button><button class="btn big" id="told">حكيتُها ✅</button></div>`;
        $('#told').onclick = (e) => { e.currentTarget.disabled = true; api.addStars(2); say(api.praise()); };
      }));
      say('ui/st_retell');
    }

    return { safe, safeItem, retell };
  }
  root.SedraLife = { create };
})(typeof window !== 'undefined' ? window : globalThis);
