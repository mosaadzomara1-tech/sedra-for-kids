/* أوراق للطباعة — من ركن الأهل فقط. الورقة SVG ونص عادي، والطباعة من المتصفح نفسه (window.print). */
(function (root) {
  'use strict';

  const KINDS = [['trace', '✍️ كتابة حرف'], ['num', '🔢 كتابة رقم وعدّ'], ['match', '🔗 صِل الحرف بصورته'], ['book', '📖 كتاب من الرحلة']];

  function create(api) {
    const BOOKS = () => { const c = api.C(), en = c.english.units.concat(c.english2.units).map((U) => ({ book: U.book, ltr: true })); return c.journey.units.concat(c.reader.units, en); };   // كتب الرحلات كلها
    const { SK, $, $$, view, esc, D } = api;
    const st = { kind: 'trace', letter: 0, num: 1, unit: 0, seed: 1 };
    const dotted = (t, size, w, faint) => `<svg class="dt" viewBox="0 0 ${w} ${size * 1.7}" aria-hidden="true"><line x1="0" x2="${w}" y1="${size * 1.18}" y2="${size * 1.18}"/><text x="${w / 2}" y="${size * 1.18}" font-size="${size}" class="${faint ? 'faint' : ''}">${t}</text></svg>`;
    const row = (t, n, size, w) => `<div class="tr">${Array.from({ length: n }, (_, k) => dotted(t, size, w, k >= n - 2)).join('')}</div>`;

    const SHEET = {
      trace() {
        const L = api.C().ar_letters[st.letter], f = L.forms;
        return `<h1>حرف ${esc(L.name)} — ${L.emoji} ${esc(L.word)}</h1><div class="mega"><span>${L.letter}</span><span class="em">${L.emoji}</span></div>
          <p>مرّ بالقلم فوق النقاط، ثم اكتب وحدك على السطر.</p>${row(L.letter, 5, 78, 130)}${row(L.harakat[0], 5, 78, 130)}
          <div class="tr">${[f.start, f.middle, f.end].map((x) => dotted(x, 78, 210)).join('')}</div>${row(L.word, 3, 62, 210)}<div class="tr blank"></div>`;
      },
      num() {
        const n = st.num, e = api.C().count_emoji[n % api.C().count_emoji.length];
        return `<h1>الرقم ${D(n)} — ${esc(api.C().numbers[n].ar)}</h1><div class="mega"><span>${D(n)}</span><span class="em cnt">${e.repeat(n)}</span></div>
          <p>مرّ بالقلم فوق النقاط، وعُدّ بصوت مسموع.</p>${row(D(n), 5, 84, 130)}${row(D(n), 5, 84, 130)}
          <p>لوّن ${D(n)} من الدوائر:</p><div class="circles">${'<i></i>'.repeat(10)}</div><p>ارسم ${D(n)} من أي شيء تحبه:</p><div class="box"></div>`;
      },
      match() {
        const L = api.C().ar_letters, r = SK.rng(st.seed * 97), pick = [];
        SK.shuffle(L.map((x) => x.i), r).forEach((i) => { if (pick.length < 6 && !pick.some((k) => L[k].emoji === L[i].emoji)) pick.push(i); });
        const right = SK.shuffle(pick, r);
        return `<h1>صِل كل حرف بصورته</h1><p>قل اسم الصورة: بأي حرف تبدأ؟ ثم ارسم خطاً.</p>
          <div class="mt">${pick.map((i, k) => `<div><b>${L[i].letter}</b><i></i><i></i><span>${L[right[k]].emoji}</span></div>`).join('')}</div>`;
      },
      book() {
        const { book: B, ltr } = BOOKS()[st.unit], dir = ltr ? ' dir="ltr"' : '';
        return `<div class="mini"><div class="cv"><span>${B.emoji}</span><h1${dir}>${esc(B.title)}</h1><small>كتاب ${esc(api.kid().name || '.............')}</small></div>
          ${B.pages.map((p, k) => `<div><span>${p.pic}</span><p${dir}>${esc(p.text)}</p><small>${D(k + 1)}</small></div>`).join('')}</div><p class="cut">✂️ قُصّ البطاقات ورتّبها ودبّسها — ثم يقرأها طفلك لك.</p>`;
      },
    };
    const PICK = {
      trace: () => `<div class="pk">${api.C().ar_letters.map((L) => `<button class="toggle ${st.letter === L.i ? 'on' : ''}" data-letter="${L.i}">${L.letter}</button>`).join('')}</div>`,
      num: () => `<div class="pk">${Array.from({ length: 10 }, (_, k) => `<button class="toggle ${st.num === k + 1 ? 'on' : ''}" data-num="${k + 1}">${D(k + 1)}</button>`).join('')}</div>`,
      match: () => '<div class="pk"><button class="btn ghost" id="reseed">🔀 ورقة مختلفة</button></div>',
      book: () => `<div class="pk">${BOOKS().map((U, u) => `<button class="toggle ${st.unit === u ? 'on' : ''}" data-unit="${u}">${U.book.emoji} ${esc(U.book.title)}</button>`).join('')}</div>`,
    };
    function panel() {
      api.setTitle('أوراق للطباعة');
      view.innerHTML = `<div class="card noprint"><div class="pk">${KINDS.map(([k, t]) => `<button class="toggle ${st.kind === k ? 'on' : ''}" data-kind="${k}">${t}</button>`).join('')}</div>${PICK[st.kind]()}
          <div class="nav"><button class="btn ghost" id="bk">→ ركن الأهل</button><button class="btn" id="pr">🖨️ اطبع</button></div></div>
        <div class="sheet s-${st.kind}"><div class="who"><span>الاسم: ${esc(api.kid().name || '................')}</span><span>سدرة للأطفال</span></div>${SHEET[st.kind]()}</div>`;
      $$('[data-kind]', view).forEach((b) => (b.onclick = () => { st.kind = b.dataset.kind; panel(); }));
      ['letter', 'num', 'unit'].forEach((k) => $$(`[data-${k}]`, view).forEach((b) => (b.onclick = () => { st[k] = +b.dataset[k]; panel(); })));
      if ($('#reseed')) $('#reseed').onclick = () => { st.seed += 1; panel(); };
      $('#bk').onclick = api.back;
      $('#pr').onclick = () => window.print();
    }
    return { panel };
  }
  root.SedraSheets = { create };
})(typeof window !== 'undefined' ? window : globalThis);
