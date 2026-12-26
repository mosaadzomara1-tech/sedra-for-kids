/* طريق القراءة الإنجليزية — عائلات كلمات (at · an · in …)، وكل عائلة: أركّب ← أقرأ ← كتاب صغير يقرأه الطفل بنفسه.
   القرارات في logic.js (SK) والمحتوى في content.json (english)، وapp.js بيمرّر الصوت والنجوم.
   نفس روح رحلة القراءة العربية: بلا مؤقّت وبلا خسارة، والغلط بيسمّع الفرق. */
(function (root) {
  'use strict';

  const STEPS = [{ emoji: '🧩', name: 'أركّب' }, { emoji: '👀', name: 'أقرأ' }, { emoji: '📖', name: 'كتابي' }];
  const COLORS = ['c-sky', 'c-orange', 'c-green', 'c-purple', 'c-red', 'c-teal', 'c-pink'];
  const N = STEPS.length, FILL = ['m', 's', 'l', 'g'];

  function create(api) {
    const { SK, $, $$, view, esc, D, go, play } = api;
    const E = () => api.C().english;
    let alive = null;
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); });
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); };
    const say = (list, then, rate) => { const me = alive; play(list, then && (() => { if (alive === me && me) then(); }), rate); };
    const isOpen = (u, s) => { const p = api.P(); return SK.journeyOpen(p.er, u, s, 0, p.jopen, N); };
    const next = () => SK.journeyNext(api.P().er, E().units.length, 0, N);
    const isDone = (u, s) => !!api.P().er[`${u}-${s}`];
    const dots = (n, of) => `<div class="lab-dots" aria-label="${n} من ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
    const ears = '<div class="ears"><button class="btn round" id="again" aria-label="اسمع مرة أخرى">🔊</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>';
    const wireEars = (list) => { $('#again').onclick = () => say(list()); $('#slow').onclick = () => say(list(), null, api.SLOW); };

    /* ── الخريطة ── */
    const X = [150, 226, 100], DY = 104;
    function map() {
      open();
      api.setTitle('I can read');
      const now = next(), books = E().units.map((U, u) => [U, u]).filter(([, u]) => isDone(u, 2));
      view.innerHTML = `<div class="jr er">
        ${books.length ? `<div class="shelf"><b>📚 My books</b><div>${books.map(([U, u]) => `<button class="bk ${COLORS[u]}" data-go="eng-u/${u}/2" aria-label="${esc(U.book.title)}"><span>${U.book.emoji}</span><small dir="ltr">${esc(U.book.title)}</small></button>`).join('')}</div></div>` : ''}
        ${E().units.map((U, u) => `<section class="ju ${COLORS[u]} ${isOpen(u, 0) ? '' : 'shut'}">
          <header><b>العائلة ${D(u + 1)}</b><span class="jl" dir="ltr">-${U.rime}</span></header>
          <div class="road"><svg viewBox="0 0 300 326" aria-hidden="true"><path d="M150 0 L150 52 Q226 104 226 156 T100 260 L100 276 Q104 316 150 326"/></svg>
          ${STEPS.map((s, k) => {
            const on = isOpen(u, k), here = now && now.u === u && now.s === k, ok = isDone(u, k);
            return `<button class="jn ${ok ? 'ok' : ''} ${on ? '' : 'lock'} ${here ? 'here' : ''}" style="left:${X[k]}px;top:${52 + k * DY}px" data-u="${u}" data-s="${k}" aria-label="${s.name}${ok ? ' — تمّت' : on ? '' : ' — مقفلة'}">
              ${here ? '<img src="img/sedra-face.webp" alt="" width="46" height="46">' : ''}<span class="em">${on ? (k === 2 ? U.book.emoji : s.emoji) : '🔒'}</span><small>${s.name}</small></button>`;
          }).join('')}</div></section>`).join('')}
        ${now ? '' : '<div class="card center"><div class="story-emo">🏆</div><h2 dir="ltr">You can read!</h2><p class="note">كتبك الإنجليزية في مكتبتك، اقرأها لماما وبابا.</p></div>'}</div>`;
      $$('.jn', view).forEach((b) => (b.onclick = () => {
        const u = +b.dataset.u, s = +b.dataset.s;
        if (!isOpen(u, s)) { api.pop(b); say('ui/jr_locked'); return; }
        api.sfx('tap'); go(`eng-u/${u}/${s}`);
      }));
      const here = $('.jn.here', view);
      if (here && (now.u || now.s)) here.scrollIntoView({ block: 'center' });
      say('ui/er_map_en');
    }

    function finish(u, s) {
      const p = api.P(), key = `${u}-${s}`, first = !p.er[key], U = E().units[u], last = s === N - 1;
      p.er[key] = SK.dateKey(new Date()); api.save();
      api.addStars(first && last ? 3 : 1);
      const n = !last ? { u, s: s + 1 } : u + 1 < E().units.length ? { u: u + 1, s: 0 } : null;
      view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div>
        <div class="story-emo">${last ? U.book.emoji : STEPS[s].emoji}</div><h2>${last ? 'قرأتَ كتاباً بالإنجليزية!' : 'أحسنت!'}</h2>
        ${last ? '<p class="note">الكتاب دخل مكتبتك. اقرأه الليلة لماما أو بابا.</p>' : ''}</div>
        <div class="nav"><button class="btn ghost" data-go="eng">🗺️ الخريطة</button>${n ? `<button class="btn big" data-go="eng-u/${n.u}/${n.s}">${STEPS[n.s].emoji} التالي</button>` : ''}</div>`;
      say(last ? 'ui/er_yes_en' : api.praise());
    }

    /* ── ١: أركّب — يسمع الكلمة، ويختار الحرف اللي يكمّل العائلة ── */
    function build(u) {
      const U = E().units[u], on = U.words.map((w) => SK.onsetOf(w.word, U.rime));
      const rounds = SK.wordRounds(U.words, api.rnd).filter((q) => on[q.k]);   // «ox» نفسها بلا حرف قبلها
      let r = 0;
      const round = () => {
        const { k, opts } = rounds[r], w = U.words[k], ask = () => [`er/${u}_w${k}`];
        const pick = opts.filter((j) => on[j]).map((j) => ({ t: on[j], j }));
        FILL.forEach((t) => { if (pick.length < 3 && !on.includes(t)) pick.push({ t, j: -1 }); });
        let wrong = 0, over = false;
        view.innerHTML = `${dots(r, rounds.length)}<div class="card center"><div class="story-emo pic">${w.emoji}</div>
          <div class="tiles" id="tiles" dir="ltr"><span class="tile3 next" id="hole">?</span><button class="tile3 on" id="rime">${U.rime}</button></div>${ears}</div>
          <div class="opts three" dir="ltr">${pick.map((o) => `<button class="opt syl" data-j="${o.j}" data-ok="${o.j === k ? 1 : ''}">${o.t}</button>`).join('')}</div>`;
        wireEars(ask);
        $('#rime').onclick = () => { api.pop($('#rime')); say(`er/${u}_r`); };
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) {   // يسمع الكلمة اللي كوّنها، وبعدها المطلوبة — الفرق في أول صوت بس
            wrong += 1; b.classList.add('no'); api.softTone();
            after(350, () => say((+b.dataset.j < 0 ? [] : [`er/${u}_w${b.dataset.j}`]).concat(ask())));
            api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view));
            return;
          }
          over = true; b.classList.add('ok'); api.buzz();
          const h = $('#hole'); h.textContent = on[k]; h.classList.remove('next'); h.classList.add('on'); $('#tiles').classList.add('joined'); api.sfx('step');
          r += 1;
          say([`er/${u}_r`].concat(ask(), r % 2 ? [] : [api.praise()]), () => after(450, () => (r < rounds.length ? round() : finish(u, 0))));
        }));
        say((r ? [] : ['ui/er_fam_en', `er/${u}_r`, 'ui/er_tap_en']).concat(ask()));
      };
      round();
    }

    /* ── ٢: أقرأ — الكلمة مكتوبة بلا صوت، ويختار صورتها. السماعة مساعدة لو احتاج ── */
    function read(u) {
      const U = E().units[u], rounds = SK.wordRounds(U.words, api.rnd);
      let r = 0;
      const round = () => {
        const { k, opts } = rounds[r], w = U.words[k], on = SK.onsetOf(w.word, U.rime);
        let wrong = 0, over = false;
        view.innerHTML = `${dots(r, rounds.length)}<div class="card center"><p class="eword" dir="ltr"><b>${on}</b>${U.rime}</p>${ears}</div>
          <div class="opts three">${opts.map((j) => `<button class="opt" data-j="${j}" data-ok="${j === k ? 1 : ''}">${U.words[j].emoji}</button>`).join('')}</div>`;
        wireEars(() => [`er/${u}_w${k}`]);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) {
            wrong += 1; b.classList.add('no'); api.softTone();
            after(350, () => say([`er/${u}_w${b.dataset.j}`, `er/${u}_w${k}`]));
            api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view));
            return;
          }
          over = true; b.classList.add('ok'); api.buzz(); r += 1;
          say([`er/${u}_w${k}`].concat(r % 2 ? [] : [api.praise()]), () => after(450, () => (r < rounds.length ? round() : finish(u, 1))));
        }));
        if (!r) say('ui/er_find_en');
      };
      round();
    }

    /* ── ٣: الكتاب ── */
    function book(u) {
      const B = E().units[u].book, T = B.pages.length;
      let pg = -1;
      const paint = () => {
        if (pg < 0) {
          view.innerHTML = `<div class="card center cover ${COLORS[u]}"><div class="story-emo">${B.emoji}</div><h2 dir="ltr">${esc(B.title)}</h2><p dir="ltr">My book ${u + 1}</p></div>
            <div class="nav"><button class="btn big wide" id="nx">افتح الكتاب 📖</button></div>`;
          $('#nx').onclick = turn;
          say([`er/${u}_t`, 'ui/er_book_en']);
          return;
        }
        if (pg >= T) return ask();
        const p = B.pages[pg];
        view.innerHTML = `${dots(pg + 1, T)}<div class="card center page"><div class="story-emo pic">${p.pic}</div>
          <p class="jtext" dir="ltr">${p.text.split(' ').map((w, k) => `<button class="w" data-t="${p.t[k]}">${esc(w)}</button>`).join(' ')}</p></div>
          <div class="ears wide"><button class="btn" id="again">🔊 اسمع</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>
          <div class="nav"><button class="btn ghost" id="pv">→ السابق</button><button class="btn blue" id="nx">قرأتُها ←</button></div>`;
        const hear = (rate) => { say(`er/${u}_${pg}`, null, rate); api.follow(p.text, `er/${u}_${pg}`, '.jtext .w'); };
        $('#again').onclick = () => hear();
        $('#slow').onclick = () => hear(api.SLOW);
        $$('.jtext .w', view).forEach((b) => (b.onclick = () => { api.pop(b); say('et/' + b.dataset.t); }));
        $('#nx').onclick = turn;
        $('#pv').onclick = () => { pg -= 1; api.stop(); api.sfx('page'); paint(); };
      };
      const turn = () => { pg += 1; api.stop(); api.sfx('page'); paint(); };
      const ask = () => {
        let wrong = 0, over = false;
        const q = () => [`er/${u}_q`];
        view.innerHTML = `<div class="card center"><h2 class="ask-t" dir="ltr">${esc(B.q)}</h2>${ears}</div>
          <div class="opts three">${SK.shuffle(B.opts, api.rnd).map(([e, ok]) => `<button class="opt" data-ok="${ok ? 1 : ''}">${e}</button>`).join('')}</div>`;
        wireEars(q);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view)); after(300, () => say(q())); return; }
          over = true; b.classList.add('ok'); api.buzz(); after(700, () => finish(u, 2));
        }));
        say(q());
      };
      paint();
    }

    const RUN = [build, read, book];
    function step(u, s) {
      u = +u || 0; s = +s || 0;
      if (!E().units[u] || !RUN[s] || !isOpen(u, s)) return go('eng');
      open();
      api.setTitle(s === 2 ? E().units[u].book.title : `\u200E-${E().units[u].rime}`);
      RUN[s](u);
    }

    /* بطاقة صفحة الإنجليزي وتقرير الأهل */
    const total = () => E().units.length * N;
    const doneOf = (p) => Object.keys((p && p.er) || {}).length;
    function card() {
      const n = next(), pct = Math.round((doneOf(api.P()) / total()) * 100);
      return `<button class="jr-card er-card sq" data-go="eng"><span class="emo">📗</span><span class="tx"><b dir="ltr">I can read</b><small>${n ? `العائلة ${D(n.u + 1)}: <bdi dir="ltr">-${E().units[n.u].rime}</bdi> — ${STEPS[n.s].name}` : 'أنهيتَ الطريق 🏆'}</small>
        <span class="progress"><i style="width:${pct}%"></i></span></span><span class="play">◀</span></button>`;
    }
    function report(p) {
      const er = (p && p.er) || {};
      return { pct: Math.round((doneOf(p) / total()) * 100), done: doneOf(p), total: total(), books: E().units.filter((_, u) => er[`${u}-2`]).map((x) => x.book.title) };
    }
    return { map, step, card, report };
  }
  root.SedraEnglish = { create, STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
