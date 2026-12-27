/* قالب الرحلات: خريطة محطات × ٣ خطوات، وصفحات تُقرأ بتظليل الكلمات، وأسئلة، وتقدّم وتقرير للأهل.
   رحلة العلوم (science.js) ورحلة الكلام (talk.js) بيبنوا عليه، وكل واحدة بخطواتها.
   c = { units, steps, key, quiz, go, title, trophy, emoji, cls, say: { map, done } } */
(function (root) {
  'use strict';

  const COLORS = ['c-red', 'c-orange', 'c-sky', 'c-green', 'c-purple', 'c-teal'];
  const STATE = { new: ['⚪', 'لم يبدأ'], learn: ['🌱', 'يتعلّم'], again: ['🔁', 'يحتاج إعادة'], done: ['⭐', 'متقن'] };
  const N = 3, X = [150, 222, 100], DY = 104;

  function create(api, c) {
    const { SK, $, $$, view, esc, D, go, play } = api;
    const M = c.units, STEPS = c.steps;
    const box = (p) => p[c.key] || (p[c.key] = {});
    let alive = null;
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); });
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); };
    const say = (list, then, rate) => { const me = alive; play(list, then && (() => { if (alive === me && me) then(); }), rate); };
    const isOpen = (u, s) => { const p = api.P(); return SK.journeyOpen(box(p), u, s, 0, p.jopen, N); };
    const nextOf = (p) => SK.journeyNext(box(p), M().length, 0, N);
    const dots = (n, of) => `<div class="lab-dots" aria-label="${n} من ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
    const ears = '<div class="ears"><button class="btn round" id="again" aria-label="اسمع مرة أخرى">🔊</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>';
    // السمّاعة والسلحفاة بيعيدوا آخر سؤال على الشاشة
    function listen(ask) {
      $('#again').onclick = () => say(ask);
      $('#slow').onclick = () => say(ask, null, api.SLOW);
    }
    // كل شاشة: نقط التقدّم + المشهد + السمّاعة، والسؤال بيتقال أول ما تفتح
    function screen(r, of, html, ask) {
      view.innerHTML = `${dots(r, of)}<div class="sci">${html}</div>${ears}`;
      listen(ask);
      say(ask);
    }
    const opt = (k, emo, txt, cls = '') => `<button class="opt act ${cls}" data-k="${k}"><span class="emo">${emo}</span><span>${txt}</span></button>`;

    /* ── الخريطة ── */
    function map() {
      open();
      api.setTitle(c.title);
      const p = api.P(), now = nextOf(p);
      view.innerHTML = `<div class="jr er mr">
        ${M().map((U, u) => `<section class="ju ${COLORS[u]} ${isOpen(u, 0) ? '' : 'shut'}">
          <header><b>المحطة ${D(u + 1)}</b><span class="jl mt">${U.emoji} ${esc(U.title)}</span></header>
          <div class="road"><svg viewBox="0 0 300 326" aria-hidden="true"><path d="M150 0 L150 52 Q226 104 226 156 T100 260 L100 276 Q104 316 150 326"/></svg>
          ${STEPS.map((s, k) => {
            const on = isOpen(u, k), here = now && now.u === u && now.s === k, ok = !!box(p)[`${u}-${k}`];
            return `<button class="jn ${ok ? 'ok' : ''} ${on ? '' : 'lock'} ${here ? 'here' : ''}" style="left:${X[k]}px;top:${52 + k * DY}px" data-u="${u}" data-s="${k}" aria-label="${s.name}${ok ? ' — تمّت' : on ? '' : ' — مقفلة'}">
              ${here ? '<img src="img/sedra-face.webp" alt="" width="46" height="46">' : ''}<span class="em">${on ? s.emoji : '🔒'}</span><small>${s.name}</small></button>`;
          }).join('')}</div></section>`).join('')}
        ${now ? '' : `<div class="card center"><div class="story-emo">🏆</div><h2>أنهيتَ ${c.title}!</h2><p class="note">ارجع إلى أي محطة متى شئت.</p></div>`}</div>`;
      $$('.jn', view).forEach((b) => (b.onclick = () => {
        const u = +b.dataset.u, s = +b.dataset.s;
        if (!isOpen(u, s)) { api.pop(b); say('ui/jr_locked'); return; }
        api.sfx('tap'); go(`${c.go}-u/${u}/${s}`);
      }));
      const here = $('.jn.here', view);
      if (here && (now.u || now.s)) here.scrollIntoView({ block: 'center' });
      say(c.say.map);
    }

    function finish(u, s) {
      const p = api.P(), key = `${u}-${s}`, first = !box(p)[key], last = s === N - 1, end = last && u + 1 === M().length;
      box(p)[key] = SK.dateKey(new Date()); api.save();
      api.addStars(first && last ? 3 : 1);
      const n = !last ? { u, s: s + 1 } : end ? null : { u: u + 1, s: 0 }, U = M()[u];
      view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div>
        <div class="story-emo">${last ? U.emoji : STEPS[s].emoji}</div><h2>${end ? `أنهيتَ ${c.title}!` : last ? 'أكملتَ المحطة!' : 'أحسنت!'}</h2>
        ${last ? `<div class="mtalk"><b>💬 مع ماما أو بابا</b><p>${esc(U.talk)}</p></div>` : ''}</div>
        <div class="nav"><button class="btn ghost" data-go="${c.go}">🗺️ الخريطة</button>${n ? `<button class="btn big" data-go="${c.go}-u/${n.u}/${n.s}">${STEPS[n.s].emoji} التالي</button>` : ''}</div>`;
      say(end ? c.say.done : api.praise());
    }

    /* صفحات قصيرة مقروءة بتظليل الكلمات. الصفحة: { pic, text, a (مفتاح الصوت), word؟ } */
    function read(pages, title, last, then) {
      const show = (k) => {
        const p = pages[k];
        view.innerHTML = `${dots(k + 1, pages.length)}<div class="card center page">${p.word ? `<div class="sx-word">✨ كلمة جديدة: <b>${esc(p.word)}</b></div>` : ''}<div class="mscene">${esc(p.pic)}</div><p class="jtext">${p.text.split(' ').map((w) => `<span class="w">${esc(w)}</span>`).join(' ')}</p></div>
          <div class="ears wide"><button class="btn" id="again">🔊 اسمع</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>
          <div class="nav">${k ? '<button class="btn ghost" id="pv">السابق</button>' : ''}<button class="btn blue big wide" id="nx">${k + 1 < pages.length ? 'التالي ←' : last}</button></div>`;
        const hear = (list, rate) => { say(list, null, rate); api.follow(p.text, p.a, '.jtext .w'); };
        $('#again').onclick = () => hear([p.a]);
        $('#slow').onclick = () => hear([p.a], api.SLOW);
        if (k) $('#pv').onclick = () => { api.stop(); show(k - 1); };
        $('#nx').onclick = () => { api.stop(); api.sfx('page'); if (k + 1 < pages.length) show(k + 1); else then(); };
        hear(k ? [p.a] : [title, p.a]);
      };
      show(0);
    }

    /* أسئلة بصور، وبعد كل إجابة سببها. rounds: { u, i, opts } والاختيار ٠ هو الصح. top(r) رسمة فوق السؤال، و intro جملة قبل أول سؤال */
    function ask(rounds, dir, then, { top = () => '', intro } = {}) {
      let good = 0;
      const turn = (r) => {
        const { u: w, i, opts } = rounds[r], Q = M()[w].quiz[i], voice = `${dir}/${w}_q${i}`;
        let wrong = 0, over = false;
        screen(r, rounds.length, `${top(r)}<h2 class="mask">${esc(Q.q)}</h2><div class="opts three sx-q">${opts.map((o) => `<button class="opt" data-k="${o}"><span class="big-emo">${Q.o[o][0]}</span><span class="cap">${esc(Q.o[o][1])}</span></button>`).join('')}</div><div class="sx-why" aria-live="polite"></div>`, r || !intro ? voice : [intro, voice]);
        listen(voice);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (b.dataset.k !== '0') { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $('.opt[data-k="0"]', view)); after(300, () => say(voice)); return; }
          over = true; b.classList.add('ok'); api.buzz(); if (!wrong) good += 1;
          $('.sx-why', view).innerHTML = `<div class="lesson">💡 ${esc(Q.y)}</div>`;
          say(`${dir}/${w}_y${i}`, () => after(700, () => (r + 1 < rounds.length ? turn(r + 1) : then(good))));
        }));
      };
      turn(0);
    }
    const score = (u, good) => { const p = api.P(); (p[c.quiz] || (p[c.quiz] = {}))[u] = good; };

    function step(run, u, s) {
      u = +u || 0; s = +s || 0;
      if (!M()[u] || !run[s] || !isOpen(u, s)) return go(c.go);
      open();
      api.setTitle(M()[u].title);
      run[s](u);
    }

    /* بطاقة الرئيسية وخريطة المهارات عند الأهل */
    const doneOf = (p) => Object.keys((p && p[c.key]) || {}).length, total = () => M().length * N;
    function card() {
      const p = api.P(), n = nextOf(p);
      return `<button class="jr-card ${c.cls} sq" data-go="${c.go}"><span class="emo">${c.emoji}</span><span class="tx"><b>${c.title}</b><small>${n ? `المحطة ${D(n.u + 1)}: ${esc(M()[n.u].title)}` : 'أنهيتَ الرحلة 🏆'}</small>
        <span class="progress"><i style="width:${Math.round((doneOf(p) / total()) * 100)}%"></i></span></span><span class="play">◀</span></button>`;
    }
    function report(p) {
      const skills = M().map((U, u) => ({ title: U.title, goal: U.goal, emoji: U.emoji, talk: U.talk, state: SK.mathState(p, u, c.key, c.quiz) })), n = nextOf(p);
      const weak = skills.find((x) => x.state === 'again') || skills.find((x) => x.state === 'learn') || (n && skills[n.u]);
      return { pct: Math.round((doneOf(p) / total()) * 100), done: doneOf(p), total: total(), skills, weak };
    }
    const skillsHtml = (p) => {
      const r = report(p);
      return `<ul class="skills">${r.skills.map((x) => { const [ic, t] = STATE[x.state]; return `<li class="sk-${x.state}"><span>${x.emoji}</span><span><b>${esc(x.title)}</b><small>${esc(x.goal)}</small></span><em>${ic} ${t}</em></li>`; }).join('')}</ul>
        ${r.weak ? `<p class="note">🏡 <b>جرّبا بلا شاشة:</b> ${esc(r.weak.talk)}</p>` : ''}`;
    };
    return { M, after, say, listen, dots, screen, opt, map, finish, read, ask, score, step, card, report, skillsHtml };
  }
  root.SedraTrip = { create };
})(typeof window !== 'undefined' ? window : globalThis);
