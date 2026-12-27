/* منطق «سدرة للأطفال» الخالص — بلا DOM ولا شبكة، ويختبره tests/logic_check.js.
 * القاعدة: كل قرار (اختيار السؤال · النجوم · رحلة اليوم · وقت الشاشة · بوابة الأهل · تقييم الكتابة) دالة هنا. */
(function (root) {
  'use strict';

  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const toArabicDigits = (n) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d]);

  /* مولّد عشوائي ببذرة — نفس البذرة = نفس النتيجة (للاختبار ولثبات رحلة اليوم) */
  function rng(seed) {
    let s = (seed >>> 0) || 1;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function hashStr(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  const range = (n) => [...Array(n).keys()];

  /* خيارات السؤال: الصحيح + مشتّتات مختلفة، مخلوطة */
  function pickOptions(correct, poolSize, n, rnd) {
    n = Math.min(n, poolSize);
    const others = shuffle(range(poolSize).filter((i) => i !== correct), rnd).slice(0, n - 1);
    return shuffle([correct, ...others], rnd);
  }
  /* خيارات «الحروف المتشابهة»: المشتّتات من عائلة الشكل نفسها أولاً (ب ت ث ن ي) */
  function familyOptions(correct, families, poolSize, n, rnd) {
    const fam = families.find((f) => f.includes(correct)) || [correct];
    const picked = [correct, ...shuffle(fam.filter((x) => x !== correct), rnd).slice(0, n - 1)];
    const rest = shuffle(range(poolSize).filter((i) => !picked.includes(i)), rnd);
    while (picked.length < Math.min(n, poolSize)) picked.push(rest.shift());
    return shuffle(picked, rnd);
  }

  /* صناديق لايتنر: الخطأ يرجع للصندوق ٠، والصواب يتقدّم — والأضعف يُسأل عنه أكثر */
  const MAX_BOX = 4;
  function updateBox(boxes, key, correct) {
    const b = Object.assign({}, boxes);
    b[key] = correct ? Math.min(MAX_BOX, (b[key] || 0) + 1) : 0;
    return b;
  }
  function nextTarget(poolSize, boxes, rnd, avoid) {
    const w = [];
    let total = 0;
    for (let i = 0; i < poolSize; i++) {
      const wi = i === avoid && poolSize > 1 ? 0 : Math.pow(2, MAX_BOX - (boxes[i] || 0));
      w.push(wi); total += wi;
    }
    let r = rnd() * total;
    for (let i = 0; i < poolSize; i++) { r -= w[i]; if (r < 0) return i; }
    return poolSize - 1;
  }
  const mastered = (boxes, keys) => keys.filter((k) => (boxes[k] || 0) >= 3).length;

  /* المراجعة المتباعدة بالأيام: الحرف في الصندوق b يرجع للمراجعة بعد REVIEW_DAYS[b] يوم من آخر مرة اتسأل.
     لو فات ميعاده بيتعامل في الاختيار كأنه نزل صندوق (b-1)، فبيظهر أكتر — من غير ما نمسح اللي اتحفظ */
  const REVIEW_DAYS = [0, 1, 2, 4, 8];
  const dayNum = (day) => Math.round(Date.parse(day + 'T12:00:00Z') / 864e5);
  function markSeen(seen, key, day) { const s = Object.assign({}, seen); s[key] = dayNum(day); return s; }
  function effectiveBoxes(boxes, seen, day) {
    const today = dayNum(day), out = {};
    for (const k in boxes) {
      const b = boxes[k] || 0, last = seen && seen[k];
      out[k] = b >= 1 && last != null && today - last >= REVIEW_DAYS[Math.min(b, MAX_BOX)] ? b - 1 : b;
    }
    return out;
  }
  /* «مراجعة اليوم»: اللي اتعلّمه الطفل وفات ميعاده، من المخازن التلاتة بالدور (عربي، إنجليزي، أرقام)،
     والأقدم تأخيراً الأول */
  function dueItems(p, day, max) {
    const today = dayNum(day);
    const lists = ['ar', 'en', 'num'].map((s) => {
      const boxes = p['boxes_' + s] || {}, seen = p['seen_' + s] || {};
      return Object.keys(boxes).filter((k) => boxes[k] >= 1 && seen[k] != null)
        .map((k) => ({ store: 'boxes_' + s, key: +k, late: today - seen[k] - REVIEW_DAYS[Math.min(boxes[k], MAX_BOX)] }))
        .filter((x) => x.late >= 0).sort((a, b) => b.late - a.late || a.key - b.key);
    });
    const out = [];
    while (out.length < max && lists.some((l) => l.length)) for (const l of lists) if (l.length && out.length < max) out.push(l.shift());
    return out;
  }

  /* النسخة الاحتياطية: ملف محفوظ عند الأهل. الملف ممكن يكون اتغيّر أو مش بتاعنا أصلاً،
     فأي نص بيتنضّف من رموز HTML، والأشكال والأطفال بيتراجعوا قبل ما يلمس التقدّم الحالي */
  const BACKUP_KIND = 'sedra-backup', BACKUP_MAX = 2e6;
  const makeBackup = (state, day) => JSON.stringify({ kind: BACKUP_KIND, v: 1, day, state });
  function cleanData(x, depth) {
    if (x === null || typeof x === 'boolean') return x;
    if (typeof x === 'number') return Number.isFinite(x) ? x : 0;
    if (typeof x === 'string') return x.replace(/[<>&"'`]/g, '').slice(0, 200);
    if (depth > 8 || typeof x !== 'object') return undefined;
    if (Array.isArray(x)) return x.slice(0, 2000).map((v) => cleanData(v, depth + 1)).filter((v) => v !== undefined);
    const out = {};
    for (const k of Object.keys(x)) {
      const key = cleanData(k, 0), v = cleanData(x[k], depth + 1);
      if (key && v !== undefined && !['__proto__', 'constructor', 'prototype'].includes(key)) out[key] = v;
    }
    return out;
  }
  const isMap = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  // المخازن دي لازم تكون كائنات — نوع غلط فيها يوقّف الشاشة، فبتتشال وترجع فاضية
  const MAPS = ['boxes_ar', 'boxes_en', 'boxes_num', 'seen_ar', 'seen_en', 'seen_num', 'memorized', 'stories', 'traced', 'games', 'jr', 'house', 'er', 'rd', 'e2', 'safe', 'labs', 'mr', 'mq', 'm2', 'm2q', 'sc', 'sq', 'tk', 'tq'];
  function readBackup(text, avatars) {
    let d;
    if (typeof text !== 'string' || text.length > BACKUP_MAX) return null;
    try { d = JSON.parse(text); } catch (e) { return null; }
    if (!isMap(d) || d.kind !== BACKUP_KIND || d.v !== 1 || !isMap(d.state)) return null;
    const s = cleanData(d.state, 0), ids = new Set();
    if (!Array.isArray(s.profiles)) return null;
    s.profiles = s.profiles.filter((k) => isMap(k) && /^p\w{1,20}$/.test(k.id) && !ids.has(k.id) && ids.add(k.id)).slice(0, 4)
      .map((k) => ({ id: k.id, name: String(k.name || '').slice(0, 20), avatar: avatars.includes(k.avatar) ? k.avatar : avatars[0] }));
    if (!s.profiles.length) return null;
    if (!s.profiles.some((k) => k.id === s.active)) s.active = s.profiles[0].id;
    const prog = isMap(s.prog) ? s.prog : {};
    s.prog = {};
    for (const { id } of s.profiles) {
      if (!isMap(prog[id])) continue;
      const p = s.prog[id] = prog[id];
      p.stars = Math.max(0, Math.floor(+p.stars || 0));
      MAPS.forEach((m) => { if (m in p && !isMap(p[m])) delete p[m]; });
    }
    ['settings', 'usage'].forEach((m) => { if (!isMap(s[m])) delete s[m]; });
    if (!isMap(s.bonus)) s.bonus = null;
    return { day: /^\d{4}-\d\d-\d\d$/.test(d.day) ? d.day : '', state: s };
  }

  /* الإملاء: حروف الكلمة ومعاها حروف زيادة مش منها — عشان الكتابة تيجي من السمع مش من اللي باقي */
  function dictTiles(letters, pool, extra, rnd) {
    const more = shuffle(pool.filter((x) => !letters.includes(x)), rnd).slice(0, extra);
    return shuffle(letters.concat(more), rnd);
  }
  const dictWrong = (letters, put) => letters.map((x, i) => (x === put[i] ? -1 : i)).filter((i) => i >= 0);

  /* قف وانطلق: مدة كل إشارة بالمللي — انطلق أطول من قف، ومع التكرار المدد أقصر وأقل توقّعاً */
  function signalMs(go, level, rnd) {
    const base = go ? 2600 : 2000, k = 1 - Math.min(level, 4) * 0.08;
    return Math.round((base + rnd() * 1400) * k);
  }

  /* غيّر القاعدة: كل بطاقة لونها لسلة وشكلها للسلة التانية — فالقاعدة وحدها هي اللي بتحدّد.
     أربع باللون، أربع بالشكل، وبعد أول مرة أربع مخلوطة */
  function switchRound(level, rnd) {
    const rules = [0, 0, 0, 0, 1, 1, 1, 1].map((r) => (r ? 'shape' : 'color'));
    if (level >= 1) rules.push(...(rnd() < 0.5 ? ['color', 'shape', 'shape', 'color'] : ['color', 'shape', 'color', 'shape']));
    let run = 0, last = -1;
    return rules.map((rule) => {
      let color = rnd() < 0.5 ? 0 : 1;
      if (color === last && run >= 2) color = 1 - color;
      run = color === last ? run + 1 : 1; last = color;
      return { rule, color, shape: 1 - color, answer: rule === 'color' ? color : 1 - color };
    });
  }

  /* التلميح المتدرّج بعد الغلط (إرشادات سمسم للأطفال): غلطة ١ ← الخيار الغلط يبهت ويتقفل ·
     غلطة ٢ ← الإجابة الصح تنوّر (نوريه بدل ما نكرر «حاول تاني») */
  /* أول لقاء: الاسترجاع بيفيد الطفل بس بعد تعلّم أولي كافي (Káldi وآخرون ٢٠٢٥) ← حرف ما اتشافش
     ولا اتعلّم = نوريه الإجابة الأول بدل ما نختبره */
  const isNovel = (boxes, seen, key) => !((boxes && boxes[key]) > 0) && (!seen || seen[key] == null);
  const hintLevel = (wrongs) => (wrongs >= 2 ? 'show' : wrongs === 1 ? 'eliminate' : 'none');

  /* نجوم الجولة: المحاولة تُكافأ دائماً (نجمة على الأقل) — نكافئ الجهد لا النتيجة وحدها */
  function roundStars(correct, total) {
    if (total <= 0) return 0;
    const r = correct / total;
    return r >= 0.9 ? 3 : r >= 0.6 ? 2 : 1;
  }
  const STAR_PER_STICKER = 10;
  const stickersUnlocked = (stars, total) => Math.max(0, Math.min(total, Math.floor(stars / STAR_PER_STICKER)));

  /* بوابة الأهل: ضرب رقمين (٣–٩) بإدخال لا باختيار — الطفل لا يحلّه ولا يخمّنه */
  function gateQuestion(rnd) {
    const a = 3 + Math.floor(rnd() * 7), b = 3 + Math.floor(rnd() * 7);
    return { a, b, answer: a * b };
  }
  const gateCheck = (q, input) => {
    const v = String(input == null ? '' : input).replace(/[٠-٩]/g, (d) => AR_DIGITS.indexOf(d)).trim();
    return /^\d+$/.test(v) && +v === q.answer;
  };

  /* وقت الشاشة */
  const dateKey = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function addUsage(usage, day, seconds) {
    const u = {}; u[day] = ((usage && usage[day]) || 0) + Math.max(0, seconds);
    return u; // اليوم الحالي فقط — لا تتضخّم الحالة
  }
  // الوقت قرار الأهل: الـ٣٠ دقيقة القديمة كانت افتراضية محدش اختارها، فبتتلغي مرة واحدة
  function ownLimit(settings) {
    const s = settings || {};
    if (!s.limitOwn) { if (+s.limitMin === 30) s.limitMin = 0; s.limitOwn = true; }
    s.limitMin = cleanLimit(s.limitMin);
    return s;
  }
  const cleanLimit = (v) => Math.max(0, Math.min(180, Math.round(+v || 0)));
  function remainingSeconds(usage, day, limitMin, bonusMin) {
    if (!limitMin) return Infinity; // ٠ = بلا حدّ
    return Math.max(0, (limitMin + (bonusMin || 0)) * 60 - ((usage && usage[day]) || 0));
  }

  /* الكتابة بالإصبع: شبكة N×N — تمديد الخلايا بنصف قطر r */
  function dilate(arr, N, r) {
    const out = new Uint8Array(arr.length);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      if (!arr[y * N + x]) continue;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < N && xx >= 0 && xx < N) out[yy * N + xx] = 1;
      }
    }
    return out;
  }
  /* التغطية = كم من الحرف مرّ عليه الإصبع · الدقة = كم من الرسم قريب من الحرف */
  function traceScore(mask, ink, nearMask) {
    let inLetter = 0, covered = 0, inkTotal = 0, inkNear = 0;
    for (let i = 0; i < mask.length; i++) {
      if (mask[i]) { inLetter++; if (ink[i]) covered++; }
      if (ink[i]) { inkTotal++; if ((nearMask || mask)[i]) inkNear++; }
    }
    const coverage = inLetter ? covered / inLetter : 0;
    const precision = inkTotal ? inkNear / inkTotal : 0;
    const stars = inkTotal < 20 ? 0 : coverage >= 0.7 && precision >= 0.75 ? 3 : coverage >= 0.5 && precision >= 0.6 ? 2 : coverage >= 0.3 && precision >= 0.4 ? 1 : 0;
    return { coverage, precision, stars };
  }

  /* القرآن: البسملة قبل كل سورة إلا الفاتحة (آيتها الأولى) — ثم كل آية × التكرار */
  function surahQueue(s, count, repeat, from) {
    const q = [];
    const start = from || 1;
    if (s !== 1 && s !== 9 && start === 1) q.push({ s: 1, a: 1, basmala: true, rep: 1 });
    for (let a = start; a <= count; a++) for (let r = 1; r <= Math.max(1, repeat); r++) q.push({ s, a, rep: r });
    return q;
  }
  const ayahUrl = (folder, s, a) => 'https://everyayah.com/data/' + folder + '/' + String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3';

  /* ───── ألعاب المهارات ───── */
  /* النمط: AB · AAB · ABB · ABC — يُعرض ٥ والسادس هو السؤال */
  // ثلاثة خيارات بحدّ أقصى في كل الألعاب: طفل الثالثة يتشتّت مع الأربعة (قرار المالك ٢٠٢٦-١٠-٠٥).
  // مصدر واحد — app.js بياخده من هنا، وشكل الشبكة بيتحسب من عدد الخيارات نفسه.
  const MAX_OPTIONS = 3;

  function makePattern(rnd, pool) {
    const units = [[0, 1], [0, 0, 1], [0, 1, 1], [0, 1, 2]];
    const unit = units[Math.floor(rnd() * units.length)];
    const items = shuffle(pool, rnd).slice(0, 3);
    const seq = [];
    while (seq.length < 6) for (const u of unit) seq.push(items[u]);
    const answer = seq[5];
    const used = [...new Set(unit.map((u) => items[u]))];
    const extra = shuffle(pool.filter((x) => !used.includes(x)), rnd).slice(0, Math.max(0, 3 - used.length));
    return { shown: seq.slice(0, 5), answer, options: shuffle([...used, ...extra], rnd) };
  }
  /* الرقم الناقص: ٤ أرقام متتالية وواحد مخفي، والخيارات قريبة منه (تُدرّب التسلسل لا التخمين) */
  // min = أصغر قيمة مسموحة في الخيارات: ٠ للأرقام، ١ للقوائم (أيام/روتين) اللي مالهاش عنصر صفر
  function makeSequence(rnd, max, min) {
    max = max || 20;
    min = min == null ? 0 : min;
    const start = 1 + Math.floor(rnd() * (max - 3));
    const items = [start, start + 1, start + 2, start + 3];
    const hole = Math.floor(rnd() * 4);
    const answer = items[hole];
    // ٣ خيارات قريبة دايماً: الأقرب الأول (±١ ثم ±٢ …) جوّه الحدود — عند الطرف بنكمّل من الناحية التانية
    const cand = [1, -1, 2, -2, 3, -3, 4, -4, 5, -5].map((d) => answer + d).filter((x) => x >= min && x <= max);
    const near = shuffle(cand.slice(0, 4), rnd).slice(0, MAX_OPTIONS - 1);
    return { items: items.map((x, i) => (i === hole ? null : x)), answer, options: shuffle([answer, ...near], rnd) };
  }
  /* ───── دفعة v4 ───── */
  /* الساعة: زاويتا العقربين بالدرجات من ١٢ باتجاه عقارب الساعة */
  const clockAngles = (h, m) => ({ hour: (h % 12) * 30 + m / 2, minute: m * 6 });
  /* سؤال الساعة: ساعة كاملة (أو ونص لو half) + خياران مضلِّلان من الأخطاء الشائعة:
     نفس الساعة بالدقايق التانية، والساعة اللي بعدها/قبلها (العقرب الصغير بين رقمين في «ونص») */
  function clockQuestion(rnd, half) {
    const h = 1 + Math.floor(rnd() * 12), m = half && rnd() < 0.5 ? 30 : 0;
    const wrap = (x) => ((x + 11) % 12) + 1, same = (a, b) => a.h === b.h && a.m === b.m;
    const cands = [{ h: wrap(h + 1), m }, { h: wrap(h - 1), m }];
    if (half) cands.unshift({ h, m: m ? 0 : 30 });
    const opts = [{ h, m }];
    for (const c of shuffle(cands, rnd)) if (opts.length < 3 && !opts.some((o) => same(o, c))) opts.push(c);
    return { h, m, options: shuffle(opts, rnd) };
  }
  /* أين يعيش؟: حيوان + بيئته + بيئتين تانيين مختلفين */
  function habitatQuestion(rnd, pairs, nHabitats, lastKey) {
    let k; do { k = Math.floor(rnd() * pairs.length); } while (pairs.length > 1 && k === lastKey);
    const [animal, home] = pairs[k];
    const others = shuffle([...Array(nHabitats).keys()].filter((x) => x !== home), rnd).slice(0, 2);
    return { key: k, animal, home, options: shuffle([home, ...others], rnd) };
  }
  /* كرّر الترتيب: أول مرة بطاقتين، وبعدها بطاقة زيادة كل مرة — من غير نفس البطاقة ٣ مرات ورا بعض */
  function echoExtend(seq, n, rnd) {
    const out = seq.slice();
    do {
      let k; do { k = Math.floor(rnd() * n); } while (out.length >= 2 && out[out.length - 1] === k && out[out.length - 2] === k);
      out.push(k);
    } while (out.length < 2);
    return out;
  }
  const echoStars = (best) => (best >= 5 ? 3 : best >= 3 ? 2 : 1);   // نجمة على الأقل دايماً

  /* النرد: مواضع النقاط في شبكة ٣×٣ — لإدراك الكمية بلا عدّ */
  const DICE = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  const diceLayout = (n) => DICE[n] || [];
  /* الذاكرة: أزواج (حرف ↔ صورته) مخلوطة */
  function memoryDeck(pairs, poolSize, rnd) {
    const chosen = shuffle(range(poolSize), rnd).slice(0, pairs);
    return shuffle(chosen.flatMap((i) => [{ i, face: 'a' }, { i, face: 'b' }]), rnd);
  }
  const memoryStars = (moves, pairs) => (moves <= pairs + 2 ? 3 : moves <= pairs * 2 ? 2 : 1);

  /* ───── مهارات مضافة: الوعي الصوتي · الأضداد · التصنيف · الحجم · الظل · الحساب · المكان · شكل الحرف ─────
   * كلها تُرجع {options:[...], answer} ولا تلمس DOM — الواجهة ترسم فقط. */

  /* خيارات رقمية قريبة من الجواب داخل مدى — تُدرّب الحساب لا التخمين */
  function nearOptions(answer, min, max, n, rnd) {
    const near = shuffle([-3, -2, -1, 1, 2, 3].map((d) => answer + d).filter((x) => x >= min && x <= max), rnd);
    const out = [answer];
    while (out.length < n && near.length) { const x = near.shift(); if (!out.includes(x)) out.push(x); }
    for (let x = min; out.length < n && x <= max; x++) if (!out.includes(x)) out.push(x);
    return shuffle(out, rnd);
  }

  /* سؤال الزوج: يُعرض طرف s من الزوج p، والجواب طرفه الآخر، والمشتّتات أطراف من أزواج تانية.
     نفس المنطق للعبتين: القافية (الكلمة ← اللي تشبه آخرها) والأضداد (الكلمة ← عكسها) */
  function pairQuestion(rnd, pairCount, n) {
    n = n || 3;
    const p = Math.floor(rnd() * pairCount), s = Math.floor(rnd() * 2);
    const others = shuffle(range(pairCount).filter((i) => i !== p), rnd).slice(0, n - 1);
    const opts = [{ p, s: 1 - s, correct: true }, ...others.map((i) => ({ p: i, s: Math.floor(rnd() * 2), correct: false }))];
    return { p, s, options: shuffle(opts, rnd) };
  }
  const makeRhyme = pairQuestion, makeOpposite = pairQuestion;

  /* التصنيف: تُنادى مجموعة ويُختار فرد منها بين أفراد مجموعات أخرى */
  function makeSort(rnd, sizes, n) {
    n = n || 4;
    const c = Math.floor(rnd() * sizes.length);
    const others = shuffle(range(sizes.length).filter((i) => i !== c), rnd).slice(0, n - 1);
    const pick = (i) => ({ c: i, k: Math.floor(rnd() * sizes[i]), correct: i === c });
    return { c, options: shuffle([pick(c), ...others.map(pick)], rnd) };
  }

  /* الحجم: أربعة أحجام مختلفة لنفس الصورة — الأكبر أو الأصغر */
  const SIZES = [0.55, 0.85, 1.2, 1.7];
  function makeSize(rnd, n) {
    n = n || 4;
    const big = rnd() < 0.5;
    const scales = shuffle(SIZES.slice(0, n), rnd);
    const want = big ? Math.max(...scales) : Math.min(...scales);
    return { big, options: scales.map((z) => ({ z, correct: z === want })) };
  }

  /* واحد من n: n عناصر مختلفة من المخزن وواحد منها هو المطلوب.
     للظل (صورة معتمة ← صاحبها) والمفاهيم المكانية (جهة ← مشهدها) */
  function pickOne(rnd, poolSize, n) {
    n = Math.min(n || 4, poolSize);
    const picked = shuffle(range(poolSize), rnd).slice(0, n);
    const t = picked[Math.floor(rnd() * picked.length)];
    return { t, options: picked.map((i) => ({ i, correct: i === t })) };
  }
  const makeShadow = pickOne, makeSpatial = pickOne;

  /* الجمع والطرح ضمن ١٠ — بالصور دائماً، فالطفل يعدّ ما يراه قبل أن يحفظ */
  function makeArith(rnd, sub, max) {
    max = max || 10;
    let a, b;
    if (sub) { a = 2 + Math.floor(rnd() * (max - 1)); b = 1 + Math.floor(rnd() * (a - 1)); }
    else { a = 1 + Math.floor(rnd() * (max - 1)); b = 1 + Math.floor(rnd() * (max - a)); }
    const answer = sub ? a - b : a + b;
    return { a, b, sub: !!sub, answer, options: nearOptions(answer, 0, max, MAX_OPTIONS, rnd) };
  }

  /* شكل الحرف: يُعرض الحرف في أول الكلمة أو وسطها أو آخرها ويُسمّى — مهارة عربية خالصة */
  const FORMS = ['start', 'middle', 'end'];
  const pickForm = (rnd) => FORMS[Math.floor(rnd() * FORMS.length)];

  /* روابط العدد ١٠: يظهر a (١–٩) على الإطار العشري، والسؤال كم نحتاج لنكمّل عشرة */
  function bondQuestion(rnd) {
    const a = 1 + Math.floor(rnd() * 9), need = 10 - a;
    return { a, need, options: nearOptions(need, 0, 10, MAX_OPTIONS, rnd) };
  }

  /* ───── رحلة اليوم — التعلّم التكيّفي ─────
   * لكل طفل كل يوم: أضعف حرف عربي · أضعف حرف إنجليزي · أضعف رقم · أول سورة لم تُحفظ · أول قصة لم تُسمع
   * · لعبة من أقل مجال مهارات لُعب. ثابتة طوال اليوم (بذرة من التاريخ + الطفل). */
  function dailyPlan(p, ctx, day) {
    const r = rng(hashStr(day + '|' + (p.id || '')));
    const pickAny = (arr) => arr[Math.floor(r() * arr.length)];
    const weak = (boxes, order) => order.find((i) => (boxes[i] || 0) < 3) ?? pickAny(order);
    const games = p.games || {};
    const plays = (id) => (games[id] && games[id].plays) || 0;
    const areas = Object.keys(ctx.gameAreas).sort((a, b) =>
      ctx.gameAreas[a].reduce((t, id) => t + plays(id), 0) - ctx.gameAreas[b].reduce((t, id) => t + plays(id), 0));
    const pool = ctx.gameAreas[areas[0]];
    const least = Math.min(...pool.map(plays));
    const game = pickAny(pool.filter((id) => plays(id) === least));
    return [
      { type: 'ar', target: weak(effectiveBoxes(p.boxes_ar || {}, p.seen_ar, day), ctx.arOrder) },
      { type: 'en', target: weak(effectiveBoxes(p.boxes_en || {}, p.seen_en, day), ctx.enOrder) },
      { type: 'num', target: weak(effectiveBoxes(p.boxes_num || {}, p.seen_num, day), range(20).map((i) => i + 1)) },
      { type: 'surah', target: ctx.surahOrder.find((s) => !(p.memorized || {})[s]) ?? pickAny(ctx.surahOrder) },
      { type: 'story', target: ctx.storyIds.find((id) => !(p.stories || {})[id]) ?? pickAny(ctx.storyIds) },
      { type: 'game', target: game },
    ];
  }

  /* مهمة البيت لليوم: كل المهام بتيجي مرة في كل دورة (n يوم) بترتيب عشوائي ثابت لكل طفل،
     وأول يوم في الدورة ما يساويش آخر يوم في اللي قبلها ← مفيش مهمة تتكرر يومين ورا بعض */
  function homeTask(day, n, kidId) {
    if (!n) return -1;
    const idx = Math.round(Date.parse(day + 'T12:00:00Z') / 864e5), c = Math.floor(idx / n);
    const perm = (k) => shuffle(range(n), rng(hashStr('home|' + (kidId || '') + '|' + k)));
    const cur = perm(c);
    if (n > 1 && cur[0] === perm(c - 1)[n - 1]) [cur[0], cur[1]] = [cur[1], cur[0]];
    return cur[idx - c * n];
  }
  function prevDay(day) { const y = new Date(day + 'T12:00:00'); y.setDate(y.getDate() - 1); return dateKey(y); }

  /* سلسلة الأيام 🔥: يوم فيه أي إنجاز يزوّدها مرة واحدة، ويوم فايت يرجّعها ١ */
  function bumpStreak(s, day) {
    s = s || { n: 0, last: '' };
    if (s.last === day) return s;
    return { n: s.last === prevDay(day) ? s.n + 1 : 1, last: day };
  }

  /* السلسلة المعروضة: لو آخر إنجاز قبل امبارح تبقى صفر (العرض بس، المخزون زي ما هو) */
  function streakNow(s, day) {
    if (!s || !s.last) return 0;
    return s.last === day || s.last === prevDay(day) ? s.n : 0;
  }

  /* دقة أول محاولة عبر كل الألعاب — لتقرير الأهل (null لو مفيش بيانات) */
  function firstTryAccuracy(games) {
    let right = 0, total = 0;
    for (const r of Object.values(games || {})) if (r && r.total) { right += r.right || 0; total += r.total; }
    return total ? Math.round((100 * right) / total) : null;
  }

  /* ملخّص تقدّم الطفل — لركن الأهل */
  function progressSummary(p, counts) {
    const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
    const ar = mastered(p.boxes_ar || {}, range(counts.ar));
    const en = mastered(p.boxes_en || {}, range(counts.en));
    const num = mastered(p.boxes_num || {}, range(counts.num).map((i) => i + 1));
    const surahs = Object.keys(p.memorized || {}).filter((k) => p.memorized[k]).length;
    const stories = Object.keys(p.stories || {}).length;
    const areaPlays = {};
    for (const [area, ids] of Object.entries(counts.gameAreas || {}))
      areaPlays[area] = ids.reduce((t, id) => t + (((p.games || {})[id] || {}).plays || 0), 0);
    return {
      ar, en, num, surahs, stories, stars: p.stars || 0, areaPlays,
      pct: { ar: pct(ar, counts.ar), en: pct(en, counts.en), num: pct(num, counts.num), surahs: pct(surahs, counts.surahs), stories: pct(stories, counts.stories) },
    };
  }

  /* ركن الأهل: «نعمل إيه الأسبوع ده؟» — من تقدّم الطفل على الجهاز بس.
     strong: ألعاب أخد فيها ٣ نجوم (الأكتر لعباً) · weakGames: لعبها وأحسن نتيجة نجمة
     weakLetters: حروف غلط فيها آخر مرة (صندوقها رجع صفر) · focus: المجال اللي محتاج اهتمام
     (مجال ماجرّبهوش خالص الأول، وبعدين الأقل في متوسط النجوم) · tryNext: لعبة منه لسه مالعبهاش */
  function parentInsights(p, gameAreas) {
    const games = (p && p.games) || {};
    const played = Object.entries(games).filter(([, r]) => r && r.plays > 0);
    const byPlays = (a, b) => b[1].plays - a[1].plays || (a[0] < b[0] ? -1 : 1);
    const strong = played.filter(([, r]) => r.best >= 3).sort(byPlays).slice(0, 3).map(([id]) => id);
    const weakGames = played.filter(([, r]) => r.best <= 1).sort(byPlays).slice(0, 3).map(([id]) => id);
    const weakLetters = Object.entries((p && p.boxes_ar) || {}).filter(([, b]) => b === 0)
      .map(([k]) => +k).sort((a, b) => a - b).slice(0, 5);
    let focus = null, best = Infinity;
    for (const [area, ids] of Object.entries(gameAreas || {})) {
      const recs = ids.map((id) => games[id]).filter((r) => r && r.plays > 0);
      const score = recs.length ? recs.reduce((t, r) => t + r.best, 0) / recs.length : -1;   // ماجرّبهوش = الأولوية
      if (score < best) { best = score; focus = area; }
    }
    const tryNext = focus ? ((gameAreas[focus] || []).find((id) => !(games[id] && games[id].plays > 0)) || null) : null;
    return { strong, weakGames, weakLetters, focus, tryNext, empty: !played.length && !weakLetters.length };
  }

  /* شجرة سدرة: بتكبر بالنجوم على ٥ مراحل — آخر مرحلة عند ٢٠٠ نجمة = كل الملصقات (٢٠ × ١٠).
     fruits: ثمرة لكل ٨ نجوم لحد ٢٥ · pct: المسافة للمرحلة الجاية (١٠٠ في آخر مرحلة). */
  const TREE_STAGES = [[0, 'بذرة'], [20, 'نبتة صغيرة'], [60, 'شجيرة'], [120, 'شجرة مورقة'], [200, 'شجرة سدرة المثمرة']];
  function treeStage(stars) {
    const s = Math.max(0, Math.floor(+stars || 0));
    let i = 0;
    while (i + 1 < TREE_STAGES.length && s >= TREE_STAGES[i + 1][0]) i++;
    const from = TREE_STAGES[i][0], to = i + 1 < TREE_STAGES.length ? TREE_STAGES[i + 1][0] : null;
    return { i, name: TREE_STAGES[i][1], from, to, left: to == null ? 0 : to - s,
      pct: to == null ? 100 : Math.round(((s - from) / (to - from)) * 100), fruits: Math.min(25, Math.floor(s / 8)) };
  }

  // القراءة مع سدرة: الكلمة اللي بتتقال تنوّر دهبي. مفيش توقيت كلمات في ملفات الصوت،
  // فبنقسّم مدة المقطع على الكلمات بوزن عدد حروفها (من غير التشكيل) + وقفة بعد الفاصلة والنقطة.
  const HARAKAT = /[ً-ْٰـ]/g;   // التشكيل والتطويل مايتحسبوش حروف
  function wordTimes(text) {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const w = words.map((x) => {
      const letters = x.replace(HARAKAT, '').replace(/[^\p{L}\p{N}]/gu, '').length;
      const tail = /[.!؟?]$/.test(x) ? 5 : /[،,:؛]$/.test(x) ? 3 : 0;
      return letters + 1 + tail;
    });
    const total = w.reduce((a, b) => a + b, 0) || 1;
    let acc = 0;
    return w.map((x) => { const start = acc / total; acc += x; return start; });
  }
  // رقم الكلمة عند نسبة f من المقطع (٠..١) — قبل البداية -١
  function wordAt(starts, f) {
    if (!starts.length || !(f >= 0)) return -1;
    let i = 0;
    while (i + 1 < starts.length && f >= starts[i + 1]) i++;
    return i;
  }
  // القراءة الحوارية (Whitehurst — PEER/CROWD): بعد القصة الأهل يسألوا ٣ أسئلة مختلفة النوع
  // (تذكّر · رأي مفتوح · ربط بحياة الطفل)، والاختيار ثابت لكل قصة عشان الطفل يتعوّد على نفس الأسئلة.
  const TALK = {
    recall: ['احكيلي بكلامك: حصل إيه في «{t}»؟', 'مين كان في القصة؟ وعمل إيه؟', 'إيه أول حاجة حصلت؟ وبعدين؟'],
    open: ['إيه أكتر حتة عجبتك؟ وليه؟', 'لو كنت أنت في القصة، كنت هتعمل إيه؟', 'تفتكر البطل كان حاسس بإيه؟'],
    life: ['حصل معاك حاجة زي كده قبل كده؟', 'إمتى ممكن نعمل زي اللي في القصة؟', 'نعمل إيه بكرة عشان نطبّق: {l}؟'],
  };
  function talkPrompts(story) {
    const s = story || {}, h = hashStr(String(s.id || ''));
    const fill = (q) => q.replace('{t}', s.title || 'القصة').replace('{l}', String(s.lesson || 'العبرة').replace(/[.]$/, ''));
    return ['recall', 'open', 'life'].map((kind, k) => ({ kind, q: fill(TALK[kind][(h + k) % TALK[kind].length]) }));
  }
  // حركة جسم لكل حرف (التعلّم بالجسم: حركة الجسم كله مربوطة بصوت الحرف بتثبّته — دراسة PLAYMORE)
  // سدرة بتعمل الحركة والطفل بيقلّدها. الحركة من صورة كلمة الحرف: أرنب ← نطّ، بطة ← رفرفة…
  const MOVES = {
    hop: ['🐇', '🐸', '⚽', '🪀', '🐱', '🐶'],
    fly: ['🦆', '🐝', '🪶', '✈', '🪁'],
    swim: ['🐟', '🐍'],
    stomp: ['🐫', '🐴', '🐑', '🐻', '🐘', '🦁', '🦓'],
    reach: ['☀', '🌙', '☁', '🌳', '🚀', '🦒'],
    eat: ['🍎', '🍇', '🍌', '🍋', '🌽', '🍊', '🥚', '🍦', '🧃'],
    give: ['📖', '✉', '🎁', '🌹', '🎩', '☂', '✏', '⌚', '📦', '🚐', '👸', '🪺'],
  };
  const MOVE_SAY = { hop: 'نُطّ زيّي', fly: 'رفرف بإيديك زيّي', swim: 'اتمايل زيّي', stomp: 'اخبط برجليك زيّي',
    reach: 'اتمطّع لفوق زيّي', eat: 'امسح على بطنك: ممم!', give: 'مدّ إيديك الاتنين زيّي', wave: 'سلّم بإيدك زيّي' };
  function letterMove(emoji) {
    const e = String(emoji || '').replace(/\uFE0F/g, '');
    const move = Object.keys(MOVES).find((k) => MOVES[k].includes(e)) || 'wave';
    return { move, say: '🤸 ' + MOVE_SAY[move] + ' ' + String(emoji || '') };
  }
  // قصير ولّا ممدود؟ v = الحركة (٠ فتحة · ١ كسرة · ٢ ضمة)، long = المسموع ممدود
  function maddOptions(v, long, rnd = Math.random) {
    const other = (v + 1 + Math.floor(rnd() * 2)) % 3;
    const opts = [{ v, long: true }, { v, long: false }, { v: other, long: !!long }];
    return shuffle(opts.slice(0, MAX_OPTIONS), rnd).map((o) => ({ ...o, correct: o.v === v && o.long === !!long }));
  }
  // مسار ملف الصوت: الأصل بعد إزالة المكرر · صوت جيميني لو المختار واتعمل، وإلا سلمى (مفيش صوت ناقص أبداً)
  function audioPath(p, alias, voice, gset) {
    if (/^https?:/.test(p)) return p;
    const c = (alias && alias[p]) || p;
    return (voice === 'gemini' && gset && gset.has(c) ? 'audio_g/' : 'audio/') + c + '.mp3';
  }
  /* ───────────── قناة سدرة: بثّ متواصل من محتوى التطبيق ─────────────
   * أربع فترات في اليوم، ولكل فترة قالب برامج ثابت؛ والمحتوى جوّه القالب بيتغيّر كل يوم (حرف اليوم بيمشي بالترتيب).
   * نفس اليوم ونفس الفترة = نفس الجدول (الطفل يلاقي اللي شافه)، والجولة التانية بتجيب محتوى مختلف. */
  const TV_BLOCKS = [
    { id: 'morning', from: 5, to: 11, name: 'صباح الخير', emoji: '🌅', shows: ['dua:wake', 'letter', 'number', 'adab', 'story', 'en', 'surah'] },
    { id: 'noon', from: 11, to: 16, name: 'وقت التعلّم', emoji: '☀️', shows: ['letter', 'number', 'colors', 'story', 'en', 'learn', 'dua'] },
    { id: 'evening', from: 16, to: 19, name: 'عصر الحكايات', emoji: '🌇', shows: ['story', 'adab', 'letter', 'world', 'story', 'number', 'dua'] },
    { id: 'night', from: 19, to: 5, name: 'قبل النوم', emoji: '🌙', shows: ['adab', 'story', 'surah', 'dua:sleep'] },
  ];
  const TV_NAMES = { letter: 'حرف اليوم', number: 'رقم اليوم', en: 'English', story: 'حكاية', dua: 'ذِكر', adab: 'أدب', learn: 'ديني', colors: 'ألوان', world: 'عالمي', surah: 'قرآني' };
  function tvBlock(hour) {
    const h = ((+hour || 0) % 24 + 24) % 24;
    return TV_BLOCKS.find((b) => (b.from < b.to ? h >= b.from && h < b.to : h >= b.from || h < b.to));
  }
  // رقم اليوم من تاريخه (YYYY-MM-DD) — بلا مناطق زمنية
  function dayNumber(dayKey) { const p = String(dayKey).split('-').map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
  // ctx = { letters, en, nums, colors, stories:[id], duas:[id], adab:[id], learn:[id], world:[id], surahs:[n] }
  function tvLineup(dayKey, hour, ctx, round) {
    const b = tvBlock(hour), day = dayNumber(dayKey), rd = +round || 0;
    const r = rng(hashStr(dayKey + '|' + b.id + '|' + rd));
    const bag = {}, slot = TV_BLOCKS.indexOf(b);
    // سحب بلا تكرار داخل الجدول الواحد
    const draw = (kind, list) => { if (!bag[kind] || !bag[kind].length) bag[kind] = shuffle(list, r); return bag[kind].pop(); };
    let nLetter = 0;
    const out = [];
    b.shows.forEach((sh) => {
      const [type, fixed] = sh.split(':');
      let target;
      if (type === 'letter') target = (day + rd * 7 + slot + nLetter++) % ctx.letters;
      else if (type === 'number') target = (day + rd * 3 + slot) % Math.min(ctx.nums, 11);
      else if (type === 'en') target = (day + rd * 5 + slot) % ctx.en;
      else if (type === 'colors') target = (day + rd + slot) % ctx.colors;
      else if (type === 'dua') target = fixed && ctx.duas.includes(fixed) && !rd ? fixed : draw('dua', ctx.duas);
      else if (type === 'story') target = draw('story', ctx.stories);
      else if (type === 'adab') target = draw('adab', ctx.adab);
      else if (type === 'learn') target = draw('learn', ctx.learn);
      else if (type === 'world') target = draw('world', ctx.world);
      else if (type === 'surah') target = draw('surah', ctx.surahs);
      if (target !== undefined) out.push({ type, target, name: TV_NAMES[type] });
    });
    return { block: b, items: out };
  }
  /* ── العب واكتشف (www/play.js): قرارات التجارب المفتوحة ── */
  // بالونات: حرف مطلوب + مشتّتات قليلة، ونص البالونات تقريباً صح عشان الطفل ما يستناش
  function popTarget(rnd, pool, last) {
    let target; do { target = Math.floor(rnd() * pool); } while (target === last);
    return { target, others: shuffle(range(pool).filter((i) => i !== target), rnd).slice(0, 4) };
  }
  // كل بالونتين فيهم واحدة صح على الأقل — مفيش حظ وحش
  const popNext = (rnd, q, k) => (k % 2 === 0 ? q.target : rnd() < 0.2 ? q.target : q.others[Math.floor(rnd() * q.others.length)]);
  // «أعطني العدد»: يبدأ ١–٣ ويكبر جولة بعد جولة
  function giveN(rnd, round, last) {
    const lo = [1, 3, 4][Math.min(round, 2)], hi = [3, 5, 7][Math.min(round, 2)];
    let n; do { n = lo + Math.floor(rnd() * (hi - lo + 1)); } while (n === last);
    return n;
  }
  const trayCount = (n) => Math.min(10, n + 3);   // دايماً فيه زيادة — وإلا الطفل يحط الكل من غير عدّ
  function balanceN(rnd, round, last) {
    const lo = [2, 3, 5][Math.min(round, 2)], hi = [3, 5, 8][Math.min(round, 2)];
    let n; do { n = lo + Math.floor(rnd() * (hi - lo + 1)); } while (n === last);
    return n;
  }
  // ميل الميزان بالدرجات: سالب = الشمال (n) أتقل
  const tilt = (n, m) => { const d = (m - n) * 5; return d === 0 ? 0 : Math.max(-16, Math.min(16, d)); };
  // الألوان بترتيب content.colors: ٠ أحمر ١ أزرق ٢ أخضر ٣ أصفر ٤ برتقالي ٥ بنفسجي ٦ وردي ٨ أبيض
  const MIX = { '0,1': 5, '0,3': 4, '1,3': 2, '0,8': 6 };
  function mixColors(a, b, colors) {
    const key = [a, b].sort((x, y) => x - y).join(','), k = MIX[key];
    if (k !== undefined) return { k, hex: colors[k].hex };
    const h = (c) => [1, 3, 5].map((i) => parseInt(colors[c].hex.slice(i, i + 2), 16)), x = h(a), y = h(b);
    return { k: null, hex: '#' + x.map((v, i) => Math.round((v + y[i]) / 2).toString(16).padStart(2, '0')).join('') };
  }
  // حاجات نتيجتها ثابتة في الحقيقة (التفاح والكورة بيطفوا، المعدن بيغوص)
  const FLOATS = ['🍎', '🍃', '⚽', '⛵', '🦆'], SINKS = ['🔑', '🥄', '🔩', '⚓'];
  const floatSet = (rnd) => shuffle([...shuffle(FLOATS, rnd).slice(0, 3).map((e) => ({ e, f: true })), ...shuffle(SINKS, rnd).slice(0, 2).map((e) => ({ e, f: false }))], rnd);
  const pc = (s, x, y, w, h, c) => ({ s, x, y, w, h, c });
  const SCENES = [
    { id: 'house', e: '🏠', name: 'بيتاً', parts: [pc('square', 24, 42, 52, 50, '#ffcf7a'), pc('triangle', 14, 10, 72, 33, '#e8564f'), pc('circle', 56, 50, 14, 14, '#3a8dde'), pc('rectangle', 31, 72, 20, 12, '#8b62d9')] },
    { id: 'boat', e: '⛵', name: 'قارباً', parts: [pc('rectangle', 12, 66, 76, 18, '#a8743f'), pc('triangle', 32, 16, 42, 46, '#3a8dde'), pc('circle', 6, 6, 20, 20, '#f2c230'), pc('star', 78, 10, 14, 14, '#e2609a')] },
    { id: 'rocket', e: '🚀', name: 'صاروخاً', parts: [pc('rectangle', 36, 32, 28, 46, '#6bb4f2'), pc('triangle', 34, 6, 32, 24, '#e8564f'), pc('circle', 42, 42, 16, 16, '#fff3b0'), pc('triangle', 14, 60, 20, 22, '#f59e2b'), pc('triangle', 66, 60, 20, 22, '#f59e2b'), pc('star', 6, 12, 18, 18, '#f2c230')] },
    { id: 'butterfly', e: '🦋', name: 'فراشة', parts: [pc('heart', 6, 30, 38, 42, '#e2609a'), pc('heart', 56, 30, 38, 42, '#8b62d9'), pc('rectangle', 45, 32, 10, 48, '#23313f'), pc('circle', 40, 12, 20, 20, '#f59e2b')] },
    { id: 'train', e: '🚂', name: 'قطاراً', parts: [pc('rectangle', 8, 46, 54, 24, '#2bb673'), pc('square', 62, 24, 30, 46, '#e8564f'), pc('circle', 10, 72, 20, 20, '#23313f'), pc('circle', 40, 72, 20, 20, '#23313f'), pc('circle', 70, 72, 20, 20, '#23313f'), pc('triangle', 14, 26, 18, 19, '#f2c230')] },
  ];
  function buildScene(rnd, last) { const p = SCENES.filter((x) => x.id !== last); return p[Math.floor(rnd() * p.length)]; }

  /* ── أبرمج الطريق والمتاهة: مربعات n×n، والخانة رقم = صف×n + عمود ── */
  const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
  function stepCell(n, at, dir) {               // null = خرج من الشبكة
    const r = Math.floor(at / n) + DIRS[dir][0], c = (at % n) + DIRS[dir][1];
    return r < 0 || c < 0 || r >= n || c >= n ? null : r * n + c;
  }
  // أقصر طريق (قايمة خانات من غير البداية) · ok(from,to) = مسموح يعدّي؟
  function shortest(n, from, to, ok) {
    const prev = new Map([[from, null]]), q = [from];
    while (q.length) {
      const a = q.shift();
      if (a === to) { const path = []; for (let x = a; x !== from; x = prev.get(x)) path.unshift(x); return path; }
      Object.keys(DIRS).forEach((d) => { const b = stepCell(n, a, d); if (b != null && !prev.has(b) && ok(a, b)) { prev.set(b, a); q.push(b); } });
    }
    return null;
  }
  // المستوى بيكبر مع عدد مرات اللعب: شبكة أكبر وعقبات أكتر، ودايماً فيه طريق
  function codeLevel(rnd, lv) {
    const k = Math.max(0, Math.min(6, lv)), n = [3, 3, 4, 4, 4, 5, 5][k], walls = [0, 1, 2, 3, 4, 5, 6][k], min = [2, 3, 3, 4, 4, 5, 5][k];
    for (;;) {
      const cells = shuffle(range(n * n), rnd), start = cells[0], goal = cells[1], block = cells.slice(2, 2 + walls);
      const path = shortest(n, start, goal, (a, b) => !block.includes(b));
      if (path && path.length >= min && path.length <= 8) return { n, start, goal, block, best: path.length };
    }
  }
  // ينفّذ الأسهم: كل خطوة {at, bump}، ويقف عند أول تصادم أو عند الوصول
  function runCode(q, prog) {
    const steps = []; let at = q.start;
    for (const d of prog) {
      const b = stepCell(q.n, at, d);
      if (b == null || q.block.includes(b)) { steps.push({ at, bump: true }); return { steps, ok: false, bump: true }; }
      at = b; steps.push({ at, bump: false });
      if (at === q.goal) return { steps, ok: true, bump: false };
    }
    return { steps, ok: false, bump: false };
  }
  // متاهة كل خاناتها متوصّلة وبطريق واحد — مستحيل تتقفل
  function maze(rnd, n) {
    const open = new Set(), key = (a, b) => (a < b ? a + '-' + b : b + '-' + a), seen = new Set([0]), st = [0];
    while (st.length) {
      const a = st[st.length - 1];
      const d = shuffle(Object.keys(DIRS), rnd).find((x) => { const b = stepCell(n, a, x); return b != null && !seen.has(b); });
      if (!d) { st.pop(); continue; }
      const b = stepCell(n, a, d); open.add(key(a, b)); seen.add(b); st.push(b);
    }
    return { n, open, can: (a, b) => open.has(key(a, b)) };
  }
  const mazeSize = (lv) => Math.min(8, 4 + Math.floor(lv / 2));

  /* ── صِل النقاط: بالترتيب من الأقل للأكثر ── */
  const starPts = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 19 : 44; return [Math.round(50 + r * Math.cos(a)), Math.round(51 + r * Math.sin(a))]; });
  const DOTS = [
    { e: '💎', name: 'جوهرة', c: '#8fd8ff', pts: [[28, 16], [72, 16], [92, 42], [50, 90], [8, 42]] },
    { e: '👑', name: 'تاجاً', c: '#ffd23f', pts: [[10, 28], [30, 52], [50, 16], [70, 52], [90, 28], [82, 82], [18, 82]] },
    { e: '🏠', name: 'بيتاً', c: '#ffb38a', pts: [[50, 9], [90, 44], [74, 44], [74, 89], [26, 89], [26, 44], [10, 44]] },
    { e: '⛵', name: 'قارباً', c: '#a9d8ff', pts: [[10, 64], [44, 64], [44, 10], [73, 64], [91, 64], [76, 88], [25, 88]] },
    { e: '🐟', name: 'سمكة', c: '#7fdcc0', pts: [[9, 50], [30, 27], [54, 25], [72, 42], [91, 25], [91, 75], [72, 58], [54, 75], [30, 73]] },
    { e: '⭐', name: 'نجمة', c: '#ffe27a', pts: starPts },
  ];
  /* ── الدكان: ريال وريالان وخمسة ── */
  const GOODS = ['🍎', '🥖', '🧃', '⚽', '📕', '🧸', '🎈', '🖍️'];
  function priceN(rnd, round, lv, last) {
    const hi = Math.min(15, [4, 7, 9][Math.min(round, 2)] + Math.min(6, lv)), lo = round ? 4 : 2;
    let n; do { n = lo + Math.floor(rnd() * (hi - lo + 1)); } while (n === last);
    return n;
  }
  /* ── مطبخ سدرة وحقيبة الطقس ── */
  const RECIPES = [
    { e: '🥗', name: 'سلطة', items: ['🥬', '🍅', '🥒', '🍋'], odd: ['🧦', '🔑'] },
    { e: '🥤', name: 'عصيراً', items: ['🍓', '🍌', '🥛'], odd: ['👟', '🧸'] },
    { e: '🍲', name: 'شوربة', items: ['💧', '🥕', '🥔', '🧅'], odd: ['✏️', '⚽'] },
    { e: '🍰', name: 'كعكة', items: ['🥚', '🥛', '🧈', '🍫'], odd: ['🧤', '🚗'] },
  ];
  // say = ترتيب الطقس في content.world «seasons»
  const WEATHER = [
    { id: 'cold', e: '❄️', say: 3, need: ['🧥', '🧣', '🧤'], odd: ['🩴', '👒', '🩳'] },
    { id: 'hot', e: '☀️', say: 1, need: ['👒', '🕶️', '🧴'], odd: ['🧣', '🧤', '🧥'] },
    { id: 'rain', e: '🌧️', say: 4, need: ['☂️', '🥾', '🧥'], odd: ['🕶️', '🩴', '👒'] },
  ];

  /* ── رحلة القراءة ── */
  const HARAKA = ['\u064e', '\u0650', '\u064f'], MADD_OF = ['ا', 'ي', 'و'];
  const baseLetter = (ch) => ('أإآءئؤ'.includes(ch) ? 'ا' : ch);
  // الكلمة ← أجزاء تُنطق: بَا (madd) · قَ (syl) · ب ساكنة (close). نفس split_word في build/make_audio.py
  function splitWord(word, letters) {
    const units = [];
    for (const ch of word) { if (/[\u064b-\u0652]/.test(ch) && units.length) units[units.length - 1] += ch; else units.push(ch); }
    const out = [];
    for (let i = 0; i < units.length; i++) {
      const u = units[i], l = letters.indexOf(baseLetter(u[0])), h = HARAKA.findIndex((x) => u.includes(x));
      if (u[0] === 'آ') out.push({ t: u, kind: 'madd', l, h: 0 });
      else if (h >= 0 && units[i + 1] === MADD_OF[h]) { out.push({ t: u + units[i + 1], kind: 'madd', l, h }); i += 1; }
      else out.push({ t: u, kind: h >= 0 ? 'syl' : 'close', l, h });
    }
    return out;
  }
  // كل حروف النص من اللي اتعلّمهم؟ (known = أرقام الحروف)
  const decodable = (text, known, letters) => [...text].every((ch) => /[\u064b-\u0652\s؟!.،:]/.test(ch) || known.includes(letters.indexOf(baseLetter(ch))));
  // خمس أسئلة أصوات: حروف المحطة، ثم حرف قديم محتاج مراجعة لو فيه، والأخير نفس الحرف بحركات مختلفة
  function soundRounds(own, before, boxes, rnd) {
    const known = before.concat(own);
    const weak = before.filter((i) => (boxes[i] || 0) < 3).sort((a, b) => (boxes[a] || 0) - (boxes[b] || 0) || a - b)[0];
    const ask = shuffle(own, rnd).concat(weak === undefined ? [] : [weak]);
    const rounds = ask.map((i, k) => {
      const h = k % 3, others = shuffle(known.filter((x) => x !== i), rnd).slice(0, 2);
      return { i, h, opts: shuffle([i].concat(others), rnd).map((x) => ({ i: x, h })) };
    });
    const last = own[Math.floor(rnd() * own.length)], h = Math.floor(rnd() * 3);
    rounds.push({ i: last, h, opts: shuffle([0, 1, 2], rnd).map((x) => ({ i: last, h: x })) });
    return rounds;
  }
  const JR_STEPS = 4;
  // jr = {'المحطة-الخطوة': تاريخ} · start = محطة البداية اللي اختارها الأهل · all = كله مفتوح
  function journeyOpen(jr, u, s, start, all, steps = JR_STEPS) {
    if (all) return true;
    const unitOpen = u <= (start || 0) || !!jr[`${u - 1}-${steps - 1}`];
    return unitOpen && (s === 0 || !!jr[`${u}-${s - 1}`]);
  }
  function journeyNext(jr, units, start, steps = JR_STEPS) {
    for (let u = start || 0; u < units; u++) for (let s = 0; s < steps; s++) if (!jr[`${u}-${s}`]) return { u, s };
    return null;
  }
  // طريق الأعداد: المربعات اللي هيعدّي عليها بالترتيب
  const roadPath = (pos, spin, end) => Array.from({ length: Math.max(0, Math.min(end, pos + spin) - pos) }, (_, i) => pos + i + 1);

  /* ── الحكاية بالحوار: فقرات، ووقفة تفكير في النص، وكلمة جديدة، والعبرة، والسؤال ── */
  function storyPages(st) {
    const out = [];
    st.parts.forEach((_, i) => { out.push({ k: 'part', i }); if (st.talk && st.talk.at === i) out.push({ k: 'think' }); });
    if (st.talk) out.push({ k: 'word' });
    return out.concat({ k: 'lesson' }, { k: 'quiz' });
  }
  // إعادة الحكي: ٣ أو ٤ صور مختلفة موزّعة على القصة بترتيب حدوثها (i = رقم الفقرة)
  function retellPics(st, max = 4) {
    const seen = new Set(), all = [];
    st.parts.forEach((p, i) => { if (p.pic && !p.quran && !seen.has(p.pic)) { seen.add(p.pic); all.push({ i, pic: p.pic }); } });
    if (all.length <= max) return all;
    return Array.from({ length: max }, (_, k) => all[Math.round((k * (all.length - 1)) / (max - 1))]);
  }
  /* ── القراءة الإنجليزية ── */
  const onsetOf = (word, rime) => word.slice(0, word.length - rime.length);
  // نفس العائلة تتشابه في الآخر، فالطفل لازم يبصّ لأول الكلمة
  // طريق القراءة: سؤال لكل زوج متقارب، المطلوب يمين الزوج أو شماله بالقرعة، ومعاهم كلمة ثالثة من زوج تاني
  function hearRounds(hear, rnd) {
    return shuffle(hear.map((_, i) => i), rnd).map((i) => {
      const pair = hear[i], far = shuffle(hear.flatMap((p, j) => (j === i ? [] : p)).filter((k) => !pair.includes(k)), rnd)[0];
      return { k: pair[rnd() < 0.5 ? 0 : 1], opts: shuffle(pair.concat(far), rnd) };
    });
  }
  // اقرأ واختر الصورة: المشتّت الأقرب اللي بيشاركها صورة (الفيل يشرب / الفيل يأكل) عشان يقرا الجملة كلها
  function readRounds(words, rnd, n = 6) {
    const pics = (w) => Array.from(w.emoji);
    return shuffle(words.map((_, k) => k), rnd).slice(0, n).map((k) => {
      const near = (j) => (pics(words[k]).length > 1 && pics(words[j]).some((c) => c !== '\uFE0F' && pics(words[k]).includes(c)) ? 0 : 1);
      const rest = shuffle(words.map((_, j) => j).filter((j) => j !== k), rnd).sort((a, b) => near(a) - near(b));
      return { k, opts: shuffle([k, rest[0], rest[1]], rnd) };
    });
  }
  // لام «ال»: مع الحروف الشمسية بتختفي
  const SUN = 'تثدذرزسشصضطظلن';
  const isSun = (word) => SUN.includes(word.replace(/[\u064b-\u0652]/g, '').replace(/^ال/, '')[0]);
  function lamRounds(keys, text, rnd) {
    const all = shuffle(keys, rnd).map((k) => ({ k, sun: isSun(text(k)) }));
    return shuffle(all.filter((x) => x.sun).slice(0, 2).concat(all.filter((x) => !x.sun).slice(0, 2)), rnd);
  }
  // ركّب الكلمة: قطع الكلمة (sh·i·p) مخلوطة ومعاها قطعة زيادة مش منها
  function spellRounds(words, trick, rnd, n = 3) {
    return shuffle(words.map((_, k) => k).filter((k) => !words[k].p.includes(trick)), rnd).slice(0, n)
      .map((k) => ({ k, parts: words[k].p, tiles: shuffle(words[k].p.concat(trick), rnd) }));
  }
  // المستوى الثاني للإنجليزي: الأول خلص، أو الأهل فتحوه، أو الطفل بدأه
  const english2Ready = (p, units, steps) => !!(p.e2start || p.jopen || Object.keys(p.e2 || {}).length || !journeyNext(p.er || {}, units, 0, steps));
  // بطاقة الطريق على الرئيسية: الرحلة الأولى خلصت، أو الأهل حدّدوا بداية، أو الطفل بدأ
  const readerReady = (p, units) => !!(p.rstart || Object.keys(p.rd || {}).length || !journeyNext(p.jr || {}, units, p.jstart));
  function wordRounds(words, rnd) {
    return shuffle(words.map((_, k) => k), rnd).map((k) => ({ k, opts: shuffle([k].concat(shuffle(words.map((_, j) => j).filter((j) => j !== k), rnd).slice(0, 2)), rnd) }));
  }
  /* ── القياس والأعداد ── */
  const measureN = (rnd, lvl, last) => { const hi = lvl ? 9 : 6; let n = last; while (n === last) n = 3 + Math.floor(rnd() * (hi - 2)); return n; };
  const hopQuestion = (rnd, step, at) => ({ ans: at + step, opts: nearOptions(at + step, 1, 20, 3, rnd) });
  const teenQuestion = (rnd, last) => { let ones = last; while (ones === last) ones = 1 + Math.floor(rnd() * 9); return { ones, n: 10 + ones, opts: nearOptions(10 + ones, 11, 19, 3, rnd) }; };
  const shareSet = (rnd, r, lvl) => { const plates = 2 + (r > 0 ? 1 : 0) + (r > 1 && lvl > 1 ? 1 : 0), each = 2 + Math.floor(rnd() * (plates > 2 ? 2 : 3)); return { plates, each, total: plates * each }; };
  // العدل: مفيش كعك باقي وكل الأطباق زي بعض
  const isFair = (counts, left) => left === 0 && counts.every((c) => c === counts[0]);
  const lineSet = (rnd, r, lvl) => { const n = Math.min(5, 3 + r + (lvl ? 1 : 0)); return shuffle(Array.from({ length: n }, (_, i) => i), rnd); };

  /* ── رحلة الأعداد: ٧ محطات (نظرة · عدّ ٥ · عدّ ١٠ · أكثر وأقل · أجزاء · جمع وطرح · عشرة وآحاد) ── */
  const MATH_STEPS = 3, MATH_ROUNDS = 5, MATH_PASS = 4;
  // سؤال المحطة u: lvl صفر = البداية، ١ = أصعب. last = جواب السؤال اللي قبله عشان ما يتكررش ورا بعض
  function mathQ(u, lvl, rnd, last, k = 0) {
    const pick = (a, b) => { let n; do n = a + Math.floor(rnd() * (b - a + 1)); while (n === last && b > a); return n; };
    const num = (kind, ans, lo, hi, more) => Object.assign({ kind, ans, opts: nearOptions(ans, lo, hi, 3, rnd) }, more);
    if (u === 0) { const hi = lvl ? 4 : 3; return num('look', pick(1, hi), 1, hi, { flip: rnd() < 0.5 }); }
    if (u === 1) return num('count', pick(lvl ? 3 : 1, 5), 1, 5);
    if (u === 2) return num(k % 2 ? 'find' : 'count', pick(lvl ? 6 : 4, lvl ? 10 : 8), 1, 10);
    if (u === 3) {
      if (k % 2) { const n = pick(lvl ? 6 : 2, lvl ? 10 : 6); return num('after', n, 1, 10, { from: Math.max(1, n - 3) }); }
      const less = lvl > 0 && rnd() < 0.5, gap = lvl ? 1 : 2 + Math.floor(rnd() * 2);
      const a = 1 + Math.floor(rnd() * (lvl ? 7 : 4)), b = a + gap, ans = less ? a : b;
      return { kind: less ? 'less' : 'more', ans, opts: rnd() < 0.5 ? [a, b] : [b, a] };
    }
    if (u === 4) { const all = lvl ? 6 + Math.floor(rnd() * 3) : 5, hid = pick(1, lvl ? 5 : 4); return num('cup', hid, 0, all, { all, see: all - hid }); }
    if (u === 5) {
      const max = lvl ? 10 : 5, sub = k % 2 === 1;
      let a, b, ans;
      do { a = (sub ? 2 : 1) + Math.floor(rnd() * (max - 1)); b = 1 + Math.floor(rnd() * (sub ? a - 1 : max - a)); ans = sub ? a - b : a + b; } while (b < 1 || ans > max || ans < 1 || ans === last);
      return num(sub ? 'left' : 'add', ans, 0, max, { a, b });
    }
    return num('teens', pick(11, lvl ? 19 : 15), 11, 19);
  }
  /* ── رحلة الأعداد ٢: ٦ محطات حتى ١٠٠ (عشرات · عشرات وآحاد · لوحة المئة · مقارنة · أكمل العشرة · أرجع للعشرة) ── */
  // خلص الأولى، أو الأهل فتحوها، أو الطفل بدأها
  const math2Ready = (p, units) => !!(p.m2start || p.jopen || Object.keys(p.m2 || {}).length || !journeyNext(p.mr || {}, units, p.mstart, MATH_STEPS));
  function math2Q(u, lvl, rnd, last, k = 0) {
    const pick = (a, b) => { let n; do n = a + Math.floor(rnd() * (b - a + 1)); while (n === last && b > a); return n; };
    // المشتّت الأول هو الغلطة المتوقعة (قلب الخانتين، أو واحد بدل عشرة)، والباقي قريب
    const q = (kind, ans, trap, more) => {
      const out = [ans];
      for (const x of trap.concat(shuffle([ans + 10, ans - 10, ans + 1, ans - 1, ans + 2], rnd))) if (out.length < 3 && x >= 1 && x <= 100 && !out.includes(x)) out.push(x);
      return Object.assign({ kind, ans, opts: shuffle(out, rnd) }, more);
    };
    const flip = (n) => (n % 10) * 10 + Math.floor(n / 10);
    if (u === 0) {
      let t; do t = 1 + Math.floor(rnd() * (lvl ? 10 : 6)); while (t * 10 === last);
      return { kind: k % 2 ? 'find' : 'blocks', ans: t * 10, opts: nearOptions(t, 1, 10, 3, rnd).map((x) => x * 10) };
    }
    if (u === 1) {
      let n; do n = pick(21, lvl ? 99 : 59); while (n % 11 === 0 || n % 10 === 0 || n === last);
      return q(k % 2 ? 'find' : 'blocks', n, flip(n) > 9 ? [flip(n)] : []);
    }
    if (u === 2) {
      const kind = lvl ? ['before', 'plus10', 'after', 'minus10'][k % 4] : k % 2 ? 'plus10' : 'after', d = { before: -1, after: 1, plus10: 10, minus10: -10 }[kind];
      let from; do from = 12 + Math.floor(rnd() * (lvl ? 77 : 37)); while (from + d === last);
      return q(kind, from + d, [from + (Math.abs(d) === 1 ? d * 10 : d / 10)], { from: kind === 'after' ? from - 1 : from });
    }
    if (u === 3) {
      const small = lvl > 0 && k % 2 === 1, t = 2 + Math.floor(rnd() * 6), o = 1 + Math.floor(rnd() * 7);
      // بداية: عشرات مختلفة · أصعب: نفس العشرات، أو عشرات أكتر بآحاد أقل (٣٩ و٤١)
      const a = t * 10 + (lvl && k % 3 ? 9 : o), b = !lvl ? (t + 2) * 10 + Math.floor(rnd() * 10) : k % 3 ? (t + 1) * 10 + Math.floor(rnd() * 4) : a + 1 + Math.floor(rnd() * (9 - o));
      return { kind: small ? 'small' : 'big', ans: small ? a : b, opts: rnd() < 0.5 ? [a, b] : [b, a] };
    }
    const back = u === 5;
    let a, b, ans;
    if (back) do { a = 11 + Math.floor(rnd() * (lvl ? 8 : 4)); b = a - 9 + Math.floor(rnd() * (19 - a)); ans = a - b; } while (ans === last);
    else do { a = (lvl ? 6 : 8) + Math.floor(rnd() * (lvl ? 4 : 2)); b = 11 - a + Math.floor(rnd() * (a - 1)); ans = a + b; } while (ans === last);
    return { kind: back ? 'back10' : 'make10', ans, a, b, opts: nearOptions(ans, back ? 1 : 10, back ? 10 : 20, 3, rnd) };
  }
  /* تحديد المستوى: سؤالان في كل محطة. صحّين = يعبر، غلطتين = محطته، واحد وواحد = سؤال تالت يحسم.
     التخمين وحده يعبر المحطة حوالي مرة من أربع، فالنتيجة اقتراح والأهل يقدروا يغيّروها. */
  function placeStep(st, ok, units) {
    const good = st.good + (ok ? 1 : 0), bad = st.bad + (ok ? 0 : 1);
    if (bad === 2) return { u: st.u, good, bad, over: true };
    if (good < 2) return { u: st.u, good, bad, over: false };
    return st.u + 1 < units ? { u: st.u + 1, good: 0, bad: 0, over: false } : { u: st.u, good, bad, over: true };
  }
  // حالة المحطة عند الأهل: new لسه · learn بيتعلّم · again محتاج إعادة · done متقن (٤ من ٥ من أول مرة)
  function mathState(p, u, key = 'mr', quiz = 'mq') {
    const mr = (p && p[key]) || {}, q = ((p && p[quiz]) || {})[u];
    if (q !== undefined) return q >= MATH_PASS ? 'done' : 'again';
    return mr[`${u}-0`] ? 'learn' : 'new';
  }

  /* رحلة العلوم */
  // مكان الشمس t من ‎-1 (يسار الأفق) لـ 1 (يمينه) والصفر فوق الراس ← اتجاه الظل وطوله من 0 لـ 1
  // الطول من ظل الزاوية الحقيقي، ومقصوص عند الأفق عشان ما يخرجش من الرسمة
  function sciShadow(t) {
    const a = Math.min(1, Math.abs(t));
    return { dir: t > 0 ? -1 : 1, len: a >= 1 ? 1 : Math.min(1, Math.tan((a * Math.PI) / 2) / 3) };
  }
  // أسبوع طقس: ٧ أيام من ٣ أنواع، كلهم ظاهرين، وواحد بس هو الأكثر
  function sciWeek(rnd) {
    const n = shuffle(rnd() < 0.5 ? [4, 2, 1] : [3, 2, 2], rnd), days = shuffle(n.flatMap((c, i) => Array(c).fill(i)), rnd);
    return { days, most: n.indexOf(Math.max(...n)) };
  }
  // ٥ أسئلة: ٤ من المحطة وسؤال من محطة قبلها (الأولى كلها منها)، والاختيار رقم ٠ هو الصح والترتيب مخلوط
  function sciRounds(units, u, rnd) {
    const pick = (w, n) => shuffle(units[w].quiz.map((_, i) => i), rnd).slice(0, n).map((i) => ({ u: w, i, opts: shuffle([0, 1, 2], rnd) }));
    return u ? pick(u, 4).concat(pick(Math.floor(rnd() * u), 1)) : pick(0, 5);
  }

  /* رحلة الكلام والحكاية */
  // كلمات المحطة الأربعة كلها، وكلمتين من محطات قبلها (الأولى من غير مراجعة). i هي الصح وسط ٣ صور من نفس المحطة
  function talkWords(units, u, rnd) {
    const make = (w, i) => ({ u: w, i, opts: shuffle([i, ...shuffle(units[w].words.map((_, k) => k).filter((k) => k !== i), rnd).slice(0, 2)], rnd) });
    const old = units.slice(0, u).flatMap((x, w) => x.words.map((_, i) => [w, i]));
    return shuffle(units[u].words.map((_, i) => i), rnd).map((i) => make(u, i)).concat(shuffle(old, rnd).slice(0, 2).map(([w, i]) => make(w, i)));
  }
  // القطع اللي الطفل بيختارها: محطة ١ البطل والمكان، وكل محطة بتزوّد قطعة لحد الخمسة
  const taleSlots = (u) => ['who', 'where', 'what', 'feel', 'end'].slice(0, 2 + u);
  const taleOpts = (n, k, rnd) => shuffle(Array.from({ length: n }, (_, i) => i), rnd).slice(0, k);

  const api = { talkWords, taleSlots, taleOpts, sciShadow, sciWeek, sciRounds, hearRounds, readRounds, isSun, lamRounds, readerReady, spellRounds, english2Ready, MATH_STEPS, MATH_ROUNDS, MATH_PASS, mathQ, math2Q, math2Ready, placeStep, mathState, dueItems, makeBackup, readBackup, dictTiles, dictWrong, signalMs, switchRound, storyPages, retellPics, onsetOf, wordRounds, measureN, hopQuestion, teenQuestion, shareSet, isFair, lineSet, splitWord, decodable, soundRounds, journeyOpen, journeyNext, JR_STEPS, roadPath, TV_BLOCKS, tvBlock, tvLineup, audioPath, maddOptions, letterMove, talkPrompts, wordTimes, wordAt, toArabicDigits, rng, hashStr, shuffle, pickOptions, familyOptions, updateBox, nextTarget, mastered, roundStars,
    stickersUnlocked, STAR_PER_STICKER, gateQuestion, gateCheck, dateKey, addUsage, remainingSeconds, ownLimit, cleanLimit, dilate, traceScore,
    surahQueue, ayahUrl, makePattern, makeSequence, diceLayout, memoryDeck, memoryStars, dailyPlan, progressSummary, MAX_BOX,
    nearOptions, makeRhyme, makeOpposite, makeSort, makeSize, makeShadow, makeArith, makeSpatial, pickForm, FORMS, bondQuestion,
    clockAngles, clockQuestion, habitatQuestion, echoExtend, echoStars, parentInsights, MAX_OPTIONS,
    homeTask, bumpStreak, streakNow, firstTryAccuracy, treeStage, TREE_STAGES,
    REVIEW_DAYS, markSeen, effectiveBoxes, hintLevel, isNovel,
    popTarget, popNext, giveN, trayCount, balanceN, tilt, mixColors, MIX, floatSet, FLOATS, SINKS, SCENES, buildScene, shuffle: shuffle,
    DIRS, stepCell, shortest, codeLevel, runCode, maze, mazeSize, DOTS, GOODS, priceN, RECIPES, WEATHER };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SK = api;
})(typeof window !== 'undefined' ? window : globalThis);
