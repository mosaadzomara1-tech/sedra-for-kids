/* رحلة القراءة — ٧ محطات، وكل محطة: حروف ← أصوات ← تركيب كلمات ← كتاب يقرأه الطفل بنفسه.
   القرارات في logic.js (SK) والمحتوى في content.json (journey)، وapp.js بيمرّر الصوت والنجوم.
   بلا مؤقّت وبلا خسارة: الغلط بيفتح تلميح، والخطوة بتتعاد براحتها. */
(function (root) {
  'use strict';

  const STEPS = [
    { emoji: '✨', name: 'الحروف' }, { emoji: '👂', name: 'الأصوات' }, { emoji: '🧩', name: 'أركّب كلمة' }, { emoji: '📖', name: 'كتابي' },
  ];
  const COLORS = ['c-green', 'c-orange', 'c-sky', 'c-purple', 'c-red', 'c-teal', 'c-pink'];

  function create(api) {
    const { SK, $, $$, view, esc, D, go, play } = api;
    const HARAKAT = (i, h) => api.C().ar_letters[i].harakat[h];
    const J = () => api.C().journey;
    let alive = null;
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); });
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); };
    const say = (list, then, rate) => { const me = alive; play(list, then && (() => { if (alive === me && me) then(); }), rate); };
    const isOpen = (u, s) => { const p = api.P(); return SK.journeyOpen(p.jr, u, s, p.jstart, p.jopen); };
    const next = () => SK.journeyNext(api.P().jr, J().units.length, api.P().jstart);
    const isDone = (u, s) => !!api.P().jr[`${u}-${s}`];
    const dots = (n, of) => `<div class="lab-dots" aria-label="${n} من ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
    // زرّين مع أي سؤال: اسمع تاني، واسمع ببطء
    const ears = '<div class="ears"><button class="btn round" id="again" aria-label="اسمع مرة أخرى">🔊</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>';
    const wireEars = (list) => { $('#again').onclick = () => say(list()); $('#slow').onclick = () => say(list(), null, api.SLOW); };
    const lettersOf = (u) => J().units[u].letters.map((i) => api.C().ar_letters[i].letter).join(' ');

    /* ── الخريطة ── */
    const X = [150, 222, 150, 78], DY = 104;   // مكان كل خطوة على الطريق المتعرّج (داخل ٣٠٠ × ٤٣٠)
    function map() {
      open();
      api.setTitle('رحلة القراءة');
      const now = next(), books = J().units.map((U, u) => [U, u]).filter(([, u]) => isDone(u, 3));
      view.innerHTML = `<div class="jr">${api.readerCard()}
        ${books.length ? `<div class="shelf"><b>📚 مكتبتي</b><div>${books.map(([U, u]) => `<button class="bk ${COLORS[u]}" data-go="journey-u/${u}/3" aria-label="${esc(U.book.title)}"><span>${U.book.emoji}</span><small>${esc(U.book.title)}</small></button>`).join('')}</div></div>` : ''}
        ${J().units.map((U, u) => `<section class="ju ${COLORS[u]} ${isOpen(u, 0) ? '' : 'shut'}">
          <header><b>المحطة ${D(u + 1)}</b><span class="jl">${lettersOf(u)}</span></header>
          <div class="road"><svg viewBox="0 0 300 430" aria-hidden="true"><path d="M150 0 L150 52 Q222 104 222 156 T150 260 T78 364 L78 380 Q80 420 150 430"/></svg>
          ${STEPS.map((s, k) => {
            const on = isOpen(u, k), here = now && now.u === u && now.s === k, ok = isDone(u, k);
            return `<button class="jn ${ok ? 'ok' : ''} ${on ? '' : 'lock'} ${here ? 'here' : ''}" style="left:${X[k]}px;top:${52 + k * DY}px" data-u="${u}" data-s="${k}" aria-label="${s.name}${ok ? ' — تمّت' : on ? '' : ' — مقفلة'}">
              ${here ? '<img src="img/sedra-face.webp" alt="" width="46" height="46">' : ''}<span class="em">${on ? (k === 3 ? U.book.emoji : k ? s.emoji : api.C().ar_letters[U.letters[0]].letter) : '🔒'}</span><small>${s.name}</small></button>`;
          }).join('')}</div></section>`).join('')}
        ${now ? '' : '<div class="card center"><div class="story-emo">🏆</div><h2>أنهيتَ الرحلة كلها!</h2><p class="note">كتبك في مكتبتك، اقرأها لماما وبابا.</p></div>'}</div>`;
      $$('.jn', view).forEach((b) => (b.onclick = () => {
        const u = +b.dataset.u, s = +b.dataset.s;
        if (!isOpen(u, s)) { api.pop(b); say('ui/jr_locked'); return; }
        api.sfx('tap'); go(`journey-u/${u}/${s}`);
      }));
      const here = $('.jn.here', view);
      if (here && (now.u || now.s)) here.scrollIntoView({ block: 'center' });
      say('ui/jr_map');
    }

    function finish(u, s) {
      const p = api.P(), key = `${u}-${s}`, first = !p.jr[key];
      p.jr[key] = SK.dateKey(new Date()); api.save();
      api.addStars(first ? (s === 3 ? 3 : 1) : 1);
      const n = s < 3 ? { u, s: s + 1 } : u + 1 < J().units.length ? { u: u + 1, s: 0 } : null, U = J().units[u];
      view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div>
        <div class="story-emo">${s === 3 ? U.book.emoji : STEPS[s].emoji}</div><h2>${s === 3 ? 'قرأتَ كتاباً كاملاً!' : 'أحسنت!'}</h2>
        ${s === 3 ? '<p class="note">الكتاب دخل مكتبتك. اقرأه الليلة لماما أو بابا.</p>' : ''}</div>
        <div class="nav"><button class="btn ghost" data-go="journey">🗺️ الخريطة</button>${n ? `<button class="btn big" data-go="journey-u/${n.u}/${n.s}">${STEPS[n.s].emoji} التالي</button>` : ''}</div>`;
      say(s === 3 ? 'ui/jr_read' : api.praise());
    }

    /* ── ١: الحروف ── */
    function letters(u) {
      const L = api.C().ar_letters, heard = new Set(), own = J().units[u].letters;
      view.innerHTML = `<div class="jl4">${own.map((i) => `<button class="card jcard" data-i="${i}"><b>${L[i].letter}</b><span class="em">${L[i].emoji}</span><small>${esc(L[i].word)}</small>
          <span class="hs">${[0, 1, 2].map((h) => `<i>${HARAKAT(i, h)}</i>`).join('')}</span></button>`).join('')}</div>
        <div class="nav"><button class="btn big wide" id="ok" disabled>هيّا نلعب بالأصوات 👂</button></div>`;
      $$('.jcard', view).forEach((b) => (b.onclick = () => {
        const i = +b.dataset.i, hs = $$('.hs i', b);
        $$('.jcard', view).forEach((x) => x.classList.remove('on'));
        b.classList.add('on'); hs.forEach((x) => x.classList.remove('on'));
        const vowel = (h) => {   // بَ بِ بُ — كل حركة تنوّر مع صوتها
          hs.forEach((x, k) => x.classList.toggle('on', k === h));
          if (h > 2) return;
          say(`syl/${i}_${h}`, () => after(180, () => vowel(h + 1)));
        };
        say('ar/' + i, () => vowel(0));
        heard.add(i); b.classList.add('heard');
        if (heard.size === own.length) { $('#ok').disabled = false; $('#ok').classList.add('glow'); }
      }));
      $('#ok').onclick = () => finish(u, 0);
      say('ui/jr_letters');
    }

    /* ── ٢: الأصوات ── */
    function sounds(u) {
      const units = J().units, own = units[u].letters, before = units.slice(0, u).flatMap((x) => x.letters);
      const rounds = SK.soundRounds(own, before, api.P().boxes_ar, api.rnd);
      let r = 0;
      const round = () => {
        const q = rounds[r], ask = () => [`syl/${q.i}_${q.h}`];
        let wrong = 0, over = false;
        view.innerHTML = `${dots(r, rounds.length)}<div class="card center"><h2 class="ask-t">أين هذا الصوت؟</h2>${ears}</div>
          <div class="opts three">${q.opts.map((o) => `<button class="opt syl" data-ok="${o.i === q.i && o.h === q.h ? 1 : ''}" data-a="syl/${o.i}_${o.h}">${HARAKAT(o.i, o.h)}</button>`).join('')}</div>`;
        wireEars(ask);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) {   // يسمع صوت اللي اختاره عشان يقارن، وبعده الصوت المطلوب
            wrong += 1; b.classList.add('no'); api.softTone();
            after(350, () => say([b.dataset.a, 'ui/jr_sound'].concat(ask())));
            api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view));
            return;
          }
          over = true; b.classList.add('ok'); api.buzz();
          api.updBox('boxes_ar', q.i, wrong === 0);
          r += 1;
          say(ask().concat(r % 2 ? [] : [api.praise()]), () => after(450, () => (r < rounds.length ? round() : finish(u, 1))));
        }));
        say((r ? [] : ['ui/jr_sound']).concat(ask()));
      };
      round();
    }

    /* ── ٣: تركيب الكلمة ── */
    function blend(u) {
      const L = api.C().ar_letters.map((x) => x.letter), all = J().units[u].words;
      const picks = SK.shuffle(all.map((_, k) => k), api.rnd).slice(0, 4);
      let r = 0;
      const round = () => {
        const k = picks[r], w = all[k], parts = SK.splitWord(w.word, L);
        let at = 0;
        view.innerHTML = `${dots(r, picks.length)}<div class="card center"><div class="tiles" id="tiles">${parts.map((p, j) => `<button class="tile3 ${p.kind}" data-j="${j}">${p.kind === 'close' && j < parts.length - 1 ? p.t + 'ـ' : p.t}</button>`).join('')}</div>
          <div class="whole" id="whole" aria-live="polite">&nbsp;</div></div><div id="pics"></div>`;
        const tiles = $$('.tile3', view), mark = () => tiles.forEach((t, j) => { t.classList.toggle('on', j < at); t.classList.toggle('next', j === at); });
        mark();
        // صوت الجزء: المقطع نفسه، والساكن في النص = الكلمة لحد عنده، والساكن في الآخر = الكلمة كلها
        const sound = (j) => { const p = parts[j]; return p.kind === 'close' ? (j < parts.length - 1 ? [`jp/${u}_${k}_${j}`] : []) : [`${p.kind}/${p.l}_${p.h}`]; };
        tiles.forEach((t, j) => (t.onclick = () => {
          if (j > at) { api.pop(tiles[at]); say(at ? [] : 'ui/jr_blend'); return; }
          if (j < at) { say(sound(j)); return; }
          at += 1; mark(); api.sfx('step');
          if (at < parts.length) { say(sound(j)); return; }
          $('#tiles').classList.add('joined');
          say(sound(j).concat('jw/' + u + '_' + k), pictures);
        }));
        const pictures = () => {
          if ($('#pics').innerHTML) return;
          $('#whole').innerHTML = `<button class="wbig" id="wb">${esc(w.word)} <span>🔊</span></button>`;
          $('#wb').onclick = () => say(`jw/${u}_${k}`);
          const others = SK.shuffle(all.filter((x) => x.emoji !== w.emoji).map((x) => x.emoji), api.rnd).slice(0, 2);
          let wrong = 0, over = false;
          $('#pics').innerHTML = `<div class="opts three">${SK.shuffle([w.emoji].concat(others), api.rnd).map((e) => `<button class="opt" data-ok="${e === w.emoji ? 1 : ''}">${e}</button>`).join('')}</div>`;
          say('ui/jr_pick');
          $$('#pics .opt', view).forEach((b) => (b.onclick = () => {
            if (over) return;
            if (!b.dataset.ok) { wrong += 1; b.classList.add('no'); api.softTone(); after(300, () => say(`jw/${u}_${k}`, null, api.SLOW)); api.wrongHint(b, wrong, $('#pics .opt[data-ok="1"]', view)); return; }
            over = true; b.classList.add('ok'); api.buzz(); r += 1;
            say([`jw/${u}_${k}`, api.praise()], () => after(300, () => (r < picks.length ? round() : finish(u, 2))));
          }));
        };
        if (!r) say('ui/jr_blend');
      };
      round();
    }

    /* ── ٤: الكتاب ── */
    function book(u) {
      const B = J().units[u].book, T = B.pages.length;
      let pg = -1;
      const words = (p) => { let k = 0; return p.text.split(' ').map((w) => `<button class="w" data-t="${p.t[k++]}">${esc(w)}</button>`).join(' '); };
      const paint = () => {
        if (pg < 0) {
          view.innerHTML = `<div class="card center cover ${COLORS[u]}"><div class="story-emo">${B.emoji}</div><h2>${esc(B.title)}</h2><p>كتابي — المحطة ${D(u + 1)}</p></div>
            <div class="nav"><button class="btn big wide" id="nx">افتح الكتاب 📖</button></div>`;
          $('#nx').onclick = turn;
          say([`jb/${u}_t`, 'ui/jr_book']);
          return;
        }
        if (pg >= T) return ask();
        const p = B.pages[pg];
        view.innerHTML = `${dots(pg + 1, T)}<div class="card center page"><div class="story-emo pic">${p.pic}</div><p class="jtext">${words(p)}</p></div>
          <div class="ears wide"><button class="btn" id="again">🔊 اسمع</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>
          <div class="nav"><button class="btn ghost" id="pv">→ السابق</button><button class="btn blue" id="nx">قرأتُها ←</button></div>`;
        const read = (rate) => { say(`jb/${u}_${pg}`, null, rate); api.follow(p.text, `jb/${u}_${pg}`, '.jtext .w'); };
        $('#again').onclick = () => read();
        $('#slow').onclick = () => read(api.SLOW);
        $$('.jtext .w', view).forEach((b) => (b.onclick = () => { api.pop(b); say('jt/' + b.dataset.t); }));
        $('#nx').onclick = turn;
        $('#pv').onclick = () => { pg -= 1; api.stop(); api.sfx('page'); paint(); };
      };
      const turn = () => { pg += 1; api.stop(); api.sfx('page'); paint(); };
      const ask = () => {
        let wrong = 0, over = false;
        const q = () => [`jb/${u}_q`];
        view.innerHTML = `<div class="card center"><h2 class="ask-t">${esc(B.q)}</h2>${ears}</div>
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

    const RUN = [letters, sounds, blend, book];
    function step(u, s) {
      u = +u || 0; s = +s || 0;
      if (!J().units[u] || !RUN[s] || !isOpen(u, s)) return go('journey');
      open();
      api.setTitle(s === 3 ? J().units[u].book.title : STEPS[s].name);
      RUN[s](u);
    }

    /* بطاقة الرئيسية وتقرير الأهل */
    const total = () => J().units.length * STEPS.length;
    const doneOf = (p) => Object.keys((p && p.jr) || {}).length;
    function card() {
      const n = next(), p = api.P(), pct = Math.round((doneOf(p) / total()) * 100);
      return `<button class="jr-card sq" data-go="journey"><span class="emo">🗺️</span><span class="tx"><b>رحلة القراءة</b><small>${n ? `المحطة ${D(n.u + 1)}: ${lettersOf(n.u)} — ${STEPS[n.s].name}` : 'أنهيتَ الرحلة 🏆'}</small>
        <span class="progress"><i style="width:${pct}%"></i></span></span><span class="play">◀</span></button>`;
    }
    function report(p) {
      const jr = p.jr || {}, U = J().units, books = U.filter((_, u) => jr[`${u}-3`]), n = SK.journeyNext(jr, U.length, p.jstart);
      return { pct: Math.round((doneOf(p) / total()) * 100), done: doneOf(p), total: total(), books: books.map((x) => x.book.title), now: n ? `المحطة ${D(n.u + 1)} (${lettersOf(n.u)}) — ${STEPS[n.s].name}` : 'اكتملت' };
    }
    return { map, step, card, report, lettersOf, next, STEPS };
  }
  root.SedraJourney = { create, STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
