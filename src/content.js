// 별무리 타자 연습 — 연습 문장·낱말·자리 연습 자료
// 모든 자료는 이 파일 안에 있고, AI 로 만든 문장만 서버에서 받아 옵니다.

export const LANGS = [
  { id: 'ko', name: '한글', sub: '2벌식', input: '한글 2벌식' },
  { id: 'en', name: '영문', sub: 'QWERTY', input: '영문 QWERTY' },
];

export const MODES = {
  position: {
    id: 'position', name: '자리 연습', short: '자리', icon: 'keyboard',
    desc: '기본 자리부터 윗줄·아랫줄·쌍자음까지, 손가락이 키를 외우도록 단계별로 익힙니다.',
  },
  word: {
    id: 'word', name: '낱말 연습', short: '낱말', icon: 'word',
    desc: '자주 쓰는 낱말과 IT·교과 어휘를 끊김 없이 이어 치며 속도와 콤보를 올립니다.',
  },
  short: {
    id: 'short', name: '짧은 글 연습', short: '짧은 글', icon: 'quote',
    desc: '명언·잠언·좋은 글귀를 치며 정확도와 실시간 타수를 확인합니다.',
  },
  long: {
    id: 'long', name: '긴 글 연습', short: '긴 글', icon: 'book',
    desc: '여러 문단의 글이나 시를 문단 단위로 이어 치고, 전체 기록을 리포트로 받습니다.',
  },
};

// ---------------------------------------------------------------- 자리 연습
export const STAGES = {
  ko: [
    { id: 'home', name: '기본 자리', keys: ['ㅁ', 'ㄴ', 'ㅇ', 'ㄹ', 'ㅓ', 'ㅏ', 'ㅣ', 'ㅗ'], note: '가운데 줄 · ㅁㄴㅇㄹ ㅓㅏㅣㅗ' },
    { id: 'top', name: '윗줄', keys: ['ㅂ', 'ㅈ', 'ㄷ', 'ㄱ', 'ㅅ', 'ㅛ', 'ㅕ', 'ㅑ', 'ㅐ', 'ㅔ'], note: '윗줄 · ㅂㅈㄷㄱㅅ ㅛㅕㅑㅐㅔ' },
    { id: 'bottom', name: '아랫줄', keys: ['ㅋ', 'ㅌ', 'ㅊ', 'ㅍ', 'ㅠ', 'ㅜ', 'ㅡ'], note: '아랫줄 · ㅋㅌㅊㅍ ㅠㅜㅡ' },
    { id: 'shift', name: '쌍자음·특수문자', keys: ['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ', '?', '!', '(', ')', ':'], note: 'Shift 를 함께 쓰는 글쇠' },
  ],
  en: [
    { id: 'home', name: '기본 자리', keys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'], note: '가운데 줄 · asdf jkl;' },
    { id: 'top', name: '윗줄', keys: ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], note: '윗줄 · qwertyuiop' },
    { id: 'bottom', name: '아랫줄', keys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.'], note: '아랫줄 · zxcvbnm ,.' },
    { id: 'shift', name: '숫자·특수문자', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '!', '?', '@', '#'], note: '숫자 줄과 Shift 기호' },
  ],
};

/** 자리 연습 한 판(약 60타)을 만든다. 같은 글자가 연달아 나오지 않게 섞는다. */
export function makeDrill(lang, stageId) {
  const stage = (STAGES[lang] ?? STAGES.ko).find((s) => s.id === stageId) ?? STAGES.ko[0];
  const keys = stage.keys;
  const out = [];
  let prev = '';
  const target = 56;
  while (out.join('').replace(/ /g, '').length < target) {
    let k = keys[Math.floor(Math.random() * keys.length)];
    let guard = 0;
    while (k === prev && guard++ < 8) k = keys[Math.floor(Math.random() * keys.length)];
    prev = k;
    out.push(k);
    if (out.length % 4 === 0) out.push(' ');
  }
  return out.join('').trim();
}

// ---------------------------------------------------------------- 낱말
export const WORD_TOPICS = {
  ko: [
    { id: 'daily', name: '일상', words: ['사람', '하루', '마음', '학교', '친구', '가족', '이야기', '시간', '바람', '하늘', '구름', '노을', '아침', '저녁', '밥상', '고양이', '나무', '꽃잎', '책상', '연필', '가방', '운동장', '교실', '칠판', '목소리', '웃음', '걸음', '여행', '바다', '산길', '들판', '별빛', '달빛', '창문', '우산', '신발', '주머니', '노래', '그림', '편지'] },
    { id: 'it', name: 'IT·컴퓨터', words: ['컴퓨터', '키보드', '프로그래밍', '소프트웨어', '데이터베이스', '인터넷', '알고리즘', '인공지능', '서버', '클라이언트', '네트워크', '보안', '암호화', '변수', '함수', '반복문', '조건문', '배열', '객체', '디버깅', '컴파일', '배포', '저장소', '깃허브', '화면', '입력', '출력', '자료', '코드', '테스트', '버튼', '메뉴', '파일', '폴더', '검색', '설정', '업데이트', '백업', '복사', '붙여넣기'] },
    { id: 'school', name: '교과 어휘', words: ['분수', '소수', '방정식', '확률', '통계', '원소', '분자', '세포', '광합성', '지층', '화산', '유전', '에너지', '민주주의', '헌법', '시장', '문화', '유적', '소설', '시조', '문장', '어휘', '독해', '생태계', '중력', '전류', '산화', '번식', '기후', '지도', '평균', '비율', '도형', '원주율', '명제', '근거', '요약', '인용', '토론', '발표'] },
    { id: 'faith', name: '신앙·공동체', words: ['감사', '기도', '소망', '평화', '은혜', '사랑', '이웃', '나눔', '쉼', '순종', '지혜', '용기', '겸손', '기쁨', '위로', '약속', '창조', '돌봄', '공동체', '예배', '찬양', '말씀', '마을', '계절', '봄비', '가을빛', '겨울숲', '새벽', '노을빛', '들꽃'] },
  ],
  en: [
    { id: 'daily', name: 'Basic words', words: ['about', 'above', 'always', 'answer', 'because', 'before', 'between', 'camera', 'careful', 'change', 'children', 'country', 'different', 'early', 'enough', 'family', 'follow', 'garden', 'happy', 'hundred', 'important', 'journey', 'kitchen', 'language', 'letter', 'morning', 'mountain', 'nature', 'number', 'people', 'picture', 'question', 'reason', 'school', 'simple', 'sister', 'spring', 'story', 'summer', 'teacher', 'together', 'travel', 'village', 'weather', 'window', 'winter', 'wonder', 'yellow', 'young', 'music'] },
    { id: 'it', name: 'IT words', words: ['algorithm', 'browser', 'buffer', 'compiler', 'database', 'debug', 'deploy', 'function', 'github', 'keyboard', 'latency', 'library', 'network', 'object', 'packet', 'program', 'query', 'render', 'server', 'software', 'storage', 'syntax', 'terminal', 'variable', 'website', 'prompt', 'model', 'token', 'script', 'commit'] },
    { id: 'school', name: 'School words', words: ['science', 'history', 'grammar', 'sentence', 'paragraph', 'vocabulary', 'experiment', 'biology', 'chemistry', 'physics', 'geography', 'culture', 'government', 'economy', 'literature', 'poetry', 'equation', 'fraction', 'molecule', 'energy', 'climate', 'photosynthesis', 'democracy', 'constitution', 'evidence', 'summary', 'debate', 'presentation', 'average', 'percent'] },
    { id: 'faith', name: 'Faith words', words: ['grace', 'prayer', 'hope', 'peace', 'mercy', 'love', 'neighbor', 'sharing', 'rest', 'wisdom', 'courage', 'humility', 'joy', 'comfort', 'promise', 'creation', 'care', 'community', 'worship', 'praise', 'season', 'spring rain', 'autumn light', 'winter forest', 'dawn'] },
  ],
};

/** 낱말 연습 한 판 — 고른 주제에서 24개를 뽑아 공백으로 잇는다 */
export function makeWordSet(lang, topicId, count = 24) {
  const list = (WORD_TOPICS[lang] ?? WORD_TOPICS.ko);
  const topic = list.find((t) => t.id === topicId) ?? list[0];
  const pool = [...topic.words];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const picked = [];
  while (picked.length < count) picked.push(pool[picked.length % pool.length]);
  return { text: picked.join(' '), title: lang === 'ko' ? `${topic.name} 낱말` : `${topic.name}` };
}

// ---------------------------------------------------------------- 짧은 글
export const SHORT_TEXTS = {
  ko: [
    { kind: '명언', text: '천 리 길도 한 걸음부터 시작된다.' },
    { kind: '명언', text: '아는 것이 힘이다. 그러나 아는 것을 실천하는 것이 더 큰 힘이다.' },
    { kind: '명언', text: '우리는 우리가 반복하는 행동의 결과다. 그러므로 탁월함은 행동이 아니라 습관이다.' },
    { kind: '명언', text: '가장 어두운 밤도 끝나고 해는 다시 떠오른다.' },
    { kind: '명언', text: '서두르지 않되 멈추지도 말라. 느리게 가는 사람이 끝까지 간다.' },
    { kind: '명언', text: '좋은 글은 짧고 분명하다. 하고 싶은 말을 하나만 남겨라.' },
    { kind: '잠언', text: '너는 마음을 다하여 주님을 신뢰하고 네 지혜를 의지하지 말라. 네 모든 길에서 그분을 인정하라. 그리하면 네 길을 곧게 하실 것이다.' },
    { kind: '잠언', text: '선한 말 한마디는 꿀송이와 같아서 마음을 달게 하고 몸을 건강하게 한다.' },
    { kind: '잠언', text: '부지런한 사람의 손은 사람을 다스리고 게으른 손은 세금을 바친다.' },
    { kind: '잠언', text: '먼저 자기 마음을 다스리는 사람이 남을 다스릴 수 있다.' },
    { kind: '좋은 글', text: '아침 햇살이 교실 창문을 건너와 책상 위 연필을 비춘다. 오늘도 천천히, 그러나 또박또박 걸어가자.' },
    { kind: '좋은 글', text: '산은 오르는 동안에는 보이지 않던 길이 내려올 때 보인다. 서두르지 않아도 괜찮다.' },
    { kind: '좋은 글', text: '틀린 글자를 지우는 일은 부끄러운 일이 아니다. 고쳐 쓰는 손끝에서 정확함이 자란다.' },
    { kind: '좋은 글', text: '말은 마음의 거울이다. 고운 말을 고르는 사람은 마음도 함께 다듬는다.' },
    { kind: '좋은 글', text: '한 사람의 꾸준함은 조용하다. 그러나 그 조용함이 모여 마을의 풍경을 바꾼다.' },
    { kind: '좋은 글', text: '바람이 지나간 자리에 나무가 서 있고, 나무가 지나간 자리에 숲이 남는다.' },
  ],
  en: [
    { kind: 'Quote', text: 'The journey of a thousand miles begins with a single step.' },
    { kind: 'Quote', text: 'Knowing is not enough; we must apply. Willing is not enough; we must do.' },
    { kind: 'Quote', text: 'Simplicity is the soul of efficiency.' },
    { kind: 'Quote', text: 'It is not enough to be busy. The question is: what are we busy about?' },
    { kind: 'Quote', text: 'The best way to predict the future is to create it.' },
    { kind: 'Quote', text: 'Tell me and I forget. Teach me and I remember. Involve me and I learn.' },
    { kind: 'Proverb', text: 'A gentle answer turns away wrath, but a harsh word stirs up anger.' },
    { kind: 'Proverb', text: 'A cheerful heart is good medicine, but a crushed spirit dries up the bones.' },
    { kind: 'Proverb', text: 'The plans of the diligent lead to profit as surely as haste leads to poverty.' },
    { kind: 'Good words', text: 'Type slowly and clearly. Speed is a habit that grows from accuracy, not the other way around.' },
    { kind: 'Good words', text: 'A quiet morning, a clean desk, and twenty minutes of practice change more than a whole day of hurry.' },
    { kind: 'Good words', text: 'Erasing a mistake is not a failure. Accuracy grows in the fingers that are willing to fix it.' },
  ],
};

export function pickShortText(lang, kind) {
  const list = SHORT_TEXTS[lang] ?? SHORT_TEXTS.ko;
  const pool = kind && kind !== 'all' ? list.filter((t) => t.kind === kind) : list;
  const pick = (pool.length ? pool : list)[Math.floor(Math.random() * (pool.length ? pool.length : list.length))];
  return { text: pick.text, title: `${pick.kind} 연습` };
}

export function shortKinds(lang) {
  const kinds = [];
  for (const t of SHORT_TEXTS[lang] ?? SHORT_TEXTS.ko) if (!kinds.includes(t.kind)) kinds.push(t.kind);
  return kinds;
}

// ---------------------------------------------------------------- 긴 글
export const LONG_TEXTS = [
  {
    id: 'village-morning', lang: 'ko', kind: '산문', title: '마을의 아침',
    paragraphs: [
      '별무리 마을의 아침은 소리가 아니라 빛으로 시작된다. 동쪽 산등성이가 붉게 물들고, 운동장의 서리 위로 첫 햇살이 길게 누우면 그제야 어딘가에서 문 여는 소리가 난다.',
      '아이들은 하나둘 길을 내려온다. 누구는 손에 책을 들고, 누구는 아직 잠이 덜 깬 얼굴로 목도리를 여민다. 서로의 이름을 부르는 소리가 차가운 공기 속에서 하얗게 흩어진다.',
      '수업이 시작되기 전의 십 분은 마을에서 가장 조용하고 가장 분주한 시간이다. 각자의 자리에서 각자의 하루를 준비하는 사람들. 오늘도 이 조용한 준비가 모여 하루의 모양을 만든다.',
    ],
  },
  {
    id: 'jingdallae', lang: 'ko', kind: '시', title: '진달래꽃 (김소월)',
    paragraphs: [
      '나 보기가 역겨워 가실 때에는 말없이 고이 보내 드리우리다.',
      '영변에 약산 진달래꽃 아름 따다 가실 길에 뿌리우리다. 가시는 걸음 걸음 놓인 그 꽃을 사뿐히 즈려밟고 가시옵소서.',
      '나 보기가 역겨워 가실 때에는 죽어도 아니 눈물 흘리우리다.',
    ],
  },
  {
    id: 'typing-hand', lang: 'ko', kind: '이야기', title: '손끝의 문장',
    paragraphs: [
      '할머니는 타자기를 두드릴 때마다 한 글자씩 소리를 냈다. 종이 위에 글자가 찍히는 순간, 할머니는 조용히 고개를 끄덕였다. 나는 그 손가락이 부러울 만큼 정확했다.',
      '어느 날 내가 급하게 치다가 글자를 엉망으로 만들었을 때, 할머니는 종이를 새로 끼우며 말했다. "빠른 글은 다시 읽게 되지만, 바른 글은 한 번에 읽힌단다."',
      '그 뒤로 나는 타자를 배울 때마다 속도보다 정확함을 먼저 생각한다. 손끝이 기억하는 문장은 마음이 기억하는 문장보다 오래 남는다.',
    ],
  },
  {
    id: 'walden', lang: 'en', kind: 'Essay', title: 'Walden (H. D. Thoreau)',
    paragraphs: [
      'I went to the woods because I wished to live deliberately, to front only the essential facts of life, and see if I could not learn what it had to teach, and not, when I came to die, discover that I had not lived.',
      'I did not wish to live what was not life, living is so dear; nor did I wish to practise resignation, unless it was quite necessary.',
      'I wanted to live deep and suck out all the marrow of life, to live so sturdily and Spartan-like as to put to rout all that was not life.',
    ],
  },
  {
    id: 'slow-school', lang: 'en', kind: 'Story', title: 'The Slow Reader',
    paragraphs: [
      'Every morning Mina opened her notebook and typed one paragraph about the sky. She never typed quickly. She watched each letter appear and corrected it before moving on.',
      'Her friends finished their essays first, but Mina was the only one who did not have to rewrite hers. Her teacher asked how she did it.',
      'Mina pointed at her hands. "I taught them to be patient," she said. "The words arrive faster when I stop chasing them."',
    ],
  },
];

export function longTexts(lang) {
  return LONG_TEXTS.filter((t) => t.lang === lang);
}

export function longTextById(id) {
  return LONG_TEXTS.find((t) => t.id === id) ?? LONG_TEXTS[0];
}
