/* رحلة الكلام والحكاية — ٦ محطات، كل محطة: كلمة البيت وكلمة الكتاب ← حكاية وأسئلتها ← أؤلّف وأحكي.
   الاتنين صح (كلمة البيت وكلمة الكتاب)، والشاشة ما بتصحّحش كلام الطفل. الحكي بيسمعه ماما أو بابا: مفيش تسجيل.
   المحتوى في content.json (talk و tale) والحساب (الكلمات · القطع) في logic.js. بلا مؤقّت. */
(function (root) {
  'use strict';

  const STEPS = [{ emoji: '🗣️', name: 'كلمتي' }, { emoji: '📖', name: 'حكاية' }, { emoji: '✨', name: 'أؤلّف' }];
  const ASK = { who: ['مَن البطل؟', 'ui/tk_who'], where: ['أين ذهب؟', 'ui/tk_where'], what: ['ماذا حدث؟', 'ui/tk_what'], feel: ['كيف شعر؟', 'ui/tk_feel'], end: ['كيف انتهت؟', 'ui/tk_end'] };

  function create(api) {
    const { SK, $, $$, view, esc, D } = api;
    const { M, after, say, dots, screen, finish, read, ask, score, map, step, card, report, skillsHtml } = root.SedraTrip.create(api, {
      units: () => api.C().talk, steps: STEPS, key: 'tk', quiz: 'tq', go: 'talk', title: 'رحلة الكلام والحكاية', emoji: '🗣️', cls: 'tk-card', say: { map: 'ui/tk_map', done: 'ui/tk_done' },
    });

    /* ═══ ١: كلمتي — كلمة البيت وكلمة الكتاب لنفس الصورة، وبعدين نلاقيها بالسمع ═══ */
    function words(u) {
      const W = M()[u].words;
      const learn = (k) => {
        const w = W[k], a = `tk/${u}_l${k}`;
        screen(k, W.length, `<div class="card center"><div class="tk-pic">${w.e}</div><div class="tk-two"><div><small>🏠 في البيت</small><b>${esc(w.h)}</b></div><div class="tk-bk"><small>📖 في الكتاب</small><b>${esc(w.b)}</b></div></div></div>
          <div class="nav"><button class="btn blue big wide" id="nx">${k + 1 < W.length ? 'التالي ←' : 'هيا نلعب'}</button></div>`, k ? a : ['ui/tk_two', a]);
        $('#again').onclick = () => say(a);
        $('#nx').onclick = () => { api.stop(); api.sfx('page'); if (k + 1 < W.length) learn(k + 1); else find(0, SK.talkWords(M(), u, api.rnd)); };
      };
      const find = (r, rounds) => {
        const { u: w, i, opts } = rounds[r], voice = `tk/${w}_f${i}`, all = M()[w].words;
        let wrong = 0, over = false;
        screen(r, rounds.length, `<h2 class="mask">أين الصورة؟</h2><div class="opts three">${opts.map((o) => `<button class="opt" data-k="${o}"><span class="big-emo">${all[o].e}</span><span class="cap tk-cap">؟</span></button>`).join('')}</div>`, r ? voice : ['ui/tk_find', voice]);
        $('#again').onclick = () => say(voice);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          if (+b.dataset.k !== i) { wrong += 1; b.classList.add('no'); api.softTone(); api.wrongHint(b, wrong, $(`.opt[data-k="${i}"]`, view)); after(300, () => say(voice)); return; }
          over = true; b.classList.add('ok'); $('.cap', b).textContent = all[i].b; api.buzz(); api.pop(b);
          say(voice, () => after(600, () => (r + 1 < rounds.length ? find(r + 1, rounds) : finish(u, 0))));
        }));
      };
      learn(0);
    }

    /* ═══ ٢: حكاية قصيرة، وبعدها: من؟ أين؟ ماذا حدث؟ كيف شعر؟ كيف انتهت؟ ═══ */
    function tale(u) {
      const T = M()[u].story, rounds = M()[u].quiz.map((_, i) => ({ u, i, opts: SK.shuffle([0, 1, 2], api.rnd) }));
      read(T.pages.map((p, k) => ({ pic: p.pic, text: p.text, a: `tk/${u}_${k}` })), `tk/${u}_t`, 'سمعتُها ✅', () =>
        ask(rounds, 'tk', (good) => { score(u, good); finish(u, 1); }, { intro: 'ui/tk_quiz' }));
    }

    /* ═══ ٣: أؤلّف — الطفل يختار القطع، والحكاية تتقري له، ويرتّبها، ويحكيها ═══ */
    // أول محطة بيختار البطل والمكان والباقي مفاجأة، وكل محطة بتزوّد اختيار
    function make(u) {
      const B = api.C().tale, mine = SK.taleSlots(u), got = {};
      const pool = (s) => (s === 'end' ? B.end[got.what] : B[s]);
      const part = (s) => ({ ...pool(s)[got[s]], a: s === 'end' ? `tk/b_end${got.what}_${got.end}` : `tk/b_${s}${got[s]}` });
      const strip = () => `<div class="tk-strip">${mine.map((s) => `<span class="${s in got ? 'on' : ''}">${s in got ? pool(s)[got[s]].e : '؟'}</span>`).join('')}</div>`;
      const choose = (r) => {
        const s = mine[r], list = SK.taleOpts(pool(s).length, 3, api.rnd);
        let over = false;
        screen(r, mine.length, `${strip()}<h2 class="mask">${ASK[s][0]}</h2><div class="opts ${list.length === 2 ? 'two' : 'three'} tk-ch">${list.map((o) => `<button class="opt" data-k="${o}"><span class="big-emo">${pool(s)[o].e}</span><span class="cap">${esc(pool(s)[o].l)}</span></button>`).join('')}</div>`, ASK[s][1]);
        $$('.opt', view).forEach((b) => (b.onclick = () => {
          if (over) return;
          over = true; got[s] = +b.dataset.k; b.classList.add('ok'); api.buzz(); api.pop(b);
          say(part(s).a, () => after(350, () => (r + 1 < mine.length ? choose(r + 1) : tellMe())));
        }));
      };
      const tellMe = () => {
        ['who', 'where', 'what', 'feel', 'end'].forEach((s) => { if (!(s in got)) got[s] = Math.floor(api.rnd() * pool(s).length); });
        const P = ['who', 'where', 'what', 'feel', 'end'].map(part);
        read(P.concat([{ ...B.fin, a: 'tk/b_fin' }]).map((x) => ({ pic: x.e, text: x.t, a: x.a })), 'ui/tk_yours', 'حكايتي جميلة ✅', () => order(P));
      };
      const order = (P) => {
        let at = 0, wrong = 0;
        view.innerHTML = `${dots(0, P.length)}<div class="card center"><h2>رتّب حكايتك</h2><div class="tk-row" id="to">${P.map((_, k) => `<div class="slot2"><b>${D(k + 1)}</b></div>`).join('')}</div></div>
          <div class="tk-row" id="fr">${SK.shuffle(P.map((_, k) => k), api.rnd).map((k) => `<button class="spic" data-k="${k}" aria-label="${esc(P[k].l)}">${P[k].e}</button>`).join('')}</div><div id="end"></div>`;
        $$('#fr .spic', view).forEach((b) => (b.onclick = () => {
          if (b.disabled) return;
          const k = +b.dataset.k;
          if (k !== at) { wrong += 1; api.softTone(); api.pop(b); if (SK.hintLevel(wrong) === 'show') $(`#fr .spic[data-k="${at}"]`, view).classList.add('hint'); return; }
          wrong = 0; at += 1; b.disabled = true; b.classList.remove('hint'); b.classList.add('gone');
          const s = $$('#to .slot2', view)[k];
          s.innerHTML = `<button class="spic" aria-label="${esc(P[k].l)}">${P[k].e}</button>`;
          s.firstElementChild.onclick = () => { api.pop(s); say(P[k].a); };
          $$('.lab-dots i', view)[k].classList.add('on'); api.pop(s); api.sfx('step');
          if (at < P.length) return say(P[k].a);
          $('#fr').remove();
          $('#end').innerHTML = `<div class="card center"><div class="story-emo">🗣️</div><h2>الآن احكِها أنت</h2><p class="note">احكِ لماما أو بابا بكلماتك. المس أي صورة لتتذكّرها.</p></div>
            <div class="nav"><button class="btn ghost" id="new">🎲 حكاية أخرى</button><button class="btn big" id="told">حكيتُها ✅</button></div>`;
          $('#new').onclick = () => { api.stop(); make(u); };
          $('#told').onclick = () => finish(u, 2);
          say([P[k].a, 'ui/tk_tell']);
        }));
        say('ui/tk_order');
      };
      choose(0);
    }

    const RUN = [words, tale, make];
    return { map, step: (u, s) => step(RUN, u, s), card, report, skillsHtml };
  }
  root.SedraTalk = { create, STEPS };
})(typeof window !== 'undefined' ? window : globalThis);
