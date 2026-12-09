// 한글 2벌식·영문 QWERTY 자판 정보와 '눌러야 할 글쇠' 계산
// 타수(CPM)는 자소 단위로 센다. 예) '값' = ㄱ,ㅏ,ㅂ,ㅅ → 4타

// ---------------------------------------------------------------- 자모 분해
const JONG_LIST = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const VOWEL_LIST = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
const COMPLEX_VOWEL = { 'ㅘ': ['ㅗ', 'ㅏ'], 'ㅙ': ['ㅗ', 'ㅐ'], 'ㅚ': ['ㅗ', 'ㅣ'], 'ㅝ': ['ㅜ', 'ㅓ'], 'ㅞ': ['ㅜ', 'ㅔ'], 'ㅟ': ['ㅜ', 'ㅣ'], 'ㅢ': ['ㅡ', 'ㅣ'] };
const COMPLEX_FINAL = { 'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'] };

export function isSyllable(ch) {
  const c = ch.codePointAt(0);
  return c >= 0xac00 && c <= 0xd7a3;
}
export function isCompatJamo(ch) {
  const c = ch.codePointAt(0);
  return c >= 0x3131 && c <= 0x318e;
}

/** 한 글자를 자소 배열로. 한글 음절·겹자모는 여러 개로 풀린다. 그 밖의 글자는 [그 글자]. */
export function toJamo(ch) {
  if (isSyllable(ch)) {
    const c = ch.codePointAt(0) - 0xac00;
    const L = Math.floor(c / 588);
    const V = Math.floor((c % 588) / 28);
    const T = c % 28;
    const out = [String.fromCharCode(0x1100 + L)];
    out[0] = CHOSEONG[L];
    const vowel = VOWEL_LIST[V];
    out.push(...(COMPLEX_VOWEL[vowel] ?? [vowel]));
    const fin = JONG_LIST[T];
    if (fin) out.push(...(COMPLEX_FINAL[fin] ?? [fin]));
    return out;
  }
  if (isCompatJamo(ch)) return COMPLEX_VOWEL[ch] ?? COMPLEX_FINAL[ch] ?? [ch];
  return [ch];
}

// 초성 19자 (호환 자모)
const CHOSEONG = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** 문자열 전체의 자소 배열 */
export function toJamoSeq(text) {
  const out = [];
  for (const ch of text) out.push(...toJamo(ch));
  return out;
}

/** 자소 수 (타수 계산용) */
export function jamoCount(text) {
  return toJamoSeq(text).length;
}

// ---------------------------------------------------------------- 글쇠 대응
// 한글 2벌식: 자모 → 키 (shift 는 쌍자음·ㅒ·ㅖ)
export const KO_KEY = {
  'ㅂ': ['q', 0], 'ㅃ': ['q', 1], 'ㅈ': ['w', 0], 'ㅉ': ['w', 1], 'ㄷ': ['e', 0], 'ㄸ': ['e', 1], 'ㄱ': ['r', 0], 'ㄲ': ['r', 1],
  'ㅅ': ['t', 0], 'ㅆ': ['t', 1], 'ㅛ': ['y', 0], 'ㅕ': ['u', 0], 'ㅑ': ['i', 0], 'ㅐ': ['o', 0], 'ㅒ': ['o', 1], 'ㅔ': ['p', 0], 'ㅖ': ['p', 1],
  'ㅁ': ['a', 0], 'ㄴ': ['s', 0], 'ㅇ': ['d', 0], 'ㄹ': ['f', 0], 'ㅎ': ['g', 0], 'ㅗ': ['h', 0], 'ㅓ': ['j', 0], 'ㅏ': ['k', 0], 'ㅣ': ['l', 0],
  'ㅋ': ['z', 0], 'ㅌ': ['x', 0], 'ㅊ': ['c', 0], 'ㅍ': ['v', 0], 'ㅠ': ['b', 0], 'ㅜ': ['n', 0], 'ㅡ': ['m', 0],
};

// 영문: 글자 → 키. shift 가 필요한 글자는 1
export const EN_KEY = {
  a: ['a', 0], b: ['b', 0], c: ['c', 0], d: ['d', 0], e: ['e', 0], f: ['f', 0], g: ['g', 0], h: ['h', 0], i: ['i', 0], j: ['j', 0],
  k: ['k', 0], l: ['l', 0], m: ['m', 0], n: ['n', 0], o: ['o', 0], p: ['p', 0], q: ['q', 0], r: ['r', 0], s: ['s', 0], t: ['t', 0],
  u: ['u', 0], v: ['v', 0], w: ['w', 0], x: ['x', 0], y: ['y', 0], z: ['z', 0],
  1: ['1', 0], 2: ['2', 0], 3: ['3', 0], 4: ['4', 0], 5: ['5', 0], 6: ['6', 0], 7: ['7', 0], 8: ['8', 0], 9: ['9', 0], 0: ['0', 0],
  '-': ['-', 0], '=': ['=', 0], '[': ['[', 0], ']': [']', 0], '\\': ['\\', 0], ';': [';', 0], "'": ["'", 0], ',': [',', 0], '.': ['.', 0], '/': ['/', 0], '`': ['`', 0],
  A: ['a', 1], B: ['b', 1], C: ['c', 1], D: ['d', 1], E: ['e', 1], F: ['f', 1], G: ['g', 1], H: ['h', 1], I: ['i', 1], J: ['j', 1],
  K: ['k', 1], L: ['l', 1], M: ['m', 1], N: ['n', 1], O: ['o', 1], P: ['p', 1], Q: ['q', 1], R: ['r', 1], S: ['s', 1], T: ['t', 1],
  U: ['u', 1], V: ['v', 1], W: ['w', 1], X: ['x', 1], Y: ['y', 1], Z: ['z', 1],
  '!': ['1', 1], '@': ['2', 1], '#': ['3', 1], '$': ['4', 1], '%': ['5', 1], '^': ['6', 1], '&': ['7', 1], '*': ['8', 1], '(': ['9', 1], ')': ['0', 1],
  _: ['-', 1], '+': ['=', 1], '{': ['[', 1], '}': [']', 1], '|': ['\\', 1], ':': [';', 1], '"': ["'", 1], '<': [',', 1], '>': ['.', 1], '?': ['/', 1], '~': ['`', 1],
};

/** 자소 → {key, shift}. 없는 글자는 null */
export function koKeyOf(jamo) {
  return KO_KEY[jamo] ? { key: KO_KEY[jamo][0], shift: Boolean(KO_KEY[jamo][1]) } : null;
}
export function enKeyOf(ch) {
  const v = EN_KEY[ch] ?? EN_KEY[ch?.toLowerCase?.()];
  return v ? { key: v[0], shift: Boolean(v[1]) } : null;
}

/** 화면에 보여 줄 다음 글쇠 설명 */
export function keyLabel(ks) {
  if (!ks) return '';
  if (ks.label === ' ') return '스페이스';
  if (ks.label === '\n') return 'Enter';
  if (ks.shift) return `${ks.label} (Shift + ${ks.key.toUpperCase()})`;
  return `${ks.label} (${ks.key === ' ' ? 'Space' : ks.key.toUpperCase()})`;
}

// ---------------------------------------------------------------- 손가락
const FINGERS = {
  q: ['왼손', '새끼'], w: ['왼손', '약지'], e: ['왼손', '중지'], r: ['왼손', '검지'], t: ['왼손', '검지'],
  y: ['오른손', '검지'], u: ['오른손', '검지'], i: ['오른손', '중지'], o: ['오른손', '약지'], p: ['오른손', '새끼'],
  a: ['왼손', '새끼'], s: ['왼손', '약지'], d: ['왼손', '중지'], f: ['왼손', '검지'], g: ['왼손', '검지'],
  h: ['오른손', '검지'], j: ['오른손', '검지'], k: ['오른손', '중지'], l: ['오른손', '약지'], ';': ['오른손', '새끼'], "'": ['오른손', '새끼'],
  z: ['왼손', '새끼'], x: ['왼손', '약지'], c: ['왼손', '중지'], v: ['왼손', '검지'], b: ['왼손', '검지'],
  n: ['오른손', '검지'], m: ['오른손', '검지'], ',': ['오른손', '중지'], '.': ['오른손', '약지'], '/': ['오른손', '새끼'],
  ' ': ['엄지', '엄지'],
  1: ['왼손', '새끼'], 2: ['왼손', '약지'], 3: ['왼손', '중지'], 4: ['왼손', '검지'], 5: ['왼손', '검지'],
  6: ['오른손', '검지'], 7: ['오른손', '검지'], 8: ['오른손', '중지'], 9: ['오른손', '약지'], 0: ['오른손', '새끼'],
  '-': ['오른손', '새끼'], '=': ['오른손', '새끼'], '[': ['오른손', '새끼'], ']': ['오른손', '새끼'], '\\': ['오른손', '새끼'],
  '`': ['왼손', '새끼'],
};
export function fingerOf(key) {
  return FINGERS[key] ?? null;
}
export function handOf(key) {
  return FINGERS[key]?.[0] ?? null;
}

// ---------------------------------------------------------------- 연습 계획
/**
 * 연습할 글 → 눌러야 할 글쇠 목록.
 * 각 항목: { label(자소/글자), key, shift, charIndex(원문 몇 번째 글자), finger }
 */
export function buildPlan(text, lang) {
  const plan = [];
  let charIndex = 0;
  for (const ch of text) {
    if (ch === '\n') {
      plan.push({ label: '\n', key: 'Enter', shift: false, charIndex, finger: null });
    } else if (ch === ' ') {
      plan.push({ label: ' ', key: ' ', shift: false, charIndex, finger: ['엄지', '엄지'] });
    } else if (lang === 'ko') {
      for (const j of toJamo(ch)) {
        const ks = koKeyOf(j) ?? enKeyOf(j);
        plan.push({ label: j, key: ks?.key ?? null, shift: ks?.shift ?? false, charIndex, finger: ks ? fingerOf(ks.key) : null });
      }
    } else {
      const ks = enKeyOf(ch);
      plan.push({ label: ch, key: ks?.key ?? null, shift: ks?.shift ?? false, charIndex, finger: ks ? fingerOf(ks.key) : null });
    }
    charIndex++;
  }
  return plan;
}

/** 원문 글자별 자소 구간: [{ch, start, len}] */
export function buildUnits(text) {
  const units = [];
  let start = 0;
  for (const ch of text) {
    const n = toJamo(ch).length;
    units.push({ ch, start, len: n });
    start += n;
  }
  return units;
}

// ---------------------------------------------------------------- 가상 키보드
export const KB_ROWS = [
  [
    { k: '`', s: '~' }, { k: '1', s: '!' }, { k: '2', s: '@' }, { k: '3', s: '#' }, { k: '4', s: '$' }, { k: '5', s: '%' },
    { k: '6', s: '^' }, { k: '7', s: '&' }, { k: '8', s: '*' }, { k: '9', s: '(' }, { k: '0', s: ')' }, { k: '-', s: '_' }, { k: '=', s: '+' },
    { k: 'Backspace', label: '⌫', wide: true, code: 'Backspace' },
  ],
  [
    { k: 'Tab', label: 'Tab', wide: true, code: 'Tab' },
    { k: 'q', ko: 'ㅂ/ㅃ' }, { k: 'w', ko: 'ㅈ/ㅉ' }, { k: 'e', ko: 'ㄷ/ㄸ' }, { k: 'r', ko: 'ㄱ/ㄲ' }, { k: 't', ko: 'ㅅ/ㅆ' },
    { k: 'y', ko: 'ㅛ' }, { k: 'u', ko: 'ㅕ' }, { k: 'i', ko: 'ㅑ' }, { k: 'o', ko: 'ㅐ/ㅒ' }, { k: 'p', ko: 'ㅔ/ㅖ' },
    { k: '[', s: '{' }, { k: ']', s: '}' }, { k: '\\', s: '|', wide: true },
  ],
  [
    { k: 'Caps', label: 'Caps', wide: true, code: 'CapsLock' },
    { k: 'a', ko: 'ㅁ' }, { k: 's', ko: 'ㄴ' }, { k: 'd', ko: 'ㅇ' }, { k: 'f', ko: 'ㄹ' }, { k: 'g', ko: 'ㅎ' },
    { k: 'h', ko: 'ㅗ' }, { k: 'j', ko: 'ㅓ' }, { k: 'k', ko: 'ㅏ' }, { k: 'l', ko: 'ㅣ' },
    { k: ';', s: ':' }, { k: "'", s: '"' }, { k: 'Enter', label: 'Enter ↵', wide: true, code: 'Enter' },
  ],
  [
    { k: 'Shift', label: 'Shift', wide: true, code: 'Shift', shiftKey: true },
    { k: 'z', ko: 'ㅋ' }, { k: 'x', ko: 'ㅌ' }, { k: 'c', ko: 'ㅊ' }, { k: 'v', ko: 'ㅍ' }, { k: 'b', ko: 'ㅠ' },
    { k: 'n', ko: 'ㅜ' }, { k: 'm', ko: 'ㅡ' }, { k: ',', s: '<' }, { k: '.', s: '>' }, { k: '/', s: '?' },
    { k: 'ShiftR', label: 'Shift', wide: true, code: 'Shift', shiftKey: true, right: true },
  ],
  [
    { k: ' ', label: '스페이스', space: true, code: 'Space' },
  ],
];

// 한글 자판에서 각 키에 보이는 대표 자모 (작은 글씨용)
export function koLabelFor(k) {
  const row = KB_ROWS.flat().find((x) => x.k === k);
  if (!row?.ko) return '';
  return row.ko;
}

/** 한 손가락 색 — 키보드 칸 색칠에 쓴다 */
export function fingerClass(key) {
  const f = FINGERS[key];
  if (!f) return '';
  const hand = f[0] === '왼손' ? 'l' : f[0] === '오른손' ? 'r' : 't';
  const idx = { 새끼: 4, 약지: 3, 중지: 2, 검지: 1 }[f[1]] ?? 0;
  return `fg-${hand}${idx}`;
}
