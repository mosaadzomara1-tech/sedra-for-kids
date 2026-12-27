/* طريق القراءة — بعد «رحلة القراءة»: السكون ← المدّ ← الشدّة ← التنوين ← ال ← جُمل.
   كل محطة: أكتشف الفرق ← أين ما سمعت؟ ← أقرأ وحدي ← كتابي. القرارات في logic.js والمحتوى في content.json (reader).
   بلا مؤقّت وبلا خسارة، زي رحلة القراءة بالظبط.
   القالب نفسه بيشغّل المستوى الثاني للإنجليزي (english2): الفرق كله في cfg، فما فيش كود متكرر. */
(function (root) {
  'use strict';

  const BASE = [
    { emoji: '✨', name: 'أكتشف' }, { emoji: '👂', name: 'أين ما سمعت؟' }, { emoji: '👀', name: 'أقرأ وحدي' }, { emoji: '📖', name: 'كتابي' },
  ];
  const COLORS = ['c-teal', 'c-sky', 'c-orange', 'c-purple', 'c-pink', 'c-green'];

  const AR = {
    data: (C) => C.reader, rec: 'rd', start: 'rstart', route: 'reader', rule: 'rd', book: 'rb', title: 'طريق القراءة', emoji: '🚂', cls: 'rd-card',
    read: 'قرأتَ كتاباً كاملاً!', won: 'صرتَ تقرأ وحدك!', ui: { map: 'ui/rd_map', hear: 'ui/rd_hear', read: 'ui/rd_read', book: 'ui/jr_book', done: 'ui/jr_read' },
    ready: (SK, p, C) => SK.readerReady(p, C.journey.units.length),
  };
  const EN = {
    data: (C) => C.english2, rec: 'e2', start: 'e2start', route: 'eng2', rule: 'e2r', book: 'e2b', title: 'القراءة الإنجليزية ٢', emoji: '🚀', cls: 'e2-card', ltr: true,
    read: 'قرأتَ كتاباً بالإنجليزية!', won: 'صرتَ تقرأ بالإنجليزية!', ui: { map: 'ui/er_map_en', hear: 'ui/e2_hear_en', spell: 'ui/e2_spell_en', read: 'ui/e2_read_en', book: 'ui/er_book_en', done: 'ui/er_yes_en' },
    steps: [BASE[0], { emoji: '🧩', name: 'أسمع وأركّب' }, BASE[2], BASE[3]],
    ready: (SK, p, C) => SK.english2Ready(p, C.english.units.length, root.SedraEnglish.STEPS.length),
  };

  function create(api, cfg = AR) {
    const STEPS = cfg.steps || BASE, UI = cfg.ui, dir = cfg.ltr ? ' dir="ltr"' : '', color = (u) => COLORS[u % COLORS.length];
    const { SK, $, $$, view, esc, D, go, play } = api;
    const R = () => cfg.data(api.C()), U = (u) => R().units[u], T = (k) => R().texts[k];
    const rec = () => { const p = api.P(); return p[cfg.rec] || (p[cfg.rec] = {}); };
    // التهجئة الجديدة ملوّنة جوّه الكلمة: ship ← sh · cake ← a و e
    const mark = (u, t) => { const s = U(u).sign; return !cfg.ltr ? esc(t) : esc(t).replace(s[1] === '_' ? new RegExp(`(${s[0]})([a-z])(e)`) : new RegExp(`(${s})`), (m, a, b, e) => (s[1] === '_' ? `<u>${a}</u>${b}<u>${e}</u>` : `<u>${a}</u>`)); };
    const sign = (u) => U(u).sign.replace('_', '‿');
    let alive = null;
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); });
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); };
    const say = (list, then, rate) => { const me = alive; play(list, then && (() => { if (alive === me && me) then(); }), rate); };
    const isOpen = (u, s) => { const p = api.P(); return SK.journeyOpen(rec(), u, s, p[cfg.start], p.jopen); };
    const next = () => SK.journeyNext(rec(), R().units.length, api.P()[cfg.start]);
    const isDone = (u, s) => !!rec()[`${u}-${s}`];
    const dots = (n, of) => `<div class="lab-dots" aria-label="${n} من ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
    const ears = '<div class="ears"><button class="btn round" id="again" aria-label="اسمع مرة أخرى">🔊</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>';
    const wireEars = (list) => { $('#again').onclick = () => say(list()); $('#slow').onclick = () => say(list(), null, api.SLOW); };

    /* ── الخريطة ── */
    const X = [150, 222, 150, 78], DY = 104;
    function map() {
      open();
      api.setTitle(cfg.title);
      const now = next(), books = R().units.map((x, u) => [x, u]).filter(([, u]) => isDone(u, 3));
      view.innerHTML = `<div class="jr">
        ${books.length ? `<div class="shelf"><b>📚 مكتبتي</b><div>${books.map(([x, u]) => `<button class="bk ${color(u)}" data-go="${cfg.route}-u/${u}/3" aria-label="${esc(x.book.title)}"><span>${x.book.emoji}</span><small>${esc(x.book.title)}</small></button>`).join('')}</div></div>` : ''}
        ${R().units.map((x, u) => `<section class="ju ${color(u)} ${isOpen(u, 0) ? '' : 'shut'}">
          <header><b>${D(u + 1)}. ${esc(x.name)}</b><span class="jl rd-sign"${dir}>${sign(u)}</span></header>
          <div class="road"><svg viewBox="0 0 300 430" aria-hidden="true"><path d="M150 0 L150 52 Q222 104 222 156 T150 260 T78 364 L78 380 Q80 420 150 430"/></svg>
          ${STEPS.map((s, k) => {
            const on = isOpen(u, k), here = now && now.u === u && now.s === k, ok = isDone(u, k);
            return `<button class="jn ${ok ? 'ok' : ''} ${on ? '' : 'lock'} ${here ? 'here' : ''}" style="left:${X[k]}px;top:${52 + k * DY}px" data-u="${u}" data-s="${k}" aria-label="${s.name}${ok ? ' — تمّت' : on ? '' : ' — مقفلة'}">
              ${here ? '<img src="img/sedra-face.webp" alt="" width="46" height="46">' : ''}<span class="em">${on ? (k === 3 ? x.book.emoji : k ? s.emoji : x.emoji) : '🔒'}</span><small>${s.name}</small></button>`;
          }).join('')}</div></section>`).join('')}
        ${now ? '' : '<div class="card center"><div class="story-emo">🏆</div><h2>${cfg.won}</h2><p class="note">افتح مكتبتك واقرأ لماما وبابا.</p></div>'}</div>`;
      $$('.jn', view).forEach((b) => (b.onclick = () => {
        const u = +b.dataset.u, s = +b.dataset.s;
        if (!isOpen(u, s)) { api.pop(b); say('ui/jr_locked'); return; }
        api.sfx('tap'); go(`${cfg.route}-u/${u}/${s}`);
      }));
      const here = $('.jn.here', view);
      if (here && (now.u || now.s)) here.scrollIntoView({ block: 'center' });
      say(UI.map);
    }

    function finish(u, s) {
      const key = `${u}-${s}`, rd = rec(), first = !rd[key];
      rd[key] = SK.dateKey(new Date()); api.save();
      api.addStars(first ? (s === 3 ? 3 : 1) : 1);
      const n = s < 3 ? { u, s: s + 1 } : u + 1 < R().units.length ? { u: u + 1, s: 0 } : null;
      view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div>
        <div class="story-emo">${s === 3 ? U(u).book.emoji : STEPS[s].emoji}</div><h2>${s === 3 ? cfg.read : 'أحسنت!'}</h2>
        ${s === 3 ? '<p class="note">الكتاب دخل مكتبتك. اقرأه الليلة لماما أو بابا.</p>' : ''}</div>
        <div class="nav"><button class="btn ghost" data-go="${cfg.route}">🗺️ الخريطة</button>${n ? `<button class="btn big" data-go="${cfg.route}-u/${n.u}/${n.s}">${STEPS[n.s].emoji} التالي</button>` : ''}</div>`;
      say(s === 3 ? UI.done : api.praise());
    }

    /* ── ١: أكتشف — يضغط على كل شكل ويسمع الفرق ── */
    function show(u) {
      const S = U(u).show, all = S.reduce((n, g) => n + g.length, 0), heard = new Set();
      const rule = () => say([`${cfg.rule}/${u}_i`].concat(cfg.ltr ? T(U(u).words[0].k).a : []));   // بالإنجليزي: القاعدة ثم كلمة
      view.innerHTML = `<button class="card center rd-rule" id="rule"><span class="rd-sign"${dir}>${sign(u)}</span><p>${esc(U(u).rule)} <span>🔊</span></p></button>
        ${S.map((g, i) => `<div class="rd-row ${T(g[g.length - 1]).t.includes(' ') ? 'rd-tall' : ''}"${dir}>${g.map((k, j) => `<button class="opt rd-t" data-id="${i}-${j}" data-k="${k}">${mark(u, T(k).t)}</button>`).join('')}</div>`).join('')}
        <div class="nav"><button class="btn big wide" id="ok" disabled>هيّا نلعب 👂</button></div>`;
      $('#rule').onclick = rule;
      $$('.rd-t', view).forEach((b) => (b.onclick = () => {
        $$('.rd-t', view).forEach((x) => x.classList.remove('rd-on'));
        b.classList.add('rd-on', 'rd-heard'); api.pop(b); say(T(+b.dataset.k).a);
        heard.add(b.dataset.id);
        if (heard.size === all) { $('#ok').disabled = false; $('#ok').classList.add('glow'); }
      }));
      $('#ok').onclick = () => finish(u, 0);
      rule();
    }

    /* ── ٢: أين ما سمعت؟ — كلمتان متقاربتان، ومعهما ثالثة ── */
    function hear(u) {
      const rounds = SK.hearRounds(U(u).hear, api.rnd), more = cfg.ltr ? SK.spellRounds(U(u).words, U(u).trick, api.rnd) : SK.lamRounds(R().lam[u] || [], (k) => T(k).t, api.rnd), of = rounds.length + more.length;
      let r = 0;
      const step = () => { r += 1; return () => after(450, () => (r >= of ? finish(u, 1) : r < rounds.length ? round() : cfg.ltr ? spellRound() : lamRound())); };
      const round = () => {
        const q = rounds[r], ask = () => [T(q.k).a];
        let wrong = 0, over = false;
        view.innerHTML = `${dots(r, of)}<div class="card center"><h2 class="ask-t">أين ما سمعت؟</h2>${ears}</div>
          <div class="rd-list">${q.opts.map((k) => `<button class="opt rd-t" data-k="${k}" data-ok="${k === q.k ? 1 : ''}">${esc(T(k).t)}</button>`).join('')}</div>`;
        wireEars(ask);
        $$('.rd-t', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) {   // يسمع اللي اختاره ثم المطلوب، عشان يقارن بأذنه
            wrong += 1; b.classList.add('no'); api.softTone();
            after(350, () => say([T(+b.dataset.k).a, UI.hear].concat(ask())));
            api.wrongHint(b, wrong, $('.rd-t[data-ok="1"]', view));
            return;
          }
          over = true; b.classList.add('ok'); api.buzz();
          const go2 = step();
          say(ask().concat(r % 2 ? [] : [api.praise()]), go2);
        }));
        say((r ? [] : [UI.hear]).concat(ask()));
      };
      const lamRound = () => {
        const q = more[r - rounds.length], ask = () => [T(q.k).a];
        let wrong = 0, over = false;
        view.innerHTML = `${dots(r, of)}<div class="card center"><p class="rd-word">${esc(T(q.k).t)}</p><h2 class="ask-t">هل تسمع اللام؟</h2>${ears}</div>
          <div class="opts two">${[['moon', '🌙', 'أسمعها'], ['sun', '☀️', 'لا أسمعها']].map(([id, e, t]) => `<button class="opt rd-lam" data-ok="${(id === 'sun') === q.sun ? 1 : ''}">${e}<span class="cap">${t}</span></button>`).join('')}</div>`;
        wireEars(ask);
        $$('.rd-lam', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) { wrong += 1; b.classList.add('no'); api.softTone(); after(300, () => say(ask(), null, api.SLOW)); api.wrongHint(b, wrong, $('.rd-lam[data-ok="1"]', view)); return; }
          over = true; b.classList.add('ok'); api.buzz();
          const go2 = step();
          say(ask().concat(api.praise()), go2);
        }));
        say(['ui/rd_lam'].concat(ask()));
      };
      // ركّب الكلمة: صورة وصوت وقطع أصوات (sh·i·p) — قطعة واحدة زيادة
      const spellRound = () => {
        const q = more[r - rounds.length], w = U(u).words[q.k], ask = () => [T(w.k).a];
        let at = 0, wrong = 0;
        view.innerHTML = `${dots(r, of)}<div class="card center"><div class="story-emo">${w.emoji}</div>
          <div class="slots e2-slots" dir="ltr">${q.parts.map(() => '<span class="slot"></span>').join('')}</div>${ears}</div>
          <div class="e2-tiles" dir="ltr">${q.tiles.map((t) => `<button class="opt e2-t" data-t="${t}">${t}</button>`).join('')}</div>`;
        wireEars(ask);
        $$('.e2-t', view).forEach((b) => (b.onclick = () => {
          if (at >= q.parts.length || b.classList.contains('used')) return;
          if (b.dataset.t !== q.parts[at]) {
            wrong += 1; b.classList.add('no'); api.softTone(); after(300, () => say(ask(), null, api.SLOW));
            after(700, () => b.classList.remove('no'));
            if (wrong > 1) $$('.e2-t', view).filter((x) => !x.classList.contains('used') && x.dataset.t === q.parts[at]).slice(0, 1).forEach((x) => x.classList.add('hint'));
            return;
          }
          const slot = $$('.slot', view)[at];
          slot.textContent = b.dataset.t; slot.classList.add('fill'); b.classList.add('used'); b.classList.remove('hint'); b.disabled = true;
          at += 1; wrong = 0;
          if (at < q.parts.length) { api.sfx('tap'); return; }
          api.buzz(); $$('.slot', view).forEach((x, i) => { x.style.setProperty('--d', i); x.classList.add('wave'); });
          const go2 = step();
          say(ask().concat(api.praise()), go2);
        }));
        say((r === rounds.length ? [UI.spell] : []).concat(ask()));
      };
      round();
    }

    /* ── ٣: أقرأ وحدي — المكتوب بلا صوت، والصوت مساعدة لو طلبها ── */
    function read(u) {
      const W = U(u).words, rounds = SK.readRounds(W, api.rnd, 6);
      let r = 0;
      const round = () => {
        const q = rounds[r], w = W[q.k], long = T(w.k).t.includes(' ');
        let wrong = 0, over = false;
        view.innerHTML = `${dots(r, rounds.length)}<div class="card center"><p class="rd-word ${long ? 'rd-long' : ''}">${esc(T(w.k).t)}</p>
          <button class="btn ghost" id="help">🔊 ساعدني</button></div>
          <div class="opts three rd-pics ${long ? 'rd-two' : ''}">${q.opts.map((k) => `<button class="opt" data-ok="${k === q.k ? 1 : ''}">${W[k].emoji}</button>`).join('')}</div>`;
        $('#help').onclick = () => say(T(w.k).a, null, api.SLOW);
        $$('.rd-pics .opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $('.rd-pics .opt[data-ok="1"]', view)); if (wrong > 1) after(300, () => say(T(w.k).a, null, api.SLOW)); return; }
          over = true; b.classList.add('ok'); api.buzz(); r += 1;
          say([T(w.k).a].concat(r % 2 ? [] : [api.praise()]), () => after(400, () => (r < rounds.length ? round() : finish(u, 2))));
        }));
        if (!r) say(UI.read);
      };
      round();
    }

    /* ── ٤: الكتاب ── */
    function book(u) {
      const B = U(u).book, N = B.pages.length;
      let pg = -1;
      const words = (p) => p.text.split(' ').map((w, k) => `<button class="w" data-t="${p.t[k]}">${esc(w)}</button>`).join(' ');
      const paint = () => {
        if (pg < 0) {
          view.innerHTML = `<div class="card center cover ${color(u)}"><div class="story-emo">${B.emoji}</div><h2${dir}>${esc(B.title)}</h2><p>كتابي — ${esc(U(u).name)}</p></div>
            <div class="nav"><button class="btn big wide" id="nx">افتح الكتاب 📖</button></div>`;
          $('#nx').onclick = turn;
          say([`${cfg.book}/${u}_t`, UI.book]);
          return;
        }
        if (pg >= N) return ask();
        const p = B.pages[pg];
        view.innerHTML = `${dots(pg + 1, N)}<div class="card center page"><div class="story-emo pic">${p.pic}</div><p class="jtext"${dir}>${words(p)}</p></div>
          <div class="ears wide"><button class="btn" id="again">🔊 اسمع</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>
          <div class="nav"><button class="btn ghost" id="pv">→ السابق</button><button class="btn blue" id="nx">قرأتُها ←</button></div>`;
        const listen = (rate) => { say(`${cfg.book}/${u}_${pg}`, null, rate); api.follow(p.text, `${cfg.book}/${u}_${pg}`, '.jtext .w'); };
        $('#again').onclick = () => listen();
        $('#slow').onclick = () => listen(api.SLOW);
        $$('.jtext .w', view).forEach((b) => (b.onclick = () => { api.pop(b); say(T(+b.dataset.t).a); }));
        $('#nx').onclick = turn;
        $('#pv').onclick = () => { pg -= 1; api.stop(); api.sfx('page'); paint(); };
      };
      const turn = () => { pg += 1; api.stop(); api.sfx('page'); paint(); };
      const ask = () => {
        let wrong = 0, over = false;
        const q = () => [`${cfg.book}/${u}_q`];
        view.innerHTML = `<div class="card center"><h2 class="ask-t"${dir}>${esc(B.q)}</h2>${ears}</div>
          <div class="opts three">${SK.shuffle(B.opts, api.rnd).map(([e, ok]) => `<button class="opt" data-ok="${ok ? 1 : ''}">${e}</button>`).join('')}</div>`;
        wireEars(q);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view)); after(300, () => say(q())); return; }
          over = true; b.classList.add('ok'); api.buzz(); after(700, () => finish(u, 3));
        }));
        say(q());
      };
      paint();
    }

    const RUN = [show, hear, read, book];
    function step(u, s) {
      u = +u || 0; s = +s || 0;
      if (!U(u) || !RUN[s] || !isOpen(u, s)) return go(cfg.route);
      open();
      api.setTitle(s === 3 ? U(u).book.title : STEPS[s].name);
      RUN[s](u);
    }

    /* بطاقة الرئيسية وتقرير الأهل */
    const total = () => R().units.length * STEPS.length;
    const doneOf = (p) => Object.keys((p && p[cfg.rec]) || {}).length;
    // على الرئيسية: تظهر لما الرحلة الأولى تخلص، أو الأهل فتحوا، أو الطفل بدأ فعلاً
    const ready = () => cfg.ready(SK, api.P(), api.C());
    function card() {
      const n = next(), pct = Math.round((doneOf(api.P()) / total()) * 100);
      return `<button class="jr-card ${cfg.cls} sq" data-go="${cfg.route}"><span class="emo">${cfg.emoji}</span><span class="tx"><b>${cfg.title}</b><small>${n ? `${esc(U(n.u).name)} — ${STEPS[n.s].name}` : 'أنهيتَ الطريق 🏆'}</small>
        <span class="progress"><i style="width:${pct}%"></i></span></span><span class="play">◀</span></button>`;
    }
    function report(p) {
      const rd = p[cfg.rec] || {}, n = SK.journeyNext(rd, R().units.length, p[cfg.start]);
      return { pct: Math.round((doneOf(p) / total()) * 100), done: doneOf(p), total: total(), books: R().units.filter((_, u) => rd[`${u}-3`]).map((x) => x.book.title), now: n ? `${U(n.u).name} — ${STEPS[n.s].name}` : 'اكتملت' };
    }
    return { map, step, card, ready, report, next, STEPS };
  }
  root.SedraReader = { create, english: (api) => create(api, EN), STEPS: BASE };
})(typeof window !== 'undefined' ? window : globalThis);
