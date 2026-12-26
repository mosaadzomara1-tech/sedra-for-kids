/* العب واكتشف — تجارب مفتوحة في ست غرف بالسحب واللمس والحركة. بلا مؤقّت وبلا خسارة.
   القرارات في logic.js (SK) والواجهة هنا، وapp.js بيمرّر الأدوات المشتركة (صوت، نجوم، احتفال).
   كل حاجة بتتسحب بتشتغل باللمسة كمان: لمسة واحدة = تروح مكانها لوحدها (الأصابع الصغيرة ولوحة المفاتيح). */
(function (root) {
  'use strict';

  // talk = سؤال يفتحه الأهل مع الطفل بعد اللعب (التعلّم الاجتماعي)
  const LABS = {
    pop: { emoji: '🎈', title: 'بالونات الحروف', cls: 'c-red', room: 'words', skill: 'تمييز صوت الحرف وشكله', talk: 'ابحثا معاً عن الحرف نفسه على علبة أو كتاب في البيت.' },
    clap: { emoji: '👏', title: 'صفّق للمقاطع', cls: 'c-orange', room: 'words', skill: 'سماع مقاطع الكلمة', talk: 'صفّقا معاً لأسماء العائلة: كم تصفيقة في اسمك؟' },
    say: { emoji: '🎙️', title: 'قل مثل سدرة', cls: 'c-pink', room: 'words', skill: 'نطق الكلمة وسماع النفس', talk: 'أعد الكلمة بعده بنطق صحيح ومن غير تصحيح مباشر.' },
    house: { emoji: '🏡', title: 'بيت سدرة', cls: 'c-yellow', room: 'life', skill: 'اللعب التخيّلي والحكي', talk: 'قل له: احكِ لي ماذا يحدث في بيت سدرة الآن.' },
    road: { emoji: '🐢', title: 'طريق الأعداد', cls: 'c-green', room: 'nums', skill: 'العدّ للأمام ومقارنة الأعداد', talk: 'العبا لعبة سلّم بأرقام على ورقة، وعُدّا المربعات بصوت.' },
    measure: { emoji: '📏', title: 'كم مكعّباً؟', cls: 'c-sky', room: 'nums', skill: 'قياس الطول بوحدات متساوية بلا فراغات', talk: 'قيسا طول السرير أو الطاولة بخطوات اليد: كم شبراً؟' },
    hops: { emoji: '🐸', title: 'قفزات الضفدع', cls: 'c-teal', room: 'nums', skill: 'العدّ اثنين اثنين وخمسة خمسة', talk: 'عُدّا الأحذية عند الباب زوجاً زوجاً: اثنان، أربعة، ستة…' },
    teens: { emoji: '🔟', title: 'عشرة وكم؟', cls: 'c-purple', room: 'nums', skill: 'فهم الأعداد من ١١ إلى ١٩ كعشرة وآحاد', talk: 'اجمعا عشر ملاعق في كوب، وزيدا عليها: عشرة وثلاثة، كم صارت؟' },
    share: { emoji: '🍪', title: 'قسمة عادلة', cls: 'c-yellow', room: 'nums', skill: 'التوزيع بالتساوي، أساس القسمة', talk: 'دعه يوزّع التمر على العائلة: هل نصيب كل واحد مثل الآخر؟' },
    lineup: { emoji: '🌷', title: 'من الأقصر؟', cls: 'c-pink', room: 'nums', skill: 'المقارنة والترتيب حسب الطول', talk: 'رتّبا الأحذية أو الكتب من الأقصر إلى الأطول.' },
    grow: { emoji: '🐣', title: 'كيف يكبر؟', cls: 'c-green', room: 'think', skill: 'ترتيب الأحداث: أولاً ثم بعد ذلك', talk: 'انظرا إلى صوره وهو رضيع، ورتّباها معاً: ماذا كان أولاً؟' },
    feed: { emoji: '🐰', title: 'أنا جائع', cls: 'c-orange', room: 'nums', skill: 'إعطاء العدد المطلوب بالضبط', talk: 'اطلب منه على السفرة: أعطني ثلاث ملاعق.' },
    mix: { emoji: '🧪', title: 'معمل الألوان', cls: 'c-purple', room: 'lab', skill: 'التجربة والملاحظة', talk: 'اسأله: أي لونين نحتاج لنصنع البرتقالي؟' },
    balance: { emoji: '⚖️', title: 'الميزان', cls: 'c-teal', room: 'nums', skill: 'التساوي وأكثر وأقل', talk: 'احملا شيئين باليدين: أيهما أثقل؟' },
    garden: { emoji: '🌱', title: 'حديقتي', cls: 'c-green', room: 'lab', skill: 'ماذا يحتاج النبات ليكبر', talk: 'ازرعا حبة فول في قطن مبلول وراقباها كل يوم.' },
    float: { emoji: '🛁', title: 'يطفو أم يغوص', cls: 'c-sky', room: 'lab', skill: 'التوقّع ثم التجربة', talk: 'جرّبا في وعاء ماء بحضورك: ملعقة، ثم تفاحة.' },
    build: { emoji: '🚀', title: 'أبني بالأشكال', cls: 'c-blue', room: 'think', skill: 'الأشكال والتفكير المكاني', talk: 'ابحثا عن مثلث ودائرة ومربع في الغرفة.' },
    draw: { emoji: '🖌️', title: 'لوحتي', cls: 'c-pink', room: 'art', skill: 'الرسم الحر والتماثل', talk: 'قل له: احكِ لي عن رسمتك، بدل: ما هذا؟' },
    move: { emoji: '🤸', title: 'تحرّك مع سدرة', cls: 'c-lime', room: 'art', skill: 'المهارات الحركية الكبرى', talk: 'العبا معاً: هو يختار الحركة وأنت تقلّده.' },
    code: { emoji: '🤖', title: 'أبرمج الطريق', cls: 'c-blue', room: 'think', skill: 'ترتيب الخطوات واكتشاف الخطأ', talk: 'اطلب منه أن يوجّهك في الغرفة: خطوة للأمام، ثم يمين.' },
    switch: { emoji: '🔀', title: 'غيّر القاعدة', cls: 'c-red', room: 'think', skill: 'الانتقال من قاعدة إلى أخرى', talk: 'رتّبا الجوارب حسب اللون، ثم أعيدا ترتيبها حسب الحجم.' },
    maze: { emoji: '🧭', title: 'المتاهة', cls: 'c-green', room: 'think', skill: 'التخطيط والتحكم بالإصبع', talk: 'ارسم له متاهة صغيرة على ورقة، ثم يرسم هو لك واحدة.' },
    puzzle: { emoji: '🧩', title: 'تركيب الصور', cls: 'c-purple', room: 'think', skill: 'الجزء والكل', talk: 'قصّ صورة من علبة إلى أربع قطع وركّباها معاً.' },
    dots: { emoji: '✨', title: 'صِل النقاط', cls: 'c-sky', room: 'nums', skill: 'ترتيب الأعداد', talk: 'عدّا درجات السلّم بالترتيب صعوداً ثم نزولاً.' },
    shop: { emoji: '🛒', title: 'الدكان', cls: 'c-orange', room: 'nums', skill: 'الجمع واستعمال النقود', talk: 'دعه يدفع ثمن شيء صغير بنفسه وأنت بجانبه.' },
    dictate: { emoji: '✍️', title: 'اكتب ما تسمع', cls: 'c-teal', room: 'words', skill: 'تحويل أصوات الكلمة إلى حروف', talk: 'قل كلمة قصيرة ببطء، ودعه يكتبها بمكعبات أو بإصبعه على الرمل.' },
    find: { emoji: '🔦', title: 'ابحث بالنور', cls: 'c-purple', room: 'words', skill: 'الاستماع وفهم الكلمة', talk: 'العبا بمصباح في غرفة خافتة: أين الكرسي؟' },
    cook: { emoji: '🥗', title: 'مطبخ سدرة', cls: 'c-lime', room: 'life', skill: 'اتباع الخطوات بالترتيب', talk: 'حضّرا سلطة معاً، ودعه يقول الخطوة التالية.' },
    pack: { emoji: '🧳', title: 'حقيبة الطقس', cls: 'c-teal', room: 'life', skill: 'اختيار ما يناسب الطقس', talk: 'انظرا من النافذة قبل الخروج: ماذا نلبس اليوم؟' },
    clean: { emoji: '🪥', title: 'نظيف ولامع', cls: 'c-sky', room: 'life', skill: 'العناية بالجسم', talk: 'نظّفا الأسنان معاً أمام المرآة صباحاً وقبل النوم.' },
    calm: { emoji: '🌸', title: 'نفس هادئ', cls: 'c-pink', room: 'life', skill: 'تسمية المشاعر وتهدئة النفس', talk: 'عندما يغضب: ابدأ أنت بالنفس الهادئ وسيقلّدك.' },
    signal: { emoji: '🚦', title: 'قف وانطلق', cls: 'c-green', room: 'art', skill: 'الانتباه وإيقاف الحركة عند الإشارة', talk: 'العباها في البيت: امشيا عند «انطلق» وتجمّدا عند «قف».' },
    paint: { emoji: '🎨', title: 'لوّن بالأرقام', cls: 'c-orange', room: 'art', skill: 'مطابقة الرقم والتركيز', talk: 'لوّنا رسمة على الورق، ولكل رقم لون تختارانه.' },
  };
  const ROOMS = [['words', '🔤 حروف وكلمات'], ['nums', '🔢 أعداد ونقود'], ['think', '🧠 أفكّر وأحلّ'], ['lab', '🔬 أجرّب وأكتشف'], ['life', '🏡 حياتي كل يوم'], ['art', '🎨 أبدع وأتحرّك']];
  // مربّع كل شكل جوّه رسمته — عشان القطعة تملا مكانها بالظبط
  const BOX = { circle: '10 10 80 80', square: '14 14 72 72', triangle: '8 10 84 78', rectangle: '5 27 90 46', star: '5 6 90 86', heart: '6 8 88 82' };
  const FLOWERS = ['🌻', '🌷', '🌹', '🌼', '🌸'];
  const PENS = ['#e8564f', '#f59e2b', '#f2c230', '#2bb673', '#3a8dde', '#8b62d9', '#e2609a', '#23313f'];

  function create(api) {
    const { SK, $, $$, view, esc, D } = api;
    let alive = null;                       // رمز الشاشة الحالية: أي مؤقّت قديم بيقف لوحده لما الطفل يخرج
    let leave = null;                       // تنظيف خاص بالشاشة (قفل الميكروفون) لحظة الخروج
    const shown = (id) => id !== 'say' || api.micOn();
    const timers = new Set();
    function open() {
      const me = {};
      alive = me;
      api.onStop(() => { if (alive === me) alive = null; timers.forEach(clearTimeout); timers.clear(); const f = leave; leave = null; if (f) f(); });
      return me;
    }
    const after = (ms, f) => { const me = alive, t = setTimeout(() => { timers.delete(t); if (alive === me && me) f(); }, ms); timers.add(t); return t; };
    const say = (list, then) => { const me = alive; api.play(list, then && (() => { if (alive === me && me) then(); })); };
    const screen = (id, html) => {
      api.setTitle(LABS[id].title);
      view.innerHTML = `<div class="lab lab-${id}">${html}</div>`;
      return $('.lab', view);
    };
    const center = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const inside = (x, y, el, pad = 0) => { const r = el.getBoundingClientRect(); return x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad; };

    /* سحب عام: drop(x,y) بيرجّع true لو القطعة وصلت مكانها، وغير كده بترجع لمكانها بهدوء.
       tap() للّمسة من غير سحب. move(x,y) أثناء السحب. */
    function drag(el, { drop, tap, move }) {
      let sx = 0, sy = 0, on = false, far = false;
      el.classList.add('drg');
      const home = () => { el.classList.add('back-home'); el.style.transform = ''; setTimeout(() => el.classList.remove('back-home'), 260); };
      el.onpointerdown = (e) => {
        if (el.disabled) return;
        on = true; far = false; sx = e.clientX; sy = e.clientY;
        el.setPointerCapture(e.pointerId); el.classList.add('held'); e.preventDefault();
      };
      el.onpointermove = (e) => {
        if (!on) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (!far && Math.hypot(dx, dy) < 9) return;
        far = true;
        el.style.transform = `translate(${dx}px,${dy}px) scale(1.12)`;
        if (move) move(e.clientX, e.clientY);
      };
      const end = (e, cancel) => {
        if (!on) return;
        on = false; el.classList.remove('held');
        if (cancel) return home();
        if (!far) { if (tap) tap(); return; }
        if (!(drop && drop(e.clientX, e.clientY))) home();
      };
      el.onpointerup = (e) => end(e);
      el.onpointercancel = (e) => end(e, true);
      el.onclick = (e) => { if (e.detail === 0 && tap) tap(); };   // لوحة المفاتيح
    }

    // النجمة مرة واحدة في اليوم لكل تجربة: نكافئ الاكتشاف، ومانخلّيش الطفل يكرّر علشان النجوم
    function done(id, emoji, line) {
      const p = api.P(), rec = p.labs || (p.labs = {}), today = SK.dateKey(new Date());
      const r = rec[id] || (rec[id] = { n: 0, day: '' });
      const first = r.day !== today;
      r.n += 1; r.day = today; api.save();
      if (first) api.addStars(1); else api.celebrate();
      const ids = ROOMS.flatMap(([r]) => Object.keys(LABS).filter((k) => LABS[k].room === r && shown(k))), next = ids[(ids.indexOf(id) + 1) % ids.length];
      view.innerHTML = `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div><div class="story-emo">${emoji}</div><h2>أحسنت!</h2><p class="note">${line}</p></div>
        <div class="card talk"><b>🏡 للأهل</b><br>${LABS[id].talk}</div>
        <div class="nav"><button class="btn" data-go="play-i/${id}">🔄 مرة أخرى</button><button class="btn blue" data-go="play-i/${next}">${LABS[next].emoji} التالي</button></div>`;
      say(api.praise());
    }
    const dots = (n, of) => `<div class="lab-dots" aria-label="${n} من ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;

    const run = {};
    const level = (id) => ((api.P().labs || {})[id] || { n: 0 }).n;   // كل مرة يكمّل فيها التجربة، اللي بعدها أصعب شوية

    /* ── بالونات الحروف ── */
    run.pop = () => {
      const NEED = 5, L = api.C().ar_letters;
      const q = SK.popTarget(api.rnd, L.length, api.lastPop); api.lastPop = q.target;
      const ask = ['ui/pl_pop', 'arn/' + q.target];
      screen('pop', `<div class="lab-ask"><button class="ask-l" id="ask" aria-label="اسمع">🔊 <b>${L[q.target].letter}</b></button><div id="dots">${dots(0, NEED)}</div></div>
        <div class="sky" id="sky"></div>`);
      const sky = $('#sky');
      let got = 0, k = 0;
      $('#ask').onclick = () => say(ask);
      const balloon = (still) => {
        const t = SK.popNext(api.rnd, q, k++), b = document.createElement('button');
        b.className = 'balloon'; b.style.setProperty('--c', PENS[k % 7]);
        b.style.left = (still ? 4 + (k % 4) * 24 : 3 + ((k * 37) % 70)) + '%';
        if (still) b.style.top = 4 + Math.floor((k % 8) / 4) * 48 + '%';
        b.innerHTML = `<span>${L[t].letter}</span>`; b.setAttribute('aria-label', 'حرف ' + L[t].name);
        b.onpointerdown = b.onclick = (e) => {
          if (b.dataset.x || (e.type === 'click' && e.detail)) return;
          if (t !== q.target) { say(['arn/' + t]); api.pop(b.firstElementChild); return; }
          b.dataset.x = 1; b.classList.add('burst'); api.buzz();
          const [x, y] = center(b); api.sparkle(x, y);
          setTimeout(() => { b.remove(); if (still && alive) balloon(true); }, 220);
          got += 1; $('#dots').innerHTML = dots(got, NEED);
          if (got >= NEED) { timers.forEach(clearTimeout); timers.clear(); say(['arn/' + t]); after(900, () => done('pop', '🎈', `وجدتَ حرف ${L[t].letter} خمس مرات`)); } else say(['arn/' + t]);
        };
        b.addEventListener('animationend', (e) => { if (e.animationName === 'balloonUp') b.remove(); });
        sky.appendChild(b);
      };
      if (api.calm()) { for (let i = 0; i < 8; i++) balloon(true); } else {
        const loop = () => { if ($$('.balloon', sky).length < 7) balloon(false); after(1050, loop); };
        loop();
      }
      say(ask);
    };

    /* ── أنا جائع: الطفل هو اللي يقرّر إمتى خلص العدّ (مهمة «أعطني العدد») ── */
    run.feed = () => {
      const PETS = [['🐰', '🥕'], ['🐵', '🍌'], ['🐱', '🐟'], ['🐭', '🧀'], ['🐻', '🍯']], ROUNDS = 3;
      let r = 0, last = null;
      const round = () => {
        const n = SK.giveN(api.rnd, r, last), [pet, food] = PETS[(r + Math.floor(api.rnd() * 2) + (last || 0)) % PETS.length];
        last = n;
        let inN = 0;
        const ask = ['ui/pl_feed', 'num/ar' + n];
        screen('feed', `${dots(r, ROUNDS)}
          <div class="feed-top"><button class="want" id="ask" aria-label="اسمع">🔊 <b>${D(n)}</b> ${food}</button><div class="pet" id="pet">${pet}</div></div>
          <div class="plate" id="plate" aria-label="الطبق"></div>
          <div class="tray" id="tray">${Array.from({ length: SK.trayCount(n) }, () => `<button class="food" aria-label="طعام">${food}</button>`).join('')}</div>
          <div class="nav"><button class="btn" id="ok" style="margin:auto">🔔 تفضّل</button></div>`);
        const plate = $('#plate'), tray = $('#tray'), pet$ = $('#pet');
        $('#ask').onclick = () => say(ask);
        const toPlate = (f) => { plate.appendChild(f); f.style.transform = ''; f.classList.remove('back-home'); inN += 1; api.pop(f); say(['num/ar' + inN]); return true; };
        const toTray = (f) => { tray.appendChild(f); f.style.transform = ''; inN -= 1; if (inN) say(['num/ar' + inN]); return true; };
        const isIn = (f) => f.parentNode === plate;
        $$('.food', view).forEach((f) => drag(f, {
          drop: (x, y) => (isIn(f) ? (inside(x, y, plate, 10) ? false : toTray(f)) : (inside(x, y, plate, 24) || inside(x, y, pet$, 10) ? toPlate(f) : false)),
          tap: () => (isIn(f) ? toTray(f) : toPlate(f)),
        }));
        $('#ok').onclick = () => {
          if (inN !== n) { api.softTone(); pet$.className = 'pet no'; after(500, () => { pet$.className = 'pet'; }); say(inN < n ? 'ui/pl_less' : 'ui/pl_much'); return; }
          $('#ok').disabled = true; $$('.food', view).forEach((f) => { f.disabled = true; });
          pet$.className = 'pet yum'; api.buzz();
          // بياكلهم واحدة واحدة والعدّ بصوت سدرة: آخر رقم = العدد كله
          const eat = (i) => {
            const f = $('.food', plate);
            if (!f) { r += 1; const [x, y] = center(pet$); api.sparkle(x, y); after(500, () => (r >= ROUNDS ? done('feed', pet, 'أعطيتَ كل صديق العدد الذي طلبه') : round())); return; }
            f.classList.add('eaten'); say(['num/ar' + i]);
            after(700, () => { f.remove(); eat(i + 1); });
          };
          eat(1);
        };
        say(ask);
      };
      round();
    };

    /* ── معمل الألوان ── */
    run.mix = () => {
      const DROPS = [0, 1, 3, 8], col = api.C().colors, found = new Set();
      const GOALS = [2, 4, 5, 6];
      screen('mix', `<div class="goals" id="goals">${GOALS.map((g) => `<i data-g="${g}">❔</i>`).join('')}</div>
        <div class="potbox"><div class="pot" id="pot"><span class="liq a" id="la"></span><span class="liq b" id="lb"></span><span class="potface" id="pf"></span></div></div>
        <div class="tray drops">${DROPS.map((k) => `<button class="drop" data-k="${k}" style="--c:${col[k].hex}" aria-label="${esc(col[k].ar)}"></button>`).join('')}</div>`);
      const pot = $('#pot'), la = $('#la'), lb = $('#lb'), pf = $('#pf');
      let first = null, busy = false;
      const reset = () => { first = null; busy = false; pot.className = 'pot'; la.style.background = lb.style.background = 'transparent'; pf.textContent = ''; };
      const add = (k) => {
        if (busy || first === k) { if (!busy) say(['color/ar' + k]); return false; }
        if (first == null) { first = k; la.style.background = col[k].hex; pot.className = 'pot one'; say(['color/ar' + k]); return false; }
        const m = SK.mixColors(first, k, col); busy = true;
        lb.style.background = col[k].hex; pot.className = 'pot two';
        say(['color/ar' + k]);
        after(900, () => {
          la.style.background = lb.style.background = m.hex; pot.className = 'pot mixed'; pf.textContent = '😮';
          const [x, y] = center(pot); api.sparkle(x, y);
          if (m.k != null && !found.has(m.k)) { found.add(m.k); const g = $(`[data-g="${m.k}"]`, view); g.style.background = col[m.k].hex; g.textContent = '✓'; api.pop(g); }
          say(m.k != null ? ['ui/pl_became', 'color/ar' + m.k] : ['ui/pl_light'], () => {
            if (found.size === GOALS.length) done('mix', '🎨', 'صنعتَ أربعة ألوان جديدة بنفسك'); else after(700, reset);
          });
          // لو الصوت مقفول، play بيرجع فوراً — reset بمؤقّت كفاية
        });
        return false;                       // القطرة ترجع مكانها جاهزة لتجربة تانية
      };
      $$('.drop', view).forEach((d) => { const k = +d.dataset.k; drag(d, { drop: (x, y) => (inside(x, y, pot, 26) ? add(k) : false), tap: () => add(k) }); });
      say('ui/pl_mix');
    };

    /* ── الميزان: علامة = يعني الكفتين متساويتين ── */
    run.balance = () => {
      const ROUNDS = 3; let r = 0, last = null;
      const round = () => {
        const n = SK.balanceN(api.rnd, r, last); last = n; let m = 0, ok = false;
        screen('balance', `${dots(r, ROUNDS)}
          <div class="scale" id="scale"><div class="beam" id="beam"><div class="pan l"><div class="load">${'<span>🍎</span>'.repeat(n)}</div></div><div class="pan r"><div class="load" id="rp"></div></div></div><div class="post"></div></div>
          <div class="eq" id="eq" dir="ltr"><b>${D(n)}</b><i id="sg">›</i><b id="mn">${D(0)}</b></div>
          <div class="tray"><button class="food big" id="src" aria-label="أضف تفاحة">🍏</button></div>
          <p class="note center">اسحب التفاح الأخضر إلى الكفة الفارغة، والمس تفاحة لتعيدها</p>`);
        const beam = $('#beam'), rp = $('#rp'), box = $('#scale');
        const paint = () => {
          beam.style.setProperty('--a', SK.tilt(n, m) + 'deg');
          $('#mn').textContent = D(m); $('#sg').textContent = m === n ? '=' : m < n ? '›' : '‹';
          $('#eq').classList.toggle('same', m === n);
        };
        const settle = () => {
          const at = m;
          after(1100, () => {               // الطفل لسه بيزوّد؟ نستنى لحد ما يثبت على العدد
            if (ok || m !== at || m !== n) return;
            ok = true; $('#src').disabled = true; r += 1; api.buzz();
            const [x, y] = center($('#eq')); api.sparkle(x, y);
            say(['num/ar' + n, 'ui/pl_equal'], () => after(500, () => (r >= ROUNDS ? done('balance', '⚖️', 'جعلتَ الكفتين متساويتين') : round())));
          });
        };
        const add = () => {
          if (ok || m >= 10) return false;
          const s = document.createElement('button'); s.textContent = '🍏'; s.setAttribute('aria-label', 'أعد التفاحة');
          s.onclick = () => { if (ok) return; s.remove(); m -= 1; paint(); if (m) say(['num/ar' + m]); settle(); };
          rp.appendChild(s); m += 1; paint(); api.pop(s); say(['num/ar' + m]); settle(); return false;
        };
        drag($('#src'), { drop: (x, y) => (inside(x, y, box, 10) ? add() : false), tap: add });
        paint(); if (!r) say('ui/pl_balance');
      };
      round();
    };

    /* ── حديقتي: بذرة ← ماء ← شمس ← زهرة، والحديقة بتفضل محفوظة ── */
    run.garden = () => {
      const p = api.P(), G = p.garden || (p.garden = []);
      const TOOL = { seed: ['🌰', 'pl_seed'], water: ['🚿', 'pl_water'], sun: ['☁️', 'pl_sun'] };
      const flower = FLOWERS[G.length % FLOWERS.length];
      let st = 0, wet = 0;
      screen('garden', `<div class="yard" id="yard" data-st="0"><div class="sun">☀️</div><button class="cloud" id="cloud" aria-label="الغيمة">☁️</button>
          <div class="rain" id="rain">${'<i></i>'.repeat(6)}</div>
          <div class="plant" id="plant"><span class="stem"></span><span class="leaf l1"></span><span class="leaf l2"></span><span class="flw">${flower}</span></div>
          <div class="soil" id="soil"><span class="seed">🌰</span></div></div>
        <div class="tray" id="tools"></div>
        ${G.length ? `<div class="mygarden" aria-label="زهوري">${G.map((f) => `<span>${f}</span>`).join('')}</div>` : ''}`);
      const yard = $('#yard'), tools = $('#tools'), soil = $('#soil'), plant = $('#plant');
      const step = (k) => { st = k; yard.dataset.st = k; const t = ['seed', 'water', 'sun'][k]; if (t) show(t); };
      const show = (t) => {
        say('ui/' + TOOL[t][1]);
        if (t === 'sun') {
          tools.innerHTML = '<p class="note">👆 حرّك الغيمة</p>';
          const c = $('#cloud'); c.classList.add('hint');
          const away = () => { if (st !== 2) return true; c.classList.add('gone'); yard.classList.add('sunny'); step(3); after(1300, bloom); return true; };
          drag(c, { drop: (x) => Math.abs(x - yard.getBoundingClientRect().left - yard.clientWidth * 0.24) > yard.clientWidth * 0.22 && away(), tap: away });
          return;
        }
        tools.innerHTML = `<button class="food big" id="tool" aria-label="${t === 'seed' ? 'البذرة' : 'رشّاش الماء'}">${TOOL[t][0]}</button>`;
        const el = $('#tool');
        if (t === 'seed') {
          const plantIt = () => { if (st) return true; el.remove(); api.buzz(); step(0.5); yard.dataset.st = 'seeded'; after(900, () => step(1)); return true; };
          drag(el, { drop: (x, y) => (inside(x, y, yard) ? plantIt() : false), tap: plantIt });
          return;
        }
        // الماء بيتجمّع طول ما الرشّاش فوق التراب — النبتة بتطلع قدّام عينه
        const pour = (d) => {
          if (st !== 1) return;
          wet = Math.min(1, wet + d); yard.classList.add('wet'); yard.style.setProperty('--w', wet);
          clearTimeout(yard._r); yard._r = setTimeout(() => yard.classList.remove('wet'), 350);
          if (wet >= 1) { el.remove(); yard.classList.remove('wet'); step(2); }
        };
        drag(el, { move: (x, y) => { if (inside(x, y, yard)) pour(0.022); }, drop: () => false, tap: () => pour(0.26) });
      };
      const bloom = () => {
        yard.dataset.st = 4;
        const [x, y] = center(plant); api.sparkle(x, y - 60);
        G.push(flower); while (G.length > 24) G.shift(); api.save();
        say('ui/pl_grown', () => after(900, () => done('garden', flower, `زهور حديقتك: ${D(G.length)}`)));
      };
      step(0);
    };

    /* ── يطفو أم يغوص: توقّع الأول، وبعدين شوف ── */
    run.float = () => {
      const items = SK.floatSet(api.rnd); let i = 0, right = 0, busy = false;
      screen('float', `<div id="dots">${dots(0, items.length)}</div>
        <div class="tank" id="tank"><div class="water-b"></div><span class="thing" id="thing"></span></div>
        <div class="nav pred"><button class="btn blue" data-p="1"><span>⬆️</span> يطفو</button><button class="btn orange" data-p="0"><span>⬇️</span> يغوص</button></div>`);
      const tank = $('#tank'), btns = $$('[data-p]', view);
      const next = () => {
        busy = false; btns.forEach((b) => { b.disabled = false; b.classList.remove('hint'); });
        const t = document.createElement('span'); t.className = 'thing now'; t.textContent = items[i].e; tank.appendChild(t);
      };
      $('#thing').remove();
      btns.forEach((b) => (b.onclick = () => {
        if (busy) return; busy = true;
        const it = items[i], guess = b.dataset.p === '1', el = $('.thing.now', tank);
        btns.forEach((x) => { x.disabled = true; }); b.classList.add('hint');
        el.classList.remove('now'); el.classList.add(it.f ? 'floats' : 'sinks'); el.style.setProperty('--x', 8 + i * 15 + '%');
        after(1500, () => {
          i += 1; $('#dots').innerHTML = dots(i, items.length);
          if (guess === it.f) { right += 1; api.sparkle(...center(el)); }
          say(it.f ? 'ui/pl_floats' : 'ui/pl_sinks', () => after(500, () => (i >= items.length
            ? done('float', '🛁', `توقّعتَ ${D(right)} من ${D(items.length)}، والتجربة علّمتنا الباقي`) : next())));
        });
      }));
      next(); say('ui/pl_float');
    };

    /* ── أبني بالأشكال ── */
    run.build = () => {
      const shapes = api.C().shapes, sc = SK.buildScene(api.rnd, api.lastBuild); api.lastBuild = sc.id;
      const art = (pc, ghost) => `<svg viewBox="${BOX[pc.s]}" preserveAspectRatio="none" aria-hidden="true"><g fill="${ghost ? '#d5e2ea' : pc.c}">${api.SHAPE_SVG[pc.s]}</g></svg>`;
      const idx = (s) => shapes.findIndex((x) => x.id === s);
      screen('build', `<div class="board" id="board">${sc.parts.map((pc, k) => `<span class="slot-s" data-k="${k}" style="left:${pc.x}%;top:${pc.y}%;width:${pc.w}%;height:${pc.h}%">${art(pc, true)}</span>`).join('')}</div>
        <div class="tray parts">${SK.shuffle(sc.parts.map((_, k) => k), api.rnd).map((k) => { const pc = sc.parts[k], z = 62 / Math.max(pc.w, pc.h);
    return `<button class="part" data-k="${k}" aria-label="${esc(shapes[idx(pc.s)].ar)}"><span style="width:${pc.w * z}px;height:${pc.h * z}px">${art(pc)}</span></button>`; }).join('')}</div>`);
      const slots = $$('.slot-s', view); let left = sc.parts.length;
      const put = (btn, pc, slot) => {
        slot.innerHTML = art(pc); slot.classList.add('full'); btn.remove(); left -= 1; api.buzz(); api.pop(slot);
        const last = !left;
        if (last) { $('#board').classList.add('go-' + sc.id); api.sparkle(...center($('#board'))); }
        say(['shape/ar' + idx(pc.s)], () => { if (last) after(1500, () => done('build', sc.e, `بنيتَ ${sc.name} من الأشكال`)); });
        return true;
      };
      $$('.part', view).forEach((b) => {
        const pc = sc.parts[+b.dataset.k];
        const fits = () => slots.filter((s) => !s.classList.contains('full') && sc.parts[+s.dataset.k].s === pc.s);
        // مكان من نفس الشكل: الأقرب للإصبع أولاً. مقاس القطعة بيتبع المكان
        drag(b, {
          drop: (x, y) => { const s = fits().filter((q) => inside(x, y, q, 34)).sort((a, z) => Math.hypot(x - center(a)[0], y - center(a)[1]) - Math.hypot(x - center(z)[0], y - center(z)[1]))[0];
            if (!s) { api.softTone(); return false; } return put(b, Object.assign({}, sc.parts[+s.dataset.k]), s); },
          tap: () => { say(['shape/ar' + idx(pc.s)]); fits().forEach((s) => { s.classList.add('hint'); after(1300, () => s.classList.remove('hint')); }); },
        });
        b.onclick = (e) => { if (e.detail === 0) { const s = fits()[0]; put(b, sc.parts[+s.dataset.k], s); } };
      });
      say('ui/pl_build');
    };

    /* ── لوحتي: رسم حر ومرآة ── */
    run.draw = () => {
      let color = PENS[4], size = 1, mirror = false; const undo = [];
      screen('draw', `<div class="paper"><canvas id="cv" aria-label="لوحة الرسم"></canvas></div>
        <div class="pens">${PENS.map((c) => `<button class="pen ${c === color ? 'on' : ''}" data-c="${c}" style="--c:${c}" aria-label="لون"></button>`).join('')}</div>
        <div class="nav tools"><button class="btn ghost" id="sz" aria-label="سُمك القلم">✏️</button><button class="btn ghost" id="mr" aria-pressed="false">🦋 مرآة</button><button class="btn ghost" id="un" aria-label="تراجع">↩️</button><button class="btn" id="fin">🖼️ انتهيت</button></div>`);
      const cv = $('#cv'), w = cv.getBoundingClientRect().width, dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = cv.height = Math.round(w * dpr);
      const W = cv.width, x = cv.getContext('2d'); x.lineCap = x.lineJoin = 'round';
      const pts = new Map();
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * W) / r.height]; };
      const line = (a, b) => {
        x.strokeStyle = color; x.lineWidth = W * [0.012, 0.028, 0.06][size];
        const seg = (f) => { x.beginPath(); x.moveTo(f(a[0]), a[1]); x.lineTo(f(b[0]) + 0.01, b[1]); x.stroke(); };
        seg((v) => v); if (mirror) seg((v) => W - v);
      };
      cv.onpointerdown = (e) => { if (!pts.size) { undo.push(x.getImageData(0, 0, W, W)); if (undo.length > 6) undo.shift(); } cv.setPointerCapture(e.pointerId); const p = pos(e); pts.set(e.pointerId, p); line(p, p); };
      cv.onpointermove = (e) => { const a = pts.get(e.pointerId); if (!a) return; const b = pos(e); line(a, b); pts.set(e.pointerId, b); };
      cv.onpointerup = cv.onpointercancel = (e) => pts.delete(e.pointerId);
      $$('.pen', view).forEach((b) => (b.onclick = () => { color = b.dataset.c; $$('.pen', view).forEach((o) => o.classList.toggle('on', o === b)); }));
      $('#sz').onclick = () => { size = (size + 1) % 3; $('#sz').textContent = ['✏️', '🖍️', '🖌️'][size]; };
      $('#sz').textContent = '🖍️';
      $('#mr').onclick = () => { mirror = !mirror; $('#mr').setAttribute('aria-pressed', mirror); $('#mr').classList.toggle('blue', mirror); $('#mr').classList.toggle('ghost', !mirror); $('.paper', view).classList.toggle('mir', mirror); if (mirror) say('ui/pl_mirror'); };
      $('#un').onclick = () => { const im = undo.pop(); if (im) x.putImageData(im, 0, 0); };
      $('#fin').onclick = () => {
        if (!undo.length) { say('ui/pl_draw'); return; }
        const url = cv.toDataURL('image/png');          // للعرض في إطار بس — مابتتحفظش ومابتخرجش من الجهاز
        done('draw', '🖼️', 'رسمة جميلة من صنعك');
        const im = new Image(); im.src = url; im.className = 'framed'; im.alt = 'رسمتك'; $('.story-emo', view).replaceWith(im);
      };
      say('ui/pl_draw');
    };

    /* ── تحرّك مع سدرة ── */
    run.move = () => {
      const M = SK.shuffle(api.C().moves.map((_, k) => k), api.rnd).slice(0, 5); let i = 0;
      const next = () => {
        const mv = api.C().moves[M[i]];
        screen('move', `${dots(i, M.length)}<div class="stage-m"><div class="buddy" id="buddy" data-s="move" aria-hidden="true">${api.TOON}</div><span class="mv-emo">${mv.emoji}</span></div>
          <button class="btn ghost mv-say" id="ask">🔊 ${esc(mv.text)}</button>
          <div class="nav"><button class="btn" id="did" style="margin:auto">🙋 فعلتُها</button></div>`);
        const go = () => { api.toonMove(mv.move, 3600); };
        const show = () => { say('mov/' + M[i]); go(); };
        $('#ask').onclick = show; show();
        const again = () => after(4200, () => { go(); again(); }); again();
        $('#did').onclick = (e) => {
          $('#did').disabled = true; timers.forEach(clearTimeout); timers.clear();
          const [x, y] = center(e.currentTarget); api.sparkle(x, y); api.buzz(); i += 1;
          if (i >= M.length) return done('move', '🤸', 'تحرّكتَ خمس حركات مع سدرة');
          say(api.praise(), () => after(200, next));
        };
      };
      next();
    };

    /* ── أبرمج الطريق: رتّب الأسهم، شغّل، صلّح الغلطة وجرّب تاني ── */
    run.code = () => {
      const ROUNDS = 3, MAX = 10, ARROW = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' }, NAME = { up: 'فوق', down: 'تحت', left: 'يسار', right: 'يمين' };
      let r = 0;
      const round = () => {
        const q = SK.codeLevel(api.rnd, level('code') + r), z = 100 / q.n, prog = [];
        const at = (c) => `left:${(c % q.n) * z}%;top:${Math.floor(c / q.n) * z}%;width:${z}%;height:${z}%`;
        screen('code', `${dots(r, ROUNDS)}
          <div class="gridb" style="--n:${q.n}">${q.block.map((c) => `<span class="gc" style="${at(c)}">🌳</span>`).join('')}<span class="gc goal" style="${at(q.goal)}">⭐</span>
            <span class="gc hero" id="hero" style="${at(q.start)}"><img src="img/sedra-face.webp" alt="سدرة"></span></div>
          <div class="prog" id="prog" aria-label="خطواتي"></div>
          <div class="arrows">${Object.keys(ARROW).map((d) => `<button class="arw a-${d}" data-d="${d}" aria-label="${NAME[d]}">${ARROW[d]}</button>`).join('')}<button class="btn go" id="goB" aria-label="ابدأ">▶️</button></div>`);
        const hero = $('#hero'), box = $('#prog'); let busy = false;
        const place = (c) => { hero.style.left = (c % q.n) * z + '%'; hero.style.top = Math.floor(c / q.n) * z + '%'; };
        const paint = () => {
          box.innerHTML = prog.map((d, i) => `<button class="stepb" data-i="${i}" aria-label="احذف ${NAME[d]}">${ARROW[d]}</button>`).join('') || '<span class="note">خطوات سدرة تظهر هنا</span>';
          $$('.stepb', box).forEach((b) => (b.onclick = () => { if (busy) return; prog.splice(+b.dataset.i, 1); paint(); }));
        };
        $$('.arw', view).forEach((b) => (b.onclick = () => { if (busy || prog.length >= MAX) return; prog.push(b.dataset.d); paint(); api.pop(box.lastElementChild); api.buzz(); }));
        $('#goB').onclick = () => {
          if (busy) return;
          if (!prog.length) { say('ui/pl_code'); return; }
          busy = true;
          const res = SK.runCode(q, prog), marks = $$('.stepb', box);
          const walk = (i) => {
            marks.forEach((m, k) => m.classList.toggle('on', k === i));
            if (i < res.steps.length) {
              if (res.steps[i].bump) { hero.classList.add('bump'); api.softTone(); marks[i].classList.add('bad'); after(600, () => hero.classList.remove('bump')); } else place(res.steps[i].at);
              after(560, () => walk(i + 1)); return;
            }
            if (res.ok) { api.sparkle(...center(hero)); api.buzz(); r += 1; say(api.praise()); after(1500, () => (r >= ROUNDS ? done('code', '🚀', 'كتبتَ خطوات صحيحة وأوصلتَ سدرة ثلاث مرات') : round())); return; }
            say(res.bump ? 'ui/pl_bump' : 'ui/pl_short');
            after(1100, () => { place(q.start); busy = false; });   // الخطوات بتفضل زي ما هي علشان يصلّحها
          };
          walk(0);
        };
        paint(); if (!r) say('ui/pl_code');
      };
      round();
    };

    /* ── المتاهة: الأرنب بيمشي ورا الإصبع جوّه الممرات بس ── */
    run.maze = () => {
      const n = SK.mazeSize(level('maze')), m = SK.maze(api.rnd, n), end = n * n - 1, Z = 100 / n;
      let at = 0, over = false; const trail = [0];
      const wall = (x1, y1, x2, y2) => `M${x1} ${y1}L${x2} ${y2}`; let d = '';
      for (let c = 0; c < n * n; c++) {
        const x = (c % n) * Z, y = Math.floor(c / n) * Z;
        if (c % n < n - 1 && !m.can(c, c + 1)) d += wall(x + Z, y, x + Z, y + Z);
        if (c < n * (n - 1) && !m.can(c, c + n)) d += wall(x, y + Z, x + Z, y + Z);
      }
      screen('maze', `<div class="mazeb" id="mz" style="--n:${n}"><svg viewBox="0 0 100 100" aria-hidden="true"><polyline id="tr" points=""/><path d="${d}"/></svg>
          <span class="gc goal" style="left:${(n - 1) * Z}%;top:${(n - 1) * Z}%;width:${Z}%;height:${Z}%">🥕</span><span class="gc hero" id="hero" style="left:0;top:0;width:${Z}%;height:${Z}%">🐰</span></div>
        <div class="arrows">${[['up', '⬆️', 'فوق'], ['down', '⬇️', 'تحت'], ['left', '⬅️', 'يسار'], ['right', '➡️', 'يمين']].map(([k, e, t]) => `<button class="arw a-${k}" data-d="${k}" aria-label="${t}">${e}</button>`).join('')}</div>`);
      const box = $('#mz'), hero = $('#hero');
      const step = (c) => {
        at = c; hero.style.left = (c % n) * Z + '%'; hero.style.top = Math.floor(c / n) * Z + '%';
        if (trail.length > 1 && trail[trail.length - 2] === c) trail.pop(); else trail.push(c);
        $('#tr').setAttribute('points', trail.map((t) => `${((t % n) + 0.5) * Z},${(Math.floor(t / n) + 0.5) * Z}`).join(' '));
        if (c === end && !over) { over = true; api.sparkle(...center(hero)); api.buzz(); say(api.praise()); after(1500, () => done('maze', '🥕', 'أوصلتَ الأرنب إلى الجزرة')); }
      };
      const follow = (e) => {
        if (over || !box._on) return;
        const b = box.getBoundingClientRect(), c = Math.floor(((e.clientX - b.left) / b.width) * n), r = Math.floor(((e.clientY - b.top) / b.height) * n);
        if (c < 0 || r < 0 || c >= n || r >= n) return;
        const path = SK.shortest(n, at, r * n + c, m.can);
        if (path && path.length <= 3) path.forEach((x) => { if (!over) step(x); });   // الإصبع السريع مايضيعش، والقفز فوق الحيطان ممنوع
      };
      box.onpointerdown = (e) => { box._on = true; box.setPointerCapture(e.pointerId); follow(e); };
      box.onpointermove = follow; box.onpointerup = box.onpointercancel = () => { box._on = false; };
      $$('.arw', view).forEach((b) => (b.onclick = () => { const c = SK.stepCell(n, at, b.dataset.d); if (over) return; if (c == null || !m.can(at, c)) { api.pop(hero.firstElementChild || hero); return; } step(c); }));
      say('ui/pl_maze');
    };

    /* ── تركيب الصور: الصورة مرسومة على الجهاز، ٤ قطع وبعدين ٩ ── */
    const PICS = [
      { face: 1, bg: ['#ffd9e8', '#fff3c9'], name: 'صورة سدرة' },
      { bg: ['#9fdcff', '#8fd37f'], name: 'المزرعة', put: [['☀️', 82, 18, 24], ['🏡', 26, 44, 38], ['🐄', 72, 66, 34], ['🐑', 34, 82, 24], ['🌳', 92, 44, 26], ['🐥', 60, 90, 14]] },
      { bg: ['#8fd8ff', '#1f6fc4'], name: 'البحر', put: [['⛵', 30, 18, 30], ['🐳', 68, 46, 42], ['🐠', 24, 60, 24], ['🐙', 46, 84, 28], ['🐚', 86, 88, 18], ['☁️', 80, 14, 24]] },
      { bg: ['#1d2550', '#5a3f94'], name: 'الفضاء', put: [['🚀', 44, 46, 46], ['🌍', 82, 78, 32], ['🌙', 80, 20, 28], ['⭐', 16, 18, 18], ['🪐', 18, 80, 30], ['⭐', 56, 88, 12]] },
    ];
    run.puzzle = () => {
      const lv = level('puzzle'), pic = PICS[lv % PICS.length], n = lv < 2 ? 2 : 3, S = 720;
      const cv = document.createElement('canvas'); cv.width = cv.height = S; const x = cv.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, pic.bg[0]); g.addColorStop(1, pic.bg[1]); x.fillStyle = g; x.fillRect(0, 0, S, S);
      const start = () => {
        const url = cv.toDataURL('image/jpeg', 0.9);
        const tile = (k) => `background-image:url(${url});background-size:${n * 100}% ${n * 100}%;background-position:${((k % n) / (n - 1)) * 100}% ${(Math.floor(k / n) / (n - 1)) * 100}%`;
        const all = Array.from({ length: n * n }, (_, k) => k); let left = n * n;
        screen('puzzle', `<div class="pzl" id="pzl" style="--n:${n}"><img src="${url}" alt="">${all.map((k) => `<span class="cellp" data-k="${k}"></span>`).join('')}</div>
          <div class="tray pieces" style="--n:${n}">${SK.shuffle(all, api.rnd).map((k) => `<button class="piece" data-k="${k}" aria-label="قطعة" style="${tile(k)}"></button>`).join('')}</div>`);
        const slots = $$('.cellp', view);
        const put = (b, k) => {
          slots[k].style.cssText = tile(k); slots[k].classList.add('full'); b.remove(); left -= 1; api.buzz(); api.pop(slots[k]);
          if (left) return true;
          $('#pzl').classList.add('whole'); api.sparkle(...center($('#pzl'))); say(api.praise());
          after(1900, () => { done('puzzle', '🧩', 'ركّبتَ ' + pic.name); const im = new Image(); im.src = url; im.alt = pic.name; im.className = 'framed'; $('.story-emo', view).replaceWith(im); $('.face-talk', view).remove(); });
          return true;
        };
        $$('.piece', view).forEach((b) => { const k = +b.dataset.k;
          drag(b, {
            drop: (px, py) => { if (inside(px, py, slots[k], 14)) return put(b, k); if (inside(px, py, $('#pzl'))) api.softTone(); return false; },
            tap: () => { slots[k].classList.add('hint'); after(1300, () => slots[k].classList.remove('hint')); },
          });
          b.onclick = (e) => { if (e.detail === 0) put(b, k); };
        });
        say('ui/pl_puzzle');
      };
      if (!pic.face) {
        x.textAlign = 'center'; x.textBaseline = 'middle';
        pic.put.forEach(([e, px, py, z]) => { x.font = `${(z / 100) * S}px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif`; x.fillText(e, (px / 100) * S, (py / 100) * S); });
        start(); return;
      }
      const me = alive, im = new Image();
      im.onload = im.onerror = () => { if (alive !== me) return; if (im.width) { const h = S * 0.94, w = (im.width / im.height) * h; x.drawImage(im, (S - w) / 2, S - h, w, h); } start(); };
      im.src = 'img/sedra-face.webp';
    };

    /* ── صِل النقاط: الأعداد بالترتيب ترسم صورة ── */
    run.dots = () => {
      const q = SK.DOTS[level('dots') % SK.DOTS.length], N = q.pts.length; let k = 0;
      screen('dots', `<div class="dotb" id="db"><svg viewBox="0 0 100 100" aria-hidden="true"><polygon id="fill" points="${q.pts.join(' ')}" fill="${q.c}"/><polyline id="ln" points=""/></svg>
        ${q.pts.map(([x, y], i) => `<button class="dotn ${i ? '' : 'next'}" data-i="${i}" style="left:${x}%;top:${y}%">${D(i + 1)}</button>`).join('')}<span class="dote">${q.e}</span></div>`);
      const box = $('#db'), all = $$('.dotn', box);
      const hit = (i, soft) => {
        if (k >= N || i < k) return;
        if (i !== k) { if (!soft) { api.softTone(); say(['num/ar' + (k + 1)]); api.pop(all[k].firstElementChild || all[k]); } return; }
        all[k].classList.remove('next'); all[k].classList.add('on'); k += 1; api.buzz();
        $('#ln').setAttribute('points', q.pts.slice(0, k).concat(k === N ? [q.pts[0]] : []).join(' '));
        if (k < N) { all[k].classList.add('next'); say(['num/ar' + k]); return; }
        box.classList.add('full'); api.sparkle(...center(box));
        say(['num/ar' + k, api.praise()]); after(2300, () => done('dots', q.e, `وصلتَ ${D(N)} نقاط ورسمتَ ${q.name}`));
      };
      all.forEach((b, i) => { b.onclick = (e) => { if (e.detail === 0) hit(i); }; });
      const at = (e, soft) => { const i = all.findIndex((b) => inside(e.clientX, e.clientY, b, soft ? 0 : 6)); if (i >= 0) hit(i, soft); };
      box.onpointerdown = (e) => { box._on = true; at(e); };
      box.onpointermove = (e) => { if (box._on) at(e, true); };          // السحب من نقطة لنقطة شغّال برضه
      box.onpointerup = box.onpointercancel = box.onpointerleave = () => { box._on = false; };
      say(['ui/pl_dots']);
    };

    /* ── الدكان: يجمع النقود لحد الثمن ── */
    run.shop = () => {
      const ROUNDS = 3, COINS = [1, 2, 5], goods = SK.shuffle(SK.GOODS, api.rnd); let r = 0, last = null;
      const round = () => {
        const n = SK.priceN(api.rnd, r, level('shop'), last), g = goods[r]; last = n; let sum = 0;
        const ask = ['ui/pl_shop', 'num/ar' + n];
        const coin = (v, id) => `<button class="coin v${v}" ${id} data-v="${v}" aria-label="${v} ريال"><b>${D(v)}</b><small>ريال</small></button>`;
        screen('shop', `${dots(r, ROUNDS)}
          <div class="stall"><div class="awn"></div><div class="goods" id="gd">${g}</div><button class="price" id="ask" aria-label="اسمع الثمن">🔊 <b>${D(n)}</b> ريال</button></div>
          <div class="counter" id="ct"><span class="sum" id="sum">${D(0)}</span><div class="pay" id="pay"></div></div>
          <div class="tray coins">${COINS.map((v) => coin(v, '')).join('')}</div>
          <div class="nav"><button class="btn" id="ok" style="margin:auto">🛒 أدفع</button></div>`);
        const ct = $('#ct'), pay = $('#pay'); let shut = false;
        const paint = () => { $('#sum').textContent = D(sum); api.pop($('#sum')); if (sum && sum <= 20) say(['num/ar' + sum]); };
        const add = (v) => {
          if (shut || pay.children.length >= 12 || sum + v > 20) return false;
          pay.insertAdjacentHTML('beforeend', coin(v, '')); const c = pay.lastElementChild; sum += v; paint(); api.buzz();
          c.onclick = () => { if (shut) return; c.remove(); sum -= v; paint(); };
          return false;
        };
        $$('.coins .coin', view).forEach((c) => { const v = +c.dataset.v; drag(c, { drop: (x, y) => (inside(x, y, ct, 24) ? add(v) : false), tap: () => add(v) }); });
        $('#ask').onclick = () => say(ask);
        $('#ok').onclick = () => {
          if (shut) return;
          if (sum !== n) { api.softTone(); say(sum < n ? 'ui/pl_pay_less' : 'ui/pl_pay_much'); return; }
          shut = true; r += 1; $('#gd').classList.add('sold'); api.sparkle(...center($('#gd'))); say('ui/pl_thanks');
          after(2300, () => (r >= ROUNDS ? done('shop', '🛒', 'دفعتَ الثمن الصحيح ثلاث مرات') : round()));
        };
        say(ask);
      };
      round();
    };

    /* ── ابحث بالنور: يسمع الكلمة ويدوّر عليها في الضلمة ── */
    run.find = () => {
      const ROUNDS = 4, W = api.C().world, pool = ['animals', 'home'].flatMap((id) => W.find((w) => w.id === id).items.map((it, k) => ({ e: it[0], w: it[1], a: `wld/${id}_${k}` })));
      const pick = SK.shuffle(pool, api.rnd).slice(0, 8), spots = SK.shuffle([[14, 16], [48, 12], [84, 18], [28, 46], [68, 44], [14, 78], [50, 80], [86, 76]], api.rnd); let r = 0;
      screen('find', `<div class="lab-ask"><button class="ask-l" id="ask" aria-label="اسمع">🔊 <span id="fw"></span></button><div id="dots">${dots(0, ROUNDS)}</div></div>
        <div class="dark" id="dk">${pick.map((p, i) => `<button class="hid" data-i="${i}" style="left:${spots[i][0]}%;top:${spots[i][1]}%" aria-label="${esc(p.w)}">${p.e}</button>`).join('')}<i class="night"></i></div>`);
      const dk = $('#dk'), ask = () => say(['ui/pl_find', pick[r].a]);
      const light = (e) => { const b = dk.getBoundingClientRect(); dk.style.setProperty('--x', e.clientX - b.left + 'px'); dk.style.setProperty('--y', e.clientY - b.top + 'px'); dk._p = [e.clientX, e.clientY]; };
      const turn = () => { $('#fw').textContent = pick[r].w; ask(); };
      const hit = (i) => {
        if (dk._busy) return; const b = $$('.hid', dk)[i];
        if (i !== r) { if (i > r) say([pick[i].a]); return; }
        dk._busy = true; b.classList.add('found'); api.sparkle(...center(b)); api.buzz(); r += 1; $('#dots').innerHTML = dots(r, ROUNDS);
        say([pick[i].a, api.praise()]);
        if (r >= ROUNDS) { dk.classList.add('day'); after(2600, () => done('find', '🔦', 'سمعتَ أربع كلمات ووجدتَها في الظلام')); return; }
        after(2000, () => { dk._busy = false; turn(); });
      };
      dk.onpointerdown = dk.onpointermove = light;
      dk.onpointerup = (e) => { light(e); const i = $$('.hid', dk).findIndex((b) => inside(e.clientX, e.clientY, b, 4)); if (i >= 0) hit(i); };
      $$('.hid', dk).forEach((b, i) => { b.onclick = (e) => { if (e.detail === 0) hit(i); }; });
      $('#ask').onclick = ask; turn();
    };

    /* ── مطبخ سدرة: نغسل الأيدي، نتبع الخطوات بالترتيب، ونقلّب ── */
    run.cook = () => {
      const q = SK.RECIPES[level('cook') % SK.RECIPES.length]; let k = 0, mix = 0, st = 'wash';
      screen('cook', `<div class="recipe" id="rc"><i class="on">🧼</i>${q.items.map((e) => `<i>${e}</i>`).join('')}<i>🥄</i></div>
        <div class="kitchen"><div class="bowl" id="bw"><span class="inb" id="inb"></span></div></div><div class="tray" id="tr"></div>`);
      const tr = $('#tr'), bw = $('#bw'), inb = $('#inb'), marks = $$('#rc i', view);
      const mark = (i) => marks.forEach((m, j) => { m.classList.toggle('ok', j < i); m.classList.toggle('on', j === i); });
      const items = () => {
        st = 'add'; mark(1); say('ui/pl_recipe');
        tr.innerHTML = SK.shuffle([...q.items, ...q.odd], api.rnd).map((e) => `<button class="food" data-e="${e}" aria-label="${e}">${e}</button>`).join('');
        $$('.food', tr).forEach((f) => {
          const add = () => {
            if (f.dataset.e !== q.items[k]) { api.softTone(); marks[k + 1].classList.remove('beat'); void marks[k + 1].offsetWidth; marks[k + 1].classList.add('beat'); return false; }
            k += 1; f.remove(); api.buzz(); const s = document.createElement('span'); s.textContent = f.dataset.e; inb.appendChild(s); api.pop(bw); say(['num/ar' + k]); mark(k + 1);
            if (k === q.items.length) after(900, stir);
            return true;
          };
          drag(f, { drop: (x, y) => (inside(x, y, bw, 24) ? add() : false), tap: add });
        });
      };
      const stir = () => {
        st = 'stir'; say('ui/pl_stir'); tr.innerHTML = '<button class="food big" id="sp" aria-label="الملعقة">🥄</button>';
        let lx = null, ly = null;
        const turn = (d) => {
          if (st !== 'stir') return; mix = Math.min(1, mix + d); inb.style.transform = `rotate(${mix * 1080}deg)`; bw.style.setProperty('--m', mix);
          if (mix < 1) return;
          st = 'end'; mark(marks.length); tr.innerHTML = ''; inb.style.transform = ''; inb.innerHTML = `<span class="cdish">${q.e}</span>`; api.sparkle(...center(bw)); api.buzz();
          say('ui/pl_ready', () => after(700, () => done('cook', q.e, 'أعددتَ ' + q.name + ' خطوة بعد خطوة')));
        };
        drag($('#sp'), { move: (x, y) => { if (inside(x, y, bw, 20)) { if (lx != null) turn(Math.hypot(x - lx, y - ly) / 900); lx = x; ly = y; } }, drop: () => { lx = null; return false; }, tap: () => turn(0.25) });
      };
      tr.innerHTML = '<button class="food big" id="soap" aria-label="اغسل يديك">🧼</button><span class="hands" id="hd">🙌</span>';
      say('ui/pl_wash');
      const wash = () => { if (st !== 'wash') return true; st = 'w2'; $('#hd').classList.add('washed'); $('#soap').remove(); api.sparkle(...center($('#hd'))); api.buzz(); after(1300, items); return true; };
      drag($('#soap'), { drop: (x, y) => (inside(x, y, $('#hd'), 30) ? wash() : false), tap: wash });
    };

    /* ── حقيبة الطقس ── */
    run.pack = () => {
      const T = SK.shuffle(SK.WEATHER, api.rnd); let r = 0;
      const round = () => {
        const w = T[r], ask = ['wld/seasons_' + w.say, 'ui/pl_pack']; let left = w.need.length;
        screen('pack', `${dots(r, T.length)}
          <div class="scene-w w-${w.id}"><span class="wx">${w.e}</span><div class="fall">${'<i></i>'.repeat(9)}</div><img src="img/sedra-stand.webp" alt="سدرة"><div class="bag" id="bag">🧳<span id="inbag"></span></div></div>
          <div class="nav"><button class="btn ghost" id="ask" style="margin:auto">🔊 ماذا نحتاج؟</button></div>
          <div class="tray">${SK.shuffle([...w.need, ...w.odd], api.rnd).map((e) => `<button class="food" data-e="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`);
        const bag = $('#bag'); $('#ask').onclick = () => say(ask);
        $$('.food', view).forEach((f) => {
          const add = () => {
            if (!w.need.includes(f.dataset.e)) { api.softTone(); say('ui/pl_pack_no'); return false; }
            f.remove(); left -= 1; $('#inbag').textContent += f.dataset.e; api.pop(bag); api.buzz();
            if (left) { say(['num/ar' + (w.need.length - left)]); return true; }
            r += 1; api.sparkle(...center(bag)); say(api.praise()); after(1700, () => (r >= T.length ? done('pack', '🧳', 'اخترتَ ما يناسب البرد والحر والمطر') : round())); return true;
          };
          drag(f, { drop: (x, y) => (inside(x, y, bag, 26) ? add() : false), tap: add });
        });
        say(ask);
      };
      round();
    };

    /* ── نظيف ولامع: الأسنان مرة واليدين مرة ── */
    run.clean = () => {
      const teeth = level('clean') % 2 === 0, SP = teeth ? [[18, 40], [34, 36], [50, 38], [68, 36], [83, 41], [26, 66], [46, 69], [66, 68]] : [[30, 40], [44, 24], [56, 22], [68, 30], [40, 56], [58, 54], [50, 76]];
      let left = SP.length;
      const row = (y, h) => Array.from({ length: 6 }, (_, i) => `<rect x="${12.5 + i * 12.7}" y="${y}" width="11.7" height="${h}" rx="4"/>`).join('');
      screen('clean', `<div class="wash ${teeth ? 'mouth' : 'hand'}" id="ws">${teeth ? `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M4 50C4 18 96 18 96 50S4 90 4 50Z" fill="#e2707a"/><path d="M9 50C9 25 91 25 91 50S9 84 9 50Z" fill="#8c2f3f"/><ellipse cx="50" cy="66" rx="22" ry="9" fill="#ef8f97"/><g fill="#fff" stroke="#d9e6ee" stroke-width=".6">${row(31, 18)}${row(60, 14)}</g></svg>` : '<span class="palm">✋</span>'}
        ${SP.map(([x, y]) => `<i class="spot" style="left:${x}%;top:${y}%">${teeth ? '' : '🦠'}</i>`).join('')}</div>
        <div class="tray"><button class="food big" id="tool" aria-label="${teeth ? 'فرشاة الأسنان' : 'الصابون'}">${teeth ? '🪥' : '🧼'}</button></div>`);
      const ws = $('#ws'), spots = $$('.spot', ws); let bub = 0;
      const foam = (x, y) => { if (api.calm() || Date.now() - bub < 70) return; bub = Date.now(); const b = ws.getBoundingClientRect(), i = document.createElement('i'); i.className = 'foam'; i.style.left = x - b.left + (api.rnd() * 40 - 20) + 'px'; i.style.top = y - b.top + (api.rnd() * 40 - 20) + 'px'; ws.appendChild(i); setTimeout(() => i.remove(), 900); };
      const rub = (s, d) => {
        if (s._d >= 1) return; s._d = (s._d || 0) + d; s.style.opacity = Math.max(0, 1 - s._d);
        if (s._d < 1) return;
        left -= 1; api.sparkle(...center(s)); api.buzz(); if (left) { say(['num/ar' + (SP.length - left)]); return; }
        ws.classList.add('shine'); say('ui/pl_clean', () => after(700, () => done('clean', teeth ? '🦷' : '🙌', teeth ? 'صارت الأسنان نظيفة ولامعة' : 'غسلتَ اليدين جيداً بالصابون')));
      };
      drag($('#tool'), { move: (x, y) => { if (!inside(x, y, ws)) return; foam(x, y); spots.forEach((s) => { if (inside(x, y, s, 12)) rub(s, 0.13); }); }, drop: () => false, tap: () => { const s = spots.find((q) => !(q._d >= 1)); if (s) rub(s, 1); } });
      say(teeth ? 'ui/pl_teeth' : 'ui/pl_hands');
    };

    /* ── نفس هادئ: اسم الشعور، وبعدين أربع أنفاس مع الزهرة ── */
    run.calm = () => {
      const E = api.C().emotions, TIMES = 4;
      screen('calm', `<h2 class="center">كيف تشعر الآن؟</h2><div class="feels">${E.map((e, k) => `<button class="feel" data-k="${k}"><span>${e.emoji}</span><b>${esc(e.ar)}</b></button>`).join('')}</div>`);
      say('ui/pl_feel');
      const breathe = () => {
        screen('calm', `<div id="dots">${dots(0, TIMES)}</div><div class="breath" id="br"><div class="petals">${'<i></i>'.repeat(8)}</div><b id="bt">استعد</b></div><p class="note center">تنفّس مع الزهرة: تكبر مع الشهيق، وتصغر مع الزفير</p>`);
        const br = $('#br'), bt = $('#bt');
        const cycle = (i) => {
          if (i >= TIMES) { say('ui/pl_relax', () => after(900, () => done('calm', '🌸', 'أخذتَ أربعة أنفاس هادئة'))); return; }
          br.classList.add('in'); bt.textContent = 'شهيق'; if (i < 2) say('ui/pl_in');
          after(4000, () => { br.classList.remove('in'); bt.textContent = 'زفير'; if (i < 2) say('ui/pl_out'); after(4600, () => { $('#dots').innerHTML = dots(i + 1, TIMES); cycle(i + 1); }); });
        };
        after(900, () => cycle(0));
      };
      $$('.feel', view).forEach((b) => (b.onclick = () => {
        const e = E[+b.dataset.k];
        screen('calm', `<div class="card center"><div class="face-talk"><img src="img/sedra-face.webp" alt="" width="132" height="132"></div><div class="story-emo">${e.emoji}</div><h2>${esc(e.ar)}</h2><p>${esc(e.tip)}</p></div><div class="nav"><button class="btn" id="bgo" style="margin:auto">🌸 نتنفّس معاً</button></div>`);
        say([`emo/${e.id}`, `emo/${e.id}_t`]); $('#bgo').onclick = breathe;
      }));
    };

    /* ── لوّن بالأرقام ── */
    run.paint = () => {
      const sc = SK.SCENES[level('paint') % SK.SCENES.length], cols = [...new Set(sc.parts.map((p) => p.c))]; let sel = null, left = sc.parts.length;
      const art = (p, fill) => `<svg viewBox="${BOX[p.s]}" preserveAspectRatio="none" aria-hidden="true"><g fill="${fill}">${api.SHAPE_SVG[p.s]}</g></svg>`;
      screen('paint', `<div class="board" id="board">${sc.parts.map((p, k) => `<button class="slot-s pn" data-k="${k}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%" aria-label="رقم ${cols.indexOf(p.c) + 1}">${art(p, '#fff')}<b style="${sc.id === 'rocket' && !k ? 'top:78%' : p.s === 'triangle' ? 'top:62%' : ''}">${D(cols.indexOf(p.c) + 1)}</b></button>`).join('')}</div>
        <div class="tray pots">${cols.map((c, i) => `<button class="potc" data-i="${i}" style="--c:${c}" aria-label="لون رقم ${i + 1}"><b>${D(i + 1)}</b></button>`).join('')}</div>`);
      const pots = $$('.potc', view);
      pots.forEach((b, i) => (b.onclick = () => { sel = i; pots.forEach((o) => o.classList.toggle('on', o === b)); say(['num/ar' + (i + 1)]); }));
      $$('.pn', view).forEach((b) => (b.onclick = () => {
        const p = sc.parts[+b.dataset.k], want = cols.indexOf(p.c); if (b.classList.contains('full')) return;
        if (sel !== want) { api.softTone(); say(sel == null ? 'ui/pl_paint' : ['num/ar' + (want + 1)]); api.pop(pots[want]); return; }
        b.innerHTML = art(p, p.c); b.classList.add('full'); left -= 1; api.buzz(); api.pop(b);
        if (left) return;
        $('#board').classList.add('go-' + sc.id); api.sparkle(...center($('#board'))); say(api.praise()); after(2000, () => done('paint', sc.e, 'لوّنتَ ' + sc.name + ' بالأرقام'));
      }));
      say('ui/pl_paint');
    };

    /* ── صفّق للمقاطع: الوعي الصوتي — تصفيقة لكل مقطع ── */
    run.clap = () => {
      const all = api.C().claps, lv = level('clap'), max = lv < 1 ? 2 : lv < 3 ? 3 : 9;
      const pool = all.map((_, k) => k).filter((k) => all[k].parts.length <= max);
      const picks = SK.shuffle(pool, api.rnd).slice(0, 5);
      let r = 0;
      const round = () => {
        const k = picks[r], w = all[k], n = w.parts.length;
        let got = 0, busy = false;
        screen('clap', `${dots(r, picks.length)}<div class="card center"><div class="story-emo">${w.emoji}</div>
            <button class="wbig" id="wd">${esc(w.word)} <span>🔊</span></button><div class="segs" id="segs"></div></div>
          <button class="clapper sq" id="clap" aria-label="صفّق">👏</button>
          <div class="nav"><button class="btn ghost" id="zero">من الأول</button><button class="btn" id="ok" disabled>خلصت ✔</button></div>`);
        const word = 'clw/' + k, segs = $('#segs');
        const paint = () => { segs.innerHTML = Array.from({ length: got }, () => '<i class="on">👏</i>').join(''); $('#ok').disabled = !got; };
        // المقاطع واحد واحد، كل مقطع بينوّر مع صوته
        const parts = (then) => {
          segs.innerHTML = w.parts.map((p) => `<b>${esc(p.t)}</b>`).join('');
          const step = (j) => { if (j >= n) return then(); segs.children[j].classList.add('on'); say([w.parts[j].a], () => after(220, () => step(j + 1))); };
          step(0);
        };
        $('#wd').onclick = () => { if (!busy) say(word); };
        $('#clap').onclick = (e) => { if (busy || got >= 6) return; got += 1; api.sfx('clap'); api.pop(e.currentTarget); paint(); };
        $('#zero').onclick = () => { if (busy) return; got = 0; paint(); say(word); };
        $('#ok').onclick = () => {
          if (busy) return;
          busy = true;
          if (got === n) {
            api.buzz(); r += 1;
            parts(() => say([word, api.praise()], () => after(300, () => (r < picks.length ? round() : done('clap', '👏', 'قسّمتَ خمس كلمات إلى مقاطع')))));
          } else say('ui/clap_again', () => parts(() => after(500, () => { got = 0; busy = false; paint(); say(word); })));
        };
        say((r ? [] : ['ui/clap_ask']).concat(word));
      };
      round();
    };

    /* ── طريق الأعداد: لوحة خطّية، والطفل يعدّ من مكانه للأمام — والسلحفاة صديقة مش منافسة ── */
    run.road = () => {
      const base = level('road') % 3 === 2 ? 10 : 0, end = base + 10;
      const pal = !!api.P().pal;   // لعب اتنين: ماما أو بابا بدل السلحفاة، والاتنين بيوصلوا سوا
      let me = base, tur = base, busy = false, path = [], palTurn = false;
      screen('road', `<div class="seg2" role="group" aria-label="من يلعب معي؟"><button data-pal="" class="${pal ? '' : 'on'}" aria-pressed="${!pal}">🐢 السلحفاة</button><button data-pal="1" class="${pal ? 'on' : ''}" aria-pressed="${pal}">👪 ماما أو بابا</button></div><div class="road-w"><div class="track" id="track">${Array.from({ length: 10 }, (_, k) => end - k).map((n) => `<button class="sqr" data-n="${n}"><b>${D(n)}</b></button>`).join('')}<div class="sqr base">🏁</div></div>
        <div class="spin-w"><button class="spinner sq" id="spin" aria-label="أدر العجلة"><i>${D(1)}</i><i>${D(2)}</i></button><b class="got" id="got">؟</b><p id="who">دورك</p></div></div>`);
      const track = $('#track'), cell = (n) => (n === base ? $('.base', track) : $(`[data-n="${n}"]`, track));
      const tok = (cls, html) => { const t = document.createElement('span'); t.className = 'tok ' + cls; t.innerHTML = html; track.appendChild(t); return t; };
      const A = tok('me', '<img src="img/sedra-face.webp" alt="سدرة">'), B = tok('tu', pal ? '💛' : '🐢');
      $$('[data-pal]', view).forEach((b) => (b.onclick = () => { const v = !!b.dataset.pal; if (v === pal) return; api.P().pal = v; api.save(); api.go('play-i/road'); }));
      const put = () => [[A, me], [B, tur]].forEach(([t, n]) => { t.style.top = cell(n).offsetTop + 'px'; });
      const lit = () => $$('.sqr', track).forEach((s) => s.classList.toggle('hint', !!path.length && +s.dataset.n === path[0]));
      const spin = (then) => {
        const v = 1 + Math.floor(api.rnd() * 2), sp = $('#spin');
        sp.style.setProperty('--to', (v === 1 ? 720 : 900) + 'deg'); sp.classList.remove('go'); void sp.offsetWidth; sp.classList.add('go');
        $('#got').textContent = '…';
        after(api.calm() ? 100 : 900, () => { $('#got').textContent = D(v); say('num/ar' + v, () => then(v)); });
      };
      const turtle = () => {
        if (tur >= end) return yours();
        if (pal) { palTurn = true; busy = false; $('#who').textContent = 'دور ماما أو بابا'; $('#spin').classList.add('glow'); say('ui/road_pal'); return; }
        $('#who').textContent = 'دور السلحفاة';
        say('ui/road_turtle', () => spin((v) => {
          const p = SK.roadPath(tur, v, end);
          const hop = () => { if (!p.length) return after(350, yours); tur = p.shift(); put(); api.sfx('step'); say('num/ar' + tur, () => after(120, hop)); };
          hop();
        }));
      };
      const yours = (talk) => { palTurn = false; busy = false; $('#who').textContent = 'دورك'; $('#spin').classList.add('glow'); if (pal && talk) say('ui/road_you'); };
      $('#spin').onclick = () => {
        if (busy) return;
        busy = true; $('#spin').classList.remove('glow');
        spin((v) => { path = SK.roadPath(palTurn ? tur : me, v, end); lit(); if (!palTurn) say('ui/road_step'); });
      };
      $$('.sqr[data-n]', track).forEach((s) => (s.onclick = () => {
        const n = +s.dataset.n;
        if (!path.length) { say('num/ar' + n); return; }
        if (n !== path[0]) { api.softTone(); api.pop(cell(path[0])); say('num/ar' + path[0]); return; }
        if (palTurn) {
          tur = path.shift(); put(); api.sfx('step'); lit();
          say('num/ar' + tur, () => { if (!path.length) after(250, () => yours(true)); });
          return;
        }
        me = path.shift(); put(); api.sfx('step'); lit();
        if (me >= end) { path = []; lit(); tur = end; put(); say(['num/ar' + me, 'ui/road_end'], () => done('road', '🏁', `عددتَ من ${D(base + 1)} إلى ${D(end)} على الطريق`)); api.sparkle(...center(A)); return; }
        say('num/ar' + me, () => { if (!path.length) after(250, turtle); });
      }));
      put(); yours(); say('ui/road_ask');
    };

    /* ── بيت سدرة: لعب تخيّلي مفتوح — كل حاجة بتفضل مكان ما الطفل حطّها ── */
    run.house = () => {
      const H = api.C().house, all = api.P().house;
      let at = 0;
      const room = () => {
        const R = H[at], st = all[R.id] || (all[R.id] = {}), pos = st.pos || (st.pos = {});
        let sel = null, idea = 0, acting = false;
        screen('house', `<div class="rooms">${H.map((x, i) => `<button class="${i === at ? 'on' : ''}" data-r="${i}" aria-label="${esc(x.title)}">${x.emoji}</button>`).join('')}</div>
          <div class="scene2 r-${R.id} ${st.night ? 'night' : ''}" id="sc">${R.fixed.map(([e, x, y, z]) => `<span class="fx2" data-e="${e}" style="left:${x}%;top:${y}%;font-size:${z}px">${e}</span>`).join('')}
            ${R.items.map(([e, nm, x, y], k) => { const p = pos[k] || [x, y]; return `<button class="it2" data-k="${k}" aria-label="${esc(nm)}" style="left:${p[0]}%;top:${p[1]}%">${e}</button>`; }).join('')}
            <button class="it2 sd2" data-k="s" aria-label="سدرة" style="left:${(pos.s || [54, 66])[0]}%;top:${(pos.s || [54, 66])[1]}%"><img src="img/sedra-stand.webp" alt="" draggable="false"></button>
            <span class="say2" id="bub" hidden></span></div>
          <div class="nav"><button class="btn ghost round" id="day" aria-label="ليل أو نهار">${st.night ? '☀️' : '🌙'}</button><button class="btn blue" id="idea">💬 فكرة</button><button class="btn" id="fin">خلصت ✔</button></div>`);
        const sc = $('#sc'), sd = $('.sd2', sc), bub = $('#bub');
        const bubble = (t) => { bub.textContent = t; bub.hidden = false; bub.style.left = Math.max(24, Math.min(76, parseFloat(sd.style.left))) + '%'; bub.style.top = Math.max(16, parseFloat(sd.style.top) - 28) + '%'; after(2200, () => { bub.hidden = true; }); };
        const near = (a, b, pad) => { const [x, y] = center(a); return inside(x, y, b, pad); };
        const night = (v) => { st.night = v; sc.classList.toggle('night', v); $('#day').textContent = v ? '☀️' : '🌙'; api.save(); };
        const act = (key, icon, el) => { bubble(icon); api.pop(sd); say('ui/' + key); if (el) api.sparkle(...center(el)); };
        const place = (el, x, y) => {   // x,y على الشاشة ← نسبة مئوية محفوظة
          const r = sc.getBoundingClientRect(), k = el.dataset.k;
          const p = [Math.max(6, Math.min(94, ((x - r.left) / r.width) * 100)), Math.max(8, Math.min(93, ((y - r.top) / r.height) * 100))].map((v) => Math.round(v * 10) / 10);
          el.style.transform = ''; el.style.left = p[0] + '%'; el.style.top = p[1] + '%'; pos[k] = p; api.save(); api.sfx('step');
          if (sel) sel.classList.remove('sel');
          sel = null;
          if (k === 's') { const bed = $('.fx2[data-e="🛏️"]', sc); if (bed && near(el, bed, 10)) { night(true); act('house_sleep', '😴'); } return; }
          const [, , ox, oy, react] = R.items[k];
          if (react === 'water') { const f = $('[data-k="0"]', sc); if (near(el, f, 26)) { f.classList.add('grown'); act('house_water', '💚', f); } return; }
          if (!react || !near(el, sd, 14)) return;
          if (react === 'food') {   // أكلتها: بتختفي وترجع مكانها في المطبخ
            if (acting) return;
            acting = true; el.classList.add('eaten'); act('house_yum', '😋');
            after(1500, () => { el.classList.remove('eaten'); el.style.left = ox + '%'; el.style.top = oy + '%'; delete pos[k]; api.save(); acting = false; });
          } else act('house_' + react, react === 'read' ? '📖' : '🎉');
        };
        const tap = (el) => {
          if (sel && sel !== el) { const [x, y] = center(el); return place(sel, x, y); }   // اللمس بدل السحب: المس الحاجة ثم المس مكانها
          if (sel) { sel.classList.remove('sel'); sel = null; return; }
          sel = el; el.classList.add('sel');
          if (el === sd) { bubble('💛'); return; }
          say(`hs/${R.id}_${el.dataset.k}`);
        };
        $$('.it2', sc).forEach((el) => drag(el, { tap: () => tap(el), drop: (x, y) => { if (el !== sd) say(`hs/${R.id}_${el.dataset.k}`); place(el, x, y); return true; } }));
        sc.onclick = (e) => { if (sel && !e.target.closest('.it2')) place(sel, e.clientX, e.clientY); };
        $$('[data-r]', view).forEach((b) => (b.onclick = () => { at = +b.dataset.r; api.sfx('tap'); room(); }));
        $('#day').onclick = () => night(!st.night);
        $('#idea').onclick = () => { bubble('💬'); say(`hs/${R.id}_i${idea}`); idea = (idea + 1) % R.ideas.length; };
        $('#fin').onclick = () => done('house', '🏡', 'رتّبتَ بيت سدرة على ذوقك');
        say('hs/' + R.id);
      };
      room();
      say('ui/house_ask');
    };

    /* ── قل مثل سدرة: يسجّل ثواني، يسمع نفسه، والصوت يتمسح. لا تقييم ولا حفظ ولا إرسال. يفتحه الأهل ── */
    run.say = () => {
      if (!api.micOn()) return api.go('play');
      const all = api.C().claps, picks = SK.shuffle(all.map((_, k) => k), api.rnd).slice(0, 4);
      let r = 0;
      const round = () => {
        const k = picks[r], w = all[k];
        let busy = false;
        screen('say', `${dots(r, picks.length)}<div class="card center"><div class="story-emo">${w.emoji}</div><button class="wbig" id="wd">${esc(w.word)} <span>🔊</span></button></div>
          <button class="clapper mic sq" id="mic" aria-label="سجّل صوتك">🎙️</button><p class="note center" id="st">اضغط وقُلها</p>
          <div class="nav"><button class="btn big wide" id="ok" disabled>التالي ←</button></div>`);
        $('#wd').onclick = () => { if (!busy) say('clw/' + k); };
        $('#ok').onclick = () => { r += 1; if (r < picks.length) round(); else done('say', '🎙️', 'سمعتَ صوتك وأنت تقول أربع كلمات'); };
        $('#mic').onclick = async () => {
          if (busy) return;
          busy = true; api.stop();
          const me = alive;
          let stream;
          try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { busy = false; if (alive === me) $('#st').textContent = 'الميكروفون غير متاح — اطلب مساعدة ماما أو بابا'; return; }
          const off = () => stream.getTracks().forEach((t) => t.stop());
          if (alive !== me) return off();
          const bits = [], rec = new MediaRecorder(stream);
          leave = () => { off(); if (rec.state !== 'inactive') rec.stop(); };
          rec.ondataavailable = (e) => bits.push(e.data);
          rec.onstop = () => {
            off(); leave = null;
            if (alive !== me) return;
            $('#mic').classList.remove('rec'); $('#st').textContent = 'هذا صوتك 👂';
            const url = URL.createObjectURL(new Blob(bits, { type: rec.mimeType })), mine = new Audio(url);
            let over = false;
            const end = () => { if (over) return; over = true; mine.onerror = null; URL.revokeObjectURL(url); leave = null; if (alive !== me || !$('#mic')) return; busy = false; $('#ok').disabled = false; $('#st').textContent = 'أعدها أو انتقل للتالي'; api.sfx('right'); };
            leave = () => { mine.pause(); URL.revokeObjectURL(url); };
            mine.onended = mine.onerror = end;
            say(['clw/' + k, 'ui/say_play'], () => mine.play().catch(end));
          };
          $('#mic').classList.add('rec'); $('#st').textContent = 'أسمعك…';
          rec.start(); after(2600, () => rec.state !== 'inactive' && rec.stop());
        };
        say((r ? [] : ['ui/say_ask']).concat('clw/' + k));
      };
      round();
    };

    // سؤال بثلاث إجابات تحت أي نشاط أعداد: الغلط بيفتح تلميح، والصح بيكمّل
    const pickNum = (opts, ans, ask, then) => {
      const box = $('#nq'); let wrong = 0, over = false;
      box.innerHTML = `<div class="opts three">${opts.map((n) => `<button class="opt" data-n="${n}">${D(n)}</button>`).join('')}</div>`;
      $$('.opt', box).forEach((b) => (b.onclick = () => {
        if (over) return; const n = +b.dataset.n;
        if (n !== ans) { wrong += 1; b.classList.add('no'); api.softTone(); after(350, () => say(['num/ar' + n].concat(ask))); api.wrongHint(b, wrong, $(`.opt[data-n="${ans}"]`, box)); return; }
        over = true; b.classList.add('ok'); api.buzz(); then();
      }));
    };

    /* ── القياس: مكعبات متلاصقة تحت الشيء من أوله لآخره، وبعدها كم مكعباً ── */
    run.measure = () => {
      const ROUNDS = 3, LONG = [['✏️', '#f2c230'], ['🐍', '#5fbf6a'], ['🚂', '#e8564f']]; let r = 0, last = 0;
      const round = () => {
        const n = SK.measureN(api.rnd, level('measure'), last), [head, color] = LONG[r % 3]; last = n; let m = 0;
        screen('measure', `${dots(r, ROUNDS)}
          <div class="ruler" id="rl" dir="ltr" style="--c:${color}"><div class="long" style="--n:${n}"><span>${head}</span></div><div class="cubes" id="cb"></div></div>
          <div class="tray"><button class="cube src" id="src" aria-label="أضف مكعباً"></button></div><div id="nq"></div>`);
        const add = () => {
          if (m >= n) return false;
          m += 1; $('#cb').insertAdjacentHTML('beforeend', '<i class="cube"></i>'); api.pop($('#cb').lastElementChild); api.sfx('step');
          if (m === n) { $('#src').disabled = true; $('#rl').classList.add('full'); after(500, ask); }
          return false;
        };
        const ask = () => {
          say('ui/ms_ask');
          pickNum(SK.nearOptions(n, 1, 10, 3, api.rnd), n, ['ui/ms_ask'], () => {
            r += 1; $$('.cube', $('#cb')).forEach((c, i) => after(i * 90, () => api.pop(c)));
            say(['num/ar' + n, api.praise()], () => after(300, () => (r >= ROUNDS ? done('measure', '📏', 'قِستَ ثلاثة أشياء بالمكعبات') : round())));
          });
        };
        drag($('#src'), { drop: (x, y) => (inside(x, y, $('#rl'), 24) ? add() : false), tap: add });
        say('ui/ms_put');
      };
      round();
    };

    /* ── قفزات الضفدع: ٢ ٤ ٦… ثم ٥ ١٠ ١٥… ── */
    run.hops = () => {
      const PLAN = [{ step: 2, from: level('hops') % 2 ? 10 : 0, hops: 5, ask: 'ui/hp_2', pic: '👟👟' }, { step: 5, from: 0, hops: 4, ask: 'ui/hp_5', pic: '🖐️' }];
      let g = 0;
      const game = () => {
        const { step, from, hops, ask, pic } = PLAN[g]; let k = 0;
        screen('hops', `${dots(g, PLAN.length)}<div class="pond">${Array.from({ length: hops + 1 }, (_, i) => `<div class="lpad" data-i="${i}"><span class="what">${i ? pic : ''}</span><b>${i ? '؟' : D(from)}</b></div>`).join('')}<span class="frog" id="fr">🐸</span></div><div id="nq"></div>`);
        const pads = $$('.lpad', view), sit = () => { const p = pads[k], f = $('#fr'); f.style.left = p.offsetLeft + p.offsetWidth / 2 + 'px'; f.style.top = p.offsetTop + 'px'; };
        const turn = () => {
          pads.forEach((p, i) => p.classList.toggle('next', i === k + 1));
          const q = SK.hopQuestion(api.rnd, step, from + k * step);
          if (!k) say(ask);
          pickNum(q.opts, q.ans, [ask], () => {
            k += 1; const p = pads[k]; $('b', p).textContent = D(q.ans); p.classList.add('on'); sit(); api.sfx('step');
            say('num/ar' + q.ans, () => after(200, () => {
              if (k < hops) return turn();
              // العدّ كله من الأول يثبّت النمط
              say(pads.slice(1).map((_, i) => 'num/ar' + (from + (i + 1) * step)), () => { g += 1; if (g < PLAN.length) game(); else done('hops', '🐸', 'عددتَ بالقفزات اثنين اثنين وخمسة خمسة'); });
            }));
          });
        };
        sit(); turn();
      };
      game();
    };

    /* ── عشرة وكم: إطار عشرة ممتلئ وإطار ثانٍ فيه الزيادة ── */
    run.teens = () => {
      const ROUNDS = 4; let r = 0, last = 0;
      const frame = (n, c) => `<div class="ten ${c}" dir="ltr">${Array.from({ length: 10 }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
      const round = () => {
        const q = SK.teenQuestion(api.rnd, last); last = q.ones;
        screen('teens', `${dots(r, ROUNDS)}<div class="card tens">${frame(10, 'a')}${frame(q.ones, 'b')}<div class="eq10" id="eq" dir="ltr"><b>${D(10)}</b><i>+</i><b>${D(q.ones)}</b><i>=</i><b id="sum">؟</b></div></div><div id="nq"></div>`);
        const ask = r ? ['num/ar10', 'num/ar' + q.ones] : ['ui/tn_ask'];
        pickNum(q.opts, q.n, ['num/ar10', 'num/ar' + q.ones], () => {
          r += 1; $('#sum').textContent = D(q.n); $('#eq').classList.add('same');
          say(['num/ar10', 'num/ar' + q.ones, 'num/ar' + q.n], () => after(400, () => (r >= ROUNDS ? done('teens', '🔟', 'عرفتَ أعداداً أكبر من عشرة') : round())));
        });
        say(ask);
      };
      round();
    };

    /* ── القسمة العادلة ── */
    run.share = () => {
      const ROUNDS = 3; let r = 0;
      const round = () => {
        const { plates, total } = SK.shareSet(api.rnd, r, level('share')), counts = Array(plates).fill(0); let left = total, over = false;
        screen('share', `${dots(r, ROUNDS)}<div class="plates">${counts.map((_, i) => `<button class="cdish" data-i="${i}" aria-label="طبق ${D(i + 1)}"><span class="who">${['👧', '👦', '🧒', '👶'][i]}</span><span class="on"></span></button>`).join('')}</div>
          <div class="tray" id="jar"></div><p class="note center">المس الطبق لتضع فيه كعكة، والمس الكعكة لتعيدها</p>`);
        const P = $$('.cdish', view), jar = $('#jar');
        const paint = () => {
          P.forEach((p, i) => { $('.on', p).innerHTML = '<i class="ck">🍪</i>'.repeat(counts[i]); $$('.ck', p).forEach((c) => (c.onclick = (e) => { e.stopPropagation(); if (over) return; counts[i] -= 1; left += 1; paint(); })); });
          jar.innerHTML = '<button class="food" aria-label="كعكة">🍪</button>'.repeat(left) || '<span class="note">انتهى الكعك</span>';
          $$('.food', jar).forEach((f) => drag(f, { drop: (x, y) => { const i = P.findIndex((p) => inside(x, y, p, 8)); return i < 0 ? false : put(i); }, tap: () => api.pop(f) }));
        };
        const put = (i) => {
          if (over || !left) return false;
          counts[i] += 1; left -= 1; paint(); api.pop(P[i]); say('num/ar' + counts[i]);
          if (!left) after(900, check);
          return true;
        };
        const check = () => {
          if (over || left) return;
          if (!SK.isFair(counts, left)) { api.softTone(); P[counts.indexOf(Math.max(...counts))].classList.add('much'); after(900, () => P.forEach((p) => p.classList.remove('much'))); say('ui/sh_ask'); return; }
          over = true; r += 1; api.buzz(); api.sparkle(...center($('.plates')));
          say('ui/sh_yes', () => after(400, () => (r >= ROUNDS ? done('share', '🍪', 'وزّعتَ الكعك بالعدل') : round())));
        };
        P.forEach((p, i) => (p.onclick = () => put(i)));
        paint(); if (!r) say('ui/sh_ask');
      };
      round();
    };

    /* ── اكتب ما تسمع (إملاء): الصورة ما بتظهرش إلا بعد الكتابة، ومع الحروف حروف زيادة ── */
    run.dictate = () => {
      const ROUNDS = 3, C = api.C(); let r = 0, en = false, bag = [];
      const POOL = { ar: C.ar_letters.map((l) => l.letter), en: C.en_letters.map((l) => l.lower).filter((x) => !'ckq'.includes(x)) };   // c وk وq صوتهم واحد: ما ينفعوش حرف زيادة
      const fill = () => {
        const W = (en ? C.en_words : C.ar_words).map((w, i) => ({ w: w.word, letters: w.letters, emoji: w.emoji, a: `word/${en ? 'en' : 'ar'}${i}` }));
        bag = SK.shuffle(W, api.rnd).slice(0, ROUNDS).sort((a, b) => a.letters.length - b.letters.length);
      };
      const round = (hello) => {
        const q = bag[r], n = q.letters.length, tiles = SK.dictTiles(q.letters, POOL[en ? 'en' : 'ar'], Math.min(4, 2 + Math.floor(level('dictate') / 2)), api.rnd);
        const put = Array(n).fill(null); let over = false, wrongs = 0, wait = false;
        screen('dictate', `${dots(r, ROUNDS)}
          <div class="dc-top"><button class="btn" id="hear">🔊 اسمع</button><button class="btn ghost" id="slow">🐢 ببطء</button><button class="btn ghost" id="lang">${en ? 'ع عربي' : 'abc English'}</button></div>
          <div class="dc-pic" id="pic" aria-hidden="true">👂</div>
          <div class="dc-slots" dir="${en ? 'ltr' : 'rtl'}">${put.map((_, i) => `<button class="dc-slot" data-i="${i}" aria-label="خانة ${D(i + 1)}"></button>`).join('')}</div>
          <div class="dc-tiles" dir="${en ? 'ltr' : 'rtl'}">${tiles.map((t, k) => `<button class="dc-tile" data-k="${k}">${t}</button>`).join('')}</div>`);
        const slots = $$('.dc-slot', view), T = $$('.dc-tile', view);
        const paint = () => {
          slots.forEach((s, i) => { s.textContent = put[i] === null ? '' : tiles[put[i]]; s.classList.toggle('full', put[i] !== null); });
          T.forEach((t, k) => { t.disabled = put.includes(k); });
        };
        const solved = () => {
          over = true; r += 1; api.buzz();
          $('#pic').textContent = q.emoji; $('#pic').classList.add('show');
          $('.dc-slots', view).innerHTML = `<b class="dc-word">${esc(q.w)}</b>`;
          api.sparkle(...center($('#pic')));
          say(q.a, () => after(900, () => (r >= ROUNDS ? done('dictate', '✍️', `كتبتَ ${D(ROUNDS)} كلمات من سماعها`) : round())));
        };
        const check = () => {
          const bad = SK.dictWrong(q.letters, put.map((k) => tiles[k]));
          if (!bad.length) return solved();
          wait = true; wrongs += 1; api.softTone();
          bad.forEach((i) => slots[i].classList.add('no'));
          after(800, () => {
            bad.forEach((i) => { put[i] = null; slots[i].classList.remove('no'); });
            wait = false; paint();
            // بعد غلطتين: الحرف الناقص الأول ينوّر
            if (SK.hintLevel(wrongs) === 'show') { const k = tiles.findIndex((t, j) => t === q.letters[bad[0]] && !put.includes(j)); if (k >= 0) T[k].classList.add('hint'); }
            say(q.a);
          });
        };
        T.forEach((t, k) => (t.onclick = () => {
          const i = put.indexOf(null);
          if (over || wait || i < 0 || put.includes(k)) return;
          T.forEach((x) => x.classList.remove('hint'));
          put[i] = k; paint(); api.pop(slots[i]);
          if (!put.includes(null)) check();
        }));
        slots.forEach((s, i) => (s.onclick = () => { if (over || wait || put[i] === null) return; put[i] = null; paint(); }));
        $('#hear').onclick = () => { if (!over) say(q.a); };
        $('#slow').onclick = () => { if (!over) api.play(q.a, null, api.SLOW); };
        $('#lang').onclick = () => { if (over) return; en = !en; r = 0; fill(); round(true); };
        say(hello ? [en ? 'ui/dc_ask_en' : 'ui/dc_ask', q.a] : q.a);
      };
      fill(); round(true);
    };

    /* ── قف وانطلق: السلحفاة تمشي طول ما الإصبع ضاغط والإشارة «انطلق» ── */
    run.signal = () => {
      const lv = level('signal');
      screen('signal', `<div class="sg-sign" id="sign" role="status"></div>
        <div class="sg-road"><span class="sg-t" id="tt">🐢</span><span class="sg-end">🏁</span></div>
        <button class="sg-btn" id="walk">👇 اضغط لتمشي</button><p class="note center">ارفع إصبعك عند «قف»</p>`);
      const sign = $('#sign'), tt = $('#tt'), btn = $('#walk');
      let x = 0, on = false, green = false, since = 0, over = false, slip = false, stops = 0;
      const paint = () => tt.style.setProperty('--x', x.toFixed(1) + '%');
      const flip = () => {
        green = !green; since = Date.now(); slip = false;
        sign.className = 'sg-sign ' + (green ? 'go' : 'stop');
        sign.textContent = green ? '🟢 انطلق' : '✋ قف';
        say(green ? 'ui/rl_go' : 'ui/rl_stop');
        after(SK.signalMs(green, lv, api.rnd), () => { if (over) return; if (!green && !slip) stops += 1; flip(); });
      };
      const tick = () => {
        if (over) return;
        if (on && green) {
          x = Math.min(100, x + 0.75); tt.classList.add('walk');
          if (x >= 100) { over = true; tt.classList.remove('walk'); api.buzz(); api.sparkle(...center(tt)); after(700, () => done('signal', '🚦', stops ? `وقفتَ عند الإشارة ${D(stops)} مرات` : 'وصلت السلحفاة')); return; }
        } else {
          tt.classList.remove('walk');
          // مهلة رفع الإصبع، وبعدها السلحفاة ترجع خطوة واحدة بس لكل إشارة
          if (on && !green && since && !slip && Date.now() - since > 900) { slip = true; x = Math.max(0, x - 6); api.softTone(); api.pop(sign); }
        }
        paint(); after(60, tick);
      };
      const set = (v) => { on = v; btn.classList.toggle('on', v); };
      btn.onpointerdown = (e) => { try { btn.setPointerCapture(e.pointerId); } catch (err) { /* مؤشر انتهى */ } set(true); };
      btn.onpointerup = btn.onpointercancel = btn.onblur = () => set(false);
      btn.oncontextmenu = (e) => e.preventDefault();
      btn.onkeydown = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); set(true); } };
      btn.onkeyup = () => set(false);
      sign.textContent = '👂 استعد'; paint(); tick();
      let began = false;
      const start = () => { if (began) return; began = true; flip(); };
      say('ui/rl_ask', () => after(400, start));
    };

    /* ── غيّر القاعدة: نفس البطاقات، مرة باللون ومرة بالشكل ── */
    run.switch = () => {
      const HEX = ['#e53935', '#1e88e5'], SH = ['circle', 'star'];
      const draw = (c, s) => `<svg viewBox="0 0 100 100" aria-hidden="true" fill="${HEX[c]}">${api.SHAPE_SVG[SH[s]]}</svg>`;
      const NAME = { color: '🎨 حسب اللون', shape: '🔷 حسب الشكل' };
      const cards = SK.switchRound(level('switch'), api.rnd), mixed = 8; let i = 0, firstTry = 0;
      const next = () => {
        const q = cards[i], turn = i === 0 || cards[i - 1].rule !== q.rule; let wrongs = 0, over = false;
        const ask = i === 0 ? 'ui/sw_color' : i === 4 ? 'ui/sw_shape' : q.rule === 'color' ? 'ui/sw_c' : 'ui/sw_s';
        screen('switch', `<div class="progress"><i style="width:${(i / cards.length) * 100}%"></i></div>
          <button class="sw-rule ${q.rule} ${turn ? 'new' : ''}" id="rule">🔊 <b>${NAME[q.rule]}</b></button>
          <div class="sw-card" id="card">${draw(q.color, q.shape)}</div>
          <div class="sw-bins">${[0, 1].map((b) => `<button class="sw-bin" data-b="${b}" aria-label="${['دائرة حمراء', 'نجمة زرقاء'][b]}">${draw(b, b)}<span>🧺</span></button>`).join('')}</div>`);
        const bins = $$('.sw-bin', view);
        const pick = (b) => {
          if (over || b < 0) return false;
          if (b !== q.answer) {
            wrongs += 1; api.softTone(); bins[b].classList.add('no'); after(500, () => bins[b].classList.remove('no'));
            if (SK.hintLevel(wrongs) === 'show') bins[q.answer].classList.add('hint');
            say(q.rule === 'color' ? 'ui/sw_c' : 'ui/sw_s');
            return false;
          }
          over = true; if (!wrongs) firstTry += 1; i += 1; api.buzz(); api.pop(bins[b]); api.sparkle(...center(bins[b]));
          $('#card').classList.add('in');
          after(650, () => (i >= cards.length ? done('switch', '🔀', `${D(firstTry)} من ${D(cards.length)} من أول مرة، والقاعدة تتغيّر`) : next()));
          return true;
        };
        bins.forEach((el, b) => (el.onclick = () => pick(b)));
        drag($('#card'), { drop: (x, y) => pick(bins.findIndex((el) => inside(x, y, el, 10))), tap: () => api.pop($('#rule')) });
        $('#rule').onclick = () => say(ask);
        if (turn || i >= mixed) say(ask);
      };
      next();
    };

    /* ── كيف يكبر؟ — أربع مراحل بالترتيب ── */
    run.grow = () => {
      const ROUNDS = 3, sets = SK.shuffle(api.C().grow, api.rnd).slice(0, ROUNDS); let r = 0;
      const round = () => {
        const G = sets[r], mixed = SK.shuffle(G.pics.map((_, i) => i), api.rnd);
        let at = 0, wrong = 0;
        screen('grow', `${dots(r, ROUNDS)}<div class="lab-ask"><button class="ask-l" id="ask">🔊 ماذا يأتي أولاً؟</button></div>
          <div class="gr-to">${G.pics.map((_, i) => `<div class="gr-s"><b>${D(i + 1)}</b></div>`).join('')}</div>
          <div class="gr-fr">${mixed.map((i) => `<button class="gr-b" data-i="${i}" aria-label="صورة">${G.pics[i]}</button>`).join('')}</div>`);
        $('#ask').onclick = () => say('ui/gr_ask');
        $$('.gr-b', view).forEach((b) => (b.onclick = () => {
          if (b.disabled) return;
          if (+b.dataset.i !== at) { wrong += 1; api.softTone(); api.pop(b); if (SK.hintLevel(wrong) === 'show') $(`.gr-b[data-i="${at}"]`, view).classList.add('hint'); return; }
          wrong = 0; b.disabled = true; b.classList.add('gone'); b.classList.remove('hint');
          const s = $$('.gr-s', view)[at]; s.textContent = G.pics[at]; s.classList.add('gr-in'); api.sfx('step'); at += 1;
          if (at < G.pics.length) return;
          r += 1; api.buzz(); say([`gr/${G.id}`, api.praise()], () => after(500, () => (r >= ROUNDS ? done('grow', '🐣', 'رتّبتَ المراحل من البداية إلى النهاية') : round())));
        }));
        say('ui/gr_ask');
      };
      round();
    };

    /* ── الترتيب حسب الطول ── */
    run.lineup = () => {
      const ROUNDS = 3; let r = 0;
      const round = () => {
        const set = SK.lineSet(api.rnd, r, level('lineup')), up = r % 2 === 0, order = set.slice().sort((a, b) => (up ? a - b : b - a)), ask = up ? 'ui/ln_up' : 'ui/ln_down';
        const stem = (h, tag, x) => `<${tag} class="flr" ${x} style="--h:${h + 1};--c:${PENS[h]}"><span>${FLOWERS[h % 5]}</span></${tag}>`;
        let at = 0, wrong = 0;
        screen('lineup', `${dots(r, ROUNDS)}<div class="lab-ask"><button class="ask-l" id="ask">🔊 ${up ? 'من الأقصر إلى الأطول' : 'من الأطول إلى الأقصر'}</button></div>
          <div class="bed row" id="to">${order.map((_, i) => `<div class="slot"><b>${D(i + 1)}</b></div>`).join('')}</div>
          <div class="bed" id="fr">${set.map((h) => stem(h, 'button', `data-h="${h}" aria-label="زهرة"`)).join('')}</div>`);
        $('#ask').onclick = () => say(ask);
        $$('#fr .flr', view).forEach((b) => (b.onclick = () => {
          if (b.disabled) return; const h = +b.dataset.h;
          if (h !== order[at]) { wrong += 1; api.softTone(); api.pop(b); if (SK.hintLevel(wrong) === 'show') $(`#fr .flr[data-h="${order[at]}"]`, view).classList.add('hint'); return; }  // ما تتقفلش: دورها جاي
          wrong = 0; b.disabled = true; b.classList.add('gone'); b.classList.remove('hint');
          const s = $$('.slot', view)[at]; s.innerHTML = stem(h, 'div', ''); api.pop(s); api.sfx('step'); at += 1;
          if (at < order.length) return;
          r += 1; api.buzz(); say(api.praise(), () => after(500, () => (r >= ROUNDS ? done('lineup', '🌷', 'رتّبتَ الأزهار حسب طولها') : round())));
        }));
        say(ask);
      };
      round();
    };

    return {
      home() {
        const rec = api.P().labs || {};
        api.setTitle('العب واكتشف');
        const card = ([id, l]) => `<button class="lab-card sq ${l.cls}" data-go="play-i/${id}"><span class="emo">${l.emoji}</span><b>${l.title}</b>${rec[id] ? '<i class="ok">⭐</i>' : ''}</button>`;
        view.innerHTML = ROOMS.map(([r, name]) => `<section class="room"><h2>${name}</h2><div class="labs">${Object.entries(LABS).filter(([k, l]) => l.room === r && shown(k)).map(card).join('')}</div></section>`).join('')
          + '<p class="note center">بلا وقت وبلا خسارة، جرّب كما تحب</p>';
        open(); say('ui/pl_home');
      },
      item(id) { if (!run[id]) return api.go('play'); open(); run[id](); },
      LABS,
    };
  }

  const api = { create, LABS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SedraPlay = api;
})(typeof window !== 'undefined' ? window : globalThis);
