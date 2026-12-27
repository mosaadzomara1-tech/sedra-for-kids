/* رحلة العلوم — ٦ محطات، كل محطة: أجرّب بيدي ← أفهم لماذا ← أجيب.
   التجربة: الطفل يخمّن الأول، وبعدين يشوف اللي بيحصل. التخمين الغلط مش خسارة، التجربة نفسها هي اللي بترد.
   المحتوى في content.json (science) والحساب (الظل · الأسبوع · الأسئلة) في logic.js. بلا مؤقّت. */
(function (root) {
  'use strict';

  const STEPS = [{ emoji: '🔬', name: 'أجرّب' }, { emoji: '💡', name: 'أفهم' }, { emoji: '🎯', name: 'أجيب' }];

  function create(api) {
    const { SK, $, $$, view } = api;
    const { M, after, say, listen, dots, screen, opt, map, finish, read, ask, score, step, card, report, skillsHtml } = root.SedraTrip.create(api, {
      units: () => api.C().science, steps: STEPS, key: 'sc', quiz: 'sq', go: 'sci', title: 'رحلة العلوم', emoji: '🔬', cls: 'sx-card', say: { map: 'ui/sc_map', done: 'ui/sc_done' },
    });

    /* ═══ ١: أجرّب — تجربة مختلفة لكل محطة ═══ */

    // ١: دفعة على قد المسافة، وبعدين ندفع ولا نسحب؟
    function push(u) {
      const goals = SK.shuffle([1, 2, 3], api.rnd), of = 5;
      const at = (n) => 10 + n * 26;   // مكان السيارة من اليمين بالمئة
      const FORCE = [['›', 'خفيفة'], ['››', 'متوسطة'], ['›››', 'قوية']];
      const roll = (r) => {
        const goal = goals[r];
        let busy = false;
        screen(r, of, `<div class="sx-track"><span class="sx-flag" style="right:${at(goal)}%">🚩</span><span class="sx-car" style="right:${at(0)}%">🚗</span></div>
          <div class="opts three sx-force">${FORCE.map(([a, t], i) => `<button class="opt" data-k="${i + 1}" aria-label="دفعة ${t}"><b>${a}</b><span class="cap">${t}</span></button>`).join('')}</div>`, 'ui/sc_push');
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (busy) return;
          busy = true;
          const k = +b.dataset.k, car = $('.sx-car', view);
          api.sfx('step'); car.style.right = at(k) + '%';
          after(1000, () => {
            if (k === goal) { b.classList.add('ok'); api.buzz(); api.sparkle(car); say(api.praise(), () => after(300, () => (r < 2 ? roll(r + 1) : pull(0)))); return; }
            b.classList.add('no'); api.softTone();
            say(k < goal ? 'ui/sc_weak' : 'ui/sc_strong', () => { car.style.right = at(0) + '%'; b.classList.remove('no'); busy = false; });
          });
        }));
      };
      const pull = (r) => {
        const near = r === 0, right = near ? 'pull' : 'push';
        let over = false;
        screen(3 + r, of, `<div class="sx-track sx-rope"><img src="img/sedra-face.webp" alt="" width="64" height="64"><i class="${near ? 'far' : 'near'}"><u></u><span>${near ? '🧸' : '⚽'}</span></i></div>
          <div class="opts two">${opt('pull', '➡️', 'نسحب')}${opt('push', '⬅️', 'ندفع')}</div>`, near ? 'ui/sc_near' : 'ui/sc_far');
        const toy = $('.sx-rope i', view), start = toy.className;
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          over = true;
          const k = b.dataset.k, line = k === 'push' ? 'ui/sc_pushed' : 'ui/sc_pulled';
          api.sfx('step'); toy.className = k === 'push' ? 'away' : 'near';
          after(900, () => {
            if (k === right) { b.classList.add('ok'); api.buzz(); say(line, () => after(400, () => (r ? finish(u, 0) : pull(1)))); return; }
            b.classList.add('no'); api.softTone();
            say(line, () => { toy.className = start; b.classList.remove('no'); over = false; });
          });
        }));
      };
      roll(0);
    }

    // ٢: الشمس بتتحرك والظل بيتبعها
    const drawSky = (house) => `<svg class="sx-sky" viewBox="0 0 320 214" role="img" aria-label="شمس وشجرة وظل">
        <rect width="320" height="170" fill="#cfeeff"/><rect y="168" width="320" height="46" fill="#a9d977"/>
        ${house ? `<text x="${house < 0 ? 34 : 286}" y="172" font-size="46" text-anchor="middle">🏠</text>` : ''}
        <path class="sh" fill="#2d4a22" opacity=".45"/>
        <rect x="154" y="140" width="12" height="36" rx="4" fill="#8a5a33"/><circle cx="160" cy="120" r="30" fill="#4caf50"/><circle cx="142" cy="132" r="17" fill="#43a047"/><circle cx="178" cy="132" r="17" fill="#43a047"/>
        <g class="sun"><circle r="26" fill="#ffe58a" opacity=".55"/><circle r="18" fill="#ffc928"/></g></svg>`;
    function setSky(t, shade = true) {
      const s = SK.sciShadow(t), end = 160 + s.dir * (20 + s.len * 122), w = 7 + s.len * 3;
      $('.sun', view).setAttribute('transform', `translate(${160 + t * 134} ${142 - 116 * Math.cos(t * Math.PI / 2)})`);
      $('.sh', view).setAttribute('d', shade ? `M154 176 L${end} ${184 - w} Q${end + s.dir * 14} 184 ${end} ${184 + w} L166 178 Z` : '');
    }
    function sun(u) {
      const of = 5, GOAL = ['ui/sc_short', 'ui/sc_long', 'ui/sc_house'];
      let t = -0.55;
      const move = (g) => {
        const house = g === 2 ? Math.sign(t) || 1 : 0;   // البيت ناحية الشمس، فلازم تتحرك للناحية التانية
        const ok = () => { const s = SK.sciShadow(t); return g === 0 ? s.len < 0.15 : g === 1 ? s.len > 0.62 : s.dir === house && s.len > 0.72; };
        let over = false;
        screen(g, of, `${drawSky(house)}<div class="sx-move"><button class="btn round" data-d="-1" aria-label="حرّك الشمس يساراً">◀</button><span>☀️</span><button class="btn round" data-d="1" aria-label="حرّك الشمس يميناً">▶</button></div>`, g ? GOAL[g] : ['ui/sc_sun', GOAL[0]]);
        const svg = $('.sx-sky', view), to = (x) => { t = Math.max(-1, Math.min(1, x)); setSky(t); };
        const check = () => {
          if (over || !ok()) return;
          over = true; api.buzz(); api.sparkle(svg);
          say(api.praise(), () => after(300, () => (g < 2 ? move(g + 1) : where(0))));
        };
        const drag = (e) => { const r = svg.getBoundingClientRect(); to((((e.clientX - r.left) / r.width) * 320 - 160) / 134); };
        let held = false;
        svg.onpointerdown = (e) => { if (over) return; held = true; try { svg.setPointerCapture(e.pointerId); } catch (_) { /* لمسة صناعية */ } drag(e); };
        svg.onpointermove = (e) => { if (held && !over) drag(e); };
        svg.onpointerup = svg.onpointercancel = () => { if (held) { held = false; check(); } };
        $$('[data-d]', view).forEach((b) => (b.onclick = () => { if (over) return; to(t + b.dataset.d * 0.2); api.sfx('step'); check(); }));
        setSky(t);
      };
      const first = api.rnd() < 0.5 ? -1 : 1;
      const where = (r) => {
        const side = r ? -first : first;
        let wrong = 0, over = false;
        screen(3 + r, of, `${drawSky(0)}<div class="opts two sx-lr">${[-1, 1].map((d) => `<button class="opt" data-k="${d}" aria-label="${d < 0 ? 'جهة اليسار' : 'جهة اليمين'}">${d < 0 ? '⬅️' : '➡️'}</button>`).join('')}</div>`, 'ui/sc_where');
        setSky(side * 0.75, false);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (+b.dataset.k === side) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $(`.opt[data-k="${-side}"]`, view)); say('ui/sc_other'); return; }
          over = true; b.classList.add('ok'); api.buzz(); setSky(side * 0.75);
          say(wrong ? api.praise() : 'ui/sc_other', () => after(400, () => (r ? finish(u, 0) : where(1))));
        }));
      };
      move(0);
    }

    // تخمين «نعم ولا لا» لكذا حاجة ورا بعض، والمشهد بيرد (الذوبان · شرب الماء)
    function guess(r0, of, items, ask, scene, yes, no, then) {
      const turn = (k) => {
        const [emo, will] = items[k];
        let over = false;
        screen(r0 + k, of, `<div class="sx-lab ${scene.cls}"><span class="sx-top">${scene.top}</span><span class="sx-it">${emo}</span></div>
          <div class="opts two">${opt('y', '👍', 'نعم')}${opt('n', '👎', 'لا')}</div>`, ask);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          over = true; b.classList.add('pick');
          $('.sx-lab', view).classList.add('run', will ? 'yes' : 'not'); api.sfx('step');
          after(1300, () => {
            const good = (b.dataset.k === 'y') === will;
            $(`.opt[data-k="${will ? 'y' : 'n'}"]`, view).classList.add('ok');
            if (good) api.buzz();
            say(will ? yes : no, () => after(500, () => (k + 1 < items.length ? turn(k + 1) : then())));
          });
        }));
      };
      turn(0);
    }

    // ٣: الثلج في ٣ أماكن، ثم الماء، ثم ماذا يذوب
    const PLACES = [['sun', '☀️', 'الشمس'], ['shade', '🌳', 'الظل'], ['ice', '❄️', 'المجمّد']];
    const places = (what) => `<div class="opts three sx-pl">${PLACES.map(([k, e, t]) => `<button class="opt" data-k="${k}" aria-label="${t}"><span class="pe">${e}</span><span class="pw">${what}</span><span class="cap">${t}</span></button>`).join('')}</div>`;
    function heat(u) {
      const of = 6;
      let over = false;
      const freeze = () => {
        let busy = false;
        screen(1, of, places('💧'), 'ui/sc_freeze');
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (busy) return;
          busy = true; b.classList.add('pick'); api.sfx('step');
          after(700, () => {
            if (b.dataset.k !== 'ice') { b.classList.replace('pick', 'no'); api.softTone(); say('ui/sc_still', () => { b.classList.remove('no'); busy = false; }); return; }
            $('.pw', b).textContent = '🧊'; b.classList.add('ok'); api.buzz(); api.sparkle(b);
            say('ui/sc_froze', () => after(400, () => guess(2, of, SK.shuffle([['🍫', true], ['🔑', false], ['🍦', true], ['🥄', false]], api.rnd), 'ui/sc_melt', { cls: 'melt', top: '☀️' }, 'ui/sc_melt_y', 'ui/sc_melt_n', () => finish(u, 0))));
          });
        }));
      };
      screen(0, of, places('🧊'), 'ui/sc_ice');
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (over) return;
        over = true; b.classList.add('pick'); $('.sx-pl', view).classList.add('run'); api.sfx('step');
        after(2300, () => {
          const w = $('.opt[data-k="sun"]', view);
          $('.pw', w).textContent = '💧'; w.classList.add('ok');
          say('ui/sc_ice_y', () => after(500, freeze));
        });
      }));
    }

    // ٤: مرّ الوقت — الحي كبر والباقي زي ما هو
    function alive4(u) {
      const SETS = [[['🌱', '🌻'], ['🐣', '🐔'], ['🐛', '🦋'], ['🚗'], ['🧸'], ['⚽']], [['🌱', '🌳'], ['🐶', '🐕'], ['👶', '🧒'], ['🚲'], ['🔑'], ['⌚']]];
      const round = (r) => {
        const items = SK.shuffle(SETS[r], api.rnd);
        let ran = false, over = false;
        screen(r, SETS.length, `<div class="opts three sx-grow">${items.map((x, i) => `<button class="opt" data-i="${i}" aria-pressed="false"><span class="pw">${x[0]}</span></button>`).join('')}</div>
          <button class="btn big wide" id="clock">⏰ مرّ الوقت</button>`, 'ui/sc_grow');
        const all = $$('.opt', view), lives = all.filter((b) => items[+b.dataset.i][1]);
        const end = () => { over = true; api.buzz(); say('ui/sc_grow_y', () => after(500, () => (r + 1 < SETS.length ? round(r + 1) : finish(u, 0)))); };
        all.forEach((b) => (b.onclick = () => {
          if (over) return;
          if (!ran) { const on = b.classList.toggle('pick'); b.setAttribute('aria-pressed', on); api.sfx('tap'); return; }
          if (!items[+b.dataset.i][1]) { api.softTone(); api.pop(b); return; }
          b.classList.add('ok'); api.sfx('tap');
          if (lives.every((x) => x.classList.contains('ok'))) end();
        }));
        $('#clock').onclick = (e) => {
          if (ran) return;
          if (!all.some((b) => b.classList.contains('pick'))) { api.pop(e.currentTarget); say('ui/sc_grow'); return; }
          ran = true; e.currentTarget.disabled = true; api.stop(); api.sfx('page');
          lives.forEach((b) => { b.classList.add('grew'); $('.pw', b).textContent = items[+b.dataset.i][1]; });
          after(1100, () => {
            const right = all.every((b) => b.classList.contains('pick') === lives.includes(b));
            all.forEach((b) => { if (b.classList.contains('pick') && lives.includes(b)) b.classList.add('ok'); b.classList.remove('pick'); });
            if (right || lives.every((b) => b.classList.contains('ok'))) end(); else say('ui/sc_grow_m');
          });
        };
      };
      round(0);
    }

    // ٥: سقف يحمي الدب، ثم من يشرب الماء
    function stuff(u) {
      const of = 5, MAT = [['paper', 'ورق'], ['cloth', 'قماش'], ['plastic', 'بلاستيك']];
      let busy = false;
      screen(0, of, `<div class="sx-rain"><span class="cl">☁️☁️☁️</span><div class="roof"></div><div class="drops">${'<i></i>'.repeat(9)}</div><span class="bear">🧸</span><span class="wet">💦</span></div>
        <div class="opts three sx-mat">${SK.shuffle(MAT, api.rnd).map(([k, t]) => `<button class="opt" data-k="${k}"><span class="sw ${k}"></span><span class="cap">${t}</span></button>`).join('')}</div>`, 'ui/sc_roof');
      const sky = $('.sx-rain', view);
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (busy) return;
        busy = true;
        const k = b.dataset.k, dry = k === 'plastic';
        b.classList.add('pick'); $('.roof', view).className = 'roof ' + k;
        sky.className = 'sx-rain run'; api.sfx('step');
        say(`ui/sc_${k}`);
        after(1500, () => {
          sky.classList.add(dry ? 'dry' : 'leak');
          if (dry) { b.classList.add('ok'); api.buzz(); say('ui/sc_dry', () => after(500, () => guess(1, of, SK.shuffle([['🧽', true], ['🥄', false], ['🧦', true], ['🔑', false]], api.rnd), 'ui/sc_soak', { cls: 'soak', top: '💧' }, 'ui/sc_soak_y', 'ui/sc_soak_n', () => finish(u, 0)))); return; }
          b.classList.replace('pick', 'no'); api.softTone();
          say('ui/sc_wet', () => { sky.className = 'sx-rain'; $('.roof', view).className = 'roof'; b.classList.remove('no'); busy = false; });
        });
      }));
    }

    // ٦: دفتر الأسبوع — كل يوم في عموده، ثم أيّهم أطول
    function sky(u) {
      const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], KIND = [['☀️', 'مشمس'], ['☁️', 'غائم'], ['🌧️', 'ممطر']];
      const { days, most } = SK.sciWeek(api.rnd), of = DAYS.length + 1;
      let k = 0, wrong = 0, busy = false;
      screen(0, of, `<div class="sx-day"><small></small><span></span></div>
        <div class="opts three sx-chart">${KIND.map(([e, t], i) => `<button class="opt" data-k="${i}" aria-label="${t}"><span class="col"></span><b>${e}</b><span class="cap">${t}</span></button>`).join('')}</div>`, 'ui/sc_week');
      const card = $('.sx-day', view), show = () => { $('small', card).textContent = `يوم ${DAYS[k]}`; $('span', card).textContent = KIND[days[k]][0]; api.pop(card); };
      const at = (i) => $(`.opt[data-k="${i}"]`, view);
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (busy) return;
        const i = +b.dataset.k, right = k < days.length ? days[k] : most;
        if (i !== right) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, at(right)); after(450, () => b.classList.remove('no')); return; }
        wrong = 0; $$('.opt', view).forEach((x) => x.classList.remove('hint', 'off'));
        if (k === days.length) { busy = true; b.classList.add('ok'); api.buzz(); say('ui/sc_most_y', () => after(500, () => finish(u, 0))); return; }
        $('.col', b).insertAdjacentHTML('beforeend', `<i>${KIND[i][0]}</i>`); api.sfx('step');
        k += 1; $('.lab-dots', view).outerHTML = dots(k, of);
        if (k < days.length) { show(); return; }
        $('small', card).textContent = 'أيّها أكثر؟'; $('span', card).textContent = '📊';
        listen('ui/sc_most');
        say('ui/sc_most');
      }));
      show();
    }
    const HANDS = [push, sun, heat, alive4, stuff, sky];

    /* ═══ ٢: أفهم — ٣ صفحات، والرابعة كلمة علمية ═══ */
    function why(u) {
      const T = M()[u].story;
      read(T.pages.map((p, k) => ({ pic: p.pic, text: p.text, a: `sc/${u}_${k}` })).concat([{ pic: T.pic, text: T.say, a: `sc/${u}_w`, word: T.word }]), `sc/${u}_t`, 'فهمت ✅', () => finish(u, 1));
    }

    /* ═══ ٣: أجيب — ٥ أسئلة، آخرها من محطة قبلها ═══ */
    const quiz = (u) => ask(SK.sciRounds(M(), u, api.rnd), 'sc', (good) => { score(u, good); finish(u, 2); });

    const RUN = [(u) => HANDS[u](u), why, quiz];
    return { map, step: (u, s) => step(RUN, u, s), card, report, skillsHtml };
  }
  root.SedraScience = { create, STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
