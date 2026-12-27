/* مسرح سدرة — محرّك فيديو بالرسم المتحرك (بلا مكتبات).
 * مصدر واحد: القناة جوّه التطبيق بتتعرض بيه حيّ، وأداة التصدير (tools/video/render_video.js) بتاخد منه لقطة لكل إطار وتطلّع MP4.
 * كل الحركة محسوبة من الزمن في draw() — فالإطار رقم N هو هو كل مرة (مفيش عشوائية ولا حركات CSS).
 * الحلقة = لقطات (shots)، وكل لقطة لها: نوع اللوحة، وضع سدرة، زاوية الكاميرا، والأصوات (cues) اللي بتتقال بالترتيب. */
(function (root) {
  'use strict';
  const STAR = (x, y, c, r = 4.2) => {
    const pt = [];
    for (let k = 0; k < 10; k++) { const a = Math.PI / 5 * k - Math.PI / 2, rr = k % 2 ? r * 0.48 : r; pt.push((x + rr * Math.cos(a)).toFixed(1) + ',' + (y + rr * Math.sin(a)).toFixed(1)); }
    return `<polygon points="${pt.join(' ')}" fill="${c}" stroke="#fff" stroke-width=".8" stroke-linejoin="round"/>`;
  };
  // شكل سدرة (2026-11-15): خطوط محددة، عيون أكبر بلمعة ورمش، توكتين، كُم منفوخ، أفرول بخياطة وجيب، وكوتشي
  // نفس الهيكل والمحاور (whole/head/armL/armR/legL/legR/eye/look/brows/mOpen/mClosed) فالتطبيق والمسرح شغالين عليه
  const OL = '#4a3024', SK = '#e2ab84', SKD = '#cc9068', HR = '#2a1a12', HRL = '#5c3a28';
  // 2026-11-15 (مراجعة المخرج): مطابقة لصورة سدرة الرسمية (sedra-diaries/assets/sidra_3d_ref.png) —
  // بلوزة بيضا بكُم كشكش، أفرول جينز فاتح بجيب وحمّالات بزراير نحاسي وقلوب ملوّنة، رجل مثنية، كوتشي بمبي،
  // مشابك نجوم باستيل جنب التوكتين، وخصل كيرلي على الخدود. والتوكتين في مجموعة لوحدها (buns) عشان تتهز بعد الراس.
  const DN = '#8fb6e3', DND = '#6d98cc', DNS = '#d5e5f7', CU = '#c9825a';
  const HEART = (x, y, c, s) => `<path d="M${x} ${(y + s * 0.9).toFixed(1)} C${(x - s * 1.6).toFixed(1)} ${(y - s * 0.1).toFixed(1)} ${(x - s * 0.9).toFixed(1)} ${(y - s * 1.3).toFixed(1)} ${x} ${(y - s * 0.45).toFixed(1)} C${(x + s * 0.9).toFixed(1)} ${(y - s * 1.3).toFixed(1)} ${(x + s * 1.6).toFixed(1)} ${(y - s * 0.1).toFixed(1)} ${x} ${(y + s * 0.9).toFixed(1)} Z" fill="${c}" stroke="rgba(61,42,32,.45)" stroke-width=".7" stroke-dasharray="1.2 .8"/>`;
  const ARM = (cls, x, s) => `<g class="${cls}">
      <path d="M${x} 92 L${x} 112" stroke="${OL}" stroke-width="9.6" stroke-linecap="round"/>
      <path d="M${x} 92 L${x} 112" stroke="${SK}" stroke-width="6.8" stroke-linecap="round"/>
      <path d="M${x + s * 1.2} 94 L${x + s * 1.2} 110" stroke="${SKD}" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>
      <ellipse cx="${x + s * 4.4}" cy="113.4" rx="2.4" ry="2.9" fill="${SK}" stroke="${OL}" stroke-width="1.1"/>
      <circle cx="${x}" cy="116" r="5.4" fill="${SK}" stroke="${OL}" stroke-width="1.2"/>
      <path d="M${x - 6.6} 91 Q${x - 7.6} 81.6 ${x} 82 Q${x + 7.6} 81.6 ${x + 6.6} 91 q-2.2 2.4 -4.4 0 q-2.2 2.4 -4.4 0 q-2.2 2.4 -4.4 0 Z" fill="#fff" stroke="${OL}" stroke-width="1.1" stroke-linejoin="round"/>
      <path d="M${x - 4.4} 88.4 q2.2 1.4 4.4 0 q2.2 1.4 4.4 0" stroke="#dfe6ef" stroke-width="1.1" fill="none" stroke-linecap="round"/>
    </g>`;
  const LEG = (cls, x, hc, hc2) => `<g class="${cls}">
      <path d="M${x - 6.8} 114 H${x + 6.8} L${x + 7.2} 142 H${x - 7.2} Z" fill="${DN}" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M${x + 4.4} 118 V140" stroke="${DNS}" stroke-width=".9" stroke-dasharray="1.6 1.4"/>
      ${HEART(x - 1, 128.6, hc, 2.7)}${HEART(x + 1, 136.2, hc2, 2.5)}
      <rect x="${x - 8}" y="139.6" width="16" height="7.4" rx="2.8" fill="#a9c8ec" stroke="${OL}" stroke-width="1.1"/>
      <path d="M${x - 6.4} 143.3 h12.8" stroke="${DNS}" stroke-width=".8" stroke-dasharray="1.4 1.2"/>
      <rect x="${x - 3.6}" y="146.4" width="7.2" height="4" fill="${SK}"/>
      <path d="M${x - 9.8} 156.4 Q${x - 10.4} 149 ${x} 149 Q${x + 10.4} 149 ${x + 9.8} 156.4 Z" fill="#f7c3d2" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/>
      <rect x="${x - 9.8}" y="155.2" width="20.8" height="3.8" rx="1.9" fill="#fff" stroke="${OL}" stroke-width="1.1"/>
      <path d="M${x - 3} 151.4 l3 1.6 M${x - 3} 153.6 l3 -1.2 M${x + 1} 151.6 l2.6 1.4" stroke="#fff" stroke-width="1" stroke-linecap="round"/>
    </g>`;
  const EYE = (cx, out) => `<g class="eye">
      <ellipse cx="${cx}" cy="53.4" rx="7.4" ry="8" fill="#fff" stroke="${OL}" stroke-width="1"/>
      <g class="look"><circle class="iris" cx="${cx + 0.4}" cy="54.2" r="6.3" fill="#6b3a1c"/><circle cx="${cx + 0.4}" cy="54.6" r="4.4" fill="#3f200e"/><circle cx="${cx + 0.4}" cy="54.6" r="2.7" fill="#140a05"/>
        <circle cx="${cx + 2.6}" cy="51.4" r="2" fill="#fff"/><circle cx="${cx - 1.4}" cy="56.8" r=".95" fill="#fff"/></g>
      <path d="M${cx - 7.6} 52.4 Q${cx - 7.4} 45 ${cx} 45 Q${cx + 7.4} 45 ${cx + 7.6} 52.4" stroke="#1e120c" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M${cx + out * 6.8} 48.4 q${out * 2} -.6 ${out * 3} -3 M${cx + out * 4.6} 46 q${out * 1.2} -1 ${out * 1.6} -3.2" stroke="#1e120c" stroke-width="1.5" fill="none" stroke-linecap="round"/>
    </g>`;
  const TOON = `<svg class="toon" viewBox="0 0 120 172" aria-hidden="true"><g class="whole">
    <ellipse class="shadow" cx="60" cy="166" rx="27" ry="4.2" fill="rgba(35,49,63,.16)"/>
    ${LEG('legL', 51.5, '#ffd45e', '#7fb8f0')}${LEG('legR', 68.5, '#ff9fbf', '#9fd6f0')}
    <g class="torso">
      <rect x="55" y="70" width="10" height="13" fill="${SKD}"/>
      <path d="M40 93 Q40 80 52 79 H68 Q80 80 80 93 V112 Q60 117 40 112 Z" fill="#fbfcff" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M53 79.6 Q60 85 67 79.6" stroke="${OL}" stroke-width="1.1" fill="${SK}"/>
      <path d="M44 106 Q42 96 45 88 M76 106 Q78 96 75 88" stroke="#e3e9f2" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M46.6 81.6 L50.4 97 M73.4 81.6 L69.6 97" stroke="${OL}" stroke-width="6.6" stroke-linecap="round"/>
      <path d="M46.6 81.6 L50.4 97 M73.4 81.6 L69.6 97" stroke="${DN}" stroke-width="4.4" stroke-linecap="round"/>
      <path d="M48.6 95 H71.4 V109 H48.6 Z" fill="${DN}" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M53.6 98.4 H66.4 V104.8 Q60 107.6 53.6 104.8 Z" fill="${DND}" fill-opacity=".35" stroke="${DNS}" stroke-width=".9" stroke-dasharray="1.6 1.2"/>
      <path d="M43.6 108 H76.4 L77 122 Q60 128 43 122 Z" fill="${DN}" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M44.2 111.6 H75.8" stroke="${DND}" stroke-width="1.4"/><path d="M60 112 V125.6" stroke="${DNS}" stroke-width=".9" stroke-dasharray="1.6 1.2"/>
      ${HEART(48.6, 117.4, '#8fd0f5', 2.4)}
      <circle cx="50.4" cy="97" r="2.1" fill="${CU}" stroke="${OL}" stroke-width=".8"/><circle cx="69.6" cy="97" r="2.1" fill="${CU}" stroke="${OL}" stroke-width=".8"/>
      <circle cx="49.9" cy="96.5" r=".6" fill="#f3c2a2"/><circle cx="69.1" cy="96.5" r=".6" fill="#f3c2a2"/>
    </g>
    <g class="head">
      <g class="buns">
        <circle cx="32" cy="20" r="14.6" fill="${HR}" stroke="#140b06" stroke-width="1.2"/><circle cx="88" cy="20" r="14.6" fill="${HR}" stroke="#140b06" stroke-width="1.2"/>
        <path d="M24 16.4 q3 -7 11.6 -5.6 M27 26 q5 3 10 -1 M84.4 10.8 q7 -2.6 11.6 3.6 M83 25 q5 3 10 -1.6" stroke="${HRL}" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      </g>
      <ellipse cx="60" cy="49" rx="30" ry="28.5" fill="${HR}"/>
      <circle cx="33.6" cy="56" r="5.6" fill="${SK}" stroke="${OL}" stroke-width="1.2"/><circle cx="86.4" cy="56" r="5.6" fill="${SK}" stroke="${OL}" stroke-width="1.2"/>
      <path d="M33 54 q2.2 1.6 .6 4 M87 54 q-2.2 1.6 -.6 4" stroke="${SKD}" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <circle cx="33" cy="61.2" r="1.5" fill="#fff6dc" stroke="#d6ad4c" stroke-width=".7"/><circle cx="87" cy="61.2" r="1.5" fill="#fff6dc" stroke="#d6ad4c" stroke-width=".7"/>
      <ellipse cx="60" cy="53" rx="26.4" ry="25.4" fill="${SK}" stroke="${OL}" stroke-width="1.4"/>
      <path d="M35 47 C42 40.5 51 38.6 60 39.4 C69 38.6 78 40.5 85 47 C78 43.6 69 42.6 60 43.4 C51 42.6 42 43.6 35 47 Z" fill="${SKD}" opacity=".55"/>
      <path d="M33 52 C31 28 47 19 60 21 C73 19 89 28 87 52 C84 40 74 33.6 61.2 34.8 Q60 33.2 58.8 34.8 C46 33.6 36 40 33 52 Z" fill="${HR}" stroke="#140b06" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M60 22.4 V33.4" stroke="#140b06" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M44 29.6 q7 -5 14 -5.4 M62 24.2 q8 .4 13.6 5" stroke="${HRL}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".9"/>
      <path d="M35.4 45 q-4.6 5.4 -1.6 10 q3 4 -.8 7.6 q-3 3 .4 6.4 M84.6 45 q4.6 5.4 1.6 10 q3 4 .8 7.6 q3 3 -.4 6.4" stroke="${HR}" stroke-width="2.3" fill="none" stroke-linecap="round"/>
      <path d="M37.6 41 q-2.6 4 -1 7.4 M82.4 41 q2.6 4 1 7.4" stroke="${HR}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      ${STAR(44.4, 26.6, '#ffe27a', 4.2)}${STAR(39.4, 30.6, '#ffb3cf', 3.8)}${STAR(36.2, 35.6, '#9fd3ff', 3.4)}
      ${STAR(75.6, 26.6, '#9fd3ff', 4.2)}${STAR(80.6, 30.6, '#c9b3ff', 3.8)}${STAR(83.8, 35.6, '#ffb3cf', 3.4)}
      <path class="brows" d="M41.8 41.6 q6.4 -5.2 13.6 -3 M64.6 38.6 q7.2 -2.2 13.6 3" stroke="#1e120c" stroke-width="4" fill="none" stroke-linecap="round"/>
      ${EYE(49, -1)}${EYE(71, 1)}
      <path d="M58.4 61.4 q1.6 2 3.2 0" stroke="#a8673f" stroke-width="1.7" fill="none" stroke-linecap="round"/>
      <ellipse cx="40.6" cy="63" rx="5.4" ry="3.2" fill="#f2788e" opacity=".3"/><ellipse cx="79.4" cy="63" rx="5.4" ry="3.2" fill="#f2788e" opacity=".3"/>
      <circle cx="39" cy="62" r=".9" fill="#fff" opacity=".7"/><circle cx="81" cy="62" r=".9" fill="#fff" opacity=".7"/>
      <path class="mClosed" d="M53.6 66.6 Q60 71.6 66.4 66.6" stroke="#8a3a2e" stroke-width="2.1" fill="none" stroke-linecap="round"/>
      <g class="mOpen"><path d="M53.6 65.6 Q60 64.4 66.4 65.6 Q66 75 60 75 Q54 75 53.6 65.6 Z" fill="#7a2a22" stroke="${OL}" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M55 66 Q60 65.2 65 66 L64.6 68 Q60 67.4 55.4 68 Z" fill="#fff"/><ellipse cx="60" cy="72.4" rx="3.6" ry="1.9" fill="#ff8fa3"/></g>
    </g>
    ${ARM('armL', 40, 1)}${ARM('armR', 80, -1)}
    <g class="duaH" opacity="0"><path transform="rotate(-15 54.6 111)" d="M49.6 111 Q49.0 99 51.0 95.4 Q54.6 92.4 58.2 95.4 Q60.2 99 59.6 111 Q54.6 113.6 49.6 111 Z" fill="${SK}" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/><path transform="rotate(-15 54.6 111)" d="M52.8 96.6 L52.8 100.4 M56.4 96.6 L56.4 100.4" stroke="${SKD}" stroke-width=".9" stroke-linecap="round"/><path transform="rotate(15 65.4 111)" d="M60.4 111 Q59.8 99 61.8 95.4 Q65.4 92.4 69.0 95.4 Q71.0 99 70.4 111 Q65.4 113.6 60.4 111 Z" fill="${SK}" stroke="${OL}" stroke-width="1.2" stroke-linejoin="round"/><path transform="rotate(15 65.4 111)" d="M63.6 96.6 L63.6 100.4 M67.2 96.6 L67.2 100.4" stroke="${SKD}" stroke-width=".9" stroke-linecap="round"/></g>
  </g></svg>`;

  const LEAD = 0.7, GAP = 0.35, TAIL = 0.7, OUT = 0.4;
  // نغمة القناة: [تردد، بداية، مدة] — نفسها في التطبيق (WebAudio) وفي التصدير (تتولّد بالكود)
  const JINGLE = [[523.25, 0, 0.16], [659.25, 0.15, 0.16], [783.99, 0.3, 0.16], [1046.5, 0.46, 0.5], [783.99, 0.62, 0.12], [1046.5, 0.76, 0.6]];
  const THEMES = {
    letter: { a: '#7cc8ff', b: '#e4f6ff', g: '#93d67f', h: '#74c47a', ac: '#ff8fb1' },
    number: { a: '#ffc98a', b: '#fff4dc', g: '#9bd48a', h: '#7cc47a', ac: '#5b8bd0' },
    en: { a: '#9be0c0', b: '#eefff5', g: '#8ed081', h: '#6fbf73', ac: '#b48cff' },
    colors: { a: '#b9c8ff', b: '#f1f4ff', g: '#93d67f', h: '#74c47a', ac: '#ffb347' },
    dua: { a: '#c4b2ff', b: '#f4efff', g: '#9ccf9a', h: '#7fbf8a', ac: '#ffd23f' },
    adab: { a: '#ffb9cb', b: '#fff0f4', g: '#9bd48a', h: '#7cc47a', ac: '#5b8bd0' },
    story: { a: '#ffc27a', b: '#fff1d6', g: '#93d67f', h: '#74c47a', ac: '#ff8fb1' },
    night: { a: '#23305c', b: '#5466a6', g: '#3f7560', h: '#356452', ac: '#ffd23f', night: 1 },
  };
  const SUPPORTED = ['letter', 'number', 'en', 'colors', 'dua', 'adab', 'story'];

  /* ───────────── الحلقة (كود بحت — يشتغل في المتصفح وفي نود) ───────────── */
  function episode(item, C, opt) {
    opt = opt || {};
    const T = item.type, x = item.target, shots = [], body = [];
    let theme = T, sub = '', emoji = '⭐';
    if (T === 'letter') {
      const L = C.ar_letters[+x || 0]; sub = 'حرف ' + L.name; emoji = L.emoji || '📝';   // (مراجعة المخرج) صورة كلمة الحرف بدل «abc» الإنجليزي
      body.push({ kind: 'big', big: L.letter, cap: L.name, side: { emoji: L.emoji, cap: L.word }, cues: ['ar/' + L.i], pose: 'point', cam: 'wide' });
      body.push({ kind: 'ask', big: L.letter, cap: L.name, cues: ['ar/' + L.i], wait: 2.6, pose: 'ask', cam: 'wide' });
      body.push({ kind: 'tiles', tiles: L.harakat.slice(0, 3), cap: 'الحركات', cues: [0, 1, 2].map((k) => 'syl/' + L.i + '_' + k), pose: 'count', cam: 'close' });
      body.push({ kind: 'tiles', tiles: L.madd, cap: 'المدود', cues: [0, 1, 2].map((k) => 'madd/' + L.i + '_' + k), pose: 'count', cam: 'close' });
      body.push({ kind: 'big', big: L.letter, cap: L.word, side: { emoji: L.emoji, cap: '' }, cues: ['ar/' + L.i], pose: 'point', cam: 'close' });
    } else if (T === 'number') {
      const N = C.numbers[+x || 0], em = C.count_emoji[N.n % C.count_emoji.length]; sub = 'الرقم ' + N.ar; emoji = '🔢';
      body.push({ kind: 'count', big: String(N.n), n: N.n, emoji: em, cap: N.ar, cues: ['num/ar' + N.n], lead: 1.1 + N.n * 0.2, pose: 'count', cam: 'wide' });
      body.push({ kind: 'ask', big: String(N.n), cap: N.ar, cues: ['num/ar' + N.n], wait: 2.6, pose: 'ask', cam: 'wide' });
      body.push({ kind: 'big', big: String(N.n), cap: N.en, ltr: 1, cues: ['num/en' + N.n], pose: 'point', cam: 'close' });
      body.push({ kind: 'count', big: String(N.n), n: N.n, emoji: em, cap: N.ar, cues: ['num/ar' + N.n], lead: 0.9, fast: 1, pose: 'point', cam: 'close' });
    } else if (T === 'en') {
      const L = C.en_letters[+x || 0]; sub = 'Letter ' + L.letter; emoji = '🔠';
      body.push({ kind: 'big', big: L.letter + L.lower, cap: L.word, side: { emoji: L.emoji, cap: L.ar }, ltr: 1, cues: ['en/' + L.i], pose: 'point', cam: 'wide' });
      body.push({ kind: 'ask', big: L.letter + L.lower, cap: L.word, ltr: 1, cues: ['en/' + L.i], wait: 2.6, pose: 'ask', cam: 'wide' });
      body.push({ kind: 'big', big: L.letter, cap: L.letter + ' · ' + L.lower, ltr: 1, cues: ['enn/' + L.i], pose: 'count', cam: 'close' });
      body.push({ kind: 'big', big: L.emoji, cap: L.word, side: { emoji: '', cap: L.ar }, ltr: 1, cues: ['en/' + L.i], pose: 'point', cam: 'close' });
    } else if (T === 'colors') {
      const n = C.colors.length, k0 = (+x || 0) % n; sub = 'نتعرّف على الألوان'; emoji = '🎨';
      for (let j = 0; j < 4; j++) {
        const k = (k0 + j) % n, c = C.colors[k];
        body.push({ kind: 'big', swatch: c.hex, cap: c.ar, cap2: c.en, cues: ['color/ar' + k, 'color/en' + k], pose: j % 2 ? 'count' : 'point', cam: j % 2 ? 'close' : 'wide' });
      }
    } else if (T === 'dua') {
      const d = C.duas.find((q) => q.id === x) || C.duas[0]; sub = d.when; emoji = '🤲';
      if (d.id === 'sleep') theme = 'night';
      body.push({ kind: 'text', emoji: d.emoji, title: d.when, text: d.text, foot: d.source, cues: ['dua/' + d.id], pose: 'dua', cam: 'wide' });
      body.push({ kind: 'text', emoji: '🤲', title: 'نقولها معاً', text: d.text, foot: d.source, cues: ['dua/' + d.id], pose: 'dua', cam: 'close' });
    } else if (T === 'adab') {
      const a = C.adab.find((q) => q.id === x) || C.adab[0]; sub = a.title; emoji = '🌸';
      body.push({ kind: 'text', emoji: a.pics || a.emoji, title: a.title, text: a.text, foot: a.source, cues: ['adab/' + a.id], pose: 'point', cam: 'wide' });
      body.push({ kind: 'text', emoji: a.emoji, title: 'نقولها معاً', text: a.text, foot: a.source, cues: ['adab/' + a.id], pose: 'count', cam: 'close' });
    } else if (T === 'story') {
      const s = C.stories.find((q) => q.id === x) || C.stories[0]; sub = s.title; emoji = '📖';
      body.push({ kind: 'title', emoji: s.emoji, name: 'حكاية', sub: s.title, cues: ['story/' + s.id + '_t'], pose: 'wave', cam: 'wide', min: 2.6 });
      s.parts.forEach((p, k) => {
        if (p.text) body.push({ kind: 'text', emoji: p.pic || s.emoji, text: p.text, hl: 1, cues: ['story/' + s.id + '_' + k], pose: k % 2 ? 'idle' : 'point', cam: k % 2 ? 'close' : 'wide' });
        // الآية: نصّها من البيانات كما هو، وصوتها تلاوة القارئ فقط (التصدير بيتخطّاها لو التلاوة مش على الجهاز)
        else if (p.quran) body.push({ kind: 'quran', text: p.quran, foot: p.ref, cues: [{ ayah: [p.s, p.a] }], min: 6, pose: 'dua', cam: 'close' });
      });
      body.push({ kind: 'text', emoji: '💡', title: 'العِبرة', text: s.lesson, cues: ['story/' + s.id + '_l'], pose: 'point', cam: 'close' });
    } else return null;
    const name = item.name || '';
    if (opt.ident !== false) shots.push({ kind: 'logo', min: 3.4, lead: 1.4, pose: 'wave', cam: 'wide', jingle: 1, cues: opt.welcome ? ['ui/welcome'] : [] });
    if (T !== 'story') shots.push({ kind: 'title', emoji: emoji, name: name, sub: sub, min: 2.4, pose: 'wave', cam: 'wide', cues: [] });
    body.forEach((b) => shots.push(b));
    if (T === 'letter' || T === 'number' || T === 'en' || T === 'colors') {
      shots.push({ kind: 'cheer', text: 'أحسنت!', cues: ['ui/' + (opt.praise || 'bravo')], pose: 'cheer', cam: 'sedra', min: 2.8 });
    }
    if (opt.outro !== false) shots.push({ kind: 'logo', bye: 1, min: 2.8, pose: 'wave', cam: 'wide', jingle: 1, cues: [] });
    return { type: T, theme: theme, name: name, sub: sub, shots: shots };
  }

  // الجدول الزمني للتصدير: مدة كل صوت معروفة (durOf بالثواني) ← بداية كل لقطة وكل صوت
  function timeline(ep, durOf) {
    let at = 0;
    const shots = ep.shots.map((sh) => {
      let c = sh.lead || LEAD;
      const cues = (sh.cues || []).map((key) => { const d = durOf(key); const r = { key: key, at: c, dur: d }; c += d + GAP; return r; });
      const dur = Math.max(sh.min || 2, cues.length ? c - GAP + TAIL + (sh.wait || 0) : 0) + OUT;   // wait = سكتة المشاركة بعد الصوت
      const r = { start: at, dur: dur, cues: cues };
      at += dur;
      return r;
    });
    return { shots: shots, total: at };
  }
  // حالة الرسم عند الزمن T (ثواني من أول الحلقة)
  function stateAt(tl, T) {
    let si = tl.shots.length - 1;
    for (let k = 0; k < tl.shots.length; k++) if (T < tl.shots[k].start + tl.shots[k].dur) { si = k; break; }
    const s = tl.shots[si], t = Math.max(0, T - s.start);
    let cue = -1, ct = 0, cd = 0, n = 0;
    s.cues.forEach((c, k) => { if (t >= c.at) { n = k + 1; if (t < c.at + c.dur) { cue = k; ct = t - c.at; cd = c.dur; } } });
    return { si: si, t: t, o: Math.max(0, Math.min(1, (t - (s.dur - OUT)) / OUT)), cue: cue, ct: ct, cd: cd, n: n, gt: T };
  }

  /* ───────────── الرسم ───────────── */
  const CSS = [
    '.stg-fit{position:relative;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:22px;background:#bfe6ff}',
    '.stg{position:absolute;left:0;top:0;width:1280px;height:720px;overflow:hidden;transform-origin:0 0;direction:rtl;font-family:var(--kids,"Baloo Bhaijaan 2","Segoe UI",sans-serif);color:#23313f;user-select:none;line-height:1.25}',
    '.stg *{box-sizing:border-box}',
    '.stg-cam{position:absolute;inset:0;will-change:transform}',
    '.stg-sky{position:absolute;inset:-60px}',
    '.stg-sun{position:absolute;left:96px;top:54px;width:120px;height:120px;border-radius:50%;background:#ffd95a;box-shadow:0 0 0 18px rgba(255,217,90,.28),0 0 0 40px rgba(255,217,90,.14)}',
    '.stg-sun.moon{background:#fff6cf;box-shadow:0 0 0 14px rgba(255,246,207,.16),inset -26px -6px 0 #e9dca4}',
    '.stg-tw{position:absolute;width:8px;height:8px;border-radius:50%;background:#fff}',
    '.stg-cloud{position:absolute;left:0;height:54px;border-radius:40px;background:#fff;opacity:.92}',
    '.stg-cloud::before,.stg-cloud::after{content:"";position:absolute;background:#fff;border-radius:50%}',
    '.stg-cloud::before{width:46%;height:150%;left:14%;top:-70%}.stg-cloud::after{width:36%;height:110%;right:14%;top:-44%}',
    '.stg-hill{position:absolute;border-radius:50%}',
    '.stg-ground{position:absolute;left:-80px;right:-80px;bottom:-60px;height:214px;border-radius:50% 50% 0 0/26% 26% 0 0}',
    '.stg-flower{position:absolute;font-size:34px;transform-origin:50% 100%}',
    '.stg-sedra{position:absolute;left:850px;top:150px;width:370px;height:530px}',
    '.stg-sedra svg{width:100%;height:100%;overflow:visible;display:block}',
    '.stoon g{transform-box:view-box}',
    '.stoon .whole{transform-origin:60px 160px}.stoon .head{transform-origin:60px 78px}',
    '.stoon .armL{transform-origin:40px 88px}.stoon .armR{transform-origin:80px 88px}',
    '.stoon .buns{transform-origin:60px 40px}',
    '.stoon .eye,.stoon .mOpen{transform-box:fill-box;transform-origin:center}',
    '.stg-board{position:absolute;left:84px;top:92px;width:760px;height:452px;border-radius:46px;background:#fff;box-shadow:0 16px 0 rgba(35,49,63,.13),0 0 0 9px rgba(255,255,255,.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px 38px;text-align:center;transform-origin:50% 60%}',
    '.stg-board.bare{background:none;box-shadow:none}',
    '.stg-board.scene{background:none;box-shadow:none;top:40px;height:470px;justify-content:center;gap:18px}',
    '.stg-board .props{display:flex;align-items:flex-end;justify-content:center;gap:30px;flex-wrap:nowrap;direction:ltr}',
    '.stg-board .pr{display:inline-block;line-height:1.05;transform-origin:50% 90%;filter:drop-shadow(0 14px 0 rgba(35,49,63,.16))}',
    '.stg-board .pill{font-size:40px;font-weight:800;color:#fff;background:rgba(35,49,63,.32);border-radius:40px;padding:4px 34px}',
    '.stg-board .ask{font-size:54px;font-weight:800;color:#fff;background:#d9488b;border-radius:44px;padding:6px 40px;box-shadow:0 8px 0 rgba(35,49,63,.16)}',
    '.stg-sub{position:absolute;left:40px;bottom:26px;width:780px;padding:14px 30px;border-radius:28px;background:rgba(255,255,255,.94);box-shadow:0 8px 0 rgba(35,49,63,.12);font-size:34px;font-weight:700;line-height:1.5;text-align:center;opacity:0}',
    '.stg-sub.l{font-size:30px}.stg-sub.xl{font-size:27px}.stg-sub .ft{font-size:22px;opacity:.6}',
    '.stg-board .row{display:flex;align-items:center;justify-content:center;gap:44px;width:100%}',
    '.stg-board .big{font-size:250px;font-weight:800;line-height:1.05;color:#23313f}',
    '.stg-board .big.sm{font-size:190px}',
    '.stg-board .sw{width:230px;height:230px;border-radius:50%;box-shadow:inset 0 -14px 0 rgba(0,0,0,.14),0 10px 0 rgba(35,49,63,.12)}',
    '.stg-board .side{display:flex;flex-direction:column;align-items:center;gap:2px;transform-origin:50% 70%}',
    '.stg-board .side .e{font-size:150px;line-height:1.1}.stg-board .side .c{font-size:54px;font-weight:700}',
    '.stg-board .cap{font-size:62px;font-weight:800}',
    '.stg-board .cap2{font-size:46px;font-weight:700;opacity:.75;direction:ltr}',
    '.stg-board .tiles{display:flex;gap:26px;justify-content:center;direction:rtl}',
    '.stg-board .tile{width:190px;height:210px;border-radius:34px;background:#f3f7fb;display:flex;align-items:center;justify-content:center;font-size:118px;font-weight:800;border:6px solid #e3ebf3}',
    '.stg-board .dots{display:grid;grid-template-columns:repeat(5,58px);gap:8px;direction:rtl}',
    '.stg-board .dots.many{grid-template-columns:repeat(10,44px);gap:6px}',
    '.stg-board .dot{font-size:46px;line-height:58px;height:58px}.stg-board .dots.many .dot{font-size:34px;line-height:44px;height:44px}',
    // (مراجعة المخرج) الحاجات اللي الطفل بيعدّها لازم تكون كبيرة جنب الرقم
    '.stg-board .dots.few{grid-template-columns:repeat(3,112px);gap:10px}.stg-board .dots.few.sq{grid-template-columns:repeat(2,112px)}.stg-board .dots.few .dot{font-size:96px;line-height:112px;height:112px}',
    '.stg-board .dots.mid{grid-template-columns:repeat(5,84px);gap:8px}.stg-board .dots.mid .dot{font-size:70px;line-height:84px;height:84px}',
    '.stg-board .te{font-size:86px;line-height:1.1}.stg-board .tt{font-size:50px;font-weight:800}',
    '.stg-board .tx{font-size:44px;font-weight:600;line-height:1.55}.stg-board .tx.l{font-size:36px}.stg-board .tx.xl{font-size:30px;line-height:1.5}',
    '.stg-board .qx{font-family:var(--quran,"Amiri Quran","Traditional Arabic",serif);font-size:46px;line-height:2}',
    '.stg-board .ft{font-size:24px;opacity:.6}',
    '.stg-board .lg1{font-size:150px;font-weight:800;color:#fff;text-shadow:0 8px 0 rgba(35,49,63,.2);line-height:1.1;transform-origin:50% 80%}',
    '.stg-board .lg2{font-size:54px;font-weight:700;color:#fff;background:rgba(35,49,63,.24);border-radius:40px;padding:4px 34px}',
    '.stg-board .ch{font-size:170px;font-weight:800;color:#fff;text-shadow:0 8px 0 rgba(35,49,63,.2)}',
    '.stg.ltr .big,.stg.ltr .cap{direction:ltr}',
    '.stg-conf{position:absolute;inset:0;pointer-events:none}',
    '.stg-conf i{position:absolute;left:0;top:0;width:18px;height:26px;border-radius:5px}',
    '.stg-lt{position:absolute;right:38px;top:22px;display:flex;align-items:stretch;border-radius:22px;overflow:hidden;box-shadow:0 8px 0 rgba(35,49,63,.14);font-weight:800}',
    '.stg-lt b{padding:6px 22px;font-size:30px;color:#fff}.stg-lt span{padding:6px 22px;font-size:28px;background:#fff}',
    '.stg-bug{position:absolute;left:30px;top:26px;padding:4px 20px;border-radius:30px;background:rgba(255,255,255,.86);font-size:26px;font-weight:800;box-shadow:0 4px 0 rgba(35,49,63,.1)}',
    '.stg-wipe{position:absolute;inset:0;pointer-events:none}',
    '.stg-wipe i{position:absolute;top:-10%;height:120%;width:124%;left:-12%}',
  ].join(' ');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cl = (x) => Math.max(0, Math.min(1, x));
  // تقسيم سلسلة إيموجي لصور منفصلة (🌧️🌊⛰️ ← ٣) — بيحترم المحدّدات والوصلات
  const splitPics = (x) => { x = String(x || ''); try { if (typeof Intl !== 'undefined' && Intl.Segmenter) return Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(x), (g) => g.segment).filter((g) => g.trim()); } catch (e) { /* قديم */ } return Array.from(x).filter((g) => g.trim() && g !== '️'); };
  const ease = (x) => { x = cl(x); return x * x * (3 - 2 * x); };
  const back = (x) => { x = cl(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };   // بيعدّي الهدف شوية ويرجع
  const rnd = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  function create(host) {
    const doc = host.ownerDocument;
    if (!doc.getElementById('stg-css')) { const st = doc.createElement('style'); st.id = 'stg-css'; st.textContent = CSS; doc.head.appendChild(st); }
    host.classList.add('stg-fit');
    const tws = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => '<i class="stg-tw" style="left:' + (60 + rnd(k) * 1160).toFixed(0) + 'px;top:' + (30 + rnd(k + 20) * 250).toFixed(0) + 'px"></i>').join('');
    const fl = ['🌷', '🌼', '🌸', '🌼', '🌷'].map((f, k) => '<span class="stg-flower" style="left:' + [40, 250, 610, 860, 1200][k] + 'px;bottom:' + [58, 22, 44, 14, 50][k] + 'px">' + f + '</span>').join('');
    const cf = Array.from({ length: 44 }, (_, k) => '<i style="background:' + ['#ff8fb1', '#ffd23f', '#7fd6a8', '#b48cff', '#5b8bd0', '#ffb347'][k % 6] + '"></i>').join('');
    host.innerHTML = '<div class="stg"><div class="stg-cam"><div class="stg-sky"></div><div class="stg-sun"></div>' + tws +
      '<div class="stg-cloud" style="top:70px;width:210px"></div><div class="stg-cloud" style="top:170px;width:150px"></div><div class="stg-cloud" style="top:36px;width:120px"></div>' +
      '<div class="stg-hill" style="left:-160px;bottom:60px;width:760px;height:330px"></div><div class="stg-hill" style="right:-200px;bottom:40px;width:900px;height:380px"></div>' +
      '<div class="stg-ground"></div>' + fl + '<div class="stg-board"></div>' +
      '<div class="stg-sedra">' + TOON.replace('class="toon"', 'class="stoon"') + '</div></div>' +
      '<div class="stg-conf">' + cf + '</div><div class="stg-sub"></div><div class="stg-lt"><b></b><span></span></div><div class="stg-bug">⭐ قناة سدرة</div>' +
      '<div class="stg-wipe"><i></i><i></i></div></div>';
    const q = (s) => host.querySelector(s), qa = (s) => Array.from(host.querySelectorAll(s));
    const stg = q('.stg'), cam = q('.stg-cam'), board = q('.stg-board'), subEl = q('.stg-sub'), lt = q('.stg-lt'), bug = q('.stg-bug'), conf = q('.stg-conf');
    const sky = q('.stg-sky'), sun = q('.stg-sun'), clouds = qa('.stg-cloud'), hills = qa('.stg-hill'), ground = q('.stg-ground'), tw = qa('.stg-tw'), flowers = qa('.stg-flower');
    const wipes = qa('.stg-wipe i'), bits = qa('.stg-conf i');
    const R = { whole: q('.stoon .whole'), head: q('.stoon .head'), armL: q('.stoon .armL'), armR: q('.stoon .armR'), eyes: qa('.stoon .eye'), looks: qa('.stoon .look'), brows: q('.stoon .brows'), buns: q('.stoon .buns'), mO: q('.stoon .mOpen'), duaH: q('.stoon .duaH'), mC: q('.stoon .mClosed') };
    let cur = null, curEp = null, prevArm = [14, -14], arm = [14, -14], ltAt = null, parts = {}, poseT = 0, lastPose = null, lastShot = null;

    function fit() { const w = host.clientWidth || 1280; stg.style.transform = 'scale(' + (w / 1280) + ')'; }
    fit();

    function theme(ep) {
      const th = THEMES[ep.theme] || THEMES.letter;
      sky.style.background = 'linear-gradient(' + th.a + ',' + th.b + ')';
      sun.className = 'stg-sun' + (th.night ? ' moon' : '');
      tw.forEach((e) => { e.style.display = th.night ? '' : 'none'; });
      clouds.forEach((e) => { e.style.opacity = th.night ? 0.25 : 0.92; });
      hills[0].style.background = th.h; hills[1].style.background = th.h; hills[1].style.filter = 'brightness(1.08)';
      ground.style.background = th.g;
      wipes[0].style.background = th.ac; wipes[1].style.background = '#fff';
      lt.firstChild.style.background = th.ac;
      lt.firstChild.textContent = ep.name || 'قناة سدرة'; lt.lastChild.textContent = ep.sub || '';
      ltAt = null;
    }
    function setup(sh, ep) {
      const k = sh.kind;
      board.className = 'stg-board' + (k === 'logo' || k === 'title' || k === 'cheer' ? ' bare' : k === 'text' ? ' scene' : '');
      subEl.className = 'stg-sub'; subEl.innerHTML = ''; poseT = 0; lastPose = null;
      stg.classList.toggle('ltr', !!sh.ltr);
      let h = '';
      if (k === 'logo') h = '<div class="lg1">' + (sh.bye ? 'إلى اللقاء 👋' : 'قناة سدرة') + '</div><div class="lg2">' + (sh.bye ? 'نراكم في حلقة جديدة' : 'نلعب · نتعلّم · نكبر') + '</div>';
      else if (k === 'title') h = '<div class="te" style="font-size:150px">' + esc(sh.emoji) + '</div><div class="lg1" style="font-size:112px">' + esc(sh.name || ep.name) + '</div><div class="lg2">' + esc(sh.sub || ep.sub) + '</div>';
      else if (k === 'cheer') h = '<div class="ch">' + esc(sh.text) + '</div><div class="te">🌟🌟🌟</div>';
      else if (k === 'big') {
        h = '<div class="row">' + (sh.swatch ? '<div class="sw" style="background:' + esc(sh.swatch) + '"></div>' : '<div class="big' + (String(sh.big).length > 1 ? ' sm' : '') + '">' + esc(sh.big) + '</div>') +
          (sh.side ? '<div class="side"><span class="e">' + esc(sh.side.emoji) + '</span><span class="c">' + esc(sh.side.cap) + '</span></div>' : '') + '</div><div class="cap">' + esc(sh.cap) + '</div>' +
          (sh.cap2 ? '<div class="cap2">' + esc(sh.cap2) + '</div>' : '');
      } else if (k === 'tiles') h = '<div class="cap" style="font-size:44px;opacity:.7">' + esc(sh.cap) + '</div><div class="tiles">' + sh.tiles.map((x) => '<div class="tile">' + esc(x) + '</div>').join('') + '</div>';
      else if (k === 'count') {
        h = '<div class="row"><div class="big sm">' + esc(sh.big) + '</div><div class="dots' + (sh.n > 10 ? ' many' : sh.n > 5 ? ' mid' : sh.n === 4 ? ' few sq' : ' few') + '">' +
          Array.from({ length: sh.n }, () => '<span class="dot">' + esc(sh.emoji) + '</span>').join('') + '</div></div><div class="cap">' + esc(sh.cap) + '</div>';
      } else if (k === 'text') {
        // (مراجعة المخرج) مشهد مش سبّورة: صور الصفحة أشياء كبيرة في المكان نفسه، والكلام ترجمة صغيرة تحت —
        // الطفل في سن ٣–٦ مش بيقرا، فالشاشة للصورة وسدرة، والنص للأهل
        const pr = splitPics(sh.emoji), fs = [0, 230, 180, 150, 128][Math.min(pr.length, 4)] || 110;
        h = (sh.title ? '<div class="pill">' + esc(sh.title) + '</div>' : '') +
          '<div class="props">' + pr.map((x) => '<span class="pr" style="font-size:' + fs + 'px">' + esc(x) + '</span>').join('') + '</div>';
        const n = sh.text.length;
        subEl.className = 'stg-sub' + (n > 150 ? ' xl' : n > 90 ? ' l' : '');
        subEl.innerHTML = '<div class="sx">' + sh.text.split(' ').map((w) => '<span>' + esc(w) + '</span>').join(' ') + '</div>' + (sh.foot ? '<div class="ft">' + esc(sh.foot) + '</div>' : '');
      } else if (k === 'ask') {
        h = '<div class="big' + (String(sh.big).length > 1 ? ' sm' : '') + '">' + esc(sh.big) + '</div><div class="ask">👂 دورك! قولها معايا</div>';
      } else if (k === 'quran') h = '<div class="qx">' + esc(sh.text) + '</div><div class="ft">' + esc(sh.foot) + '</div>';
      board.innerHTML = h;
      parts = { side: board.querySelector('.side'), tiles: Array.from(board.querySelectorAll('.tile')), dots: Array.from(board.querySelectorAll('.dot')),
        words: Array.from(subEl.querySelectorAll('.sx span')), kids: Array.from(board.children),
        props: Array.from(board.querySelectorAll('.pr')), ask: board.querySelector('.ask'), pill: board.querySelector('.pill') };
      prevArm = arm.slice();
    }

    function draw(s) {
      const ep = s.ep, sh = ep.shots[s.si];
      if (curEp !== ep) { curEp = ep; cur = null; theme(ep); }
      if (cur !== sh) { cur = sh; setup(sh, ep); }
      const t = s.t, gt = s.gt, o = s.o || 0, k = sh.kind, th = THEMES[ep.theme] || THEMES.letter;
      const content = !(k === 'logo' || k === 'title' || k === 'cheer');
      // الكاميرا: دخول هادي + زاوية اللقطة (واسعة / قريبة من اللوحة / قريبة من سدرة)
      const push = 1 + 0.04 * ease(t / 7);
      const scene = k === 'text';
      const c = scene ? [(760 - 60 * ease(t / 9)).toFixed(0) + 'px 360px', sh.cam === 'wide' ? 1.04 : 1.1] : sh.cam === 'close' ? ['440px 330px', 1.13] : sh.cam === 'sedra' ? ['900px 420px', 1.22] : ['640px 400px', 1];
      cam.style.transformOrigin = c[0]; cam.style.transform = 'scale(' + (c[1] * push).toFixed(4) + ')';
      // الخلفية الحيّة
      clouds.forEach((e, j) => { const x = ((j * 470 + 120 + gt * (9 + j * 5)) % 1640) - 240; e.style.transform = 'translateX(' + x.toFixed(1) + 'px)'; });
      sun.style.transform = 'scale(' + (1 + 0.035 * Math.sin(gt * 1.6)).toFixed(4) + ')';
      if (th.night) tw.forEach((e, j) => { e.style.opacity = (0.45 + 0.5 * Math.sin(gt * (1.4 + j * 0.3) + j)).toFixed(2); });
      flowers.forEach((e, j) => { e.style.transform = 'rotate(' + (Math.sin(gt * 1.3 + j * 1.7) * 7).toFixed(2) + 'deg)'; });

      // سدرة: تنفّس، رمش منتظم (العين مفتوحة كاملة بين الرمشات)، فم على مستوى الصوت، ودراعات حسب الوضع
      // (مراجعة المخرج 2026-11-15) حركة أغنى: نقل وزن بطيء، ضغطة بعد الهبوط، التوكتين بيتأخروا ورا الراس (حركة تابعة)،
      // الدراع بتتجاوز هدفها شوية وترجع، ووضع «دورك»: إيدها على ودنها وهي مستنية الطفل يرد
      const lvl = s.level || 0;
      const pose = sh.pose === 'ask' ? (s.cue >= 0 || !s.n ? 'point' : 'ear') : sh.pose || 'idle';
      if (pose !== lastPose) { if (lastPose !== null && cur === lastShot) { prevArm = arm.slice(); poseT = t; } lastPose = pose; lastShot = cur; }
      const hop = t > 0.35 && t < 0.8 ? -Math.sin((t - 0.35) / 0.45 * Math.PI) * 6 : 0;
      const land = t > 0.8 && t < 1.1 ? Math.sin((t - 0.8) / 0.3 * Math.PI) : 0;
      const jump = pose === 'cheer' ? -Math.abs(Math.sin(t * 6.2)) * 11 : hop;
      const cueBump = s.cue >= 0 ? Math.exp(-s.ct * 7) : 0;
      const sway = Math.sin(gt * 0.75), breath = Math.sin(gt * 2.3);
      const sq = pose === 'cheer' ? (Math.abs(Math.sin(t * 6.2)) < 0.22 ? 0.04 : -0.015) : land * 0.045;
      R.whole.style.transform = 'translate(' + (sway * 1.6).toFixed(2) + 'px,' + (jump + breath * 0.9 - (pose === 'count' ? cueBump * 4 : 0)).toFixed(2) + 'px) rotate(' + (sway * 1.2).toFixed(2) + 'deg) scale(' +
        (1 + sq * 0.7).toFixed(4) + ',' + (1 - sq + breath * 0.006).toFixed(4) + ')';
      const tilt = pose === 'dua' ? -3 : pose === 'point' || pose === 'count' ? -5 : pose === 'ear' ? 8 : 0;
      const hA = (x) => Math.sin(x * 1.35) * 2.6 + lvl * Math.sin(x * 10.5) * 1.8 - Math.sin(x * 0.75) * 1.1;
      R.head.style.transform = 'rotate(' + (tilt * (poseT > 0 ? ease((t - poseT) / 0.45) : 1) + hA(gt)).toFixed(2) + 'deg)';
      const lagA = (hA(gt) - hA(gt - 0.22)) * -2.4;
      R.buns.style.transform = 'rotate(' + Math.max(-6, Math.min(6, lagA)).toFixed(2) + 'deg) translateY(' + (-hop * 0.4 + land * 1.8 + breath * 0.3).toFixed(2) + 'px)';
      const bp = (gt + 0.9) % 3.7, blink = bp < 0.13 || (bp > 0.3 && bp < 0.4 && Math.floor((gt + 0.9) / 3.7) % 3 === 1);
      R.eyes.forEach((e) => { e.style.transform = 'scaleY(' + (blink ? 0.08 : pose === 'cheer' ? 1.06 : 1) + ')'; });
      // النظرة: بتبص على اللوحة وهي بتشاور أو بتعدّ، وغير كده نقلات صغيرة كل ثانية ونص (محسوبة من الزمن فالإطار ثابت)
      const sk = Math.floor(gt / 1.6), toBoard = pose === 'point' || pose === 'count';
      const lx = toBoard ? -1.5 + (rnd(sk) - 0.5) * 0.5 : pose === 'dua' || pose === 'ear' ? 0 : (rnd(sk) - 0.5) * 1.8;
      const ly = pose === 'dua' ? -0.6 : pose === 'ear' ? 0.4 : (rnd(sk + 40) - 0.5) * 0.9;
      R.looks.forEach((e) => { e.style.transform = 'translate(' + lx.toFixed(2) + 'px,' + ly.toFixed(2) + 'px)'; });
      R.brows.style.transform = 'translateY(' + (-(lvl * 1.4) - (pose === 'cheer' ? 1.6 : pose === 'dua' ? 0.8 : pose === 'ear' ? 1.8 : 0) - cueBump * 0.8).toFixed(2) + 'px)';
      const m = pose === 'cheer' ? Math.max(lvl, 0.55) : lvl;
      R.mO.style.opacity = m > 0.1 ? 1 : 0; R.mC.style.opacity = m > 0.1 ? 0 : 1;
      R.mO.style.transform = 'scale(' + (0.62 + 0.5 * m).toFixed(3) + ',' + (0.3 + 1.05 * m).toFixed(3) + ')';
      let L = 14 + Math.sin(gt * 1.9) * 2, Rr = -14 - Math.sin(gt * 1.9 + 1) * 2;
      if (pose === 'wave') Rr = -150 + Math.sin(gt * 10.5) * 20;
      else if (pose === 'point') L = 102 + Math.sin(gt * 2.6) * 5;
      else if (pose === 'count') L = 96 + cueBump * 26 + Math.sin(gt * 2.6) * 3;
      else if (pose === 'cheer') { L = 158 + Math.sin(gt * 13) * 14; Rr = -158 - Math.sin(gt * 13) * 14; }
      else if (pose === 'dua') { L = -38; Rr = 38; }
      else if (pose === 'ear') { Rr = -150 + Math.sin(gt * 3) * 3; L = 18; }
      const kb = back((t - poseT) / 0.5);   // تجاوز بسيط ورجوع (follow-through)
      arm = [prevArm[0] + (L - prevArm[0]) * kb, prevArm[1] + (Rr - prevArm[1]) * kb];
      R.armL.style.transform = 'rotate(' + arm[0].toFixed(2) + 'deg)'; R.armR.style.transform = 'rotate(' + arm[1].toFixed(2) + 'deg)';
      // كفّين الدعاء: بيظهروا بعد ما الدراعين يوصلوا، وبيتهزّوا هزّة خفيفة مع الكلام
      R.duaH.style.opacity = pose === 'dua' ? cl((t - poseT - 0.3) / 0.25).toFixed(3) : '0';
      R.duaH.style.transform = pose === 'dua' ? 'translateY(' + (-lvl * 0.8).toFixed(2) + 'px)' : 'none';

      // اللوحة: بتنطّ لمكانها بعد ما الستارة تكشف
      const pop = back((t - 0.28) / 0.5);
      board.style.opacity = cl((t - 0.24) / 0.15);
      board.style.transform = content && !scene ? 'scale(' + (0.6 + 0.4 * pop).toFixed(4) + ') rotate(' + ((1 - cl((t - 0.28) / 0.5)) * -4).toFixed(2) + 'deg)' : 'none';
      if (!content) {
        parts.kids.forEach((e, j) => {
          const p = back((t - 0.3 - j * 0.28) / 0.5), beat = k === 'cheer' && j === 0 ? Math.abs(Math.sin(t * 6.2)) * 0.06 : 0;
          e.style.opacity = cl((t - 0.3 - j * 0.28) / 0.12);
          e.style.transform = 'translateY(' + ((1 - p) * 70).toFixed(1) + 'px) scale(' + (0.7 + 0.3 * p + beat).toFixed(4) + ')';
        });
      }
      if (k === 'big' && parts.side) {
        const done = s.n > 1 || (s.n === 1 && s.cue < 0);
        const shown = done ? 1 : s.cue === 0 ? back((s.ct - Math.min(s.cd * 0.42, 1.4)) / 0.45) : 0;
        parts.side.style.opacity = shown > 0.02 ? 1 : 0;
        parts.side.style.transform = 'scale(' + Math.max(0.01, shown).toFixed(4) + ') rotate(' + (Math.sin(gt * 3) * 3).toFixed(2) + 'deg)';
      }
      parts.tiles.forEach((e, j) => {
        const on = s.cue === j, done = j < s.n;
        e.style.opacity = on || done ? 1 : 0.42;
        e.style.transform = 'scale(' + (on ? 1.06 + 0.16 * Math.exp(-s.ct * 5) : done ? 1 : 0.92).toFixed(4) + ')';
        e.style.borderColor = on ? th.ac : '#e3ebf3'; e.style.background = on ? '#fff8e1' : '#f3f7fb';
      });
      parts.dots.forEach((e, j) => {
        const p = back((t - (sh.fast ? 0.5 + j * 0.05 : 0.85 + j * 0.2)) / 0.3);
        e.style.opacity = p > 0.01 ? 1 : 0; e.style.transform = 'scale(' + Math.max(0.01, p).toFixed(4) + ')';
      });
      // المشهد: كل صورة بتنطّ لوحدها بالتتابع وبعدين تتهزّ هزّة خفيفة كأنها عايشة
      parts.props.forEach((e, j) => {
        const p = back((t - 0.4 - j * 0.32) / 0.55), bob = Math.sin(gt * 1.7 + j * 1.9);
        e.style.opacity = p > 0.01 ? 1 : 0;
        e.style.transform = 'translateY(' + ((1 - p) * 90 + bob * 6).toFixed(1) + 'px) scale(' + Math.max(0.01, p).toFixed(4) + ') rotate(' + (bob * 3).toFixed(2) + 'deg)';
      });
      if (parts.pill) parts.pill.style.transform = 'translateY(' + ((1 - back((t - 0.3) / 0.45)) * -60).toFixed(1) + 'px)';
      // الترجمة: تطلع من تحت بعد ما الصور تنزل
      const sp = scene ? ease((t - 0.55) / 0.35) : 0;
      subEl.style.opacity = sp.toFixed(3); subEl.style.transform = 'translateY(' + ((1 - sp) * 40).toFixed(1) + 'px)';
      // «دورك»: الشارة بتنبض وقت السكوت بس (الطفل بيرد)
      if (parts.ask) {
        const wait = s.n > 0 && s.cue < 0;
        parts.ask.style.opacity = wait ? 1 : 0;
        parts.ask.style.transform = 'scale(' + (wait ? 1 + 0.06 * Math.sin(gt * 6) : 0.6).toFixed(4) + ')';
      }
      if (parts.words.length) {
        const upto = s.cue >= 0 ? Math.floor(cl(s.ct / Math.max(0.1, s.cd)) * parts.words.length) : -1;
        parts.words.forEach((e, j) => { e.style.color = j <= upto ? '#d9488b' : '#23313f'; });
      }
      // النجوم الورقية في لقطة الفرحة
      const cheer = k === 'cheer';
      conf.style.display = cheer ? '' : 'none';
      if (cheer) {
        bits.forEach((e, j) => {
          const tt = Math.max(0, t - 0.25 - rnd(j) * 0.7);
          e.style.opacity = tt > 0 ? 1 : 0;
          e.style.transform = 'translate(' + (rnd(j + 50) * 1280 + Math.sin(tt * 3 + j) * 36).toFixed(1) + 'px,' + (-50 + tt * (250 + rnd(j + 99) * 230)).toFixed(1) + 'px) rotate(' + (tt * (200 + rnd(j + 7) * 300)).toFixed(0) + 'deg)';
        });
      }
      // شريط الاسم السفلي: يدخل مع أول لقطة محتوى ويفضل
      if (content && ltAt === null) ltAt = gt - t;
      const lp = content && ltAt !== null ? back((gt - ltAt - 0.55) / 0.5) : 0;
      lt.style.opacity = content ? cl((gt - ltAt - 0.5) / 0.15) : 0; lt.style.transform = 'translateX(' + ((1 - lp) * 420).toFixed(1) + 'px)';
      bug.style.opacity = k === 'logo' ? 0 : 1;
      // القطع بين اللقطات: ستارتين (لون البرنامج + أبيض) بيمسحوا الشاشة — يغطّوا في آخر اللقطة ويكشفوا أول اللي بعدها
      wipes.forEach((e, j) => {
        const x = o > 0 ? 126 * (1 - ease((o - j * 0.12) / 0.88)) : -126 * ease((t - (1 - j) * 0.1) / 0.36);
        e.style.transform = 'translateX(' + x.toFixed(2) + '%)';
      });
    }
    return { draw: draw, fit: fit, el: host };
  }

  const api = { TOON: TOON, JINGLE: JINGLE, SUPPORTED: SUPPORTED, LEAD: LEAD, GAP: GAP, TAIL: TAIL, OUT: OUT, episode: episode, timeline: timeline, stateAt: stateAt, create: create };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.SedraStage = api;
})(typeof window !== 'undefined' ? window : globalThis);
