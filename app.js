/* سدرة للأطفال — الواجهة. كل قرار منطقي في logic.js (SK). بلا مكتبات. */
(function () {
  'use strict';
  const SK = window.SK;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const view = $('#view');
  // نت ضعيف وقّع ملف من ملفات التطبيق = شاشة فاضية. نعيد التحميل مرة واحدة لوحدنا، وبعدها زرار للطفل
  function filesMissing() {
    if (['SK', 'SedraStage', 'SedraPlay', 'SedraJourney', 'SedraReader', 'SedraEnglish', 'SedraMath', 'SedraTrip', 'SedraScience', 'SedraTalk', 'SedraLife', 'SedraSheets'].every((n) => window[n])) { sessionStorage.removeItem('sedra.retry'); return false; }
    if (!sessionStorage.getItem('sedra.retry')) { sessionStorage.setItem('sedra.retry', '1'); location.reload(); return true; }
    view.innerHTML = '<div class="card center"><div class="story-emo">📶</div><h2>الإنترنت ضعيف</h2><p>لم يكتمل تحميل التطبيق.</p><button class="btn" id="again">🔄 حاول مرة أخرى</button></div>';
    $('#again').onclick = () => location.reload();
    return true;
  }
  if (filesMissing()) return;
  const D = SK.toArabicDigits;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const rnd = Math.random;
  const ROUND = 5;
  let C = null, Q = null;

  /* ───────────── الحالة (على الجهاز فقط) ───────────── */
  const KEY = 'sedra.v1';
  const AVATARS = ['🦁', '🐰', '🐼', '🦊', '🐱', '🐻', '🦄', '🐸', '🐧', '🐢'];
  const STICKERS = ['🌟', '🌈', '🦋', '🌸', '🍉', '🚀', '🐬', '🎈', '🌻', '🐞', '🍭', '⛵', '🦜', '🐝', '🍓', '🌙', '🎨', '🐳', '🍀', '🏆'];
  const fresh = () => ({ profiles: [{ id: 'p1', name: '', avatar: '🦁' }], active: 'p1', prog: {}, bonus: null, usage: {},
    settings: { limitMin: 0, limitOwn: true, reciter: 'Husary_Muallim_128kbps', repeat: 1, echo: false, sound: true, speed: 1, order: 'abc', enOrder: 'abc', auto: true, voice: 'salma', fx: true, mic: false, big: false, still: false } });
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && Array.isArray(s.profiles) && s.profiles.length) { const f = fresh(); s.settings = Object.assign(f.settings, SK.ownLimit(s.settings)); return Object.assign(f, s); }
    } catch (e) { /* وضع خاص أو بيانات تالفة */ }
    return fresh();
  }
  let S = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* لا مساحة */ } };
  const kid = () => S.profiles.find((p) => p.id === S.active) || S.profiles[0];
  function P() {
    const id = kid().id;
    const p = S.prog[id] || (S.prog[id] = {});
    const d = { stars: 0, boxes_ar: {}, boxes_en: {}, boxes_num: {}, memorized: {}, stories: {}, traced: {}, games: {}, plan: null, jr: {}, rd: {}, house: {}, er: {}, safe: {}, mr: {}, mq: {}, m2: {}, m2q: {}, sc: {}, sq: {}, tk: {}, tq: {} };
    for (const k in d) if (p[k] === undefined) p[k] = d[k];
    return p;
  }
  function updBox(store, key, ok) {
    const p = P(), sk = store.replace('boxes', 'seen');
    p[store] = SK.updateBox(p[store], key, ok);
    p[sk] = SK.markSeen(p[sk] || {}, key, SK.dateKey(new Date()));
    save();
  }
  function markSeenOnly(store, key) {
    const p = P(), sk = store.replace('boxes', 'seen');
    p[sk] = SK.markSeen(p[sk] || {}, key, SK.dateKey(new Date())); save();
  }
  // الصناديق للاختيار: اللي فات ميعاد مراجعته بيظهر أكتر (علامة «اتحفظ» لسه من الصناديق الأصلية)
  const EB = (store) => { const p = P(); return SK.effectiveBoxes(p[store], p[store.replace('boxes', 'seen')], SK.dateKey(new Date())); };
  /* التلميح المتدرّج بعد الغلط: الغلط يبهت ويتقفل، وتاني غلطة الصح ينوّر */
  function wrongHint(b, wrongs, rightBtn) {
    b.classList.add('off'); b.disabled = true; b.setAttribute('aria-disabled', 'true');
    if (SK.hintLevel(wrongs) === 'show' && rightBtn) rightBtn.classList.add('hint');
  }

  /* ───────────── الصوت ───────────── */
  // الصوت المكرر (نفس الكلمة في أكتر من لعبة) متسجّل مرة واحدة — audio_alias بيحوّل الاسم للأصل
  // صوت سدرة: سلمى (كامل) أو جيميني (بيكمل بالتدريج — اللي لسه ما اتعملش بيرجع لسلمى)
  let GV = { files: new Set(), total: 0 };
  const A = (p) => SK.audioPath(p, C && C.audio_alias, S.settings.voice, GV.files);
  const player = new Audio();
  const QA = new Audio(); // التلاوة
  let seq = null, stopCurrent = null;
  // بنجهّز المقطع اللي بعده قبل ما يجي دوره — الجملة بتطلع متصلة بلا سكتات بين المقاطع
  const ahead = new Audio();
  ahead.preload = 'auto';
  // rate: سرعة خاصة للمرة دي بس (زر السلحفاة) — وإلا سرعة الإعدادات
  function play(list, onend, rate) {
    stopAudio();
    list = [].concat(list).map(A);
    if (!S.settings.sound) { if (onend) onend(); return; }
    seq = { list, i: 0, onend, rate };
    step();
  }
  function step() {
    if (!seq) return;
    if (seq.i >= seq.list.length) { const cb = seq.onend; seq = null; if (cb) cb(); return; }
    const mine = seq;
    player.src = seq.list[seq.i++];
    try { player.preservesPitch = true; player.playbackRate = mine.rate || +S.settings.speed || 1; } catch (e) { /* متصفح قديم */ }
    player.play().catch(() => { if (seq === mine) step(); });
    if (mine.list[mine.i]) ahead.src = mine.list[mine.i];
  }
  const SLOW = 0.65;
  player.onended = step;
  player.onerror = step;
  function stopAudio() { seq = null; player.pause(); }
  function stopAll() { stopAudio(); if (stopCurrent) { stopCurrent(); stopCurrent = null; } }
  const PRAISES = ['great', 'super', 'bravo', 'mashallah', 'clever', 'keep'];
  let lastPraise = -1;
  // التكرار يقتل الدافعية — لا نعيد آخر مدحة قيلت
  function praise() { let i; do { i = Math.floor(rnd() * PRAISES.length); } while (i === lastPraise && PRAISES.length > 1); lastPraise = i; return 'ui/' + PRAISES[i]; }

  // لمسة اهتزاز قصيرة مع الصواب والنجوم — في الأجهزة الداعمة فقط (من فرع الجهاز ٢٠٢٦-١٠-٠٥)
  const buzz = () => { sfx('right'); vibe(); };
  const vibe = () => { try { if (navigator.vibrate) navigator.vibrate(25); } catch (e) { /* غير مدعوم */ } };
  // نغمة الخطأ: صاعدة هادئة تدعو للمحاولة لا للفشل — تُولَّد محلياً بلا ملف ولا شبكة
  let actx = null;
  /* مؤثرات قصيرة متولّدة في الجهاز (فقاعة · تصفيق · خطوة · ورقة) — بلا آلات موسيقية وبلا ملفات، وتحت صوت سدرة دايماً */
  const FX = {
    tap: (t) => blip(t, 420, 560, 0.05, 0.03),
    right: (t) => { blip(t, 380, 760, 0.09, 0.06); blip(t + 0.1, 520, 1040, 0.1, 0.06); },
    star: (t) => [0, 0.09, 0.18].forEach((d, k) => blip(t + d, 480 + k * 160, 960 + k * 260, 0.1, 0.05)),
    step: (t) => blip(t, 260, 150, 0.09, 0.09),
    page: (t) => hiss(t, 0.22, 2600, 0.6, 0.05),
    clap: (t) => [0, 0.012, 0.024].forEach((d, k) => hiss(t + d, k === 2 ? 0.12 : 0.02, 1500, 0.9, 0.35)),
  };
  function blip(t, f0, f1, len, vol) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + len + 0.02);
  }
  function hiss(t, len, freq, q, vol) {
    const n = Math.ceil(actx.sampleRate * len), buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    const s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    s.connect(f).connect(g).connect(actx.destination); s.start(t);
  }
  function sfx(name) {
    if (!S.settings.sound || S.settings.fx === false) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      FX[name](actx.currentTime + 0.005);
    } catch (e) { /* متصفح بلا Web Audio */ }
  }
  function softTone() {
    if (!S.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      [523, 659].forEach((f, k) => {
        const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + k * 0.13;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);
        o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.25);
      });
    } catch (e) { /* متصفح بلا Web Audio */ }
  }

  /* ───────────── النجوم والاحتفال ───────────── */
  function paintStars(bump) {
    $('#starsN').textContent = D(P().stars);
    if (bump) { const s = $('#stars'); s.classList.remove('bump'); void s.offsetWidth; s.classList.add('bump'); }
  }
  function addStars(n) {
    if (!n) return;
    const p = P(), before = SK.stickersUnlocked(p.stars, STICKERS.length), stage = SK.treeStage(p.stars).i;
    p.stars += n; save(); paintStars(true); celebrate(); sfx('star'); vibe();
    const grown = SK.treeStage(p.stars);
    if (grown.i > stage) setTimeout(() => toast(`🌳 شجرتك كبرت! بقت ${grown.name}`), 900);
    else if (SK.stickersUnlocked(p.stars, STICKERS.length) > before) setTimeout(() => toast('🏅 ملصق جديد! افتح «ملصقاتي»'), 900);
  }
  // شجرة سدرة: بتكبر مرحلة مرحلة بالنجوم (SK.treeStage) — SVG داخلي بلا ملفات، الثمار بتظهر واحدة واحدة
  // ٢٥ مكان للثمار موزّعة بالتساوي على التاج (نمط زهرة عباد الشمس)، والترتيب مخلوط عشان أول الثمار تتفرّق مش تتكوّم في النص
  const FRUIT_SPOTS = Array.from({ length: 25 }, (_, n) => {
    const i = (n * 7) % 25, r = Math.sqrt((i + 0.5) / 25), a = i * 2.39996;
    return [r * Math.cos(a), r * Math.sin(a)];
  });
  function treeSvg(st) {
    const sway = calm() ? '' : ' class="tree-sway"';
    if (st.i === 0) {   // بذرة في التراب
      return `<svg class="tree-svg" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="104" rx="40" ry="10" fill="#c9965f"/>
        <ellipse cx="60" cy="96" rx="11" ry="8" fill="#8a5a34"/><path d="M60 89q2-9 9-12" stroke="#47c977" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`;
    }
    const k = [0, 0.45, 0.65, 0.85, 1][st.i], trunkH = 18 + 22 * k;
    const cy = 104 - trunkH - 22 * k, rx = 16 + 34 * k, ry = 14 + 28 * k;
    const fruits = FRUIT_SPOTS.slice(0, st.fruits).map(([u, v]) => {
      const fx = 60 + u * rx * 0.74, fy = cy + v * ry * 0.7;
      return `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="${(2.5 + 1.8 * k).toFixed(1)}" fill="${st.i === 4 ? '#f6c445' : '#ff6f59'}"/>`;
    }).join('');
    return `<svg class="tree-svg" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="106" rx="42" ry="8" fill="#c9965f"/>
      <rect x="${60 - 4 - 3 * k}" y="${104 - trunkH}" width="${8 + 6 * k}" height="${trunkH + 2}" rx="5" fill="#a8743f"/>
      <g${sway}><ellipse cx="60" cy="${cy}" rx="${rx}" ry="${ry}" fill="#47c977"/>
      <ellipse cx="${60 - 12 * k}" cy="${cy - 8 * k}" rx="${8 + 16 * k}" ry="${6 + 12 * k}" fill="#5fd68b" opacity=".7"/>${fruits}</g></svg>`;
  }
  function treeCard() {
    const st = SK.treeStage(P().stars);
    return `<button class="tree-card sq" data-go="stickers" aria-label="شجرتي — ${st.name}">${treeSvg(st)}
      <span class="tree-info"><small>🌳 شجرتي</small><b>${st.name}</b>
      <span class="tree-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${st.pct}"><i style="width:${st.pct}%"></i></span>
      <small>${st.to == null ? 'شجرتك كاملة ومثمرة! 🏆' : `باقي ${D(st.left)} ⭐ وتكبر`}</small></span></button>`;
  }
  function celebrate() {
    const fx = $('#fx');
    for (let i = 0; i < 12; i++) {
      const el = document.createElement('i');
      el.textContent = i % 3 ? '⭐' : '✨';
      el.style.left = '50%'; el.style.top = '45%';
      const a = (i / 12) * Math.PI * 2;
      el.style.setProperty('--dx', Math.cos(a) * 160 + 'px'); el.style.setProperty('--dy', Math.sin(a) * 160 + 'px');
      fx.appendChild(el); setTimeout(() => el.remove(), 1200);
    }
    // سدرة تطلّ وتفرح مع الطفل
    const sd = document.createElement('img');
    sd.className = 'sedra-pop'; sd.src = 'img/sedra-face.webp'; sd.alt = '';
    fx.appendChild(sd); setTimeout(() => sd.remove(), 1500);
  }
  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(() => t.remove(), 2600);
  }

  /* ───────────── الألعاب (المهارة وراء كل لعبة) ───────────── */
  const GAMES = {
    ar: { area: 'literacy', emoji: '🎧', title: 'اسمع واختر الحرف', skill: 'التمييز السمعي للحروف' },
    fam: { area: 'literacy', emoji: '🔍', title: 'الحروف المتشابهة', skill: 'التمييز البصري: ب ت ث ن ي' },
    syl: { area: 'literacy', emoji: '🎵', title: 'اسمع واختر الحركة', skill: 'الفتحة والكسرة والضمة' },
    madd: { area: 'literacy', emoji: '〰️', title: 'قصير ولّا ممدود؟', skill: 'المدود: بَ ← بَا (القاعدة النورانية)' },
    pic: { area: 'literacy', emoji: '🖼️', title: 'بأيّ حرف تبدأ؟', skill: 'الصوت الأول في الكلمة' },
    build: { area: 'literacy', emoji: '🧩', title: 'ركّب الكلمة', skill: 'تركيب الحروف: ب + ا + ب' },
    en: { area: 'literacy', emoji: '🔤', title: 'Listen & choose', skill: 'الحروف الإنجليزية' },
    spell: { area: 'literacy', emoji: '🐱', title: 'Spell it', skill: 'تهجئة c-a-t' },
    num: { area: 'math', emoji: '🔢', title: 'كم العدد؟', skill: 'العدّ وربط الرقم بالكمية' },
    flash: { area: 'math', emoji: '⚡', title: 'نظرة سريعة', skill: 'إدراك الكمية بلا عدّ' },
    more: { area: 'math', emoji: '⚖️', title: 'أيّهما أكثر؟', skill: 'المقارنة' },
    seq: { area: 'math', emoji: '🔜', title: 'الرقم الناقص', skill: 'تسلسل الأرقام' },
    memory: { area: 'thinking', emoji: '🃏', title: 'لعبة الذاكرة', skill: 'الذاكرة والتركيز' },
    odd: { area: 'thinking', emoji: '🧐', title: 'أيّها مختلف؟', skill: 'التصنيف والمنطق' },
    pattern: { area: 'thinking', emoji: '🔁', title: 'أكمل النمط', skill: 'الأنماط والتفكير' },
    color: { area: 'thinking', emoji: '🎨', title: 'أين اللون؟', skill: 'الألوان' },
    shape: { area: 'thinking', emoji: '🔷', title: 'أين الشكل؟', skill: 'الأشكال' },
    rhyme: { area: 'literacy', emoji: '🎶', title: 'مَن يشبه آخره؟', skill: 'الوعي الصوتي والقافية' },
    form: { area: 'literacy', emoji: '✍️', title: 'شكل الحرف', skill: 'الحرف في أول الكلمة ووسطها وآخرها' },
    add: { area: 'math', emoji: '➕', title: 'اجمع معي', skill: 'الجمع ضمن ١٠ بالصور' },
    sub: { area: 'math', emoji: '➖', title: 'كم بقي؟', skill: 'الطرح ضمن ١٠ بالصور' },
    size: { area: 'math', emoji: '📐', title: 'الأكبر والأصغر', skill: 'المقارنة بالحجم' },
    sort: { area: 'thinking', emoji: '🗂️', title: 'صنّف معي', skill: 'التصنيف إلى مجموعات' },
    shadow: { area: 'thinking', emoji: '🌑', title: 'أين صاحب الظل؟', skill: 'الإدراك البصري' },
    oppo: { area: 'world', emoji: '↔️', title: 'ما عكسه؟', skill: 'الأضداد والمفاهيم' },
    space: { area: 'world', emoji: '📦', title: 'أين الكرة؟', skill: 'فوق وتحت وداخل ويمين ويسار' },
    emo: { area: 'world', emoji: '😊', title: 'بماذا يشعر؟', skill: 'فهم المشاعر والتعبير عنها' },
    read: { area: 'literacy', emoji: '📗', title: 'اقرأ الكلمة', skill: 'قراءة كلمة مشكولة واختيار صورتها' },
    sight: { area: 'literacy', emoji: '👀', title: 'Tricky words', skill: 'كلمات Jolly Phonics لا تُتهجّى' },
    bond: { area: 'math', emoji: '🔟', title: 'أكمل العشرة', skill: 'روابط العدد ١٠ على الإطار العشري' },
    trace: { area: 'thinking', emoji: '✍️', title: 'خطوط ما قبل الكتابة', skill: 'المهارات الحركية الدقيقة' },
    day: { area: 'world', emoji: '🗓️', title: 'متى نفعل؟', skill: 'تسلسل اليوم وأيام الأسبوع' },
    echo: { area: 'thinking', emoji: '🧠', title: 'كرّر الترتيب', skill: 'الذاكرة العاملة والتركيز' },
    clock: { area: 'math', emoji: '🕐', title: 'الساعة كام؟', skill: 'قراءة الساعة: الساعات ثم النصف' },
    habitat: { area: 'world', emoji: '🏡', title: 'أين يعيش؟', skill: 'الحيوانات وبيئاتها' },
  };
  const AREAS = { literacy: '📖 القراءة', math: '🔢 الرياضيات', thinking: '🧠 التفكير', world: '🌍 أنا وعالمي' };
  const gameAreas = () => { const o = {}; for (const [id, g] of Object.entries(GAMES)) (o[g.area] = o[g.area] || []).push(id); return o; };

  // القراءة مع سدرة: الكلمة اللي بتتقال تنوّر دهبي (SK.wordTimes بيوزّع مدة المقطع على الكلمات)
  let followRaf = 0;
  const unfollow = () => cancelAnimationFrame(followRaf);
  function follow(text, key, sel = '.story-text .w') {
    unfollow();
    const starts = SK.wordTimes(text), spans = $$(sel, view), want = A(key);
    let last = -1;
    const light = () => {
      const mine = seq && decodeURI(player.src).endsWith(want);
      const i = mine && player.duration > 0 ? SK.wordAt(starts, player.currentTime / player.duration) : -1;
      if (i !== last) {
        if (spans[last]) spans[last].classList.remove('on');
        if (spans[i]) spans[i].classList.add('on');
        last = i;
      }
      if (seq) followRaf = requestAnimationFrame(light);
      else if (spans[last]) spans[last].classList.remove('on');
    };
    followRaf = requestAnimationFrame(light);
  }

  /* ───────────── رحلة اليوم ───────────── */
  const surahOrder = () => Q.levels.flatMap((l) => l.surahs);
  const arOrder = () => (S.settings.order === 'shape' ? C.ar_shape_order : C.ar_letters.map((l) => l.i));
  const enOrder = () => (S.settings.enOrder === 'phonics' ? C.en_phonics_order : C.en_letters.map((l) => l.i));
  function planView(it) {
    switch (it.type) {
      case 'ar': { const L = C.ar_letters[it.target]; return { emoji: L.emoji, label: 'حرف ' + L.name, go: 'ar-l/' + it.target }; }
      case 'en': { const L = C.en_letters[it.target]; return { emoji: L.letter, label: 'Letter ' + L.letter, go: 'en-l/' + it.target }; }
      case 'num': return { emoji: D(it.target), label: 'الرقم ' + D(it.target), go: 'num-l/' + it.target };
      case 'surah': return { emoji: '📖', label: 'سورة ' + Q.surahs[it.target].name, go: 'surah/' + it.target };
      case 'story': { const s = C.stories.find((x) => x.id === it.target) || C.stories[0]; return { emoji: s.emoji, label: s.title, go: 'story/' + s.id }; }
      default: { const g = GAMES[it.target] || GAMES.ar; return { emoji: g.emoji, label: g.title, go: 'game/' + it.target }; }
    }
  }
  function todayPlan() {
    const p = P(), day = SK.dateKey(new Date());
    if (!p.plan || p.plan.day !== day) {
      const ctx = { arOrder: arOrder(), enOrder: enOrder(), surahOrder: surahOrder(), storyIds: C.stories.map((s) => s.id), gameAreas: gameAreas() };
      p.plan = { day, items: SK.dailyPlan(Object.assign({ id: kid().id }, p), ctx, day), done: {} };
      save();
    }
    const items = p.plan.items.map((it) => Object.assign(planView(it), { done: !!p.plan.done[it.type] }));
    return { items, done: items.filter((x) => x.done).length };
  }
  function markPlan(type, target) {
    const p = P();
    if (!p.plan || p.plan.day !== SK.dateKey(new Date()) || p.plan.done[type]) return;
    const it = p.plan.items.find((x) => x.type === type);
    if (!it || (target !== undefined && String(it.target) !== String(target))) return;
    p.plan.done[type] = 1; touchStreak();
    if (Object.keys(p.plan.done).length === p.plan.items.length) setTimeout(() => { addStars(5); toast('🏆 أنهيت رحلة اليوم! +٥ نجوم'); play('ui/plan_done'); }, 1600);
  }

  // سلسلة الأيام 🔥 — أي إنجاز في اليوم (بند من الرحلة أو مهمة البيت) يحسب اليوم مرة واحدة
  function touchStreak() { const p = P(); p.streak = SK.bumpStreak(p.streak, SK.dateKey(new Date())); save(); }
  // مهمة البيت لليوم (سلوك يومي باللعب) — نفس المهمة طول اليوم لنفس الطفل
  function homeToday() {
    const list = C.home_tasks || [], day = SK.dateKey(new Date()), p = P();
    const t = list[SK.homeTask(day, list.length, kid().id)];
    return t ? Object.assign({ done: !!(p.home && p.home.day === day && p.home.id === t.id) }, t) : null;
  }
  function homeDone() {
    const t = homeToday();
    if (!t || t.done) return;
    P().home = { day: SK.dateKey(new Date()), id: t.id }; touchStreak();
    render(); addStars(2); toast('🏡 بطل البيت! +٢ نجمة'); play('ui/plan_done');
  }

  /* ───────────── التنقّل ───────────── */
  const routes = {};
  const BACK = { 'ar-l': 'ar', 'en-l': 'en', 'num-l': 'num', surah: 'quran', story: 'stories', game: 'games', 'learn-i': 'learn', 'play-i': 'play', 'journey-u': 'journey', 'reader-u': 'reader', reader: 'journey', 'eng-u': 'eng', eng: 'en', 'eng2-u': 'eng2', eng2: 'en', 'math-u': 'math', 'math-p': 'math', math: 'num', 'math2-u': 'math2', math2: 'num', 'sci-u': 'sci', 'talk-u': 'talk', 'safe-i': 'safe', retell: 'stories', 'world-t': 'world' };
  // تفضيلات الراحة من ركن الأهل: خط أكبر، وحركة أقل
  const comfort = () => { document.body.classList.toggle('big', !!S.settings.big); document.body.classList.toggle('still', !!S.settings.still); };
  const go = (h) => { if (location.hash === '#' + h) render(); else location.hash = h; };
  function setTitle(t) { $('#title').textContent = t; document.title = t + ' — سدرة'; }
  function render() {
    stopAll();
    comfort();
    if (!C) return;
    const parts = (location.hash.slice(1) || 'home').split('/');
    const r = routes[parts[0]] ? parts[0] : 'home';
    $('#back').hidden = r === 'home';
    $('#me').hidden = r !== 'home';
    document.body.classList.toggle('at-home', r === 'home');
    view.onclick = null;
    view.innerHTML = '';
    window.scrollTo(0, 0);
    routes[r](...parts.slice(1));
    checkTime();
  }
  $('#back').onclick = () => {
    const p = (location.hash.slice(1) || 'home').split('/');
    if (p[0] === 'trace') return go((p[1] === 'num' ? 'num' : p[1]) + '-l/' + p[2]);
    go(BACK[p[0]] || 'home');
  };
  $('#stars').onclick = () => go('stickers');
  window.addEventListener('hashchange', render);
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g && view.contains(g)) {
      sfx('tap');
      // بطاقات الرئيسية: ارتداد ونجوم ثم الانتقال — ١٧٠ms ليرى الطفل أثر لمسته
      if (g.classList.contains('sq') && !calm()) { pop(g); sparkle(e.clientX, e.clientY); setTimeout(() => go(g.dataset.go), 170); return; }
      go(g.dataset.go); return;
    }
    const s = e.target.closest('[data-say]');
    if (s && view.contains(s)) { play(s.dataset.say.split('|'), null, s.dataset.slow ? SLOW : 0); return; }
  });

  /* ───────────── الرئيسية ───────────── */
  // أربع بطاقات كبيرة للأساس، والباقي فقاعات — الطفل يرى خيارات قليلة واضحة لا اثنتي عشرة دفعة واحدة
  const TILES = [
    ['ar', 'أ ب ت', 'الحروف', 'c-green'], ['num', '١ ٢ ٣', 'الأرقام', 'c-orange'],
    ['quran', '📖', 'قرآني', 'c-teal'], ['games', '🎮', 'ألعاب', 'c-red'],
  ];
  const BUBBLES = [
    ['en', '🔤', 'English', 'c-blue'], ['stories', '📚', 'حكايات', 'c-purple'], ['duas', '🤲', 'أذكاري', 'c-pink'],
    ['adab', '🌷', 'آدابي', 'c-yellow'], ['learn', '🕌', 'ديني', 'c-cyan'], ['colors', '🎨', 'ألوان', 'c-lime'],
    ['world', '🌍', 'عالمي', 'c-sky'], ['safe', '🦺', 'ماذا أفعل؟', 'c-green'], ['stickers', '🏅', 'ملصقاتي', 'c-purple'],
  ];
  // تميمة سدرة: وش الشخصية (سالوبيت + كعكتين، من 2026-10-22) — صورة محلية محفوظة للعمل بلا نت
  // الوقفة الكاملة من مرجع الحلقات (sedra_v2_stand) مقصوصة بخلفية شفافة
  const MASCOT = `<img class="mascot" src="img/sedra-stand.webp" alt="" width="72" height="210" decoding="async">`;
  routes.home = () => {
    setTitle('سدرة');
    const k = kid(), plan = todayPlan(), pct = Math.round((plan.done / plan.items.length) * 100);
    const fire = SK.streakNow(P().streak, SK.dateKey(new Date())), ht = homeToday(), todo = plan.items.find((x) => !x.done), due = dueNow().length;
    $('#me').textContent = k.avatar;
    view.innerHTML = `
      <section class="hero">
        <button class="mascot-btn sq" id="mascot" aria-label="سدرة">${MASCOT}</button>
        <div class="hero-side"><div class="bubble"><b>أهلاً ${esc(k.name || 'يا بطل')}!</b><span>${todo ? 'محطتك الآن' : 'أنهيتَ رحلة اليوم 🏆'}</span></div>
          <button class="start sq" id="start" data-go="${todo ? todo.go : 'play'}"><span class="emo">${esc(todo ? todo.emoji : '🎈')}</span><span class="tx"><b>${todo ? (plan.done ? 'كمّل' : 'ابدأ') : 'العب واكتشف'}</b>${todo ? `<small>${esc(todo.label)}</small>` : ''}</span><i>◀</i></button></div>
      </section>
      ${S.profiles.length > 1 ? `<div class="kids">${S.profiles.map((x) => `<button data-kid="${x.id}" class="sq ${x.id === k.id ? 'on' : ''}" aria-label="${esc(x.name || 'طفل')}">${x.avatar}</button>`).join('')}</div>` : ''}
      <div class="journey">
        <div class="journey-h"><b>🗺️ رحلة اليوم</b>${fire ? `<span class="fire" aria-label="أيام متتالية">🔥 ${D(fire)}</span>` : ''}<span>${D(plan.done)} / ${D(plan.items.length)}</span></div>
        <div class="water" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" style="--p:${pct}%"><i></i><span class="drop">${pct === 100 ? '🏆' : '⭐'}</span></div>
        <div class="plan-items">${plan.items.map((it) => `<button class="plan-it sq ${it.done ? 'done' : ''}" data-go="${it.go}"><span class="emo">${esc(it.emoji)}</span><span>${esc(it.label)}</span></button>`).join('')}</div>
        ${ht ? `<div class="home-task ${ht.done ? 'done' : ''}">
          <button class="ht-say" data-say="home/${ht.id}" aria-label="اسمع المهمة"><span class="emo">${ht.emoji}</span><span><small>🏡 مهمة البيت</small><b>${esc(ht.text)}</b></span></button>
          ${ht.done ? '<span class="ht-ok">✅</span>' : '<button class="btn ht-btn" id="htDone">فعلتُها ✅</button>'}</div>` : ''}
      </div>
      ${due ? `<button class="rv-card sq" data-go="review"><span class="emo">🔁</span><span><b>مراجعة اليوم</b><small>${due === 1 ? 'شيء واحد ينتظرك' : due === 2 ? 'شيئان ينتظرانك' : `${D(due)} أشياء تنتظرك`}</small></span><i>◀</i></button>` : ''}
      ${jour().card()}
      ${reader().ready() ? reader().card() : ''}
      ${mathCards()}
      ${science().card()}
      ${talk().card()}
      <div class="duo"><button class="duo-b c-orange sq" data-go="play"><span class="emo">🧪</span><b>العب واكتشف</b></button>
        <button class="duo-b c-purple sq" data-go="tv"><span class="emo">📺</span><b>قناة سدرة</b></button></div>
      <div class="big4">${TILES.map(([r, big, lbl, cls]) => `<button class="card4 sq ${cls}" data-go="${r}"><span class="big">${big}</span><span class="lbl">${lbl}</span></button>`).join('')}</div>
      <div class="bubbles">${BUBBLES.map(([r, emo, lbl, cls]) => `<button class="bub sq" data-go="${r}"><span class="ball ${cls}">${emo}</span><span class="lbl">${lbl}</span></button>`).join('')}</div>
      ${treeCard()}
      <button class="fab" id="fab" aria-label="ركن الأهل — اضغط مطوّلاً"><span>🔒</span></button>
      <button class="fab fab-time" id="fabTime" data-go="time" aria-label="وقت الاستخدام — للأهل"><span>⏱️</span></button>`;
    $$('[data-kid]', view).forEach((b) => (b.onclick = () => { S.active = b.dataset.kid; save(); paintStars(); render(); }));
    $('#mascot').onclick = (e) => { pop(e.currentTarget); sparkle(e.clientX, e.clientY); play(['ui/welcome', 'ui/today_go']); pop($('#start')); };
    if ($('#htDone')) $('#htDone').onclick = homeDone;
    parentHold($('#fab'));
  };
  // «العب واكتشف»: تجارب السحب والحركة في play.js
  let labs = null, trip = null, sheets = null, engl = null, engl2 = null, mathKit = null, mathKit2 = null, sciKit = null, talkKit = null, lifeKit = null, readKit = null;
  const kit = () => ({ SK, $, $$, view, esc, D, rnd, play, praise, softTone, buzz, sparkle, pop, calm, addStars, celebrate, sfx, SLOW, updBox, wrongHint, follow, kid,
    setTitle, go, save, P, toonMove, TOON, SHAPE_SVG, C: () => C, stop: stopAudio, micOn: () => !!S.settings.mic && !!window.MediaRecorder, onStop: (f) => { stopCurrent = f; }, readerCard: () => reader().card() });
  const lab = () => labs || (labs = SedraPlay.create(kit()));
  // «رحلة القراءة» في journey.js، والأوراق المطبوعة في sheets.js
  const jour = () => trip || (trip = SedraJourney.create(kit()));
  const reader = () => readKit || (readKit = SedraReader.create(kit()));   // المرحلة التانية: طريق القراءة
  const eng = () => engl || (engl = SedraEnglish.create(kit()));
  const eng2 = () => engl2 || (engl2 = SedraReader.english(kit()));   // المستوى الثاني بنفس قالب «طريق القراءة»
  const maths = () => mathKit || (mathKit = SedraMath.create(kit()));
  const maths2 = () => mathKit2 || (mathKit2 = SedraMath.create(kit(), 2));
  const mathCards = () => maths().card() + (SK.math2Ready(P(), C.math.length) ? maths2().card() : '');
  const talk = () => talkKit || (talkKit = SedraTalk.create(kit()));
  const science = () => sciKit || (sciKit = SedraScience.create(kit()));
  const life = () => lifeKit || (lifeKit = SedraLife.create(kit()));
  const paper = () => sheets || (sheets = SedraSheets.create(Object.assign(kit(), { back: parentsPanel })));
  routes.journey = () => jour().map();
  routes['journey-u'] = (u, s) => jour().step(u, s);
  routes.reader = () => reader().map();
  routes['reader-u'] = (u, s) => reader().step(u, s);
  routes.eng = () => eng().map();
  routes['eng-u'] = (u, s) => eng().step(u, s);
  routes.eng2 = () => eng2().map();
  routes['eng2-u'] = (u, s) => eng2().step(u, s);
  routes.math = () => maths().map();
  routes['math-u'] = (u, s) => maths().step(u, s);
  routes['math-p'] = () => maths().place();
  routes.math2 = () => maths2().map();
  routes['math2-u'] = (u, s) => maths2().step(u, s);
  routes.talk = () => talk().map();
  routes['talk-u'] = (u, s) => talk().step(u, s);
  routes.sci = () => science().map();
  routes['sci-u'] = (u, s) => science().step(u, s);
  routes.safe = () => life().safe();
  routes['safe-i'] = (id) => life().safeItem(id);
  routes.retell = (id) => life().retell(id);
  routes.play = () => lab().home();
  routes['play-i'] = (id) => lab().item(id);
  $('#me').onclick = (e) => { pop(e.currentTarget); play('ui/welcome'); };

  /* ── تفاعل الطفل: ضغطة «إسفنجية» ثم ارتداد ونجوم صغيرة من موضع الإصبع ── */
  const calm = () => !!S.settings.still || !!window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function pop(el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  function sparkle(x, y) {
    if (calm()) return;
    const fx = $('#fx');
    for (let i = 0; i < 7; i++) {
      const el = document.createElement('i'), a = (i / 7) * Math.PI * 2 + rnd() * 0.5, d = 46 + rnd() * 34;
      el.className = 'sp'; el.textContent = i % 2 ? '⭐' : '✨';
      el.style.left = x + 'px'; el.style.top = y + 'px';
      el.style.setProperty('--dx', Math.cos(a) * d + 'px'); el.style.setProperty('--dy', Math.sin(a) * d + 'px');
      fx.appendChild(el); setTimeout(() => el.remove(), 700);
    }
  }
  // ركن الأهل: ضغطة مطوّلة ١٫٢ ثانية (الحلقة تمتلئ) ثم سؤال الضرب — بابان لا يفتحهما طفل صدفة
  function parentHold(btn) {
    const HOLD = 1200;
    let t0 = 0, raf = 0;
    const reset = () => { cancelAnimationFrame(raf); t0 = 0; btn.style.setProperty('--hold', '0'); };
    const tick = () => {
      const p = Math.min(1, (performance.now() - t0) / HOLD);
      btn.style.setProperty('--hold', p);
      if (p >= 1) { reset(); vibe(); go('parents'); return; }
      raf = requestAnimationFrame(tick);
    };
    btn.onpointerdown = (e) => { e.preventDefault(); t0 = performance.now(); raf = requestAnimationFrame(tick); };
    btn.onpointerup = btn.onpointerleave = btn.onpointercancel = () => { if (t0 && performance.now() - t0 < 300) toast('👨‍👩‍👧 للأهل: اضغط مطوّلاً'); reset(); };
    btn.oncontextmenu = (e) => e.preventDefault();
  }

  /* ───────────── الحروف العربية ───────────── */
  routes.ar = () => {
    setTitle('الحروف العربية');
    const shape = S.settings.order === 'shape';
    view.innerHTML = `
      <div class="qbar"><button class="toggle ${shape ? '' : 'on'}" data-order="abc">أ ب ت — الترتيب</button>
        <button class="toggle ${shape ? 'on' : ''}" data-order="shape">المتشابهة معاً</button></div>
      <div class="grid wave-in">${arOrder().map((i, k) => { const L = C.ar_letters[i]; return `<button class="cell ${(P().boxes_ar[i] || 0) >= 3 ? 'done' : ''}" style="--d:${k}" data-go="ar-l/${i}"><span class="l">${L.letter}</span><span class="e">${L.emoji}</span></button>`; }).join('')}</div>
      <div class="row-title">العب وتعلّم</div>
      <div class="list">${['ar', 'fam', 'syl', 'madd', 'pic', 'build', 'read', 'memory'].map(gameItem).join('')}</div>`;
    $$('[data-order]', view).forEach((b) => (b.onclick = () => { S.settings.order = b.dataset.order; save(); render(); }));
  };
  const letterChar = (g) => `<span class="eyes" aria-hidden="true"><i></i><i></i></span><span class="g">${g}</span>`;
  // الحرف بينطّ لما يتلمس (الحركة بتبدأ من الأول كل لمسة)
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.big-letter, .num-big, .grid .cell');
    if (!b) return;
    b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump');
    if (b.classList.contains('lchar')) hop();
  });
  function hop() {
    const bd = $('#buddy');
    if (!bd) return;
    bd.classList.remove('hop'); void bd.offsetWidth; bd.classList.add('hop');
  }
  function gameItem(id) {
    const g = GAMES[id], rec = P().games[id];
    return `<button class="item" data-go="game/${id}"><span class="emo">${g.emoji}</span><span><span class="tt">${esc(g.title)}</span><span class="st">${esc(g.skill)}${rec ? ' · أفضل نتيجة ' + '⭐'.repeat(rec.best) : ''}</span></span></button>`;
  }
  // الحرف المستهدف ملوّن جوّه كلمته (#ff6f59) — الطفل يشوف الحرف ده فين في الكلمة؛ الحركات تفضل معاه
  const ALEF = 'اأإآ';
  function markLetter(word, letter) {
    const chars = [...word], same = (c) => c === letter || (ALEF.includes(letter) && ALEF.includes(c));
    const k = chars.findIndex(same);
    if (k < 0) return esc(word);
    let e = k + 1;
    while (e < chars.length && /[ً-ْٰ]/.test(chars[e])) e++;
    return esc(chars.slice(0, k).join('')) + `<span class="hl">${esc(chars.slice(k, e).join(''))}</span>` + esc(chars.slice(e).join(''));
  }
  routes['ar-l'] = (i) => {
    i = ((+i || 0) % 28 + 28) % 28;
    const L = C.ar_letters[i], f = L.forms, h = L.harakat;
    setTitle('حرف ' + L.name);
    view.innerHTML = `${buddyHtml('letter')}
      <div class="card center">
        <button class="big-letter lchar" data-say="ar/${i}">${letterChar(L.letter)}</button>
        <button class="word" data-say="ar/${i}"><span class="emo">${L.emoji}</span><span>${markLetter(L.word, L.letter)}</span></button>
        <div class="ears"><button class="btn round" data-say="ar/${i}" aria-label="اسمع">🔊</button><button class="btn ghost round" data-say="ar/${i}" data-slow="1" aria-label="اسمع ببطء">🐢</button></div>
        <div class="row-title">الحركات — اضغط واسمع</div>
        <div class="chips">${['فتحة', 'كسرة', 'ضمة'].map((nm, k) => `<button class="chip" data-say="syl/${i}_${k}">${h[k]}<small>${nm}</small></button>`).join('')}<span class="chip">${h[3]}<small>سكون</small></span></div>
        <div class="row-title">المدود — الصوت بيطوّل</div>
        <div class="chips">${['ا', 'ي', 'و'].map((m, k) => `<button class="chip madd" data-say="madd/${i}_${k}">${L.madd[k]}<small>مدّ ${m}</small></button>`).join('')}</div>
        <div class="row-title">شكل الحرف في الكلمة</div>
        <div class="chips">${[['alone', 'وحده'], ['start', 'أوّل'], ['middle', 'وسط'], ['end', 'آخر']].map(([k, nm]) => `<span class="chip">${f[k]}<small>${nm}</small></span>`).join('')}</div>
      </div>
      <div class="nav">
        <button class="btn ghost round" data-go="ar-l/${(i + 27) % 28}" aria-label="السابق">→</button>
        <button class="btn" data-go="trace/ar/${i}">✍️ اكتب الحرف</button>
        <button class="btn ghost round" data-go="ar-l/${(i + 1) % 28}" aria-label="التالي">←</button>
      </div>`;
    play('ar/' + i);
    markPlan('ar', i);
    const again = letterMoves(L.emoji);
    $$('.big-letter, .word, #buddy', view).forEach((x) => x.addEventListener('click', () => setTimeout(again, 150)));
  };

  /* ───────────── English ───────────── */
  routes.en = () => {
    setTitle('English ABC');
    const ph = S.settings.enOrder === 'phonics';
    view.innerHTML = `${eng().card()}${eng2().ready() ? eng2().card() : ''}
      <div class="qbar"><button class="toggle ${ph ? '' : 'on'}" data-eo="abc">A → Z</button>
        <button class="toggle ${ph ? 'on' : ''}" data-eo="phonics">s a t p i n — Phonics</button></div>
      <div class="grid en wave-in">${enOrder().map((i, k) => { const L = C.en_letters[i]; return `<button class="cell ${(P().boxes_en[i] || 0) >= 3 ? 'done' : ''}" style="--d:${k}" data-go="en-l/${i}"><span class="l">${L.letter}${L.lower}</span><span class="e">${L.emoji}</span></button>`; }).join('')}</div>
      <div class="row-title">Play & learn</div>
      <div class="list">${['en', 'spell', 'sight'].map(gameItem).join('')}</div>`;
    $$('[data-eo]', view).forEach((b) => (b.onclick = () => { S.settings.enOrder = b.dataset.eo; save(); render(); }));
  };
  routes['en-l'] = (i) => {
    i = ((+i || 0) % 26 + 26) % 26;
    const L = C.en_letters[i];
    setTitle('Letter ' + L.letter);
    view.innerHTML = `${buddyHtml('letter')}
      <div class="card center en">
        <button class="big-letter lchar" data-say="en/${i}">${letterChar(L.letter + L.lower)}</button>
        <button class="word" data-say="en/${i}" dir="ltr"><span class="emo">${L.emoji}</span><span>${esc(L.word)}</span></button>
        <div class="meaning">${esc(L.ar)}${L.letter === 'X' ? ' — ' + esc(C.en_x_note) : ''}</div>
      </div>
      <div class="nav">
        <button class="btn ghost round" data-go="en-l/${(i + 25) % 26}" aria-label="السابق">→</button>
        <button class="btn blue" data-go="trace/en/${i}">✍️ Write it</button>
        <button class="btn ghost round" data-go="en-l/${(i + 1) % 26}" aria-label="التالي">←</button>
      </div>`;
    play('en/' + i);
    markPlan('en', i);
    const again = letterMoves(L.emoji);
    $$('.big-letter, .word, #buddy', view).forEach((x) => x.addEventListener('click', () => setTimeout(again, 150)));
  };

  /* ───────────── الأرقام ───────────── */
  routes.num = () => {
    setTitle('الأرقام');
    view.innerHTML = `
      ${mathCards()}
      <div class="grid wave-in">${C.numbers.map((N) => `<button class="cell ${(P().boxes_num[N.n] || 0) >= 3 ? 'done' : ''}" style="--d:${N.n}" data-go="num-l/${N.n}"><span class="l">${D(N.n)}</span><span class="e">${N.n}</span></button>`).join('')}</div>
      <div class="row-title">العب وتعلّم</div>
      <div class="list">${['num', 'flash', 'more', 'seq', 'bond'].map(gameItem).join('')}</div>`;
  };
  function tenFrame(n, emoji, clickable) {
    const frames = Math.max(1, Math.ceil(n / 10));
    let html = '';
    for (let f = 0; f < frames; f++) {
      html += '<div class="tenframe">';
      for (let c = 0; c < 10; c++) {
        const idx = f * 10 + c, on = idx < n;
        html += clickable && on ? `<button class="tf obj" data-idx="${idx}">${emoji}</button>` : `<span class="tf ${on ? 'full' : ''}">${on ? emoji : ''}</span>`;
      }
      html += '</div>';
    }
    return html;
  }
  routes['num-l'] = (n) => {
    n = Math.max(0, Math.min(20, +n || 0));
    const N = C.numbers[n], emoji = C.count_emoji[n % C.count_emoji.length];
    setTitle('الرقم ' + D(n));
    view.innerHTML = `${buddyHtml('count')}
      <div class="card center">
        <button class="num-big lchar" data-say="num/ar${n}">${letterChar(`<span>${D(n)}</span><span>${n}</span>`)}</button>
        <div class="chips">
          <button class="word" data-say="num/ar${n}">🔊 ${N.ar}</button>
          <button class="word" data-say="num/en${n}" dir="ltr">🔊 ${N.en}</button>
        </div>
        ${n ? `<p class="note">اضغط على كل واحدة وعُدّ معي 👆</p><div class="frames">${tenFrame(n, emoji, true)}</div>` : `<p class="note">صفر يعني: لا شيء</p><div class="frames">${tenFrame(0, '', false)}</div>`}
      </div>
      <div class="nav">
        <button class="btn ghost round" data-go="num-l/${n ? n - 1 : 20}" aria-label="السابق">→</button>
        ${n < 10 ? `<button class="btn orange" data-go="trace/num/${n}">✍️ اكتب الرقم</button>` : '<span></span>'}
        <button class="btn ghost round" data-go="num-l/${n < 20 ? n + 1 : 0}" aria-label="التالي">←</button>
      </div>`;
    let count = 0;
    $$('.tf.obj', view).forEach((b) => (b.onclick = () => {
      if (b.classList.contains('on')) return;
      count++; b.classList.add('on'); b.insertAdjacentHTML('beforeend', `<b>${D(count)}</b>`);
      toonMove(count % 2 ? 'countL' : 'countR', 600);
      if (count === n) {
        buddy('happy');
        play(['num/ar' + count, praise()]);
        const p = P();
        if ((p.boxes_num[n] || 0) < 1) { updBox('boxes_num', n, true); addStars(1); }
      } else play('num/ar' + count);
    }));
    play(n ? ['num/ar' + n, 'ui/count_me'] : 'num/ar0');
    markPlan('num', n);
    toonMove('write', 950);
  };

  /* ───────────── لوحة الكتابة بالإصبع — مشتركة للحروف والأرقام وخطوط ما قبل الكتابة ───────────── */
  // shape(ctx, W, mode): mode «guide» = الدليل المنقّط، «solid» = الشكل المليان اللي الكتابة بتتقيّم عليه.
  // «خلصت» ← التغطية والدقة (SK.traceScore) ← النجوم في traced[key] (الزيادة بس بتتضاف) ← onStars(stars).
  // بترجّع دالة تعيد رسم الدليل (الحروف بتستعملها لما الخط يتحمّل).
  function tracePad(shape, key, onStars) {
    const bg = $('#trBg'), ink = $('#trInk');
    const size = bg.getBoundingClientRect().width, dpr = Math.min(2, window.devicePixelRatio || 1);
    [bg, ink].forEach((c) => { c.width = c.height = Math.round(size * dpr); });
    const W = bg.width, g = bg.getContext('2d'), x = ink.getContext('2d');
    const guide = () => { g.clearRect(0, 0, W, W); shape(g, W, 'guide'); };
    guide();
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle = '#2bb673'; x.lineWidth = W * 0.075;
    let drawing = false, last = null;
    const pos = (e) => { const r = ink.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * W) / r.height]; };
    ink.onpointerdown = (e) => { drawing = true; ink.setPointerCapture(e.pointerId); last = pos(e); x.beginPath(); x.arc(last[0], last[1], x.lineWidth / 2, 0, 7); x.fill(); };
    ink.onpointermove = (e) => { if (!drawing) return; const p = pos(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(p[0], p[1]); x.stroke(); last = p; };
    ink.onpointerup = ink.onpointercancel = () => { drawing = false; };
    $('#trClear').onclick = () => { x.clearRect(0, 0, W, W); $('#trRes').textContent = ''; };
    const grid = (src, N) => {
      const c = document.createElement('canvas'); c.width = c.height = N;
      const cx = c.getContext('2d'); cx.drawImage(src, 0, 0, N, N);
      const d = cx.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N);
      for (let k = 0; k < N * N; k++) out[k] = d[k * 4 + 3] > 50 ? 1 : 0;
      return out;
    };
    $('#trDone').onclick = () => {
      const N = 64, solid = document.createElement('canvas'); solid.width = solid.height = W;
      shape(solid.getContext('2d'), W, 'solid');
      const mask = grid(solid, N), s = SK.traceScore(mask, SK.dilate(grid(ink, N), N, 2), SK.dilate(mask, N, 4));
      if (!s.stars) { $('#trRes').textContent = '🙂'; softTone(); play('ui/again'); return; }
      const p = P(), prev = p.traced[key] || 0;
      $('#trRes').textContent = '⭐'.repeat(s.stars);
      play(praise());
      p.traced[key] = Math.max(prev, s.stars); save();
      addStars(s.stars > prev ? s.stars - prev : 1);
      if (onStars) onStars(s.stars);
    };
    return guide;
  }

  /* ───────────── الكتابة بالإصبع ───────────── */
  routes.trace = (kind, i) => {
    i = +i || 0;
    const ch = kind === 'ar' ? C.ar_letters[i % 28].letter : kind === 'en' ? C.en_letters[i % 26].letter : D(Math.min(9, i));
    setTitle('اكتب ' + ch);
    view.innerHTML = `
      <p class="center note">مرّر إصبعك فوق الخط المنقّط 👆</p>
      <div class="trace-wrap"><canvas id="trBg"></canvas><canvas id="trInk"></canvas></div>
      <div class="result" id="trRes"></div>
      <div class="nav"><button class="btn ghost" id="trClear">🔄 من جديد</button><button class="btn" id="trDone">✅ خلصت</button></div>`;
    // الحرف نفسه: منقّط للدليل، ومليان للتقييم
    const font = (W) => `800 ${Math.round(W * 0.62)}px "Baloo Bhaijaan 2", sans-serif`;
    const letter = (ctx, W, mode) => {
      ctx.font = font(W); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'rtl';
      if (mode === 'solid') { ctx.fillStyle = '#000'; ctx.fillText(ch, W / 2, W * 0.56); return; }
      ctx.fillStyle = '#e6f2ea'; ctx.fillText(ch, W / 2, W * 0.56);
      ctx.setLineDash([W / 50, W / 45]); ctx.lineWidth = W / 110; ctx.strokeStyle = '#86bb9b'; ctx.strokeText(ch, W / 2, W * 0.56); ctx.setLineDash([]);
    };
    const redraw = tracePad(letter, kind + i, (stars) => {
      if (stars >= 2 && kind !== 'num') updBox(kind === 'ar' ? 'boxes_ar' : 'boxes_en', i, true);
    });
    if (document.fonts) document.fonts.load(font(100)).then(redraw).catch(() => {});   // الخط بيتحمّل ← نعيد رسم الدليل
    play('ui/trace');
  };

  /* ───────────── القرآن ───────────── */
  routes.quran = () => {
    setTitle('قرآني');
    const mem = P().memorized;
    view.innerHTML = Q.levels.map((lv) => `
      <div class="level"><h3>${esc(lv.title)}</h3><p>${esc(lv.hint)}</p>
        <div class="surahs">${lv.surahs.map((n) => { const s = Q.surahs[n]; return `<button class="surah ${mem[n] ? 'done' : ''}" data-go="surah/${n}"><span class="nm">${s.name}</span><span class="ct">${D(s.count)} آيات</span></button>`; }).join('')}</div>
      </div>`).join('') + '<p class="source">التلاوة من EveryAyah.com — المصحف المعلّم مخصوص لتعليم الأطفال</p>';
  };
  routes.surah = (n) => {
    const s = Q.surahs[n];
    if (!s) return go('quran');
    setTitle('سورة ' + s.name);
    const st = S.settings, mem = !!P().memorized[n];
    view.innerHTML = `
      <p class="idea">💡 ${esc(s.idea)}</p>
      <div class="qbar">
        <button class="btn" id="qPlay">▶️ استمع</button>
        <select id="qRep" aria-label="التكرار">${[1, 3, 5].map((r) => `<option value="${r}" ${+st.repeat === r ? 'selected' : ''}>كل آية × ${D(r)}</option>`).join('')}</select>
        <button class="toggle ${st.echo ? 'on' : ''}" id="qEcho">🗣️ وقت للترديد</button>
        <select id="qRec" aria-label="القارئ">${Q.reciters.map((r) => `<option value="${r.id}" ${st.reciter === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
      </div>
      <div class="mushaf">${+n !== 1 ? `<span class="basmala">${Q.basmala}</span>` : ''}${s.ayat.map((t, k) => `<span class="ayah" data-a="${k + 1}">${t} <span class="an">﴿${D(k + 1)}﴾</span></span> `).join('')}</div>
      <p class="note center">اضغط على أي آية لتسمع من عندها</p>
      <div class="nav"><button class="btn ghost" id="qSave">⤓ بدون نت</button><button class="btn ${mem ? '' : 'orange'}" id="qMem">${mem ? '✅ حفظتُها' : '⭐ حفظتُها'}</button></div>
      <p class="source">${esc(Q.source.name)} · التلاوة: EveryAyah.com</p>`;
    let queue = [], qi = 0, playing = false, timer = null;
    const clearHl = () => $$('.cur', view).forEach((e) => e.classList.remove('cur'));
    function hl(it) {
      clearHl();
      const el = it.basmala ? $('.basmala', view) : $(`.ayah[data-a="${it.a}"]`, view);
      if (el) { el.classList.add('cur'); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    }
    function next() {
      if (!playing) return;
      if (qi >= queue.length) { stop(); markPlan('surah', n); play(praise()); return; }
      const it = queue[qi];
      hl(it);
      QA.src = SK.ayahUrl(S.settings.reciter, it.s, it.a);
      QA.play().catch(() => stop('اضغط ▶️ مرة أخرى'));
    }
    function stop(msg) {
      playing = false; clearTimeout(timer); QA.pause(); clearHl();
      const b = $('#qPlay'); if (b) b.textContent = '▶️ استمع';
      if (msg) toast(msg);
    }
    QA.onended = () => {
      const done = queue[qi]; qi++;
      if (S.settings.echo && done && !done.basmala) timer = setTimeout(next, Math.min(15000, (QA.duration || 3) * 1000 + 600));
      else next();
    };
    QA.onerror = () => { if (playing) stop('تعذّر تحميل التلاوة — تأكد من الإنترنت أو احفظ السورة'); };
    function start(from) {
      stopAudio(); clearTimeout(timer);
      queue = SK.surahQueue(+n, s.count, +S.settings.repeat, from); qi = 0; playing = true;
      $('#qPlay').textContent = '⏸️ إيقاف'; next();
    }
    stopCurrent = () => stop();
    $('#qPlay').onclick = () => (playing ? stop() : start(1));
    $$('.ayah', view).forEach((el) => (el.onclick = () => start(+el.dataset.a)));
    $('#qRep').onchange = (e) => { S.settings.repeat = +e.target.value; save(); };
    $('#qEcho').onclick = (e) => { S.settings.echo = !S.settings.echo; e.currentTarget.classList.toggle('on', S.settings.echo); save(); };
    $('#qRec').onchange = (e) => { S.settings.reciter = e.target.value; save(); if (playing) start(queue[qi] && !queue[qi].basmala ? queue[qi].a : 1); };
    $('#qMem').onclick = (e) => {
      const p = P(), was = !!p.memorized[n];
      p.memorized[n] = !was; save();
      e.currentTarget.textContent = was ? '⭐ حفظتُها' : '✅ حفظتُها';
      e.currentTarget.classList.toggle('orange', was);
      if (!was) { if (!p.memorized['_' + n]) { p.memorized['_' + n] = 0; addStars(5); } markPlan('surah', n); play(praise()); }
    };
    $('#qSave').onclick = async (e) => {
      const b = e.currentTarget, rec = S.settings.reciter;
      const urls = (+n !== 1 ? [SK.ayahUrl(rec, 1, 1)] : []).concat(s.ayat.map((_, k) => SK.ayahUrl(rec, +n, k + 1)));
      try {
        const cache = await caches.open('sedra-quran');
        let k = 0;
        for (const u of urls) {
          if (!(await cache.match(u))) { const r = await fetch(u, { mode: 'cors' }); if (!r.ok) throw new Error(r.status); await cache.put(u, r); }
          b.textContent = `⤓ ${D(++k)} / ${D(urls.length)}`;
        }
        b.textContent = '✅ محفوظة بدون إنترنت';
      } catch (err) { b.textContent = '⚠️ تعذّر الحفظ — تأكد من الإنترنت'; }
    };
  };

  /* ───────────── القصص ───────────── */
  const KIND = { quran: ['من القرآن', ''], sunnah: ['من السنة', 'sunnah'], adab: ['حكاية تربوية', 'adab'] };
  routes.stories = () => {
    setTitle('حكايات');
    const read = P().stories;
    view.innerHTML = `<div class="list">${C.stories.map((s) => `
      <button class="item ${read[s.id] ? 'done' : ''}" data-go="story/${s.id}"><span class="emo">${s.emoji}</span>
        <span><span class="tt">${esc(s.title)}</span><span class="tag ${KIND[s.kind][1]}">${KIND[s.kind][0]}</span></span></button>`).join('')}</div>`;
  };
  routes.story = (id) => {
    const st = C.stories.find((x) => x.id === id);
    if (!st) return go('stories');
    setTitle(st.title);
    const pages = SK.storyPages(st), total = pages.length;
    let pg = 0, autoTimer = null;
    stopCurrent = () => { clearTimeout(autoTimer); unfollow(); };
    const advance = () => { clearTimeout(autoTimer); if (S.settings.auto && pg < total - 1) autoTimer = setTimeout(() => { pg++; paint(); }, S.settings.sound ? 1400 : 7000); };
    function paint() {
      clearTimeout(autoTimer); unfollow(); stopAudio();
      const dots = `<div class="dots">${Array.from({ length: total }, (_, k) => `<i class="${k === pg ? 'on' : ''}"></i>`).join('')}</div>`;
      let body = '', audio = null;
      const at = pages[pg], part = at.k === 'part' ? st.parts[at.i] : null;
      if (part) {
        if (part.quran) {
          body = `<div class="ayah-q">${part.quran}</div><div class="ref">﴿ ${esc(part.ref)} ﴾</div>
            <div class="center" style="margin-top:12px"><button class="btn" data-say="${SK.ayahUrl(S.settings.reciter, part.s, part.a)}">🔊 استمع للآية</button></div>`;
          audio = SK.ayahUrl(S.settings.reciter, part.s, part.a);
        } else {
          body = `<p class="story-text">${part.text.split(/\s+/).filter(Boolean).map((w) => `<span class="w">${esc(w)}</span>`).join(' ')}</p>`;
          audio = pg === 0 ? [`story/${id}_t`, `story/${id}_0`] : `story/${id}_${at.i}`;
        }
        if (pg === 0) body = `<div class="story-emo">${st.emoji}</div><h2 class="center">${esc(st.title)}</h2>` + body;
        else if (part.pic) body = `<div class="story-emo pic">${esc(part.pic)}</div>` + body;
      } else if (at.k === 'think') {
        // وقفة حوار: سؤال مفتوح بلا صح وغلط، والحكاية تستنى الطفل يتكلم
        body = `<div class="story-emo">🤔</div><p class="story-text">${esc(st.talk.q)}</p>
          <p class="note center">قُل رأيك بصوت عالٍ. كل الإجابات جميلة.</p><div class="center"><button class="btn" id="saidIt">قلتُها 🗣️</button></div>`;
        audio = ['ui/st_think', `story/${id}_k`];
      } else if (at.k === 'word') {
        body = `<button class="new-word" data-say="story/${id}_w"><span class="story-emo">${st.talk.emoji}</span><small>كلمة جديدة 🔊</small><b>${esc(st.talk.word)}</b><span>${esc(st.talk.mean)}</span></button>`;
        audio = ['ui/st_word', `story/${id}_w`];
      } else if (at.k === 'lesson') {
        body = `<div class="story-emo">💡</div><div class="lesson"><b>العبرة</b><br>${esc(st.lesson)}</div>
          ${st.surah ? `<div class="center" style="margin-top:14px"><button class="btn" data-go="surah/${st.surah}">📖 اسمع سورة ${Q.surahs[st.surah].name}</button></div>` : ''}
          <p class="source">📚 ${esc(st.source)}</p>`;
        audio = `story/${id}_l`;
      } else {
        const order = SK.shuffle(st.choices.map((c, k) => k), rnd);
        body = `<div class="story-emo">❓</div><p class="story-text">${esc(st.question)}</p>
          <div class="opts">${order.map((k) => `<button class="opt" data-k="${k}">${esc(st.choices[k])}</button>`).join('')}</div>`;
        audio = `story/${id}_q`;
      }
      const base = part ? (part.quran ? 'quran' : 'story') : at.k === 'lesson' || at.k === 'word' ? 'lesson' : 'thinking';
      view.innerHTML = `${buddyHtml(base)}<div class="card story-page">${body}</div>${dots}
        <div class="nav"><button class="btn ghost round" id="sPrev" ${pg ? '' : 'disabled'} aria-label="السابق">→</button>
        <button class="toggle ${S.settings.auto ? 'on' : ''}" id="sAuto">▶ تلقائي</button>
        <button class="btn round" id="sNext" ${pg < total - 1 ? '' : 'disabled'} aria-label="التالي">←</button></div>`;
      $('#sPrev').onclick = () => { if (pg) { pg--; paint(); } };
      $('#sNext').onclick = () => { if (pg < total - 1) { pg++; paint(); } };
      if ($('#saidIt')) $('#saidIt').onclick = (e) => { pop(e.currentTarget); e.currentTarget.disabled = true; buzz(); play(praise(), () => { if (pages[pg] === at) { pg++; paint(); } }); };
      $('#sAuto').onclick = (e) => { S.settings.auto = !S.settings.auto; save(); e.currentTarget.classList.toggle('on', S.settings.auto); if (S.settings.auto && at.k !== 'think' && !seq && player.paused) advance(); };
      let answered = false, wrongs = 0;
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (answered) return;
        if (+b.dataset.k === st.answer) {
          answered = true; b.classList.add('ok'); buzz(); buddy('happy');
          const p = P();
          if (!p.stories[id]) { p.stories[id] = 1; save(); addStars(3); } else celebrate();
          markPlan('story', id);
          play(praise());
          const talk = document.createElement('div');
          talk.className = 'card talk';
          talk.innerHTML = `<b>👨‍👩‍👧 اتكلموا سوا عن القصة</b><ol>${SK.talkPrompts(st).map((x) => `<li>${esc(x.q)}</li>`).join('')}</ol>${SK.retellPics(st).length > 2 ? `<button class="btn" data-go="retell/${id}">🧩 رتّب الصور واحكِ القصة</button>` : ''}`;
          $('.story-page', view).after(talk);
        } else {
          b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); softTone(); buddy('tryAgain'); play('ui/again');
          wrongHint(b, ++wrongs, $(`.opt[data-k="${st.answer}"]`, view));
        }
      }));
      play(audio, part || at.k === 'word' ? advance : null);
      if (part && !part.quran) follow(part.text, `story/${id}_${at.i}`);
    }
    paint();
  };

  routes['world-t'] = (id) => {
    const at = C.world.findIndex((x) => x.id === id), g = C.world[at];
    if (!g) return go('world');
    const n = C.world[(at + 1) % C.world.length];
    setTitle(g.title);
    view.innerHTML = `<div class="grid cs">${g.items.map((it, k) => `<button class="cell" data-say="wld/${g.id}_${k}|wld/${g.id}_${k}e"><span class="bigc">${it[0]}</span><span class="e">${esc(it[1])}</span><span class="e" dir="ltr">${esc(it[2])}</span></button>`).join('')}</div>
      <div class="nav"><button class="btn big wide" data-go="world-t/${n.id}">${n.icon} ${esc(n.title)} ←</button></div>`;
  };

  /* ───────────── الأذكار · الآداب · ديني ───────────── */
  routes.duas = () => {
    setTitle('أذكاري');
    view.innerHTML = C.duas.map((x) => `
      <button class="card dua" data-say="dua/${x.id}" style="width:100%;text-align:start">
        <div class="when"><span class="emo">${x.emoji}</span>${esc(x.when)} <span style="margin-inline-start:auto">🔊</span></div>
        <div class="txt">${esc(x.text)}</div>${x.reply ? `<div class="reply">${esc(x.reply)}</div>` : ''}
        <div class="source" style="text-align:start">📚 ${esc(x.source)}</div></button>`).join('');
  };
  routes.adab = () => {
    setTitle('آدابي');
    view.innerHTML = C.adab.map((x) => `
      <button class="card dua" data-say="adab/${x.id}" style="width:100%;text-align:start">
        <div class="when"><span class="emo">${x.emoji}</span>${esc(x.title)} <span style="margin-inline-start:auto">🔊</span></div>
        <div class="txt" style="font-size:22px;color:inherit">${esc(x.text)}</div>
        <div class="hadith">${esc(x.hadith)}</div>
        <div class="source" style="text-align:start">📚 ${esc(x.source)}</div></button>`).join('');
  };
  routes.learn = () => {
    setTitle('ديني');
    const E = { islam: '☪️', iman: '💚', wudu: '💧', salah: '🕌' };
    view.innerHTML = `<div class="list">${C.learn.map((x) => `<button class="item" data-go="learn-i/${x.id}"><span class="emo">${E[x.id] || '📘'}</span><span><span class="tt">${esc(x.title)}</span><span class="st">${D(x.items.length)} خطوات</span></span></button>`).join('')}</div>`;
  };
  routes['learn-i'] = (id) => {
    const x = C.learn.find((y) => y.id === id);
    if (!x) return go('learn');
    setTitle(x.title);
    view.innerHTML = `<div class="center" style="margin-bottom:12px"><button class="btn" id="lAll">▶ استمع للكل</button></div>
      <div class="steps">${x.items.map((it, k) => `<button class="step" data-k="${k}"><span class="emo">${it[0]}</span><span><b>${esc(it[1])}</b><span>${esc(it[2])}</span></span></button>`).join('')}</div>
      <p class="source">📚 ${esc(x.source)}</p>`;
    const hl = (k) => { $$('.step', view).forEach((e, j) => e.classList.toggle('cur', j === k)); };
    $$('.step', view).forEach((b) => (b.onclick = () => { hl(+b.dataset.k); play(`learn/${id}_${b.dataset.k}`, () => hl(-1)); }));
    $('#lAll').onclick = () => {
      let k = 0;
      const one = () => { if (k >= x.items.length) { hl(-1); return; } hl(k); const el = $$('.step', view)[k]; if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); play(`learn/${id}_${k++}`, one); };
      one();
    };
  };

  /* ───────────── ألوان وأشكال ───────────── */
  const SHAPE_SVG = {
    circle: '<circle cx="50" cy="50" r="40"/>',
    square: '<rect x="14" y="14" width="72" height="72" rx="4"/>',
    triangle: '<polygon points="50,10 92,88 8,88"/>',
    rectangle: '<rect x="5" y="27" width="90" height="46" rx="4"/>',
    star: '<polygon points="50,6 61,38 95,38 67,58 78,92 50,72 22,92 33,58 5,38 39,38"/>',
    heart: '<path d="M50 90C22 68 6 52 6 32A22 22 0 0 1 50 22A22 22 0 0 1 94 32C94 52 78 68 50 90Z"/>',
  };
  const shapeSvg = (k, color) => `<svg viewBox="0 0 100 100" class="shp" aria-hidden="true"><g fill="${color || '#3a8dde'}">${SHAPE_SVG[C.shapes[k].id]}</g></svg>`;
  const swatch = (k) => `<span class="swatch" style="background:${C.colors[k].hex}"></span>`;
  routes.colors = () => {
    setTitle('ألوان وأشكال');
    view.innerHTML = `
      <div class="row-title">الألوان — Colors</div>
      <div class="grid cs">${C.colors.map((c, k) => `<button class="cell" data-say="color/ar${k}|color/en${k}">${swatch(k)}<span class="e">${esc(c.ar)}</span><span class="e" dir="ltr">${c.en}</span></button>`).join('')}</div>
      <div class="row-title">الأشكال — Shapes</div>
      <div class="grid cs">${C.shapes.map((s, k) => `<button class="cell" data-say="shape/ar${k}|shape/en${k}">${shapeSvg(k)}<span class="e">${esc(s.ar)}</span><span class="e" dir="ltr">${s.en}</span></button>`).join('')}</div>
      <div class="row-title">العب</div><div class="list">${['color', 'shape'].map(gameItem).join('')}</div>`;
  };

  /* ───────────── أنا وعالمي: المشاعر والحصيلة اللغوية ───────────── */
  routes.world = () => {
    setTitle('أنا وعالمي');
    view.innerHTML = `
      <div class="row-title">😊 مشاعري</div>
      <div class="grid cs">${C.emotions.map((e) => `<button class="cell" data-emo="${e.id}"><span class="bigc">${e.emoji}</span><span class="e">${esc(e.ar)}</span><span class="e" dir="ltr">${esc(e.en)}</span></button>`).join('')}</div>
      <p class="note center tip" id="emoTip">اضغط على الوجه لتعرف ماذا تفعل حين تشعر به 💛</p>
      <div class="row-title">🌍 اكتشف</div>
      <div class="grid cs">${C.world.map((g) => `<button class="cell sq" data-go="world-t/${g.id}"><span class="bigc">${g.icon}</span><span class="e">${esc(g.title)}</span></button>`).join('')}</div>
      <div class="row-title">العب</div><div class="list">${['emo', 'oppo', 'space', 'sort', 'shadow', 'day'].map(gameItem).join('')}</div>`;
    $$('[data-emo]', view).forEach((b) => (b.onclick = () => {
      const e = C.emotions.find((x) => x.id === b.dataset.emo);
      $$('[data-emo]', view).forEach((o) => o.classList.toggle('cur', o === b));
      $('#emoTip').textContent = e.tip;
      play([`emo/${e.id}`, `emo/${e.id}_t`]);
    }));
  };

  /* ───────────── قناة سدرة ─────────────
   * بثّ متواصل: الجدول من SK.tvLineup (حسب اليوم والفترة)، والعرض بمسرح الرسم المتحرك (stage.js) — نفس اللي بيطلع منه الفيديو.
   * الساعة هنا بتمشي مع الصوت الفعلي: كل صوت يخلص ← اللي بعده، فالصورة والصوت دايماً مع بعض حتى لو الجهاز بطيء. */
  let tvRound = 0, tvGreeted = false;
  routes.tv = () => {
    setTitle('قناة سدرة');
    const ST = SedraStage;
    const ctx = { letters: C.ar_letters.length, nums: C.numbers.length, en: C.en_letters.length, colors: C.colors.length,
      duas: C.duas.map((x) => x.id), stories: C.stories.map((x) => x.id), adab: C.adab.map((x) => x.id),
      learn: C.learn.map((x, i) => x.id || i), world: C.world.map((x, i) => x.id || i), surahs: [1] };
    view.innerHTML = `<div class="tv">
      <div class="tv-screen" id="tvScreen"><div id="tvStage"></div><i class="tv-prog" id="tvProg"></i></div>
      <div class="tv-ctl" dir="ltr"><button class="sq" id="tvPrev" aria-label="الحلقة السابقة">⏮️</button><button class="sq" id="tvPlay" aria-label="إيقاف مؤقت أو تشغيل">⏸️</button><button class="sq" id="tvNext" aria-label="الحلقة التالية">⏭️</button></div>
      <div class="tv-now" id="tvNow"></div><div class="tv-guide" id="tvGuide"></div></div>`;
    const stage = ST.create($('#tvStage'));
    let lineup, eps, ei = 0, ep = null, si = 0, t = 0, gt = 0, o = 0, n = 0, ci = -1, phase = 'lead', cueAt = 0, cueOver = false, until = 0, quiet = false, ayah = false;
    let alive = true, paused = false, raf = 0, last = 0, lock = null;

    const jingle = () => {
      if (!S.settings.sound) return;
      try {
        actx = actx || new (window.AudioContext || window.webkitAudioContext)();
        if (actx.state === 'suspended') actx.resume();
        ST.JINGLE.forEach(([hz, at, d]) => {
          const osc = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + 0.2 + at;
          osc.type = 'triangle'; osc.frequency.value = hz;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.09, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.3);
          osc.connect(g).connect(actx.destination); osc.start(t0); osc.stop(t0 + d + 0.35);
        });
      } catch (e) { /* بلا نغمة */ }
    };
    const guide = () => {
      $('#tvNow').innerHTML = `<b>${lineup.block.emoji} ${esc(lineup.block.name)}</b><span>${D(eps.length)} برامج</span>`;
      $('#tvGuide').innerHTML = eps.map((it, k) => `<button class="tv-it sq" data-ep="${k}"><b>${esc(it.name)}</b><span>${esc(ST.episode(it, C, { ident: false, outro: false }).sub)}</span></button>`).join('');
      $$('.tv-it', view).forEach((b) => (b.onclick = () => startEp(+b.dataset.ep)));
    };
    const load = () => {
      const now = new Date();
      lineup = SK.tvLineup(SK.dateKey(now), now.getHours(), ctx, tvRound);
      eps = lineup.items.filter((it) => ST.SUPPORTED.includes(it.type));
      guide();
    };
    const startShot = (k) => { si = k; t = 0; o = 0; n = 0; ci = -1; phase = 'lead'; cueOver = false; quiet = false; if (ep.shots[k].jingle) jingle(); };
    function startEp(i) {
      if (i >= eps.length) { tvRound++; load(); i = 0; }   // خلص الجدول ← جولة جديدة بمحتوى مختلف (بثّ ما بيقفش)
      ei = Math.max(0, i); stopAudio();
      ep = ST.episode(eps[ei], C, { welcome: !tvGreeted, praise: praise().slice(3) });
      tvGreeted = true; startShot(0);
      $$('.tv-it', view).forEach((b, k) => b.classList.toggle('on', k === ei));
      if (paused) setPaused(false);
    }
    const nextCue = () => {
      const sh = ep.shots[si];
      if (ci + 1 >= sh.cues.length) { phase = 'tail'; until = Math.max(sh.min || 2, t + ST.TAIL); return; }
      ci++; phase = 'cue'; cueAt = t; cueOver = false; quiet = false;
      const c = sh.cues[ci], mine = ep, at = si, idx = ci;
      ayah = typeof c !== 'string';   // الآية: تلاوة القارئ فقط — وسدرة ساكتة بتسمع
      play(ayah ? SK.ayahUrl(S.settings.reciter, c.ayah[0], c.ayah[1]) : c, () => {
        if (!alive || ep !== mine || si !== at || ci !== idx) return;
        // الصوت مقفول أو الملف ما اشتغلش ← نسيب وقت يكفي للقراءة بدل ما اللقطة تطير
        quiet = t - cueAt < 0.3; cueOver = true; until = quiet ? cueAt + (ayah ? 6 : 2.6) : t;
      });
    };
    function setPaused(p) {
      paused = p; $('#tvPlay').textContent = p ? '▶️' : '⏸️';
      if (p) player.pause(); else if (phase === 'cue' && !cueOver) player.play().catch(() => {});
    }
    const tick = (now) => {
      if (!alive) return;
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (paused || !ep) return;
      t += dt; gt += dt;
      const sh = ep.shots[si];
      if (phase === 'lead') { if (t >= (sh.lead || ST.LEAD)) nextCue(); }
      else if (phase === 'cue') { if (cueOver && t >= until) { n = ci + 1; phase = 'gap'; until = t + ST.GAP; } }
      else if (phase === 'gap') { if (t >= until) nextCue(); }
      else if (phase === 'tail') { if (t >= until) { phase = 'out'; until = t; } }
      else if (phase === 'out') {
        o = (t - until) / ST.OUT;
        if (o >= 1) { if (si + 1 < ep.shots.length) startShot(si + 1); else startEp(ei + 1); }
      }
      const on = phase === 'cue', ct = on ? t - cueAt : 0;
      const cd = isFinite(player.duration) && player.duration > 0 ? player.duration / (player.playbackRate || 1) : 3;
      // الفم في البثّ الحيّ: إيقاع مقاطع تقريبي طول ما الصوت شغّال (في الفيديو المُصدَّر بيتحسب من الصوت نفسه)
      const level = on && !ayah && !quiet && !player.paused ? Math.pow(Math.max(0, Math.sin(ct * 29)), 0.6) * (0.6 + 0.4 * Math.sin(ct * 2.3 + 1)) : 0;
      stage.draw({ ep, si, t, o: Math.min(1, o), cue: on ? ci : -1, ct, cd, n, gt, level });
      $('#tvProg').style.width = (((si + Math.min(1, t / 6)) / ep.shots.length) * 100).toFixed(1) + '%';
    };
    const onFit = () => stage.fit();
    window.addEventListener('resize', onFit);
    $('#tvScreen').onclick = () => setPaused(!paused);
    $('#tvPlay').onclick = () => setPaused(!paused);
    $('#tvNext').onclick = () => startEp(ei + 1);
    $('#tvPrev').onclick = () => startEp(ei - 1);
    // الشاشة تفضل منوّرة طول البثّ (في الأجهزة الداعمة)
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { lock = l; if (!alive) l.release(); }).catch(() => {}); } catch (e) { /* غير مدعوم */ }
    load(); startEp(0);
    stopCurrent = () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', onFit); if (lock) lock.release().catch(() => {}); };
    last = performance.now(); raf = requestAnimationFrame(tick);
  };

  /* ───────────── الألعاب ───────────── */
  let gameTab = 'literacy';
  routes.games = () => {
    setTitle('ألعاب ومهارات');
    const areas = gameAreas(), rec = P().games;
    view.innerHTML = `<div class="tabs">${Object.entries(AREAS).map(([a, t]) => `<button class="${a === gameTab ? 'on' : ''}" data-tab="${a}"><span>${t.split(' ')[0]}</span>${t.split(' ').slice(1).join(' ')}</button>`).join('')}</div>
      <div class="gcards">${areas[gameTab].map((id) => { const g = GAMES[id], r = rec[id]; return `<button class="gcard sq" data-go="game/${id}" aria-label="${esc(g.title)} — ${esc(g.skill)}"><span class="emo t-${gameTab}">${g.emoji}</span><b>${esc(g.title)}</b><small>${r ? '⭐'.repeat(r.best) : '&nbsp;'}</small></button>`; }).join('')}</div>`;
    $$('[data-tab]', view).forEach((b) => (b.onclick = () => { gameTab = b.dataset.tab; sfx('tap'); routes.games(); }));
  };
  const letterBtn = (i) => C.ar_letters[i].letter;
  const FORM_AR = { start: 'في أوّل الكلمة', middle: 'في وسط الكلمة', end: 'في آخر الكلمة' };
  // ساعة بعقارب (SVG داخلي — بلا صور من برّه): الأرقام بالعربي، والعقرب الصغير بين رقمين في «ونص»
  const clockFace = (h, m) => {
    const a = SK.clockAngles(h, m), num = (k) => {
      const t = (k * 30 - 90) * Math.PI / 180;
      return `<text x="${(100 + 74 * Math.cos(t)).toFixed(1)}" y="${(100 + 74 * Math.sin(t)).toFixed(1)}">${D(k)}</text>`;
    };
    const hand = (deg, len, cls) => `<line class="${cls}" x1="100" y1="100" x2="100" y2="${100 - len}" transform="rotate(${deg} 100 100)"/>`;
    return `<svg class="clockface" viewBox="0 0 200 200" role="img" aria-label="ساعة"><circle cx="100" cy="100" r="94"/>
      ${[...Array(12).keys()].map((k) => num(k + 1)).join('')}${hand(a.minute, 70, 'mh')}${hand(a.hour, 44, 'hh')}<circle class="pin" cx="100" cy="100" r="6"/></svg>`;
  };
  const clockLabel = (h, m) => `<span class="cap dig" dir="ltr">${D(h)}:${m ? D(30) : D(0) + D(0)}</span>`;
  const wordOpt = (emo, w) => `<span class="big-emo">${emo}</span><span class="cap">${esc(w)}</span>`;
  const oppSide = (p, s) => (s ? { w: C.opposites[p].o, e: C.opposites[p].oe, a: `opp/${p}b` }
    : { w: C.opposites[p].w, e: C.opposites[p].e, a: `opp/${p}a` });
  const scene = (id) => `<span class="scene s-${id}"><span class="bx"></span><span class="bl">⚽</span></span>`;
  let _shadow = null;
  const shadowPool = () => (_shadow || (_shadow = C.categories.flatMap((c) => c.items)));
  // الجمع والطرح بالصور دائماً: الطفل يعدّ ما يراه قبل أن يحفظ الناتج
  function arithQ(sub) {
    const s = SK.makeArith(rnd, sub, 10), e = C.count_emoji[Math.floor(rnd() * C.count_emoji.length)];
    const run = (k, gone) => Array.from({ length: k }, () => `<span class="${gone ? 'gone' : ''}">${e}</span>`).join('');
    const pic = sub
      ? `<span class="count">${run(s.a - s.b)}${run(s.b, true)}</span>`
      : `<span class="count">${run(s.a)}</span><b class="op">+</b><span class="count">${run(s.b)}</span>`;
    return { key: s.a * 100 + s.b, cls: 'four',
      prompt: `<div class="sum">${pic}</div><div class="eq">${[D(s.a), sub ? '−' : '+', D(s.b), '=', '❓'].map((x) => `<span>${x}</span>`).join('')}</div>`,
      audio: ['ui/' + (sub ? 'sub' : 'add')], after: 'num/ar' + s.answer,
      options: s.options.map((x) => ({ html: D(x), correct: x === s.answer })) };
  }
  const MAKE = {
    ar(last) {
      const t = SK.nextTarget(28, EB('boxes_ar'), rnd, last);
      return { key: t, box: ['boxes_ar', t], cls: 'four', prompt: '<div class="pic">👂</div>', audio: ['ui/where_ar', 'arn/' + t],
        options: SK.pickOptions(t, 28, SK.MAX_OPTIONS, rnd).map((i) => ({ html: letterBtn(i), correct: i === t })) };
    },
    fam(last) {
      const t = SK.nextTarget(28, EB('boxes_ar'), rnd, last);
      return { key: t, box: ['boxes_ar', t], cls: 'four', prompt: '<div class="pic">🔍</div>', audio: ['ui/where_ar', 'arn/' + t],
        options: SK.familyOptions(t, C.ar_families, 28, SK.MAX_OPTIONS, rnd).map((i) => ({ html: letterBtn(i), correct: i === t })) };
    },
    syl(last) {
      const t = SK.nextTarget(28, EB('boxes_ar'), rnd, last), h = Math.floor(rnd() * 3);
      return { key: t, cls: 'three', prompt: `<div class="pic">🎵</div><div class="note">${esc(C.ar_letters[t].name)}</div>`, audio: ['ui/which_haraka', `syl/${t}_${h}`],
        options: SK.shuffle([0, 1, 2], rnd).map((k) => ({ html: C.ar_letters[t].harakat[k], correct: k === h })) };
    },
    madd(last) {
      const t = SK.nextTarget(28, EB('boxes_ar'), rnd, last), v = Math.floor(rnd() * 3), long = rnd() < 0.6, L = C.ar_letters[t];
      return { key: t, cls: 'three', prompt: `<div class="pic">〰️</div><div class="note">${esc(L.name)}</div>`,
        audio: ['ui/which_madd', long ? `madd/${t}_${v}` : `syl/${t}_${v}`],
        options: SK.maddOptions(v, long, rnd).map((o) => ({ html: o.long ? L.madd[o.v] : L.harakat[o.v], correct: o.correct })) };
    },
    pic(last) {
      const t = SK.nextTarget(28, EB('boxes_ar'), rnd, last), L = C.ar_letters[t];
      return { key: t, box: ['boxes_ar', t], cls: 'four', prompt: `<div class="pic">${L.emoji}</div>`, audio: ['ui/starts'], after: 'ar/' + t,
        options: SK.pickOptions(t, 28, SK.MAX_OPTIONS, rnd).map((i) => ({ html: letterBtn(i), correct: i === t })) };
    },
    en(last) {
      const t = SK.nextTarget(26, EB('boxes_en'), rnd, last);
      return { key: t, box: ['boxes_en', t], cls: 'four ltr', prompt: '<div class="pic">👂</div>', audio: ['ui/where_en', 'enn/' + t],
        options: SK.pickOptions(t, 26, SK.MAX_OPTIONS, rnd).map((i) => ({ html: C.en_letters[i].letter + C.en_letters[i].lower, correct: i === t })) };
    },
    num(last) {
      const eb = EB('boxes_num'), boxes = {}; for (let k = 0; k < 10; k++) boxes[k] = eb[k + 1] || 0;
      const n = SK.nextTarget(10, boxes, rnd, last == null ? -1 : last - 1) + 1, emoji = C.count_emoji[Math.floor(rnd() * C.count_emoji.length)];
      return { key: n, box: ['boxes_num', n], cls: 'four', prompt: `<div class="frames">${tenFrame(n, emoji, false)}</div>`, audio: ['ui/how_many'], after: 'num/ar' + n,
        options: SK.pickOptions(n - 1, 10, SK.MAX_OPTIONS, rnd).map((i) => ({ html: D(i + 1), correct: i + 1 === n })) };
    },
    flash(last) {
      let n; do { n = 1 + Math.floor(rnd() * 6); } while (n === last);
      const dots = (k) => `<div class="dice">${Array.from({ length: 9 }, (_, j) => `<span>${SK.diceLayout(k).includes(j) ? '🔵' : ''}</span>`).join('')}</div>`;
      return { key: n, cls: 'four', prompt: `<div id="flashBox">${dots(n)}</div>`, audio: ['ui/flash'], after: 'num/ar' + n,
        onShow(again) { const box = $('#flashBox'); box.innerHTML = dots(n); clearTimeout(this.t); this.t = setTimeout(() => { if (box.isConnected) box.innerHTML = '<div class="pic">❓</div>'; }, 1500); if (!again) play('ui/flash'); },
        options: SK.pickOptions(n - 1, 6, SK.MAX_OPTIONS, rnd).map((i) => ({ html: D(i + 1), correct: i + 1 === n })) };
    },
    more() {
      const a = 1 + Math.floor(rnd() * 9); let b; do { b = 1 + Math.floor(rnd() * 9); } while (Math.abs(a - b) < 1);
      const e = C.count_emoji[Math.floor(rnd() * C.count_emoji.length)];
      const grp = (k) => `<span class="count">${Array.from({ length: k }, () => `<span>${e}</span>`).join('')}</span>`;
      return { key: a * 10 + b, cls: 'two', prompt: '<div class="pic">⚖️</div>', audio: ['ui/more'],
        options: [{ html: grp(a), correct: a > b }, { html: grp(b), correct: b > a }] };
    },
    seq() {
      const s = SK.makeSequence(rnd, 20);
      return { key: s.answer, cls: 'four', prompt: `<div class="seq">${s.items.map((x) => `<span class="${x === null ? 'hole' : ''}">${x === null ? '؟' : D(x)}</span>`).join('')}</div>`,
        audio: ['ui/next_num'], after: 'num/ar' + s.answer, options: s.options.map((x) => ({ html: D(x), correct: x === s.answer })) };
    },
    odd(last) {
      let k; do { k = Math.floor(rnd() * C.odd_sets.length); } while (k === last && C.odd_sets.length > 1);
      const set = C.odd_sets[k];
      return { key: k, cls: 'four', prompt: '<div class="pic">🧐</div>', audio: ['ui/odd'],
        options: SK.shuffle([0, 1, 2, 3], rnd).map((j) => ({ html: set.items[j], correct: j === 3 })) };
    },
    pattern() {
      const p = SK.makePattern(rnd, C.pattern_pool);
      return { key: p.shown.join(''), cls: p.options.length === 4 ? 'four' : 'three', prompt: `<div class="seq pat">${p.shown.map((x) => `<span>${x}</span>`).join('')}<span class="hole">❓</span></div>`,
        audio: ['ui/pattern'], options: p.options.map((x) => ({ html: x, correct: x === p.answer })) };
    },
    color(last) {
      let t; do { t = Math.floor(rnd() * C.colors.length); } while (t === last);
      return { key: t, cls: 'four', prompt: '<div class="pic">🎨</div>', audio: ['ui/where_color', 'color/ar' + t], after: 'color/en' + t,
        options: SK.pickOptions(t, C.colors.length, SK.MAX_OPTIONS, rnd).map((i) => ({ html: swatch(i), correct: i === t })) };
    },
    shape(last) {
      let t; do { t = Math.floor(rnd() * C.shapes.length); } while (t === last);
      const col = ['#3a8dde', '#e8564f', '#2bb673', '#f59e2b'];
      return { key: t, cls: 'four', prompt: '<div class="pic">🔷</div>', audio: ['ui/where_shape', 'shape/ar' + t], after: 'shape/en' + t,
        options: SK.pickOptions(t, C.shapes.length, SK.MAX_OPTIONS, rnd).map((i, j) => ({ html: shapeSvg(i, col[j]), correct: i === t })) };
    },
    rhyme() {
      const r = SK.makeRhyme(rnd, C.rhymes.length), w = C.rhymes[r.p][r.s];
      return { key: r.p * 2 + r.s, cls: 'three', prompt: `<div class="pic">${w.e}</div><div class="qword">${esc(w.w)}</div>`,
        audio: ['ui/rhyme', `rhy/${r.p}_${r.s}`], after: `rhy/${r.p}_${1 - r.s}`,
        options: r.options.map((o) => ({ html: wordOpt(C.rhymes[o.p][o.s].e, C.rhymes[o.p][o.s].w), correct: o.correct })) };
    },
    form(last) {
      const t = SK.nextTarget(28, EB('boxes_ar'), rnd, last), f = SK.pickForm(rnd), L = C.ar_letters[t];
      return { key: t, box: ['boxes_ar', t], cls: 'four',
        prompt: `<div class="pic formg">${L.forms[f]}</div><div class="note">${FORM_AR[f]}</div>`,
        audio: ['ui/what_letter'], after: 'arn/' + t,
        options: SK.familyOptions(t, C.ar_families, 28, SK.MAX_OPTIONS, rnd).map((i) => ({ html: letterBtn(i), correct: i === t })) };
    },
    add() { return arithQ(false); },
    sub() { return arithQ(true); },
    size(last) {
      const s = SK.makeSize(rnd), e = C.count_emoji[Math.floor(rnd() * C.count_emoji.length)];
      const k = (s.big ? 'b' : 's') + e;
      if (k === last) return MAKE.size(null);
      return { key: k, cls: 'four', prompt: '<div class="pic">📐</div>', audio: ['ui/' + (s.big ? 'size_big' : 'size_small')],
        options: s.options.map((o) => ({ html: `<span class="zoom" style="font-size:${(o.z * 2.4).toFixed(2)}rem">${e}</span>`, correct: o.correct })) };
    },
    sort(last) {
      let s; do { s = SK.makeSort(rnd, C.categories.map((c) => c.items.length)); } while (s.c === last && C.categories.length > 1);
      const cat = C.categories[s.c];
      return { key: s.c, cls: 'four', prompt: `<div class="pic">${cat.icon}</div><div class="qword">${esc(cat.ar)}</div>`,
        audio: ['ui/sort', 'cat/' + s.c],
        options: s.options.map((o) => ({ html: `<span class="big-emo">${C.categories[o.c].items[o.k]}</span>`, correct: o.correct })) };
    },
    shadow(last) {
      const pool = shadowPool();
      let s; do { s = SK.makeShadow(rnd, pool.length); } while (s.t === last);
      return { key: s.t, cls: 'four', prompt: `<div class="pic shadow">${pool[s.t]}</div>`, audio: ['ui/shadow'],
        options: s.options.map((o) => ({ html: `<span class="big-emo">${pool[o.i]}</span>`, correct: o.correct })) };
    },
    oppo(last) {
      let r; do { r = SK.makeOpposite(rnd, C.opposites.length); } while (r.p === last && C.opposites.length > 1);
      const q = oppSide(r.p, r.s);
      return { key: r.p, cls: 'three', prompt: `<div class="pic">${q.e}</div><div class="qword">${esc(q.w)}</div>`,
        audio: ['ui/opposite', q.a], after: oppSide(r.p, 1 - r.s).a,
        options: r.options.map((o) => { const x = oppSide(o.p, o.s); return { html: wordOpt(x.e, x.w), correct: o.correct }; }) };
    },
    space(last) {
      let s; do { s = SK.makeSpatial(rnd, C.spatial.length); } while (s.t === last && C.spatial.length > 1);
      return { key: s.t, cls: 'four', prompt: '<div class="pic">⚽</div>', audio: ['ui/where_ball', 'spa/' + C.spatial[s.t].id],
        options: s.options.map((o) => ({ html: scene(C.spatial[o.i].id), correct: o.correct })) };
    },
    emo(last) {
      const n = C.emotions.length;
      let t; do { t = Math.floor(rnd() * n); } while (t === last && n > 1);
      return { key: t, cls: 'four', prompt: '<div class="pic">❓</div>', audio: ['ui/how_feel', 'emo/' + C.emotions[t].id],
        options: SK.pickOptions(t, n, SK.MAX_OPTIONS, rnd).map((i) => ({ html: wordOpt(C.emotions[i].emoji, C.emotions[i].ar), correct: i === t })) };
    },
    // اقرأ الكلمة: نصّها يُعرض لا يُسمع — الطفل يقرأها بنفسه ثم يختار صورتها
    read(last) {
      const n = C.read_words.length;
      let t; do { t = Math.floor(rnd() * n); } while (t === last && n > 1);
      return { key: t, cls: 'four', prompt: `<div class="qword" style="font-size:44px">${esc(C.read_words[t].word)}</div>`,
        audio: ['ui/read_word'], after: 'readw/' + t,
        options: SK.pickOptions(t, n, SK.MAX_OPTIONS, rnd).map((i) => ({ html: `<span class="big-emo">${C.read_words[i].emoji}</span>`, correct: i === t })) };
    },
    // Tricky words: الصوت ينطق الكلمة والطفل يختارها بين ثلاث — لا تُتهجّى صوتياً
    sight(last) {
      const n = C.en_tricky.length;
      let t; do { t = Math.floor(rnd() * n); } while (t === last && n > 1);
      return { key: t, cls: 'three ltr', prompt: '<div class="pic">👀</div>', audio: ['ui/sight_en', 'tricky/' + t],
        options: SK.pickOptions(t, n, 3, rnd).map((i) => ({ html: `<span class="cap" dir="ltr">${esc(C.en_tricky[i])}</span>`, correct: i === t })) };
    },
    // أكمل العشرة: يظهر عدد على الإطار العشري والسؤال كم ينقص ليكتمل عشرة
    bond(last) {
      let q; do { q = SK.bondQuestion(rnd); } while (q.a === last);
      return { key: q.a, cls: 'four', prompt: `<div class="frames">${tenFrame(q.a, C.count_emoji[0], false)}</div>`,
        audio: ['ui/bond'], after: 'num/ar' + q.need,
        options: q.options.map((x) => ({ html: D(x), correct: x === q.need })) };
    },
    // الساعة كام؟ الساعات الكاملة، والنصف بعد ما الطفل ياخد نجمتين
    clock(last) {
      const rec = P().games.clock, half = !!(rec && rec.best >= 2);
      let q; do { q = SK.clockQuestion(rnd, half); } while (q.h * 100 + q.m === last);
      return { key: q.h * 100 + q.m, cls: 'three', prompt: `<div class="clockwrap">${clockFace(q.h, q.m)}</div>`,
        audio: ['ui/clock'], after: `clk/${q.h}${q.m ? '_30' : ''}`,
        options: q.options.map((o) => ({ html: clockLabel(o.h, o.m), correct: o.h === q.h && o.m === q.m })) };
    },
    // أين يعيش؟ الحيوان بصوت اسمه، والطفل يختار بيئته من ٣
    habitat(last) {
      const A = C.world.find((g) => g.id === 'animals').items;
      const q = SK.habitatQuestion(rnd, C.animal_homes, C.habitats.length, last);
      return { key: q.key, cls: 'three', prompt: `<div class="pic">${A[q.animal][0]}</div>`,
        audio: ['ui/habitat', 'wld/animals_' + q.animal], after: 'hab/' + q.home,
        options: q.options.map((k) => ({ html: wordOpt(C.habitats[k][0], C.habitats[k][1]), correct: k === q.home })) };
    },
    // متى نفعل؟ تسلسل اليوم أو أيام الأسبوع (تُعاد من "أنا وعالمي") — فتحة واحدة وخيارات قريبة كالرقم الناقص
    day(last) {
      const useWeek = rnd() < 0.5;
      const seq = useWeek ? C.world.find((g) => g.id === 'days').items : C.day_routine;
      const s = SK.makeSequence(rnd, seq.length, 1);   // القايمة بتبدأ من ١ — مفيش عنصر صفر
      const key = (useWeek ? 'w' : 'd') + s.answer;
      if (key === last) return MAKE.day(null);
      // الصورة + الكلمة: أيام الأسبوع صورتها رقم بس، فمن غير الاسم الطفل مايعرفش الترتيب
      const cell = (v) => (v == null ? '<span class="hole">❓</span>'
        : `<span><b>${seq[v - 1][0]}</b><small>${esc(seq[v - 1][1])}</small></span>`);
      return { key, cls: 'four', prompt: `<div class="seq words">${s.items.map(cell).join('')}</div>`,
        audio: ['ui/order_gap'], after: useWeek ? 'wld/days_' + (s.answer - 1) : 'dayr/' + (s.answer - 1),
        options: s.options.map((v) => ({ html: wordOpt(seq[v - 1][0], seq[v - 1][1]), correct: v === s.answer })) };
    },
  };

  // شاشة نهاية أي لعبة — مكان واحد: تسجيل أحسن نتيجة، والنجوم، و«رحلة اليوم»، والشاشة نفسها.
  // addStars=false للعبة اللي بتدّي نجومها أول بأول (الخطوط).
  function gameDone(id, stars, note, { perfect = false, addStars: give = true } = {}) {
    const p = P(), rec = p.games[id] || { plays: 0, best: 0 };
    p.games[id] = Object.assign({}, rec, { plays: rec.plays + 1, best: Math.max(rec.best, stars) }); save();
    if (give) addStars(stars);
    markPlan('game', id);
    view.innerHTML = `<div class="card center"><div class="story-emo">🎉</div><h2>${perfect ? 'ممتاز!' : 'أحسنت!'}</h2>
      <div class="result">${'⭐'.repeat(stars)}</div><p class="note">${note}</p></div>
      <div class="nav"><button class="btn" data-go="game/${id}">🔄 العب مرة أخرى</button><button class="btn ghost" data-go="games">🎮 ألعاب أخرى</button></div>`;
    play(praise());
  }

  function finishRound(id, correct) {
    // دقة أول محاولة تتجمّع لتقرير الأهل (صح من أول مرة / عدد الأسئلة)
    const p = P(), rec = p.games[id] || (p.games[id] = { plays: 0, best: 0 });
    rec.right = (rec.right || 0) + correct; rec.total = (rec.total || 0) + ROUND;
    gameDone(id, SK.roundStars(correct, ROUND), `${D(correct)} من ${D(ROUND)} من أول مرة`, { perfect: correct === ROUND });
  }

  // سدرة كاريكاتير كامل (SVG بأجزاء منفصلة: راس، إيدين، رجلين، عينين، بُق) — نفس شكلها في الحلقات:
  // كعكتين بمشابك نجوم + سالوبيت جينز. الوكيل اللي بيتحرّك ويشاور بيعلّم أحسن من الصورة الثابتة.
  const TOON = SedraStage.TOON;   // الرسمة نفسها في www/stage.js (مصدر واحد للتطبيق وللفيديو)
  // حركة لمرة (نطّ/رفرفة/…) وبعدين ترجع لوضعها
  function toonMove(m, ms = 2600) {
    const t = $('#buddy .toon');
    if (!t) return;
    t.dataset.m = ''; void t.getBoundingClientRect(); t.dataset.m = m;
    clearTimeout(t._m);
    t._m = setTimeout(() => { if (t.isConnected) t.dataset.m = ''; }, ms);
  }
  // الحرف بحركته: سدرة بتكتبه في الهوا، وبعدين بتعمل حركة كلمته والفقاعة بتقول للطفل يقلّدها
  function letterMoves(emoji) {
    const mv = SK.letterMove(emoji), bd = $('#buddy');
    toonMove('write', 950);
    const go1 = () => { if (!bd || !bd.isConnected) return; $('.bub', bd).textContent = mv.say; toonMove(mv.move, 3200); };
    setTimeout(go1, 1000);
    return go1;
  }
  // رفيقة اللعب: سدرة جنب السؤال — بتفكّر مع الطفل، تفرح بالصح، وتشجّع بلطف عند الغلط (من غير أي عقاب)
  // في كل لعبة وقصة: base = حالتها الأساسية، والفرحة والتشجيع بيرجعوا لها لوحدهم. وهي بتتكلم وشها بيتحرّك (sd-talk).
  const BUDDY = { thinking: '🤔 فكّر معي…', happy: '🎉 أحسنت!', tryAgain: '💪 حاول مرة أخرى، أنت تقدر!',
    watch: '👀 ركّز معي…', letter: '🗣️ قول معايا!', count: '🔢 عُدّ معايا!', story: '📖 اسمع الحكاية معي', quran: '🤲 ننصت للقرآن', lesson: '💡 تعلّمنا اليوم' };
  const buddyHtml = (base = 'thinking') => `<div class="buddy" id="buddy" data-s="${base}" data-base="${base}" aria-hidden="true">${TOON}<span class="bub">${BUDDY[base]}</span></div>`;
  function buddy(s) {
    const el = $('#buddy');
    if (!el) return;
    el.dataset.s = s; $('.bub', el).textContent = BUDDY[s] || '';
    clearTimeout(el._t);
    if (s === 'happy' || s === 'tryAgain') el._t = setTimeout(() => { if (el.isConnected) buddy(el.dataset.base || 'thinking'); }, 1800);
  }
  // سدرة «بتتكلم» طول ما صوتها شغّال (أصوات التطبيق بس — تلاوة القارئ لأ)
  const talking = (on) => document.body.classList.toggle('sd-talk', on);
  player.addEventListener('playing', () => talking(player.src.startsWith(location.origin)));
  ['pause', 'ended', 'emptied', 'error'].forEach((e) => player.addEventListener(e, () => talking(false)));
  // مقاطع سدرة المتكلّمة بشفايفها (EchoMimic على Kaggle — tools/app_clips.py في الاستوديو):
  // لما صوت من دول يشتغل، الوش اللي ظاهر (سدرة جنب السؤال أو اللي في الرئيسية) بيتبدّل بالمقطع لحد ما الصوت يخلص.
  // المقطع بيتجاب كـblob (من كاش عامل الخدمة) — آيفون مابيشغّلش فيديو من الكاش مباشرة.
  const CLIPS = ['welcome', 'again', 'great', 'super', 'bravo', 'mashallah', 'clever', 'keep'];
  const clipUrl = {};
  const clipGet = (n) => clipUrl[n] || (clipUrl[n] = fetch(`video/sedra/${n}.mp4`)
    .then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => URL.createObjectURL(b)).catch(() => { delete clipUrl[n]; }));
  const clipV = document.createElement('video');
  clipV.muted = true; clipV.playsInline = true; clipV.setAttribute('playsinline', ''); clipV.setAttribute('aria-hidden', 'true');
  let clipImg = null;
  function clipOff() {
    if (clipImg) { clipImg.hidden = false; clipImg = null; }
    clipV.pause(); clipV.remove();
  }
  player.addEventListener('playing', async () => {
    const m = player.src.match(/\/audio\/ui\/(\w+)\.mp3$/);
    if (!m || !CLIPS.includes(m[1]) || calm()) return;
    const img = [$('#buddy img'), $('.face-talk img')].find((x) => x && x.offsetParent);
    if (!img) return;
    const src = player.src, url = await clipGet(m[1]);
    if (!url || player.src !== src || player.paused) return;
    clipOff();
    clipV.className = img.className; clipV.width = img.width; clipV.height = img.height;
    clipV.src = url; clipV.playbackRate = player.playbackRate;
    clipV.currentTime = Math.min(player.currentTime, 4);
    img.before(clipV); img.hidden = true; clipImg = img;
    clipV.play().catch(clipOff);
  });
  ['pause', 'ended', 'emptied', 'error'].forEach((e) => player.addEventListener(e, clipOff));
  clipV.addEventListener('ended', clipOff);

  routes.game = (id) => {
    const G = GAMES[id];
    if (!G) return go('games');
    setTitle(G.title);
    if (id === 'memory') return memoryGame();
    if (id === 'build' || id === 'spell') return buildGame(id === 'build' ? 'ar' : 'en');
    if (id === 'trace') return traceLinesGame();
    if (id === 'echo') return echoGame();
    quiz(ROUND, (q, last) => MAKE[id](last), (correct) => finishRound(id, correct));
  };
  // جولة أسئلة اختيار: make(رقم السؤال، آخر مفتاح) بيرجّع السؤال، وend(الصح من أول مرة) في الآخر
  function quiz(total, make, end) {
    let q = 0, correct = 0, cur = null, last = null, firstTry = true, busy = false, t = null, wrongs = 0;
    stopCurrent = () => { clearTimeout(t); if (cur && cur.t) clearTimeout(cur.t); };
    function nextQ() {
      if (q >= total) return end(correct);
      firstTry = true; busy = false; wrongs = 0;
      cur = make(q, last); last = cur.key;
      view.innerHTML = `<div class="progress"><i style="width:${(q / total) * 100}%"></i></div>
        ${buddyHtml()}
        <div class="card center prompt">${cur.prompt}<button class="btn ghost" id="again">🔊 اسمع مرة أخرى</button></div>
        <div class="opts ${(cur.cls || '').replace(/\b(two|three|four)\b/, '') + ' ' + (['', '', 'two', 'three', 'four'][cur.options.length] || 'four')}">${cur.options.map((o, k) => `<button class="opt" data-k="${k}">${o.html}</button>`).join('')}</div>`;
      $('#again').onclick = () => { play(cur.audio); if (cur.onShow) cur.onShow(true); };
      $$('.opt', view).forEach((b) => (b.onclick = () => answer(+b.dataset.k, b)));
      // أول لقاء بالحرف: نوريه الإجابة الأول (تعلّم بلا خطأ) — والسؤال الحقيقي من المرة الجاية
      const p = P();
      cur.novel = !!cur.box && SK.isNovel(p[cur.box[0]], p[cur.box[0].replace('boxes', 'seen')], cur.box[1]);
      if (cur.novel) $(`.opt[data-k="${cur.options.findIndex((o) => o.correct)}"]`, view).classList.add('hint');
      if (cur.onShow) cur.onShow(false); else play(cur.audio);
    }
    function answer(k, b) {
      if (busy) return;
      const ok = cur.options[k].correct;
      if (cur.novel) { if (firstTry) markSeenOnly(cur.box[0], cur.box[1]); }
      else if (cur.box && firstTry) updBox(cur.box[0], cur.box[1], ok);
      if (ok) {
        busy = true; b.classList.add('ok'); buzz(); buddy('happy');
        if (firstTry) correct++;
        q++;
        const done = () => { t = setTimeout(nextQ, 500); };
        play([cur.after, praise()].filter(Boolean), done);
      } else {
        firstTry = false; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); softTone(); buddy('tryAgain');
        play(['ui/again'].concat(cur.audio));
        wrongHint(b, ++wrongs, $(`.opt[data-k="${cur.options.findIndex((o) => o.correct)}"]`, view));
      }
    }
    nextQ();
  }

  /* مراجعة اليوم: اللي فات ميعاده من الحروف العربية والإنجليزية والأرقام في جولة واحدة مخلوطة */
  const REVIEW_MAX = 8;
  const dueNow = () => SK.dueItems(P(), SK.dateKey(new Date()), REVIEW_MAX);
  const REVIEW_Q = {
    boxes_ar: (t) => ({ audio: ['ui/where_ar', 'arn/' + t], options: SK.pickOptions(t, 28, SK.MAX_OPTIONS, rnd).map((i) => ({ html: letterBtn(i), correct: i === t })) }),
    boxes_en: (t) => ({ cls: 'ltr', audio: ['ui/where_en', 'enn/' + t], options: SK.pickOptions(t, 26, SK.MAX_OPTIONS, rnd).map((i) => ({ html: C.en_letters[i].letter + C.en_letters[i].lower, correct: i === t })) }),
    boxes_num: (n) => ({ audio: ['ui/where_num', 'num/ar' + n], options: SK.pickOptions(n - 1, 20, SK.MAX_OPTIONS, rnd).map((i) => ({ html: D(i + 1), correct: i + 1 === n })) }),
  };
  routes.review = () => {
    setTitle('مراجعة اليوم');
    const due = dueNow();
    if (!due.length) {
      view.innerHTML = '<div class="card center"><div class="story-emo">🌟</div><h2>لا شيء للمراجعة الآن</h2><p class="note">ما تعلّمتَه ما زال جديداً، ويعود إليك في يومه.</p></div><div class="nav"><button class="btn" data-go="play">🧪 العب واكتشف</button></div>';
      return;
    }
    let hi = true;
    quiz(due.length, (q) => {
      const { store, key } = due[q], cur = REVIEW_Q[store](key);
      if (hi) { hi = false; cur.audio = ['ui/rv_ask'].concat(cur.audio); }
      return Object.assign({ key, box: [store, key], prompt: '<div class="pic">🔁</div>' }, cur);
    }, (correct) => {
      const p = P(), left = dueNow().length;
      p.reviews = (p.reviews || 0) + 1; save();
      const stars = SK.roundStars(correct, due.length);
      addStars(stars);
      view.innerHTML = `<div class="card center"><div class="story-emo">🧠</div><h2>ذاكرة قوية!</h2><div class="result">${'⭐'.repeat(stars)}</div><p class="note">${D(correct)} من ${D(due.length)} من أول مرة</p></div>
        <div class="nav">${left ? '<button class="btn" data-go="review">🔁 نكمل المراجعة</button>' : ''}<button class="btn ${left ? 'ghost' : ''}" data-go="home">🏠 الرئيسية</button></div>`;
      play(praise());
    });
  };

  function memoryGame() {
    const rec = P().games.memory, pairs = rec && rec.best >= 2 ? 6 : 4;
    const deck = SK.memoryDeck(pairs, 28, rnd);
    let open = [], matched = 0, moves = 0, lock = false, misses = 0;
    view.innerHTML = `${buddyHtml()}<p class="center note">اقلب بطاقتين: الحرف وصورته 🃏</p>
      <div class="memory ${pairs > 4 ? 'm6' : ''}">${deck.map((c, k) => `<button class="mcard" data-k="${k}" aria-label="بطاقة"><span class="back">❓</span><span class="front">${c.face === 'a' ? C.ar_letters[c.i].letter : C.ar_letters[c.i].emoji}</span></button>`).join('')}</div>`;
    play('ui/memory');
    $$('.mcard', view).forEach((b) => (b.onclick = () => {
      const c = deck[+b.dataset.k];
      if (lock || b.classList.contains('flip')) return;
      b.classList.add('flip'); open.push([b, c]);
      if (c.face === 'a') play('arn/' + c.i);
      if (open.length < 2) return;
      moves++;
      const [[b1, c1], [b2, c2]] = open; open = [];
      if (c1.i === c2.i) {
        b1.classList.add('ok'); b2.classList.add('ok'); matched++; misses = 0; buzz(); buddy('happy');
        updBox('boxes_ar', c1.i, true);
        play('ar/' + c1.i, matched === pairs ? () => memoryDone() : null);
      } else {
        lock = true; buddy('tryAgain');
        setTimeout(() => {
          b1.classList.remove('flip'); b2.classList.remove('flip'); lock = false;
          if (SK.hintLevel(++misses) !== 'show') return;
          const mate = $$('.mcard', view).find((x) => x !== b1 && deck[+x.dataset.k].i === c1.i);
          if (mate) { mate.classList.add('hint'); setTimeout(() => mate.classList.remove('hint'), 1600); }
        }, 1000);
      }
    }));
    const memoryDone = () => gameDone('memory', SK.memoryStars(moves, pairs), `${D(moves)} محاولة`);
  }

  // كرّر الترتيب (Simon): البطاقات بتنوّر بالترتيب وبصوت اسمها، والطفل يكرّر — بلا عدّاد وقت.
  // بتبدأ بـ٢ وتزيد واحدة كل مرة؛ غلطة ← نعيد عرض نفس الترتيب، والغلطة التانية تنهي الجولة بنجومها.
  function echoGame() {
    const A = C.world.find((g) => g.id === 'animals').items, tiles = C.echo_tiles;
    let seq = [], pos = 0, lock = true, best = 0, lives = 2, rounds = 0, alive = true;
    stopCurrent = () => { alive = false; };
    view.innerHTML = `${buddyHtml('watch')}<p class="center note">شاهِد الترتيب ثم كرّره 🧠</p>
      <div class="echo">${tiles.map((a, k) => `<button class="etile" data-k="${k}" aria-label="${esc(A[a][1])}">${A[a][0]}</button>`).join('')}</div>
      <p class="center note" id="echoLen"></p>`;
    const btns = $$('.etile', view), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const glow = (k, ms) => { btns[k].classList.add('lit'); play('wld/animals_' + tiles[k]); return wait(ms).then(() => btns[k].classList.remove('lit')); };
    async function show() {
      lock = true; pos = 0;
      $('#echoLen').textContent = `👀 ${D(seq.length)}`;
      await wait(700);
      for (const k of seq) { if (!alive) return; await glow(k, 650); await wait(250); }
      if (!alive) return;
      $('#echoLen').textContent = '👆 دورك';
      lock = false;
    }
    const next = () => { seq = SK.echoExtend(seq, tiles.length, rnd); show(); };
    btns.forEach((b) => (b.onclick = () => {
      if (lock) return;
      const k = +b.dataset.k;
      glow(k, 220);
      if (k === seq[pos]) {
        if (++pos < seq.length) return;
        best = Math.max(best, seq.length); rounds++; lock = true; buddy('happy');
        if (rounds >= 8 || seq.length >= 7) return setTimeout(done, 700);
        play(praise(), next);
      } else {
        lock = true; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); softTone(); buddy('tryAgain');
        if (--lives <= 0) return setTimeout(done, 700);
        play(['ui/again'], show);
      }
    }));
    function done() {
      if (alive) gameDone('echo', SK.echoStars(best), `أطول ترتيب تذكّرته: ${D(best)}`);
    }
    play('ui/echo', next);
  }

  function buildGame(lang) {
    const id = lang === 'ar' ? 'build' : 'spell', words = lang === 'ar' ? C.ar_words : C.en_words;
    const order = SK.shuffle(words.map((_, k) => k), rnd).slice(0, ROUND);
    let q = 0, correct = 0;
    function paint() {
      if (q >= ROUND) return finishRound(id, correct);
      const W = words[order[q]], say = `word/${lang}${order[q]}`;
      let pos = 0, mistakes = 0, slotWrongs = 0;
      const clearHints = () => $$('.opt', view).forEach((x) => { x.classList.remove('hint'); if (x.classList.contains('off')) { x.classList.remove('off'); x.disabled = false; } });
      const dir = lang === 'ar' ? 'rtl' : 'ltr';
      view.innerHTML = `<div class="progress"><i style="width:${(q / ROUND) * 100}%"></i></div>
        ${buddyHtml()}
        <div class="card center prompt"><div class="pic">${W.emoji}</div>
          <div class="slots" dir="${dir}">${W.letters.map((_, k) => `<span class="slot" data-s="${k}"></span>`).join('')}</div>
          <div class="built" id="built"></div><button class="btn ghost" data-say="${say}">🔊 اسمع</button></div>
        <div class="opts four ${lang === 'en' ? 'ltr' : ''}" dir="${dir}">${SK.shuffle(W.letters, rnd).map((l) => `<button class="opt" data-l="${esc(l)}">${esc(l)}</button>`).join('')}</div>`;
      play([lang === 'ar' ? 'ui/build' : 'ui/spell_en', say]);
      $$('.opt', view).forEach((b) => (b.onclick = () => {
        if (b.disabled || pos >= W.letters.length) return;
        if (b.dataset.l === W.letters[pos]) {
          clearHints(); slotWrongs = 0;
          b.disabled = true; b.classList.add('ok'); buzz();
          const sl = $(`.slot[data-s="${pos}"]`, view);
          sl.textContent = W.letters[pos]; sl.classList.add('fill'); hop();
          const li = lang === 'ar' ? C.ar_letters.findIndex((L) => L.letter === W.letters[pos]) : W.letters[pos].toUpperCase().charCodeAt(0) - 65;
          pos++;
          if (pos === W.letters.length) {
            if (!mistakes) correct++;
            $('#built').textContent = W.word; buddy('happy');
            $$('.slot', view).forEach((x, k) => { x.style.setProperty('--d', k); x.classList.add('wave'); });
            play([say, praise()], () => { q++; setTimeout(paint, 400); });
          } else play((lang === 'ar' ? 'arn/' : 'enn/') + li);
        } else {
          mistakes++; b.classList.add('no'); setTimeout(() => b.classList.remove('no'), 500); softTone(); buddy('tryAgain'); play('ui/again');
          const need = $$('.opt', view).find((x) => !x.disabled && x.dataset.l === W.letters[pos]);
          wrongHint(b, ++slotWrongs, need);
        }
      }));
    }
    paint();
  }

  // خطوط ما قبل الكتابة: يعيد استخدام تقييم التغطية/الدقة نفسه المستعمل في كتابة الحروف بالإصبع
  function traceLinesGame() {
    const paths = C.trace_paths;
    let q = 0, total = 0;
    function paint() {
      if (q >= paths.length) return finish();
      const TP = paths[q];
      view.innerHTML = `<div class="progress"><i style="width:${(q / paths.length) * 100}%"></i></div>
        ${buddyHtml()}<p class="center note">مرّر إصبعك فوق الخط المنقّط 👆</p>
        <div class="card center"><div class="qword">${TP.emoji} ${esc(TP.name)}</div>
          <div class="trace-wrap"><canvas id="trBg"></canvas><canvas id="trInk"></canvas></div>
          <div class="result" id="trRes"></div></div>
        <div class="nav"><button class="btn ghost" id="trClear">🔄 من جديد</button><button class="btn" id="trDone">✅ خلصت</button></div>`;
      const strokePath = (ctx, W, color, width, dash) => {
        ctx.beginPath();
        if (TP.kind === 'circle') { const [cx, cy, r] = TP.points[0]; ctx.arc(cx * W, cy * W, r * W, 0, Math.PI * 2); }
        else TP.points.forEach(([px, py], k) => {
          const X = px * W, Y = py * W;
          if (k === 0) ctx.moveTo(X, Y);
          else if (TP.kind === 'curve' && k === 1) ctx.quadraticCurveTo(X, Y, TP.points[2][0] * W, TP.points[2][1] * W);
          else if (!(TP.kind === 'curve' && k === 2)) ctx.lineTo(X, Y);
        });
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = width; ctx.strokeStyle = color;
        ctx.setLineDash(dash || []);
        ctx.stroke();
      };
      tracePad((ctx, W, mode) => (mode === 'solid' ? strokePath(ctx, W, '#000', W * 0.11) : strokePath(ctx, W, '#86bb9b', W * 0.045, [W / 45, W / 40])),
        'pre' + TP.id, (stars) => { total += stars; buddy('happy'); setTimeout(() => { q++; paint(); }, 900); });
      play('ui/trace_pre');
    }
    function finish() {
      const stars = total >= paths.length * 2.5 ? 3 : total >= paths.length * 1.5 ? 2 : 1;
      gameDone('trace', stars, `تتبّعتَ ${D(paths.length)} خطوط`, { addStars: false });   // نجومها اتدّت أول بأول
    }
    paint();
  }

  /* ───────────── الملصقات ───────────── */
  routes.stickers = () => {
    setTitle('ملصقاتي');
    const stars = P().stars, got = SK.stickersUnlocked(stars, STICKERS.length);
    const nextIn = got >= STICKERS.length ? 0 : SK.STAR_PER_STICKER - (stars % SK.STAR_PER_STICKER);
    view.innerHTML = `<div class="card center"><div class="result">⭐ ${D(stars)}</div>
      <p>${got >= STICKERS.length ? 'جمعتَ كل الملصقات! 🏆' : `باقي ${D(nextIn)} نجوم للملصق الجديد`}</p>
      <div class="progress"><i style="width:${got >= STICKERS.length ? 100 : ((SK.STAR_PER_STICKER - nextIn) / SK.STAR_PER_STICKER) * 100}%"></i></div></div>
      <div class="stickers">${STICKERS.map((s, k) => `<div class="stk ${k < got ? '' : 'locked'}">${k < got ? s : '🔒'}</div>`).join('')}</div>`;
  };

  /* ───────────── ركن الأهل (خلف بوابة) ───────────── */
  let parentUntil = 0;
  function gate(onOk) {
    if (Date.now() < parentUntil) return onOk();
    const q = SK.gateQuestion(rnd);
    let v = '';
    view.innerHTML = `<div class="card center"><p style="font-size:24px">🔒 هذا الركن للأهل</p><p class="note">أجب عن السؤال للدخول</p>
      <div class="gate-q">${q.a} × ${q.b} = ?</div><div class="gate-in" id="gin">&nbsp;</div>
      <div class="pad" dir="ltr">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map((x) => `<button data-p="${x}">${x}</button>`).join('')}</div></div>`;
    $$('[data-p]', view).forEach((b) => (b.onclick = () => {
      const x = b.dataset.p;
      if (x === '⌫') v = v.slice(0, -1);
      else if (x === '✓') { if (SK.gateCheck(q, v)) { parentUntil = Date.now() + 10 * 60e3; onOk(); return; } v = ''; $('#gin').textContent = '✗'; return; }
      else if (v.length < 3) v += x;
      $('#gin').textContent = v || ' ';
    }));
  }
  routes.parents = () => { setTitle('ركن الأهل'); gate(parentsPanel); };
  // وقت الاستخدام: الأهل يحددوه، ومن غيرهم التطبيق ما بيقفلش
  const dayBonus = () => { const day = SK.dateKey(new Date()); return S.bonus && S.bonus.day === day ? S.bonus.min : 0; };
  function timeHtml() {
    const lim = +S.settings.limitMin, used = Math.round((S.usage[SK.dateKey(new Date())] || 0) / 60), more = dayBonus();
    return `<div class="card center" id="timeCard"><h3>⏱️ وقت الاستخدام في اليوم</h3>
      <div class="tm-set"><button class="tm-b" data-tm="-5" aria-label="أقل ٥ دقائق" ${lim ? '' : 'disabled'}>−</button>
        <div class="tm-now" aria-live="polite">${lim ? `<b>${D(lim)}</b><small>دقيقة</small>` : '<b>∞</b><small>بلا حد</small>'}</div>
        <button class="tm-b" data-tm="5" aria-label="أكثر ٥ دقائق" ${lim >= 180 ? 'disabled' : ''}>+</button></div>
      <div class="tm-quick">${[[0, 'بلا حد'], [15, '١٥ دقيقة'], [30, '٣٠ دقيقة'], [45, '٤٥ دقيقة'], [60, 'ساعة']].map(([v, t]) => `<button class="toggle ${lim === v ? 'on' : ''}" data-lim="${v}">${t}</button>`).join('')}</div>
      <p class="note">${lim ? `عندما تنتهي ${D(lim + more)} دقيقة تظهر شاشة «وقت الراحة»، وأنت من يفتحها أو يغيّر الوقت.` : 'التطبيق لا يُقفل من نفسه. اختر وقتاً إن أردت أن تظهر شاشة «وقت الراحة» عند نهايته.'}</p>
      <p class="note">استُخدم اليوم: ${D(used)} دقيقة${more ? ` · إضافة اليوم: ${D(more)}` : ''}</p>
      ${lim ? '<button class="btn ghost" id="bonus">➕ ١٠ دقائق إضافية اليوم</button>' : ''}</div>`;
  }
  function timeBind() {
    const redraw = () => { save(); $('#timeCard').outerHTML = timeHtml(); timeBind(); };
    const set = (v) => { S.settings.limitMin = SK.cleanLimit(v); redraw(); };
    $$('[data-tm]', view).forEach((b) => (b.onclick = () => set(+S.settings.limitMin + +b.dataset.tm)));
    $$('[data-lim]', view).forEach((b) => (b.onclick = () => set(b.dataset.lim)));
    if ($('#bonus')) $('#bonus').onclick = () => { S.bonus = { day: SK.dateKey(new Date()), min: dayBonus() + 10 }; redraw(); toast('تمت إضافة ١٠ دقائق لليوم'); };
  }
  routes.time = () => { setTitle('وقت الاستخدام'); gate(() => { view.innerHTML = timeHtml(); timeBind(); }); };
  // نشاط بلا شاشة لكل مجال — التطبيق يكمّل البيت مش بديل عنه
  const OFFLINE = {
    literacy: 'اختارا حرفاً اليوم وابحثا في البيت عن ٣ أشياء تبدأ به، وقولا أسماءها بصوت واضح.',
    math: 'عُدّا معاً الملاعق والأطباق على السفرة، ثم اسأله: كم نحتاج لنُكمل عشرة؟',
    thinking: 'العبا «كرّر الترتيب» بالتصفيق: صفّق مرتين ثم ثلاثاً، والطفل يكرّر بعدك ويزيد واحدة.',
    world: 'في نزهة أو من كتاب مصوّر: اسأله أين يعيش كل حيوان تريانه، وبماذا يشعر كل شخص في الصورة.',
  };
  function insightsHtml(p) {
    const ins = SK.parentInsights(p, gameAreas());
    if (ins.empty) return '<p class="note">💡 بعد أول جولات لعب ستظهر هنا نصائح مناسبة لطفلك.</p>';
    const names = (ids) => ids.map((id) => `${GAMES[id].emoji} ${esc(GAMES[id].title)}`).join(' · ');
    const rows = [];
    if (ins.strong.length) rows.push(`<li>✅ <b>يُتقن:</b> ${names(ins.strong)}</li>`);
    if (ins.weakGames.length) rows.push(`<li>🔁 <b>يحتاج تمريناً:</b> ${names(ins.weakGames)}</li>`);
    if (ins.weakLetters.length) rows.push(`<li>🔤 <b>حروف راجِعاها معاً:</b> <span class="letters">${ins.weakLetters.map((i) => C.ar_letters[i].letter).join(' ')}</span></li>`);
    if (ins.tryNext) rows.push(`<li>🎯 <b>جرّبا:</b> ${names([ins.tryNext])} — ${AREAS[ins.focus]}</li>`);
    if (ins.focus) rows.push(`<li>🏠 <b>بلا شاشة:</b> ${OFFLINE[ins.focus]}</li>`);
    return `<div class="insights"><b>💡 ماذا نفعل هذا الأسبوع؟</b><ul>${rows.join('')}</ul></div>`;
  }
  // نطلب من المتصفح ما يمسحش التقدّم لوحده لما المساحة تضيق (بيوافق أو يرفض من غير ما نعرف ليه)
  const keepData = async () => {
    try { return !!(navigator.storage && navigator.storage.persist) && ((await navigator.storage.persisted()) || (await navigator.storage.persist())); } catch (e) { return false; }
  };
  async function saveBackup(day) {
    const file = new File([SK.makeBackup(Object.assign({}, S, { backupAt: undefined }), day)], `sedra-${day}.json`, { type: 'application/json' });
    // آيفون من الشاشة الرئيسية ما بينزّلش ملفات: قايمة الجهاز فيها «حفظ في الملفات»
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch (e) { return; }
    } else {
      const a = document.createElement('a'), url = URL.createObjectURL(file);
      a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    S.backupAt = day; save(); if (onParents()) parentsPanel(); toast('حُفظت النسخة في ملف');
  }
  function parentsPanel() {
    const day = SK.dateKey(new Date());
    const counts = { ar: 28, en: 26, num: 20, surahs: surahOrder().length, stories: C.stories.length, gameAreas: gameAreas() };
    const bar = (label, pct, txt) => `<div class="bar"><span>${label}</span><div class="progress"><i style="width:${pct}%"></i></div><b>${txt}</b></div>`;
    view.innerHTML = `
      <div class="card"><h3>👧 الأطفال</h3>
        ${S.profiles.map((k) => `<div class="kid-row">
          <input class="txt" data-name="${k.id}" value="${esc(k.name)}" placeholder="اسم الطفل" maxlength="20">
          <div class="avs">${AVATARS.map((a) => `<button data-av="${k.id}|${a}" class="${k.avatar === a ? 'on' : ''}">${a}</button>`).join('')}</div>
          ${S.profiles.length > 1 ? `<button class="btn ghost" data-del="${k.id}">حذف</button>` : ''}</div>`).join('')}
        ${S.profiles.length < 4 ? '<div class="form-row"><button class="btn ghost" id="addKid">➕ إضافة طفل</button></div>' : ''}
      </div>
      ${S.profiles.map((k) => {
        const p = S.prog[k.id] || {}, s = SK.progressSummary(p, counts);
        const acc = SK.firstTryAccuracy(p.games), fire = SK.streakNow(p.streak, day);
        const ht = (C.home_tasks || [])[SK.homeTask(day, (C.home_tasks || []).length, k.id)];
        return `<div class="card"><h3>${k.avatar} تقدّم ${esc(k.name || 'الطفل')} — ⭐ ${D(s.stars)}${fire ? ` · 🔥 ${D(fire)} يوم` : ''}</h3>
          ${acc === null ? '' : bar('الصح من أول محاولة', acc, `${D(acc)}٪`)}
          ${ht ? `<p class="note">🏡 <b>مهمة البيت اليوم:</b> ${ht.emoji} ${esc(ht.text)}<br>💡 ${esc(ht.tip)}</p>` : ''}
          ${bar('الحروف العربية', s.pct.ar, `${D(s.ar)}/${D(28)}`)}${bar('English', s.pct.en, `${D(s.en)}/${D(26)}`)}
          ${bar('الأرقام ١–٢٠', s.pct.num, `${D(s.num)}/${D(20)}`)}${bar('السور المحفوظة', s.pct.surahs, `${D(s.surahs)}/${D(counts.surahs)}`)}
          ${bar('القصص', s.pct.stories, `${D(s.stories)}/${D(counts.stories)}`)}
          <p class="note">جولات الألعاب: ${Object.entries(AREAS).map(([a, t]) => `${t} ${D(s.areaPlays[a] || 0)}`).join(' · ')}</p>
          ${(() => { const r = jour().report(p); return `${bar('رحلة القراءة', r.pct, `${D(r.done)}/${D(r.total)}`)}
          <p class="note">🗺️ <b>الآن:</b> ${r.now}${r.books.length ? `<br>📚 <b>كتب قرأها:</b> ${r.books.map(esc).join(' · ')}` : ''}</p>
          <div class="form-row"><label>يبدأ الرحلة من</label><select class="txt" data-jstart="${k.id}">${C.journey.units.map((U, u) => `<option value="${u}" ${(p.jstart || 0) === u ? 'selected' : ''}>المحطة ${D(u + 1)}: ${jour().lettersOf(u)}</option>`).join('')}</select></div>
          <div class="form-row"><label>كل المحطات مفتوحة</label><button class="toggle ${p.jopen ? 'on' : ''}" data-jopen="${k.id}">${p.jopen ? '🔓 مفتوحة' : '🔒 بالترتيب'}</button></div>`; })()}
          ${(() => { const r = reader().report(p); return `${bar('طريق القراءة', r.pct, `${D(r.done)}/${D(r.total)}`)}
          <p class="note">🚂 <b>الآن:</b> ${esc(r.now)}${r.books.length ? `<br>📚 <b>كتب قرأها:</b> ${r.books.map(esc).join(' · ')}` : ''}</p>
          <div class="form-row"><label>يبدأ الطريق من</label><select class="txt" data-rstart="${k.id}">${C.reader.units.map((U, u) => `<option value="${u}" ${(p.rstart || 0) === u ? 'selected' : ''}>المحطة ${D(u + 1)}: ${esc(U.name)}</option>`).join('')}</select></div>`; })()}
          ${(() => { const r = maths().report(p); return `${bar('رحلة الأعداد', r.pct, `${D(r.done)}/${D(r.total)}`)}
          ${maths().skillsHtml(p)}
          <div class="form-row"><label>يبدأ الأعداد من</label><select class="txt" data-mstart="${k.id}">${C.math.map((U, u) => `<option value="${u}" ${(p.mstart || 0) === u ? 'selected' : ''}>المحطة ${D(u + 1)}: ${esc(U.title)}</option>`).join('')}</select></div>
          ${(() => { const r2 = maths2().report(p); return `${bar('رحلة الأعداد ٢ (حتى ١٠٠)', r2.pct, `${D(r2.done)}/${D(r2.total)}`)}${SK.math2Ready(p, C.math.length) ? maths2().skillsHtml(p) : ''}`; })()}
          <div class="form-row"><label>يبدأ «حتى ١٠٠» من</label><select class="txt" data-m2start="${k.id}">${['بعد الرحلة الأولى'].concat(C.math2.slice(1).map((U, u) => `المحطة ${D(u + 2)}: ${esc(U.title)}`)).map((t, u) => `<option value="${u}" ${(p.m2start || 0) === u ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          ${k.id === kid().id ? '<div class="form-row"><label>لا تعرف من أين يبدأ؟</label><button class="btn ghost" data-go="math-p">🔎 اعرف مستواه</button></div>' : ''}`; })()}
          ${(() => { const r = talk().report(p); return `${bar('رحلة الكلام والحكاية', r.pct, `${D(r.done)}/${D(r.total)}`)}${talk().skillsHtml(p)}`; })()}
          ${(() => { const r = science().report(p); return `${bar('رحلة العلوم', r.pct, `${D(r.done)}/${D(r.total)}`)}${science().skillsHtml(p)}`; })()}
          ${(() => { const r = eng().report(p), sf = Object.keys(p.safe || {}).length; return `${bar('القراءة الإنجليزية', r.pct, `${D(r.done)}/${D(r.total)}`)}
          ${r.books.length ? `<p class="note">📗 <b>كتب إنجليزية قرأها:</b> <bdi dir="ltr">${r.books.map(esc).join(' · ')}</bdi></p>` : ''}
          ${(() => { const q = eng2().report(p); return `${bar('الإنجليزية ٢: حرفان وصوت', q.pct, `${D(q.done)}/${D(q.total)}`)}
          ${q.books.length ? `<p class="note">📗 <b>كتب المستوى الثاني:</b> <bdi dir="ltr">${q.books.map(esc).join(' · ')}</bdi></p>` : ''}
          <div class="form-row"><label>يبدأ المستوى الثاني من</label><select class="txt" data-e2start="${k.id}">${['بعد المستوى الأول'].concat(C.english2.units.slice(1).map((U, u) => `المحطة ${D(u + 2)}: ${esc(U.sign.replace('_', '‿'))}`)).map((t, u) => `<option value="${u}" ${(p.e2start || 0) === u ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`; })()}
          ${bar('مواقف الأمان', Math.round((sf / C.safe.length) * 100), `${D(sf)}/${D(C.safe.length)}`)}`; })()}
          ${insightsHtml(p)}
          <p class="note">«متقَن» = ٣ إجابات صحيحة متتالية من أول مرة. الحرف الذي يخطئ فيه الطفل يعود له أكثر تلقائياً.</p></div>`;
      }).join('')}
      <div class="card"><h3>🧭 من أين نبدأ؟</h3>
        <ul class="ages"><li><b>٣–٤ سنوات</b> القصص والأذكار، ألعاب السحب واللون والشكل، العدّ حتى ٥، ومواقف الأمان معك. ١٠ إلى ١٥ دقيقة تكفي.</li>
        <li><b>٥–٦ سنوات</b> رحلة القراءة من المحطة الأولى، الأعداد حتى ١٠ ثم ٢٠، و«احكِ القصة» بعد كل حكاية.</li>
        <li><b>٧–٨ سنوات</b> كتب الرحلة وحده، القراءة الإنجليزية، قفزات الضفدع والقسمة العادلة، وحفظ السور القصيرة.</li></ul>
        <p class="note">الأعمار تقريبية: اتبع ما يستمتع به طفلك، لا رقم عمره.</p>
        <p class="note">🦺 <b>للأمان:</b> علّم طفلك اسمه الكامل ورقم جوالك حفظاً، وأعد معه مواقف «ماذا أفعل؟» بالتمثيل في البيت وعند الشارع. الشاشة بداية فقط، والتدريب الحقيقي معك.</p></div>
      <div class="card"><h3>🖨️ أوراق للطباعة</h3><p class="note">كتابة الحروف والأرقام، وصِل الحرف بصورته، وكتب الرحلة تُقصّ وتُقرأ بعيداً عن الشاشة.</p>
        <button class="btn" id="print">افتح الأوراق</button></div>
      ${timeHtml()}
      <div class="card"><h3>⚙️ إعدادات</h3>
        <div class="form-row"><label>الصوت</label><button class="toggle ${S.settings.sound ? 'on' : ''}" id="sound">${S.settings.sound ? '🔊 مفعّل' : '🔇 مغلق'}</button></div>
        <div class="form-row"><label>المؤثرات</label><button class="toggle ${S.settings.fx !== false ? 'on' : ''}" id="fxOn">${S.settings.fx !== false ? '🫧 مفعّلة' : 'مغلقة'}</button></div>
        <div class="form-row"><label>«قل مثل سدرة» (ميكروفون)</label><button class="toggle ${S.settings.mic ? 'on' : ''}" id="micSet">${S.settings.mic ? '🎙️ مفعّل' : 'مغلق'}</button></div>
        <p class="note">الطفل يسجّل كلمة ويسمع نفسه. التسجيل يُمحى فوراً: لا يُحفظ ولا يُرسل.</p>
        <div class="form-row"><label>خط أكبر</label><button class="toggle ${S.settings.big ? 'on' : ''}" id="bigSet">${S.settings.big ? '🔎 مفعّل' : 'مغلق'}</button></div>
        <div class="form-row"><label>وضع هادئ (بلا حركة)</label><button class="toggle ${S.settings.still ? 'on' : ''}" id="stillSet">${S.settings.still ? '🍃 مفعّل' : 'مغلق'}</button></div>
        <div class="form-row"><label>صوت سدرة</label><span>${[['salma', '👩 سلمى'], ['gemini', `✨ جيميني${GV.total && GV.files.size < GV.total ? ' ' + D(Math.floor(GV.files.size * 100 / GV.total)) + '٪' : ''}`]].map(([v, t]) => `<button class="btn ${(S.settings.voice || 'salma') === v ? '' : 'ghost'}" data-voice="${v}">${t}</button>`).join(' ')}</span></div>
        ${S.settings.voice === 'gemini' && GV.files.size < GV.total ? '<p class="note">صوت جيميني بيكتمل يوم بعد يوم — أي جملة لسه ما اتسجّلتش بتتقال بصوت سلمى.</p>' : ''}
        <div class="form-row"><label>سرعة الكلام</label><select class="txt" id="speed">${[[0.8, '🐢 بطيء — للمبتدئ'], [0.9, 'أهدأ قليلاً'], [1, '🙂 عادي'], [1.1, 'أسرع قليلاً'], [1.2, '🐇 سريع — للمتقن']].map(([v, t]) => `<option value="${v}" ${(+S.settings.speed || 1) === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="form-row"><label>القارئ</label><select class="txt" id="rec">${Q.reciters.map((r) => `<option value="${r.id}" ${S.settings.reciter === r.id ? 'selected' : ''}>${esc(r.name)} — ${esc(r.note)}</option>`).join('')}</select></div>
        <div class="form-row"><button class="btn ghost" id="reset">🗑️ تصفير تقدّم ${esc(kid().name || 'الطفل الحالي')}</button></div></div>
      <div class="card" id="bk"><h3>💾 نسخة احتياطية</h3>
        <p class="note">التقدّم محفوظ على هذا الجهاز وحده، وقد يضيع إذا مُسحت بيانات المتصفح أو تغيّر الجهاز. احفظ نسخة في ملف عندك، وافتحها هنا أو على جهاز آخر.</p>
        <p class="note">📅 آخر نسخة: <b>${S.backupAt ? D(S.backupAt) : 'لا توجد بعد'}</b><span id="bkKeep"></span></p>
        <div class="form-row"><button class="btn" id="bkSave">💾 احفظ نسخة</button><button class="btn ghost" id="bkOpen">📂 استرجع نسخة</button></div>
        <input type="file" id="bkFile" accept=".json,application/json" hidden>
        <p class="note">الملف فيه أسماء الأطفال كما كتبتها وتقدّمهم، ولا يُرسله التطبيق إلى أحد.</p></div>
      <div class="card"><h3>📚 منهجنا</h3>
        <p class="note">القراءة: القاعدة النورانية (الحرف ← الحركة ← المقطع ← الكلمة) والحروف المتشابهة معاً وشكل الحرف في أول الكلمة ووسطها وآخرها والوعي الصوتي بالقافية · الإنجليزي: Phonics ثم كتب صغيرة لا تظهر فيها كلمة إلا بأصوات تعلّمها الطفل · الأرقام: الإطار العشري وإدراك الكمية بلا عدّ ثم الجمع والطرح ضمن ١٠ بالصور وروابط العدد ١٠ وقراءة الساعة، والقياس والعدّ بالقفزات وعشرة وكم والقسمة العادلة والترتيب بالطول · التفكير: التصنيف والأنماط والظل والحجم والذاكرة العاملة («كرّر الترتيب») وخطوط ما قبل الكتابة · أنا وعالمي: المشاعر وماذا أفعل حين أشعر بها، والأضداد، والمفاهيم المكانية، وتسلسل اليوم، والحيوانات وبيئاتها، والحصيلة اللغوية بالعربي والإنجليزي، ومواقف الأمان بالاختيار والسبب · الحكايات: وقفة سؤال وكلمات جديدة و«احكِ القصة» بترتيب الصور · التعلّم التكيّفي: «رحلة اليوم» تُبنى لكل طفل من أضعف ما عنده.</p>
        <p class="note">القرآن: الرسم العثماني برواية حفص، والتلاوة بصوت قرّاء حقيقيين (EveryAyah). القصص بمواضعها من القرآن وتخريج أحاديثها، والحكاية التربوية مُعلَّمة بذلك.</p>
        <p class="note">🔐 بلا إعلانات ولا حسابات. كل التقدّم على هذا الجهاز فقط، ولا يُرسل شيء. الاتصال الخارجي الوحيد: تحميل التلاوة. <a href="privacy.html">الخصوصية</a></p></div>`;
    $$('[data-name]', view).forEach((i) => (i.onchange = () => { S.profiles.find((k) => k.id === i.dataset.name).name = i.value.trim().slice(0, 20); save(); }));
    $$('[data-av]', view).forEach((b) => (b.onclick = () => { const [id, a] = b.dataset.av.split('|'); S.profiles.find((k) => k.id === id).avatar = a; save(); parentsPanel(); }));
    $$('[data-del]', view).forEach((b) => (b.onclick = () => {
      if (!confirm('حذف الطفل وتقدّمه؟')) return;
      S.profiles = S.profiles.filter((k) => k.id !== b.dataset.del); delete S.prog[b.dataset.del];
      if (!S.profiles.find((k) => k.id === S.active)) S.active = S.profiles[0].id;
      save(); paintStars(); parentsPanel();
    }));
    const add = $('#addKid');
    if (add) add.onclick = () => { const id = 'p' + Date.now().toString(36); S.profiles.push({ id, name: '', avatar: AVATARS[S.profiles.length % AVATARS.length] }); save(); parentsPanel(); };
    timeBind();
    $('#sound').onclick = () => { S.settings.sound = !S.settings.sound; save(); parentsPanel(); };
    $('#fxOn').onclick = () => { S.settings.fx = S.settings.fx === false; save(); parentsPanel(); sfx('right'); };
    [['#bigSet', 'big'], ['#stillSet', 'still']].forEach(([q, k]) => ($(q).onclick = () => { S.settings[k] = !S.settings[k]; save(); comfort(); parentsPanel(); }));
    // إذن الميكروفون يُطلب هنا قدّام الأهل، مش من الطفل
    $('#micSet').onclick = async () => {
      if (!S.settings.mic) {
        try { (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((t) => t.stop()); } catch (e) { toast('لم يُسمح بالميكروفون'); return; }
      }
      S.settings.mic = !S.settings.mic; save(); if (onParents()) parentsPanel();
    };
    keepData().then((kept) => { const e = $('#bkKeep'); if (e && kept) e.textContent = ' · 🛡️ المتصفح لا يمسح التقدّم تلقائياً'; });
    $('#bkSave').onclick = () => saveBackup(day);
    $('#bkOpen').onclick = () => $('#bkFile').click();
    $('#bkFile').onchange = async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      const b = f.size <= 2e6 ? SK.readBackup(await f.text().catch(() => ''), AVATARS) : null;
      if (!b) return toast('هذا الملف ليس نسخة من تطبيق سدرة');
      const who = b.state.profiles.map((k) => `${k.name || 'طفل'}: ${D(((b.state.prog[k.id] || {}).stars) || 0)} نجمة`).join('، ');
      if (!confirm(`نسخة ${b.day ? D(b.day) : 'بلا تاريخ'}\n${who}\n\nستحلّ محلّ كل الأطفال والتقدّم الموجودين الآن. هل نكمل؟`)) return;
      // إذن الميكروفون خاص بالجهاز ده، فما بييجيش من الملف
      const f0 = fresh();
      S = Object.assign(f0, b.state, { settings: Object.assign(f0.settings, SK.ownLimit(b.state.settings), { mic: false }) });
      save(); comfort(); paintStars(); parentsPanel(); toast('رجع التقدّم من النسخة');
    };
    const progOf = (id) => S.prog[id] || (S.prog[id] = {});
    $$('[data-jstart]', view).forEach((e) => (e.onchange = () => { progOf(e.dataset.jstart).jstart = +e.value; save(); parentsPanel(); }));
    $$('[data-rstart]', view).forEach((e) => (e.onchange = () => { progOf(e.dataset.rstart).rstart = +e.value; save(); parentsPanel(); }));
    $$('[data-e2start]', view).forEach((e) => (e.onchange = () => { progOf(e.dataset.e2start).e2start = +e.value; save(); parentsPanel(); }));
    $$('[data-m2start]', view).forEach((e) => (e.onchange = () => { progOf(e.dataset.m2start).m2start = +e.value; save(); parentsPanel(); }));
    $$('[data-mstart]', view).forEach((e) => (e.onchange = () => { progOf(e.dataset.mstart).mstart = +e.value; save(); parentsPanel(); }));
    $$('[data-jopen]', view).forEach((b) => (b.onclick = () => { const q = progOf(b.dataset.jopen); q.jopen = !q.jopen; save(); parentsPanel(); }));
    $('#print').onclick = () => { paper().panel(); window.scrollTo(0, 0); };
    $('#speed').onchange = (e) => { S.settings.speed = +e.target.value; save(); play('ui/welcome'); };
    $('#rec').onchange = (e) => { S.settings.reciter = e.target.value; save(); };
    $$('[data-voice]', view).forEach((b) => (b.onclick = () => { S.settings.voice = b.dataset.voice; save(); parentsPanel(); play('ui/welcome'); }));
    $('#reset').onclick = () => { if (confirm('تصفير كل النجوم والتقدّم لهذا الطفل؟')) { delete S.prog[kid().id]; save(); paintStars(); parentsPanel(); } };
  }

  /* ───────────── وقت الشاشة ───────────── */
  let lastTick = Date.now();
  const onParents = () => /^#(parents|time)\b/.test(location.hash);
  function checkTime() {
    const rem = SK.remainingSeconds(S.usage, SK.dateKey(new Date()), +S.settings.limitMin, dayBonus());
    const r = $('#rest');
    if (rem <= 0 && !onParents()) {
      if (!r) {
        stopAll();
        const d = document.createElement('div');
        d.id = 'rest'; d.className = 'rest';
        d.innerHTML = '<div class="moon">🌙</div><h2>وقت الراحة</h2><p>تعلّمنا كثيراً اليوم! نكمل غداً إن شاء الله</p><p>العب بالخارج، أو اقرأ مع ماما وبابا 📚</p><button class="btn ghost" id="restP">🔒 للأهل</button>';
        document.body.appendChild(d);
        play('ui/rest');
        $('#restP').onclick = () => { d.remove(); go('time'); };
      }
    } else if (r) r.remove();
  }
  setInterval(() => {
    const now = Date.now(), dt = Math.min(60, (now - lastTick) / 1000);
    lastTick = now;
    if (document.visibilityState !== 'visible' || onParents() || !C) return;
    S.usage = SK.addUsage(S.usage, SK.dateKey(new Date()), dt); save(); checkTime();
  }, 15000);
  document.addEventListener('visibilitychange', () => { lastTick = Date.now(); if (document.visibilityState !== 'visible') stopAll(); });

  /* ───────────── الإقلاع ───────────── */
  // انقطاع لحظي في أول فتح لا يترك شاشة فاضية: ثلاث محاولات ثم زر إعادة
  async function getJson(url, tries = 3) {
    for (let i = 1; ; i++) {
      try {
        const r = await fetch(url, { cache: 'no-cache' });
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return await r.json();
      } catch (e) {
        if (i >= tries) throw e;
        await new Promise((ok) => setTimeout(ok, 700 * i));
      }
    }
  }
  async function boot() {
    const late = view.innerHTML;
    try {
      const [c, q] = await Promise.all([getJson('data/content.json'), getJson('data/quran.json')]);
      C = c; Q = q;
      try { const g = await fetch('data/gemini_audio.json', { cache: 'no-cache' }).then((r) => r.json()); GV = { files: new Set(g.files), total: g.total || 0 }; } catch (e) { /* مفيش صوت جيميني لسه ← سلمى */ }
    } catch (e) {
      view.innerHTML = late;
      $('.late', view).classList.add('now');
      return;
    }
    paintStars();
    render();
    // على جهاز التطوير لا عامل خدمة — وإلا يخدم نسخة قديمة من الكاش أثناء التعديل
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
  }
  boot();
})();
