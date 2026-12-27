/* رحلة الأعداد — مستويان بقالب واحد: الأول ٧ محطات حتى ٢٠، والثاني (create(api, 2)) ٦ محطات حتى ١٠٠.
   كل محطة: أكتشف بيدي ← أتدرّب ← حكاية فيها مسألة. الأسئلة وتحديد المستوى في logic.js
   (SK.mathQ / math2Q / placeStep) والحكايات في content.json (math / math2).
   بلا مؤقّت وبلا خسارة: الغلط بيفتح تلميح، والنتيجة بتظهر للأهل بس. */
(function (root) {
  'use strict';

  const STEPS = [{ emoji: '✋', name: 'أكتشف' }, { emoji: '🎯', name: 'أتدرّب' }, { emoji: '📖', name: 'حكاية' }];
  const COLORS = ['c-sky', 'c-green', 'c-orange', 'c-purple', 'c-pink', 'c-teal', 'c-red'];
  const STATE = { new: ['⚪', 'لم يبدأ'], learn: ['🌱', 'يتعلّم'], again: ['🔁', 'يحتاج إعادة'], done: ['⭐', 'متقن'] };
  const THINGS = ['🍎', '🌼', '🐟', '🍓', '⚽', '🐝', '🧁', '🚗'];

  // key/quiz/start = أماكن التقدّم المحفوظ · base = المسار · audio = مجلد الحكايات
  const LEVELS = {
    1: { key: 'mr', quiz: 'mq', start: 'mstart', base: 'math', audio: 'ms', title: 'رحلة الأعداد', card: 'mr-card', icon: '🔢', map: 'ui/mr_map', done: 'ui/mr_done', place: true },
    2: { key: 'm2', quiz: 'm2q', start: 'm2start', base: 'math2', audio: 'ms2', title: 'رحلة الأعداد ٢', card: 'mr-card m2-card', icon: '💯', map: 'ui/m2_map', done: 'ui/m2_done', place: false },
  };

  function create(api, level = 1) {
    const { SK, $, $$, view, esc, D, go, play } = api;
    const N = SK.MATH_STEPS, L = LEVELS[level], Q = level === 2 ? SK.math2Q : SK.mathQ;
    const M = () => api.C()[L.base];
    let alive = null, thing = 0;
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); });
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); };
    const say = (list, then, rate) => { const me = alive; play(list, then && (() => { if (alive === me && me) then(); }), rate); };
    const num = (n) => 'num/ar' + n;
    const isOpen = (u, s) => { const p = api.P(); return SK.journeyOpen(p[L.key] || {}, u, s, p[L.start], p.jopen, N); };
    const nextOf = (p) => SK.journeyNext(p[L.key] || {}, M().length, p[L.start], N);
    const isDone = (u, s) => !!(api.P()[L.key] || {})[`${u}-${s}`];
    const dots = (n, of) => `<div class="lab-dots" aria-label="${n} من ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
    const ears = '<div class="ears"><button class="btn round" id="again" aria-label="اسمع مرة أخرى">🔊</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>';
    const wireEars = (list) => { $('#again').onclick = () => say(list()); $('#slow').onclick = () => say(list(), null, api.SLOW); };
    const row = (n, e, cls = '') => Array.from({ length: n }, () => `<i class="${cls}">${e}</i>`).join('');
    // صورة الحكاية: | سطر جديد
    const scene = (pic) => pic.split('|').map((r) => `<span>${esc(r) || '&nbsp;'}</span>`).join('');

    /* ── الخريطة ── */
    const X = [150, 222, 100], DY = 104;
    function map() {
      open();
      api.setTitle(L.title);
      const p = api.P(), now = nextOf(p), fresh = L.place && !Object.keys(p[L.key]).length && p[L.start] === undefined;
      view.innerHTML = `<div class="jr er mr">
        ${fresh ? '<button class="place-b sq" data-go="math-p"><span class="emo">🔎</span><span><b>من أين أبدأ؟</b><small>أسئلة قصيرة تختار محطتي</small></span><i>◀</i></button>' : ''}
        ${M().map((U, u) => `<section class="ju ${COLORS[u]} ${isOpen(u, 0) ? '' : 'shut'}">
          <header><b>المحطة ${D(u + 1)}</b><span class="jl mt">${U.emoji} ${esc(U.title)}</span></header>
          <div class="road"><svg viewBox="0 0 300 326" aria-hidden="true"><path d="M150 0 L150 52 Q226 104 226 156 T100 260 L100 276 Q104 316 150 326"/></svg>
          ${STEPS.map((s, k) => {
            const on = isOpen(u, k), here = now && now.u === u && now.s === k, ok = isDone(u, k);
            return `<button class="jn ${ok ? 'ok' : ''} ${on ? '' : 'lock'} ${here ? 'here' : ''}" style="left:${X[k]}px;top:${52 + k * DY}px" data-u="${u}" data-s="${k}" aria-label="${s.name}${ok ? ' — تمّت' : on ? '' : ' — مقفلة'}">
              ${here ? '<img src="img/sedra-face.webp" alt="" width="46" height="46">' : ''}<span class="em">${on ? (k === 2 ? U.story.emoji : s.emoji) : '🔒'}</span><small>${s.name}</small></button>`;
          }).join('')}</div></section>`).join('')}
        ${now ? '' : `<div class="card center"><div class="story-emo">🏆</div><h2>أنهيتَ ${L.title}!</h2><p class="note">ارجع إلى أي محطة متى شئت.</p></div>`}</div>`;
      $$('.jn', view).forEach((b) => (b.onclick = () => {
        const u = +b.dataset.u, s = +b.dataset.s;
        if (!isOpen(u, s)) { api.pop(b); say('ui/jr_locked'); return; }
        api.sfx('tap'); go(`${L.base}-u/${u}/${s}`);
      }));
      const here = $('.jn.here', view);
      if (here && (now.u || now.s)) here.scrollIntoView({ block: 'center' });
      say(L.map);
    }

    function finish(u, s) {
      const p = api.P(), key = `${u}-${s}`, box = p[L.key] || (p[L.key] = {}), first = !box[key], last = s === N - 1, end = last && u + 1 === M().length;
      box[key] = SK.dateKey(new Date()); api.save();
      api.addStars(first && last ? 3 : 1);
      const n = !last ? { u, s: s + 1 } : end ? null : { u: u + 1, s: 0 }, U = M()[u];
      view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div>
        <div class="story-emo">${last ? U.emoji : STEPS[s].emoji}</div><h2>${end ? `أنهيتَ ${L.title}!` : last ? 'أكملتَ المحطة!' : 'أحسنت!'}</h2>
        ${last ? `<div class="mtalk"><b>💬 مع ماما أو بابا</b><p>${esc(U.story.talk)}</p></div>` : ''}</div>
        <div class="nav"><button class="btn ghost" data-go="${L.base}">🗺️ الخريطة</button>${n ? `<button class="btn big" data-go="${L.base}-u/${n.u}/${n.s}">${STEPS[n.s].emoji} التالي</button>` : ''}</div>`;
      say(end ? L.done : api.praise());
    }

    /* ═══ ١: أكتشف بيدي — نشاط مختلف لكل محطة ═══ */
    const wrap = (r, of, html) => { view.innerHTML = `${dots(r, of)}<div class="mw">${html}</div>`; };
    const big = (n) => { const b = $('#sum'); b.textContent = n === '' ? '؟' : D(n); if (n !== '') api.pop(b); };

    // ١: سحابة وراها نجوم
    function flip(u) {
      const sets = [1, 2, 3, 2, 3, 1].map((n, i) => [n, i % 2]);
      let open6 = 0, busy = false;
      wrap(0, sets.length, `<div class="clouds">${sets.map((_, i) => `<button class="mcloud sq" data-i="${i}" aria-label="سحابة">☁️</button>`).join('')}</div><b class="got" id="sum">؟</b>`);
      $$('.mcloud', view).forEach((b) => (b.onclick = () => {
        const [n, f] = sets[+b.dataset.i], fresh = !b.classList.contains('on');
        if (busy) return;
        busy = true;
        if (fresh) { b.classList.add('on'); b.innerHTML = pattern(n, f); b.setAttribute('aria-label', D(n)); open6 += 1; api.sfx('step'); }
        big(n);
        $('.lab-dots', view).outerHTML = dots(open6, sets.length);
        say(num(n), () => { busy = false; if (open6 === sets.length) after(500, () => finish(u, 0)); });
      }));
      say('ui/mr_flip');
    }
    // نقط مرتّبة زي وش النرد، وf بيقلبها عشان الطفل يشوف العدد نفسه بشكل تاني
    function pattern(n, f) {
      const at = SK.diceLayout(n).map((c) => (f ? (c % 3) * 3 + (2 - Math.floor(c / 3)) : c));
      return `<span class="stars9">${Array.from({ length: 9 }, (_, i) => `<i>${at.includes(i) ? '⭐' : ''}</i>`).join('')}</span>`;
    }

    // ٢: لمسة لكل واحدة، وآخر رقم = عددها كلها
    function touch(u) {
      const goals = [3, 4, 5];
      let r = 0;
      const round = () => {
        const n = goals[r], e = THINGS[(thing++) % THINGS.length];
        let c = 0;
        wrap(r, goals.length, `<div class="field">${`<button class="obj2">${e}</button>`.repeat(n)}</div><b class="got" id="sum">؟</b>`);
        $$('.obj2', view).forEach((b) => (b.onclick = () => {
          if (b.dataset.n) { api.pop(b); say(num(b.dataset.n)); return; }   // اتعدّت قبل كده: ما تتعدّش مرتين
          c += 1; b.dataset.n = c; b.insertAdjacentHTML('beforeend', `<b>${D(c)}</b>`); b.classList.add('on'); api.sfx('step'); big(c);
          if (c < n) { say(num(c)); return; }
          $('.field', view).classList.add('all');
          say([num(c), 'ui/mr_all', num(n)], () => after(500, () => { r += 1; if (r < goals.length) round(); else finish(u, 0); }));
        }));
        if (!r) say('ui/mr_touch');
      };
      round();
    }

    // ٣: املأ صندوق العشرة لحد الرقم
    function fill(u) {
      const goals = [6, 8, 10];
      let r = 0;
      const round = () => {
        const n = goals[r], e = THINGS[(thing++) % THINGS.length], ask = ['ui/mr_fill', num(n)];
        let c = 0;
        wrap(r, goals.length, `<b class="target">${D(n)}</b><div class="tenframe" id="tf">${row(10, '', 'tf')}</div>
          <button class="btn big giver" id="put" aria-label="ضع واحدة">${e} <span>＋</span></button><b class="got" id="sum">${D(0)}</b>`);
        const put = () => {
          if (c >= n) return;
          const cell = $$('#tf .tf', view)[c];
          c += 1; cell.textContent = e; api.pop(cell); api.sfx('step'); big(c);
          if (c < n) { say(num(c)); return; }
          $('#put').disabled = true;
          say([num(c), api.praise()], () => after(400, () => { r += 1; if (r < goals.length) round(); else finish(u, 0); }));
        };
        $('#put').onclick = put; $('#tf').onclick = put;
        $('.target', view).onclick = () => say(ask);
        say(ask);
      };
      round();
    }

    // ٤: السلّم — كل درجة أكتر بواحد
    function stairs(u) {
      const TOP = 8;
      let c = 0;
      wrap(0, 1, `<div class="stairs" id="st">${Array.from({ length: TOP }, (_, i) => `<div data-c="${i + 1}" style="--h:${i + 1}"></div>`).join('')}</div>
        <button class="btn big giver" id="put">🧱 <span>درجة</span></button>`);
      $('#put').onclick = () => {
        if (c >= TOP) return;
        c += 1;
        const col = $(`[data-c="${c}"]`, view);
        col.innerHTML = `${c > 1 ? '<i class="new"></i>' : ''}${row(c - (c > 1 ? 1 : 0), '')}<b>${D(c)}</b>`;
        api.sfx('step');
        if (c < TOP) { say(num(c)); return; }
        $('#put').disabled = true;
        say(num(c), climb);
      };
      const climb = () => {   // سدرة بتطلع السلم وتعدّ
        let k = 0;
        const hop = () => {
          $$('#st>div', view).forEach((d) => d.classList.toggle('on', +d.dataset.c === k + 1));
          k += 1;
          say(num(k), () => (k < TOP ? hop() : after(400, () => finish(u, 0))));
        };
        hop();
      };
      say('ui/mr_stairs');
    }

    // ٥: خمس كرات بلونين — كل طريقة مرة
    function split(u) {
      const ALL = 5, NEED = 3, made = [];
      const on = [false, false, false, false, false];
      wrap(0, NEED, `<div class="beads" id="bd">${on.map((_, i) => `<button class="bead" data-i="${i}" aria-label="كرة"></button>`).join('')}</div>
        <p class="meq"><b class="ca" id="ca">${D(5)}</b> و <b class="cb" id="cb">${D(0)}</b> = <b>${D(ALL)}</b></p>
        <button class="btn big" id="keep" disabled>هذه طريقة ✔</button><div class="ways" id="ways"></div>`);
      const count = () => on.filter(Boolean).length;
      $$('.bead', view).forEach((b) => (b.onclick = () => {
        const i = +b.dataset.i;
        on[i] = !on[i]; b.classList.toggle('on', on[i]); api.sfx('step');
        const k = count();
        $('#ca').textContent = D(ALL - k); $('#cb').textContent = D(k); $('#keep').disabled = !k || k === ALL;
      }));
      $('#keep').onclick = () => {
        const k = count();
        if (made.includes(k)) { api.softTone(); say('ui/mr_same'); return; }
        made.push(k); api.buzz();
        $('#ways').insertAdjacentHTML('beforeend', `<span>${row(ALL - k, '', 'a')}${row(k, '', 'b')}<b>${D(ALL - k)} و ${D(k)}</b></span>`);
        $('.lab-dots', view).outerHTML = dots(made.length, NEED);
        const fin = made.length === NEED;
        if (fin) $('#keep').disabled = true;
        say([num(ALL - k), 'ui/mr_and', num(k)], () => { if (fin) after(500, () => finish(u, 0)); });
      };
      say('ui/mr_split');
    }

    // ٦: ضعها في السلة، ثم أعطِ الأرنب
    function basket(u) {
      const R = [[3, 2, false], [4, 3, false], [5, 2, true]];
      let r = 0;
      const round = () => {
        const [a, b, take] = R[r], e = '🥕', total = take ? a - b : a + b;
        let c = 0;
        const btn = `<button class="obj2 mv">${e}</button>`;
        wrap(r, R.length, `<p class="meq"><b>${D(a)}</b> ${take ? '−' : '+'} <b>${D(b)}</b> = <b id="sum">؟</b></p>
          <div class="mtwo"><div class="pile" id="from">${take ? '🐰' : ''}<div>${take ? '' : btn.repeat(b)}</div></div>
          <div class="pile bk2"><div id="bk">${take ? btn.repeat(a) : row(a, e)}</div><span>🧺</span></div></div>`);
        const settle = () => say([num(total)], () => after(600, () => { r += 1; if (r < R.length) round(); else finish(u, 0); }));
        $$('.mv', view).forEach((x) => (x.onclick = () => {
          if (c >= b || x.dataset.g) return;
          x.dataset.g = 1; c += 1; api.sfx('step');
          (take ? $('#from div') : $('#bk')).insertAdjacentHTML('beforeend', `<i class="in">${e}</i>`);
          x.remove();
          if (c < b) { say(num(c)); return; }
          big(total);
          say(num(c), () => after(300, settle));
        }));
        say(take ? ['ui/mr_take', num(b)] : 'ui/mr_join');
      };
      round();
    }

    // ٧: كمّل العلبة عشرة والباقي برّه
    function pack(u) {
      const R = [12, 14];
      let r = 0;
      const round = () => {
        const n = R[r], START = 8, e = '🖍️';
        let c = START;
        wrap(r, R.length, `<div class="tenframe" id="tf">${row(START, e, 'tf')}${row(10 - START, '', 'tf')}</div><div class="ones" id="on"></div>
          <button class="btn big giver" id="put">${e} <span>${D(n - START)}</span></button><p class="meq"><b id="tn">؟</b> و <b id="oo">؟</b> = <b id="sum">؟</b></p>`);
        $('#put').onclick = () => {
          if (c >= n) return;
          c += 1; api.sfx('step');
          if (c <= 10) { const t = $$('#tf .tf', view)[c - 1]; t.textContent = e; api.pop(t); } else $('#on').insertAdjacentHTML('beforeend', `<i class="in">${e}</i>`);
          if (c === 10) { $('#tf').classList.add('full'); $('#tn').textContent = D(10); }
          if (c > 10) $('#oo').textContent = D(c - 10);
          $('#put span').textContent = D(n - c);
          if (c < n) { say(num(c)); return; }
          $('#put').disabled = true; big(n);
          say([num(c), num(10), 'ui/mr_and', num(n - 10)], () => after(600, () => { r += 1; if (r < R.length) round(); else finish(u, 0); }));
        };
        if (!r) say('ui/mr_pack');
      };
      round();
    }

    /* ═══ أنشطة المستوى الثاني ═══ */
    // مكعبات العشرة: عمود = عشرة، ومكعب = واحد. دايماً العشرات شمال والآحاد يمين زي كتابة الرقم
    const blocks = (n) => `<span class="blk">${row(Math.floor(n / 10), '', 'tb')}${n % 10 ? `<span class="ubs">${row(n % 10, '', 'ub')}</span>` : ''}</span>`;
    const lap = (R, r, u, round) => () => after(600, () => (r < R.length ? round() : finish(u, 0)));

    // ١: عمود ورا عمود، والعدّ بالعشرات
    function tens(u) {
      const R = [3, 6, 10];
      let r = 0;
      const round = () => {
        const n = R[r];
        let c = 0;
        wrap(r, R.length, `<b class="target">${D(n * 10)}</b><div class="blk tall" id="bk">${row(n, '', 'tb off')}</div>
          <button class="btn big giver" id="put" aria-label="ضع عشرة">📏 <span>${D('+10')}</span></button><b class="got" id="sum">${D(0)}</b>`);
        $('#put').onclick = () => {
          if (c >= n) return;
          const bar = $$('#bk .tb', view)[c];
          c += 1; bar.classList.remove('off'); api.pop(bar); api.sfx('step'); big(c * 10);
          if (c < n) { say(num(c * 10)); return; }
          $('#put').disabled = true; r += 1;
          say([num(c * 10), api.praise()], lap(R, r, u, round));
        };
        if (!r) say('ui/m2_tens');
      };
      round();
    }

    // ٢: ابنِ العدد من أعمدة ومكعبات
    function build(u) {
      const R = [23, 35, 52];
      let r = 0;
      const round = () => {
        const n = R[r], T = Math.floor(n / 10), O = n % 10, ask = ['ui/m2_build', num(n)];
        let a = 0, b = 0;
        wrap(r, R.length, `<b class="target">${D(n)}</b><div class="blk tall" id="bk"></div>
          <div class="two-b"><button class="btn big giver" data-k="1" aria-label="ضع واحداً"><i class="ub"></i> <span>${D('+1')}</span></button><button class="btn big giver" data-k="10" aria-label="ضع عشرة"><i class="tb"></i> <span>${D('+10')}</span></button></div>
          <p class="meq"><b id="tn">${D(0)}</b> و <b id="oo">${D(0)}</b> = <b id="sum">${D(0)}</b></p>`);
        $$('[data-k]', view).forEach((x) => (x.onclick = () => {
          const ten = x.dataset.k === '10';
          if (a === T && b === O) return;
          if (ten ? a === T : b === O) { api.softTone(); api.pop($('.target', view)); say(['ui/m2_over', num(n)]); return; }
          if (ten) a += 1; else b += 1;
          api.sfx('step');
          $('#bk').innerHTML = blocks(a * 10 + b).replace(/^<span class="blk">|<\/span>$/g, '');
          $('#tn').textContent = D(a * 10); $('#oo').textContent = D(b); big(a * 10 + b);
          if (a < T || b < O) { say(num(a * 10 + b)); return; }
          r += 1;
          say([num(T * 10), 'ui/mr_and', num(O), num(n)], lap(R, r, u, round));
        }));
        $('.target', view).onclick = () => say(ask);
        say(r ? ask : ask.concat('ui/m2_how'));
      };
      round();
    }

    // ٣: لوحة المئة — قفزة بواحد أو قفزة بعشرة
    function chart(u) {
      const R = [[12, 34], [47, 25], [58, 91]];
      let r = 0;
      const round = () => {
        const [from, to] = R[r], ask = ['ui/m2_go', num(to)];
        let at = from, busy = false;
        wrap(r, R.length, `<div class="hch">${Array.from({ length: 100 }, (_, i) => `<i data-n="${i + 1}">${D(i + 1)}</i>`).join('')}</div>
          <div class="hops">${[1, 10, -1, -10].map((d) => `<button class="btn" data-d="${d}" aria-label="${d > 0 ? 'إلى الأمام' : 'إلى الخلف'} ${D(Math.abs(d))}">${d > 0 ? '+' : '−'}${D(Math.abs(d))}</button>`).join('')}</div>`);
        const cell = (n) => $(`.hch [data-n="${n}"]`, view);
        const put = () => { $$('.hch .on', view).forEach((x) => x.classList.replace('on', 'was')); cell(at).classList.add('on'); };
        cell(to).classList.add('goal'); put();
        $$('[data-d]', view).forEach((x) => (x.onclick = () => {
          const n = at + +x.dataset.d;
          if (busy) return;
          if (n < 1 || n > 100) { api.softTone(); return; }
          at = n; put(); api.pop(cell(at)); api.sfx('step');
          if (at !== to) { say(num(at)); return; }
          busy = true; r += 1;
          say([num(at), api.praise()], lap(R, r, u, round));
        }));
        say(ask);
      };
      round();
    }

    // ٤: افتح العددين وقارن: العشرات الأول، ولو اتساوت نبص على الآحاد
    function weigh(u) {
      const R = [[32, 47], [61, 58], [43, 46]];
      let r = 0;
      const round = () => {
        const pair = R[r], best = Math.max(...pair), same = Math.floor(pair[0] / 10) === Math.floor(pair[1] / 10);
        let over = false;
        const seen = new Set();
        wrap(r, R.length, `<div class="opts two vs">${pair.map((n) => `<button class="opt" data-n="${n}" aria-label="${D(n)}"><b class="dg">${D(n)}</b><span class="in-b">؟</span></button>`).join('')}</div>`);
        $$('[data-n]', view).forEach((x) => (x.onclick = () => {
          const n = +x.dataset.n;
          if (over) return;
          if (!seen.has(n)) {
            seen.add(n); api.sfx('step'); $('.in-b', x).innerHTML = blocks(n);
            say(seen.size === 2 ? [num(n), 'ui/m2_big'] : num(n));
            return;
          }
          if (seen.size < 2) { say('ui/m2_open'); return; }
          if (n !== best) { api.softTone(); api.pop(x); say('ui/m2_big'); return; }
          over = true; x.classList.add('ok'); api.buzz(); r += 1;
          say([num(best), same ? 'ui/m2_by_ones' : 'ui/m2_by_tens'], lap(R, r, u, round));
        }));
        if (!r) say('ui/m2_open');
      };
      round();
    }

    // ٥ و٦: العشرة هي الجسر — نكمّلها في الجمع، ونرجع لها في الطرح
    function bridge(u, R, back) {
      let r = 0;
      const round = () => {
        const [a, b] = R[r], e = THINGS[(thing++) % THINGS.length], end = back ? a - b : a + b;
        let c = a;
        wrap(r, R.length, `<p class="meq">${D(a)} ${back ? '−' : '+'} ${D(b)} = <b id="sum">؟</b></p>
          <div class="tenframe" id="tf">${row(10, '', 'tf')}</div><div class="ones" id="on"></div>
          <button class="btn big giver" id="put" aria-label="${back ? 'خذ واحدة' : 'ضع واحدة'}">${e} <span>${D(b)}</span></button><p class="steps10" id="how"></p>`);
        const draw = () => {
          $$('#tf .tf', view).forEach((x, i) => (x.textContent = i < c ? e : ''));
          $('#on').innerHTML = row(Math.max(0, c - 10), e);
          $('#tf').classList.toggle('full', c === 10);
        };
        draw();
        $('#put').onclick = () => {
          if (c === end) return;
          c += back ? -1 : 1; api.sfx('step'); draw();
          const left = Math.abs(end - c);
          $('#put span').textContent = D(left);
          if (c === 10) $('#how').textContent = back ? `${D(a)} − ${D(a - 10)} = ${D(10)}` : `${D(a)} + ${D(10 - a)} = ${D(10)}`;
          if (left) { say(c === 10 ? 'ui/m2_ten' : num(c)); return; }
          $('#put').disabled = true; big(end);
          $('#how').textContent += back ? `  ثم  ${D(10)} − ${D(10 - end)} = ${D(end)}` : `  ثم  ${D(10)} + ${D(end - 10)} = ${D(end)}`;
          r += 1;
          say([num(end), api.praise()], lap(R, r, u, round));
        };
        if (!r) say(back ? 'ui/m2_back' : 'ui/m2_make');
      };
      round();
    }
    const HANDS = level === 2
      ? [tens, build, chart, weigh, (u) => bridge(u, [[8, 5], [9, 4], [7, 6]], false), (u) => bridge(u, [[13, 5], [12, 4], [15, 7]], true)]
      : [flip, touch, fill, stairs, split, basket, pack];

    /* ═══ ٢: أتدرّب ═══ */
    // رسم أي سؤال من SK.mathQ: صورة + ما يُسمع + شكل الاختيار
    function paint(q) {
      const e = THINGS[(thing++) % THINGS.length], group = (n) => `<div class="grp">${row(n, e)}</div>`;
      const numeral = (n) => `<b class="dg">${D(n)}</b>`;
      switch (q.kind) {
        case 'look': return { html: `<div class="mpeek" id="peek">${pattern(q.ans, q.flip)}</div><button class="btn ghost" id="peek2">👀 مرة أخرى</button>`, ask: ['ui/mr_look'], opt: (n) => numeral(n) + `<small class="pips">${row(n, '')}</small>` };
        case 'count': return { html: group(q.ans), ask: ['ui/how_many'], opt: numeral };
        case 'find': return { html: '<div class="story-emo">👂</div>', ask: ['ui/mr_find', num(q.ans)], opt: numeral };
        case 'more': case 'less': return { html: `<h2 class="mask">${q.kind === 'more' ? 'أين الأكثر؟' : 'أين الأقل؟'}</h2>`, ask: [q.kind === 'more' ? 'ui/more' : 'ui/mr_less'], opt: (n) => `<span class="grp sm">${row(n, e)}</span>`, two: true };
        case 'after': return { html: `<div class="line">${Array.from({ length: q.ans - q.from }, (_, i) => `<b>${D(q.from + i)}</b>`).join('')}<b class="q">؟</b></div>`, ask: [num(q.ans - 1), 'ui/mr_after'], opt: numeral };
        case 'cup': return { html: `<b class="target">${D(q.all)}</b><div class="cupw"><div class="grp">${row(q.see, e)}</div><span class="cup">🥤</span></div>`, ask: ['ui/mr_cup'], opt: numeral, show: () => { $('.cup', view).outerHTML = `<span class="grp was">${row(q.ans, e)}</span>`; } };
        case 'add': return { html: `<div class="cupw"><div class="grp">${row(q.a, e)}</div><b>+</b><div class="grp">${row(q.b, e)}</div></div><p class="meq">${D(q.a)} + ${D(q.b)} = ؟</p>`, ask: ['ui/mr_add'], opt: numeral };
        case 'left': return { html: `<div class="grp">${row(q.a - q.b, e)}${row(q.b, e, 'gone')}</div><p class="meq">${D(q.a)} − ${D(q.b)} = ؟</p>`, ask: ['ui/mr_left'], opt: numeral };
        case 'blocks': return { html: blocks(q.ans), ask: ['ui/how_many'], opt: numeral };
        case 'before': return { html: `<div class="line"><b class="q">؟</b><b>${D(q.from)}</b><b>${D(q.from + 1)}</b></div>`, ask: [num(q.from), 'ui/m2_before'], opt: numeral };
        case 'plus10': case 'minus10': return { html: `<b class="target">${D(q.from)}</b>${blocks(q.from)}<p class="meq">${D(q.from)} ${q.kind === 'plus10' ? '+' : '−'} ${D(10)} = ؟</p>`, ask: [num(q.from), q.kind === 'plus10' ? 'ui/m2_plus10' : 'ui/m2_minus10'], opt: numeral };
        case 'big': case 'small': return { html: `<h2 class="mask">${q.kind === 'big' ? 'أين الأكبر؟' : 'أين الأصغر؟'}</h2>`, ask: [q.kind === 'big' ? 'ui/m2_big' : 'ui/m2_small'], opt: (n) => numeral(n) + blocks(n), two: true, label: true };
        case 'make10': return { html: `<div class="cupw t10"><div class="tenframe">${row(q.a, e, 'tf')}${row(10 - q.a, '', 'tf')}</div><div class="ones">${row(q.b, e)}</div></div><p class="meq">${D(q.a)} + ${D(q.b)} = ؟</p>`, ask: ['ui/mr_add'], opt: numeral };
        case 'back10': return { html: `<div class="cupw t10"><div class="tenframe">${row(q.ans, e, 'tf')}${row(10 - q.ans, e, 'tf gone')}</div><div class="ones">${row(q.a - 10, e, 'gone')}</div></div><p class="meq">${D(q.a)} − ${D(q.b)} = ؟</p>`, ask: ['ui/mr_left'], opt: numeral };
        default: return { html: `<div class="cupw t10"><div class="tenframe">${row(10, e, 'tf')}</div><div class="ones">${row(q.ans - 10, e)}</div></div>`, ask: ['ui/how_many'], opt: numeral };
      }
    }
    // سؤال واحد على الشاشة. quiet = تحديد المستوى: إجابة واحدة بلا تصحيح
    function question(q, head, done, quiet) {
      const V = paint(q);
      let wrong = 0, over = false;
      view.innerHTML = `${head}<div class="card center mq">${V.html}${ears}</div>
        <div class="opts ${V.two ? 'two' : 'three'} mo">${q.opts.map((n) => `<button class="opt" data-ok="${n === q.ans ? 1 : ''}" ${V.two && !V.label ? '' : `aria-label="${D(n)}"`}>${V.opt(n)}</button>`).join('')}</div>`;
      wireEars(() => V.ask);
      const hide = () => { const pk = $('#peek'); pk.classList.remove('shade'); after(q.ans > 3 ? 2400 : 1800, () => pk.classList.add('shade')); };
      if (q.kind === 'look') { $('#peek2').onclick = hide; }
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (over) return;
        const ok = !!b.dataset.ok;
        if (quiet) { over = true; b.classList.add('pick'); api.sfx('tap'); after(450, () => done(ok)); return; }
        if (!ok) {
          wrong += 1; b.classList.add('no'); api.softTone();
          if (q.kind === 'look') hide();
          api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view));
          after(350, () => say(V.ask));
          return;
        }
        over = true; b.classList.add('ok'); api.buzz();
        if (q.kind === 'look') $('#peek').classList.remove('shade');
        if (V.show) V.show();
        say(num(q.ans), () => after(500, () => done(wrong === 0)));
      }));
      if (q.kind === 'look') { $('#peek').classList.add('shade'); say(V.ask, hide); } else say(V.ask);
    }

    function practise(u) {
      const R = SK.MATH_ROUNDS, back = u > (api.P()[L.start] || 0) ? 1 : 0;   // آخر سؤال مراجعة من محطة عدّت
      let r = 0, good = 0, lvl = 0, last = null;
      const next = () => {
        if (r === R + back) {
          const p = api.P(), quiz = p[L.quiz] || (p[L.quiz] = {}), old = quiz[u];
          quiz[u] = old >= SK.MATH_PASS ? Math.max(old, good) : good;
          return finish(u, 1);
        }
        const own = r < R, from = own ? u : Math.floor(api.rnd() * u), q = Q(from, own ? lvl : 0, api.rnd, last, r);
        question(q, dots(r, R + back), (first) => {
          if (own) { if (first) good += 1; lvl = first ? 1 : 0; }
          if (level === 1 && ['count', 'find', 'teens'].includes(q.kind)) api.updBox('boxes_num', q.ans, first);
          last = q.ans; r += 1; next();
        });
      };
      next();
    }

    /* ═══ ٣: حكاية فيها مسألة ═══ */
    function story(u) {
      const T = M()[u].story, len = T.pages.length;
      let pg = 0;
      const show = () => {
        const p = T.pages[pg], me = `${L.audio}/${u}_${pg}`;
        view.innerHTML = `${dots(pg + 1, len + 1)}<div class="card center page"><div class="mscene">${scene(p.pic)}</div><p class="jtext">${p.text.split(' ').map((w) => `<span class="w">${esc(w)}</span>`).join(' ')}</p></div>
          <div class="ears wide"><button class="btn" id="again">🔊 اسمع</button><button class="btn ghost round" id="slow" aria-label="اسمع ببطء">🐢</button></div>
          <div class="nav"><button class="btn blue big wide" id="nx">التالي ←</button></div>`;
        const read = (list, rate) => { say(list, null, rate); api.follow(p.text, me, '.jtext .w'); };
        $('#again').onclick = () => read([me]);
        $('#slow').onclick = () => read([me], api.SLOW);
        $('#nx').onclick = () => { pg += 1; api.stop(); api.sfx('page'); if (pg < len) show(); else ask(); };
        read(pg ? [me] : [`${L.audio}/${u}_t`, me]);
      };
      const ask = () => {
        const q = () => [`${L.audio}/${u}_q`];
        let wrong = 0, over = false;
        view.innerHTML = `${dots(len + 1, len + 1)}<div class="card center"><div class="mscene">${scene(T.pic)}</div><h2 class="mask">${esc(T.q)}</h2>${ears}</div>
          <div class="opts three mo">${SK.shuffle(T.opts, api.rnd).map((n) => `<button class="opt" data-ok="${n === T.n ? 1 : ''}" aria-label="${D(n)}"><b class="dg">${D(n)}</b></button>`).join('')}</div>
          <div class="nav"><button class="btn ghost" id="pv">📖 اسمع الحكاية ثانية</button></div>`;
        wireEars(q);
        $('#pv').onclick = () => { pg = 0; api.stop(); show(); };
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!b.dataset.ok) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $('.opt[data-ok="1"]', view)); after(300, () => say(q())); return; }
          over = true; b.classList.add('ok'); api.buzz();
          say(num(T.n), () => after(500, () => finish(u, 2)));
        }));
        say(q());
      };
      show();
    }

    const RUN = [(u) => HANDS[u](u), practise, story];
    function step(u, s) {
      u = +u || 0; s = +s || 0;
      if (!M()[u] || !RUN[s] || !isOpen(u, s)) return go(L.base);
      open();
      api.setTitle(s === 2 ? M()[u].story.title : M()[u].title);
      RUN[s](u);
    }

    /* ═══ من أين أبدأ؟ ═══ */
    function place() {
      open();
      api.setTitle('من أين أبدأ؟');
      let st = { u: 0, good: 0, bad: 0, over: false }, k = 0, last = null;
      const end = () => {
        const p = api.P(); p.mstart = st.u; api.save();
        view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div>
          <div class="story-emo">${M()[st.u].emoji}</div><h2>نبدأ من المحطة ${D(st.u + 1)}</h2><p>${esc(M()[st.u].title)}</p></div>
          <div class="nav"><button class="btn ghost" data-go="math">🗺️ الخريطة</button><button class="btn big" data-go="math-u/${st.u}/0">هيّا ◀</button></div>`;
        say('ui/mr_start');
      };
      const next = () => {
        if (st.over) return end();
        const q = Q(st.u, 0, api.rnd, last, k);
        question(q, `<div class="place-h"><span>${M()[st.u].emoji}</span><button class="btn ghost" id="enough">يكفي ✋</button></div>`, (ok) => { last = q.ans; k += 1; st = SK.placeStep(st, ok, M().length); next(); }, true);
        $('#enough').onclick = () => { api.stop(); end(); };
      };
      view.innerHTML = '<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div><h2>من أين نبدأ؟</h2><p>أسئلة قصيرة. لا يوجد خطأ هنا.</p></div><div class="nav"><button class="btn big wide" id="ok">هيّا نلعب ◀</button></div>';
      $('#ok').onclick = next;
      say('ui/mr_place');
    }

    /* بطاقة الرئيسية وخريطة المهارات عند الأهل */
    const total = () => M().length * N;
    const doneOf = (p) => Object.keys((p && p[L.key]) || {}).length;
    function card() {
      const p = api.P(), n = nextOf(p), pct = Math.round((doneOf(p) / total()) * 100);
      return `<button class="jr-card ${L.card} sq" data-go="${L.base}"><span class="emo">${L.icon}</span><span class="tx"><b>${L.title}</b><small>${n ? `المحطة ${D(n.u + 1)}: ${esc(M()[n.u].title)}` : 'أنهيتَ الرحلة 🏆'}</small>
        <span class="progress"><i style="width:${pct}%"></i></span></span><span class="play">◀</span></button>`;
    }
    function report(p) {
      const skills = M().map((U, u) => Object.assign({ title: U.title, goal: U.goal, emoji: U.emoji, talk: U.story.talk }, { state: SK.mathState(p, u, L.key, L.quiz), skipped: u < (p[L.start] || 0) }));
      const weak = skills.find((x) => x.state === 'again') || skills.find((x) => x.state === 'learn') || (nextOf(p) && skills[nextOf(p).u]);
      return { pct: Math.round((doneOf(p) / total()) * 100), done: doneOf(p), total: total(), skills, weak };
    }
    const skillsHtml = (p) => {
      const r = report(p);
      return `<ul class="skills">${r.skills.map((x) => { const [ic, t] = x.state === 'new' && x.skipped ? ['⏭️', 'بدأ بعدها'] : STATE[x.state]; return `<li class="sk-${x.state}"><span>${x.emoji}</span><span><b>${esc(x.title)}</b><small>${esc(x.goal)}</small></span><em>${ic} ${t}</em></li>`; }).join('')}</ul>
        ${r.weak ? `<p class="note">🏡 <b>جرّبا بلا شاشة:</b> ${esc(r.weak.talk)}</p>` : ''}`;
    };
    return { map, step, place, card, report, skillsHtml };
  }
  root.SedraMath = { create, STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
