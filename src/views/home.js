// 첫 화면 — 연습 모드·언어·단계 고르기
import { LANGS, MODES, STAGES, WORD_TOPICS, SHORT_TEXTS, pickShortText, shortKinds, longTexts, longTextById, makeDrill, makeWordSet } from '../content.js';
import { ICON, esc, toast } from '../ui.js';
import { local } from '../store.js';
import { localRecords, generateText } from '../api.js';
import { startPractice } from './practice.js';

const PREFS_KEY = 'prefs';

function loadPrefs() {
  return {
    lang: 'ko', mode: 'position',
    stage: { ko: 'home', en: 'home' },
    topic: { ko: 'daily', en: 'daily' },
    shortKind: { ko: 'all', en: 'all' },
    longId: { ko: 'village-morning', en: 'walden' },
    ...(local.get(PREFS_KEY, {}) || {}),
  };
}
function savePrefs(p) { local.set(PREFS_KEY, p); }

export function renderHome(app, ctx = {}) {
  const prefs = loadPrefs();
  let busy = false;

  const apply = () => { savePrefs(prefs); render(); };

  const recent = localRecords();
  const best = recent.reduce((m, r) => Math.max(m, Number(r.cpm) || 0), 0);
  const today = new Date().toDateString();
  const todayCount = recent.filter((r) => new Date(r.saved_at || r.created_at || 0).toDateString() === today).length;

  function start() {
    const lang = prefs.lang;
    const mode = prefs.mode;
    let cfg = null;
    if (mode === 'position') {
      const stageId = prefs.stage[lang] || 'home';
      const stage = (STAGES[lang] ?? STAGES.ko).find((s) => s.id === stageId) ?? STAGES[lang][0];
      const stages = STAGES[lang] ?? STAGES.ko;
      const next = stages[stages.findIndex((s) => s.id === stage.id) + 1];
      cfg = {
        mode, lang, stage: stage.id, text: makeDrill(lang, stage.id),
        title: `자리 연습 · ${stage.name}`, badge: `자리 연습 · ${stage.name}`,
        textId: `${lang}-${stage.id}`,
        nextLabel: next ? `다음 단계 · ${next.name}` : null,
        onNext: next ? () => { prefs.stage[lang] = next.id; savePrefs(prefs); return makePositionCfg(next.id, lang); } : null,
        onExit: () => ctx.refresh?.(),
      };
    } else if (mode === 'word') {
      const set = makeWordSet(lang, prefs.topic[lang]);
      cfg = {
        mode, lang, text: set.text, title: `낱말 연습 · ${set.title}`, badge: `낱말 연습 · ${set.title}`,
        textId: `${lang}-${prefs.topic[lang]}`,
        nextLabel: '다른 낱말',
        onNext: () => makeWordCfg(prefs.topic[lang], lang),
        onExit: () => ctx.refresh?.(),
      };
    } else if (mode === 'short') {
      const picked = pickShortText(lang, prefs.shortKind[lang]);
      cfg = {
        mode, lang, text: picked.text, title: `짧은 글 · ${picked.title}`, badge: `짧은 글 · ${picked.title}`,
        nextLabel: '다른 글',
        onNext: () => { const p = pickShortText(lang, prefs.shortKind[lang]); return { ...cfg, text: p.text, title: `짧은 글 · ${p.title}`, badge: `짧은 글 · ${p.title}` }; },
        onExit: () => ctx.refresh?.(),
      };
    } else {
      cfg = makeLongCfg(prefs.longId[lang], lang);
    }
    if (cfg) startPractice(cfg);
  }

  function makePositionCfg(stageId, lang) {
    const stages = STAGES[lang] ?? STAGES.ko;
    const stage = stages.find((s) => s.id === stageId) ?? stages[0];
    const next = stages[stages.findIndex((s) => s.id === stage.id) + 1];
    return {
      mode: 'position', lang, stage: stage.id, text: makeDrill(lang, stage.id),
      title: `자리 연습 · ${stage.name}`, badge: `자리 연습 · ${stage.name}`,
      textId: `${lang}-${stage.id}`,
      nextLabel: next ? `다음 단계 · ${next.name}` : null,
      onNext: next ? () => { prefs.stage[lang] = next.id; savePrefs(prefs); return makePositionCfg(next.id, lang); } : null,
      onExit: () => ctx.refresh?.(),
    };
  }

  function makeLongCfg(id, lang) {
    const list = longTexts(lang);
    const t = list.find((x) => x.id === id) ?? list[0];
    const next = list[(list.findIndex((x) => x.id === t.id) + 1) % list.length];
    return {
      mode: 'long', lang, text: t.paragraphs.join('\n'), title: `긴 글 · ${t.title}`, badge: `긴 글 · ${t.title}`,
      stage: t.kind, textId: t.id,
      nextLabel: next && next.id !== t.id ? `다음 글 · ${next.title}` : null,
      onNext: next && next.id !== t.id ? () => { prefs.longId[lang] = next.id; savePrefs(prefs); return makeLongCfg(next.id, lang); } : null,
      onExit: () => ctx.refresh?.(),
    };
  }

  function makeWordCfg(topicId, lang) {
    const set = makeWordSet(lang, topicId);
    return {
      mode: 'word', lang, text: set.text, title: `낱말 연습 · ${set.title}`, badge: `낱말 연습 · ${set.title}`,
      textId: `${lang}-${topicId}`,
      nextLabel: '다른 낱말',
      onNext: () => makeWordCfg(topicId, lang),
      onExit: () => ctx.refresh?.(),
    };
  }

  function render() {
    const lang = prefs.lang;
    const mode = prefs.mode;
    const stages = STAGES[lang] ?? STAGES.ko;
    const topics = WORD_TOPICS[lang] ?? WORD_TOPICS.ko;
    const kinds = shortKinds(lang);
    const longs = longTexts(lang);

    let options = '';
    if (mode === 'position') {
      options = `
        <div class="opt-grid">
          ${stages.map((s) => `<button type="button" class="opt ${prefs.stage[lang] === s.id ? 'on' : ''}" data-stage="${s.id}">
            <b>${esc(s.name)}</b><span>${esc(s.note)}</span></button>`).join('')}
        </div>`;
    } else if (mode === 'word') {
      options = `
        <div class="opt-row">
          ${topics.map((t) => `<button type="button" class="opt sm ${prefs.topic[lang] === t.id ? 'on' : ''}" data-topic="${t.id}"><b>${esc(t.name)}</b><span>${t.words.length}개 낱말</span></button>`).join('')}
        </div>`;
    } else if (mode === 'short') {
      options = `
        <div class="opt-row">
          <button type="button" class="opt sm ${prefs.shortKind[lang] === 'all' ? 'on' : ''}" data-kind="all"><b>전체</b><span>무작위</span></button>
          ${kinds.map((k) => `<button type="button" class="opt sm ${prefs.shortKind[lang] === k ? 'on' : ''}" data-kind="${esc(k)}"><b>${esc(k)}</b><span>${(SHORT_TEXTS[lang] ?? []).filter((t) => t.kind === k).length}편</span></button>`).join('')}
        </div>`;
    } else {
      options = `
        <div class="long-list">
          ${longs.map((t) => `<button type="button" class="opt long ${prefs.longId[lang] === t.id ? 'on' : ''}" data-long="${t.id}">
            <b>${esc(t.title)}</b><span>${esc(t.kind)} · ${t.paragraphs.join(' ').length}자 · ${t.paragraphs.length}문단</span></button>`).join('')}
        </div>`;
    }

    const aiPanel = (mode === 'word' || mode === 'short')
      ? `<div class="ai-panel">
          <div class="ai-head"><span class="chip purple">${ICON.spark(15)} AI 맞춤 문장</span>
            <span class="small muted">${ctx.user ? '주제를 적으면 그 주제의 ' + (mode === 'word' ? '낱말' : '짧은 글') + '을 만들어 드립니다.' : '로그인하면 AI가 주제에 맞는 문장을 만들어 줍니다.'}</span></div>
          <div class="row">
            <input type="text" class="inp grow" id="ai-topic" maxlength="60" placeholder="${lang === 'ko' ? '예: 기독교 세계관, 파이썬 기초, 중학교 영단어' : 'e.g. space, python basics, middle school words'}" ${ctx.user ? '' : 'disabled'}>
            <button type="button" class="btn purple" id="ai-go" ${ctx.user ? '' : 'disabled'}>${ICON.spark(16)} AI로 만들기</button>
          </div>
          <p class="small muted">AI가 만든 문장은 바로 연습에 쓰이고, 기록에도 남습니다.</p>
        </div>`
      : '';

    app.innerHTML = `
      <div class="wrap">
        <section class="hero">
          <div class="hero-copy">
            <span class="eyebrow">별무리 타자 연습 · TYPING</span>
            <h2>손끝에서 시작하는<br><em>바른 타자</em></h2>
            <p class="lead">한글 2벌식과 영문 QWERTY를 자리부터 차근차근.${' '}가상 키보드가 다음 글쇠와 손가락을 알려 주고, 끝나면 타수·정확도·약한 글쇠를 정리해 줍니다.</p>
            <div class="hero-facts">
              <div><b>${best}</b><span>이 기기 최고 타수</span></div>
              <div><b>${todayCount}</b><span>오늘 연습</span></div>
              <div><b>4</b><span>연습 모드</span></div>
            </div>
          </div>
          <div class="hero-art" aria-hidden="true">
            <div class="art-kb">
              ${['q w e r t y u i o p', 'a s d f g h j k l', 'z x c v b n m'].map((row) => `<div class="art-row">${row.split(' ').map((k) => `<i>${k.toUpperCase()}</i>`).join('')}</div>`).join('')}
              <div class="art-space"></div>
            </div>
            <span class="art-chip c1">한글 2벌식</span>
            <span class="art-chip c2">QWERTY</span>
            <span class="art-chip c3">타/분 · 정확도</span>
          </div>
        </section>

        <section class="setup">
          <div class="setup-head">
            <div>
              <span class="eyebrow">연습 설정</span>
              <h3>오늘은 무엇을 연습할까요?</h3>
            </div>
            <div class="lang-toggle" role="group" aria-label="언어 선택">
              ${LANGS.map((l) => `<button type="button" class="lang ${lang === l.id ? 'on' : ''}" data-lang="${l.id}"><b>${l.name}</b><span>${l.sub}</span></button>`).join('')}
            </div>
          </div>

          <div class="modes">
            ${Object.values(MODES).map((m) => `
              <button type="button" class="mode ${mode === m.id ? 'on' : ''}" data-mode="${m.id}">
                <span class="mode-ico">${ICON[m.icon](24)}</span>
                <b>${m.name}</b>
                <span class="mode-desc">${m.desc}</span>
                ${mode === m.id ? '<span class="mode-check">' + ICON.check(16) + '</span>' : ''}
              </button>`).join('')}
          </div>

          <div class="options">
            ${options}
          </div>

          ${aiPanel}

          <div class="start-row">
            <button type="button" class="btn primary big" id="start-btn">${ICON.keyboard(20)} 연습 시작</button>
            <p class="small muted">Enter·Space 로도 진행됩니다 · ${lang === 'ko' ? '한글 조합 중인 글자는 확정된 것으로 처리됩니다' : 'Shift 가 필요한 글자는 Shift 와 함께 표시됩니다'}</p>
          </div>
        </section>

        <section class="features">
          <div class="feat"><b>${ICON.keyboard(20)} 자리부터</b><span>기본 자리·윗줄·아랫줄·쌍자음을 단계별로.</span></div>
          <div class="feat"><b>${ICON.target(20)} 실시간 측정</b><span>타수(CPM)·정확도·콤보를 치는 동안 바로.</span></div>
          <div class="feat"><b>${ICON.chart(20)} 약점 분석</b><span>오타가 많은 글쇠 TOP 3와 히트맵.</span></div>
          <div class="feat"><b>${ICON.trophy(20)} 학교 랭킹</b><span>모드·언어별 우리 학교 기록. 로그인 없이도 조회.</span></div>
        </section>
      </div>`;

    // 이벤트
    app.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { prefs.lang = b.dataset.lang; apply(); }));
    app.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { prefs.mode = b.dataset.mode; apply(); }));
    app.querySelectorAll('[data-stage]').forEach((b) => b.addEventListener('click', () => { prefs.stage[lang] = b.dataset.stage; apply(); }));
    app.querySelectorAll('[data-topic]').forEach((b) => b.addEventListener('click', () => { prefs.topic[lang] = b.dataset.topic; apply(); }));
    app.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => { prefs.shortKind[lang] = b.dataset.kind; apply(); }));
    app.querySelectorAll('[data-long]').forEach((b) => b.addEventListener('click', () => { prefs.longId[lang] = b.dataset.long; apply(); }));
    app.querySelector('#start-btn')?.addEventListener('click', start);

    const aiGo = app.querySelector('#ai-go');
    aiGo?.addEventListener('click', async () => {
      if (busy) return;
      const topic = (app.querySelector('#ai-topic')?.value || '').trim();
      if (!topic) { toast('주제를 먼저 적어 주세요.'); app.querySelector('#ai-topic')?.focus(); return; }
      busy = true;
      aiGo.disabled = true;
      aiGo.innerHTML = `${ICON.spark(16)} 만드는 중…`;
      try {
        const { items } = await generateText({ topic, kind: mode, lang, count: mode === 'word' ? 16 : 4 });
        busy = false;
        aiGo.disabled = false;
        aiGo.innerHTML = `${ICON.spark(16)} AI로 만들기`;
        const text = mode === 'word' ? items.join(' ') : items.join(' ');
        startPractice({
          mode, lang, text, title: `AI ${mode === 'word' ? '낱말' : '짧은 글'} · ${topic}`,
          badge: `AI 맞춤 · ${topic}`.slice(0, 40), textId: `ai-${topic}`.slice(0, 60),
          nextLabel: '다른 문제',
          onNext: null,
          onExit: () => ctx.refresh?.(),
        });
      } catch (e) {
        busy = false;
        aiGo.disabled = false;
        aiGo.innerHTML = `${ICON.spark(16)} AI로 만들기`;
        toast(e?.message || 'AI 문장을 만들지 못했습니다.', 'err');
      }
    });
  }

  render();
}
