// 연습 화면 — 타자 입력 처리(한글 IME 조합 포함), 가상 키보드, 실시간 측정, 결과 창
import { buildPlan, buildUnits, toJamoSeq, toJamo, fingerOf, handOf, KB_ROWS, fingerClass } from '../keymap.js';
import { ICON, esc, openModal, closeModal, toast } from '../ui.js';
import { saveResult, localRecords } from '../api.js';

const fmtTime = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** 연습 화면을 연다. cfg: { text, mode, lang, stage, title, nextLabel, onNext, onExit } */
export function startPractice(cfg) {
  const text = String(cfg.text ?? '').replace(/\r/g, '').replace(/[ \t]+$/gm, '').trimEnd();
  const lang = cfg.lang === 'en' ? 'en' : 'ko';
  const units = buildUnits(text);
  const plan = buildPlan(text, lang);
  const results = [];
  const counted = new Set();
  const errKeys = new Map();
  let typedJamos = [];
  let composing = false;
  let started = false;
  let startedAt = 0;
  let pausedAt = 0;
  let pausedTotal = 0;
  let finished = false;
  let combo = 0;
  let bestCombo = 0;
  let ticker = 0;

  // ---------------------------------------------------------------- 화면
  const host = document.createElement('div');
  host.className = 'practice';
  host.innerHTML = `
    <div class="p-bar">
      <button type="button" class="btn sm" data-act="quit">← 그만하기</button>
      <div class="p-where">
        <span class="chip cyan">${lang === 'ko' ? '한글 2벌식' : '영문 QWERTY'}</span>
        <span class="chip">${esc(cfg.badge || cfg.title || '')}</span>
      </div>
      <div class="p-live">
        <div class="live"><b data-live="cpm">0</b><span>타/분</span></div>
        <div class="live"><b data-live="acc">100%</b><span>정확도</span></div>
        <div class="live"><b data-live="time">0:00</b><span>시간</span></div>
        <div class="live combo"><b data-live="combo">0</b><span>콤보</span></div>
        ${lang === 'en' ? '<div class="live wpm"><b data-live="wpm">0</b><span>WPM</span></div>' : ''}
      </div>
    </div>
    <div class="p-progress"><i data-live="bar"></i><span data-live="pct">0%</span></div>
    <div class="p-main">
      <div class="p-text${cfg.mode === 'long' ? ' top' : ''}" id="p-text" tabindex="-1" aria-label="연습 문장"><div class="p-inner" id="p-inner"></div></div>
      <textarea id="p-input" class="p-input" rows="1" autocomplete="off" autocorrect="off" autocapitalize="off"
        spellcheck="false" aria-label="타자 입력" enterkeyhint="${cfg.mode === 'long' ? 'enter' : 'done'}"></textarea>
      <div class="p-focus" id="p-focus"><b>화면을 눌러 타자를 시작하세요</b><span>한글은 조합 중인 글자가 그대로 인정됩니다</span></div>
      <div class="p-composing" id="p-composing" hidden></div>
    </div>
    <div class="p-kb" id="p-kb" aria-label="가상 키보드"></div>
    <div class="p-next" id="p-next"></div>`;
  document.body.appendChild(host);
  document.body.classList.add('practice-open');

  const els = {
    text: host.querySelector('#p-text'),
    inner: host.querySelector('#p-inner'),
    input: host.querySelector('#p-input'),
    focus: host.querySelector('#p-focus'),
    composing: host.querySelector('#p-composing'),
    kb: host.querySelector('#p-kb'),
    next: host.querySelector('#p-next'),
    bar: host.querySelector('[data-live="bar"]'),
    pct: host.querySelector('[data-live="pct"]'),
    cpm: host.querySelector('[data-live="cpm"]'),
    acc: host.querySelector('[data-live="acc"]'),
    time: host.querySelector('[data-live="time"]'),
    combo: host.querySelector('[data-live="combo"]'),
    wpm: host.querySelector('[data-live="wpm"]'),
  };

  // ---------------------------------------------------------------- 문장 렌더
  const spans = [];
  {
    const frag = document.createDocumentFragment();
    for (const u of units) {
      const s = document.createElement('span');
      s.className = 'u';
      if (u.ch === '\n') { s.className = 'u u-nl'; s.textContent = '↵'; s.title = 'Enter'; }
      else if (u.ch === ' ') s.textContent = '\u00a0';
      else s.textContent = u.ch;
      frag.appendChild(s);
      spans.push(s);
      if (u.ch === '\n') frag.appendChild(document.createElement('br'));
    }
    els.inner.appendChild(frag);
  }

  // ---------------------------------------------------------------- 키보드
  function buildKeyboard() {
    els.kb.innerHTML = '';
    for (const row of KB_ROWS) {
      const r = document.createElement('div');
      r.className = 'kb-row';
      for (const key of row) {
        const b = document.createElement('div');
        b.className = 'kb-key';
        if (key.wide) b.classList.add('wide');
        if (key.space) b.classList.add('space');
        if (key.shiftKey) b.classList.add('shift');
        b.dataset.key = String(key.k).toLowerCase();
        if (key.code) b.dataset.code = key.code;
        const big = document.createElement('b');
        const small = document.createElement('i');
        if (key.space) big.textContent = '스페이스';
        else if (key.shiftKey) big.textContent = 'Shift';
        else if (key.code) big.textContent = key.label || key.k;
        else if (lang === 'ko' && key.ko) {
          const parts = key.ko.split('/');
          big.textContent = parts[0];
          small.textContent = parts[1] ? `${key.k.toUpperCase()} · ${parts[1]}` : key.k.toUpperCase();
        } else {
          big.textContent = key.k.toUpperCase();
          if (key.s) small.textContent = key.s;
        }
        b.appendChild(big);
        if (small.textContent) b.appendChild(small);
        const f = fingerOf(key.k);
        if (f) { b.classList.add(fingerClass(key.k)); b.title = f[0] === '엄지' ? '엄지손가락' : `${f[0]} ${f[1]}손가락`; }
        r.appendChild(b);
      }
      els.kb.appendChild(r);
    }
  }
  buildKeyboard();

  function keyEl(key, code) {
    if (code) return els.kb.querySelector(`[data-code="${code}"]`);
    return els.kb.querySelector(`[data-key="${String(key).toLowerCase()}"]`);
  }

  const progressIndex = () => {
    let n = typedJamos.length;
    if (composing) {
      const last = els.input.value.slice(-1);
      if (last) n += toJamo(last).length;
    }
    return Math.min(n, plan.length);
  };

  function highlightNext() {
    els.kb.querySelectorAll('.next, .next-shift').forEach((e) => e.classList.remove('next', 'next-shift'));
    const idx = progressIndex();
    const k = plan[idx];
    els.next.innerHTML = '';
    if (!k) { els.next.textContent = '거의 다 했어요!'; return; }
    let el = null;
    if (k.key === 'Enter') el = keyEl('Enter', 'Enter');
    else if (k.key === ' ') el = keyEl(' ', 'Space');
    else if (k.key) el = keyEl(k.key);
    if (el) el.classList.add('next');
    if (k.shift) {
      const right = handOf(k.key) === '왼손';
      const sh = els.kb.querySelector(right ? '[data-key="shiftr"]' : '[data-code="Shift"][data-key="shift"]');
      if (sh) sh.classList.add('next-shift');
    }
    const f = k.finger;
    const finger = f ? (f[0] === '엄지' ? '엄지손가락' : `${f[0]} ${f[1]}손가락`) : '';
    const sub = k.key === ' ' || k.key === 'Enter' ? '' : `${k.shift ? 'Shift + ' : ''}${String(k.key || '').toUpperCase()}`;
    els.next.innerHTML = `
      <span class="nx-label">다음 글쇠</span>
      <b class="nx-key">${esc(k.key === ' ' ? '스페이스' : k.key === 'Enter' ? 'Enter' : (k.label === ' ' ? '스페이스' : k.label))}</b>
      <span class="nx-sub">${esc(sub)}${sub && finger ? ' · ' : ''}${esc(finger)}</span>`;
  }

  // ---------------------------------------------------------------- 측정
  const elapsed = () => {
    if (!started) return 0;
    const end = pausedAt || performance.now();
    return Math.max(0, end - startedAt - pausedTotal);
  };
  const metrics = () => {
    const total = typedJamos.length;
    let correct = 0;
    for (let i = 0; i < Math.min(total, plan.length); i++) if (results[i] === true) correct++;
    const acc = total ? (correct / total) * 100 : 100;
    const ms = elapsed();
    const min = Math.max(ms, 1000) / 60000;
    const cpm = Math.round(total / min);
    return { total, correct, acc, cpm, ms };
  };

  function paint() {
    const n = typedJamos.length;
    let cur = -1;
    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const end = u.start + u.len;
      let cls = u.ch === '\n' ? 'u u-nl' : 'u';
      if (!finished && n >= u.start && n < end) { cls += ' u-cur'; cur = i; }
      else if (n >= end) {
        let ok = true;
        for (let j = u.start; j < end; j++) if (results[j] !== true) { ok = false; break; }
        cls += ok ? ' u-ok' : ' u-bad';
      } else if (n === u.start && cur < 0) { cls += ' u-cur'; cur = i; }
      spans[i].className = cls;
    }
    if (!finished && n >= plan.length && units.length) {
      // 끝까지 입력한 경우 마지막 글자를 현재 위치로
      const last = units[units.length - 1];
      spans[units.length - 1].className = 'u u-cur';
      cur = units.length - 1;
    }
    if (cur >= 0) {
      const s = spans[cur];
      const top = s.offsetTop;
      const h = els.text.clientHeight;
      if (top < els.text.scrollTop + 20 || top > els.text.scrollTop + h - 48) {
        els.text.scrollTop = Math.max(0, top - h / 3);
      }
    }
    // 진행 바
    const pct = plan.length ? Math.min(100, (n / plan.length) * 100) : 0;
    els.bar.style.width = `${pct.toFixed(1)}%`;
    els.pct.textContent = `${Math.round(pct)}%`;
    // 콤보
    let streak = 0;
    for (let i = units.length - 1; i >= 0; i--) {
      const u = units[i];
      if (u.start + u.len > n) continue;
      let ok = true;
      for (let j = u.start; j < u.start + u.len; j++) if (results[j] !== true) { ok = false; break; }
      if (!ok) break;
      streak++;
    }
    combo = streak;
    if (combo > bestCombo) bestCombo = combo;
    els.combo.textContent = String(combo);
  }

  function paintLive() {
    const m = metrics();
    els.cpm.textContent = String(m.cpm);
    els.acc.textContent = `${m.acc.toFixed(m.acc >= 99.95 ? 0 : 1)}%`;
    els.time.textContent = fmtTime(m.ms);
    if (els.wpm) {
      const min = Math.max(m.ms, 1000) / 60000;
      els.wpm.textContent = String(Math.round((m.total / 5) / min));
    }
  }

  function update() {
    paint();
    paintLive();
    highlightNext();
  }

  // ---------------------------------------------------------------- 입력
  function noteErrors() {
    for (let i = 0; i < typedJamos.length; i++) {
      const ok = i < plan.length && typedJamos[i] === plan[i].label;
      results[i] = ok;
      if (!ok && i < plan.length && !counted.has(i)) {
        counted.add(i);
        const p = plan[i];
        const id = `${p.key ?? 'etc'}|${p.shift ? 1 : 0}|${p.label}`;
        const cur = errKeys.get(id) || { key: p.key, shift: p.shift, label: p.label, count: 0, jamo: p.label };
        cur.count += 1;
        errKeys.set(id, cur);
      }
    }
  }

  function readInput() {
    if (finished) return;
    const raw = els.input.value;
    const committed = composing ? raw.slice(0, -1) : raw;
    typedJamos = toJamoSeq(committed);
    noteErrors();
    if (!started && (committed.length || raw.length)) {
      started = true;
      startedAt = performance.now();
      els.focus.hidden = true;
      clearInterval(ticker);
      ticker = setInterval(() => { if (!pausedAt) paintLive(); }, 150);
    }
    // 조합 중인 글자 미리보기
    if (composing) {
      const last = raw.slice(-1);
      if (last && /[\uac00-\ud7a3\u3131-\u318e]/.test(last) && toJamo(last).length > 1) {
        els.composing.hidden = false;
        els.composing.textContent = `입력 중 · ${last}`;
      } else { els.composing.hidden = true; }
    } else { els.composing.hidden = true; }
    update();
    const pending = composing ? toJamo(raw.slice(-1)).length : 0;
    if (typedJamos.length + pending >= plan.length) finish(false);
  }

  els.input.addEventListener('compositionstart', () => { composing = true; });
  els.input.addEventListener('compositionupdate', () => { composing = true; readInput(); });
  els.input.addEventListener('compositionend', () => { composing = false; readInput(); });
  els.input.addEventListener('input', readInput);
  els.input.addEventListener('paste', (e) => { e.preventDefault(); toast('붙여넣기는 사용할 수 없습니다. 직접 입력해 주세요.'); });
  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') e.preventDefault();
    if (e.key === 'Enter' && cfg.mode !== 'long') e.preventDefault();
    const k = e.key === ' ' ? null : e.key;
    const el = e.key === ' ' ? keyEl(' ', 'Space') : e.key === 'Shift' ? null : k ? keyEl(k) : null;
    if (el) { el.classList.add('hit'); setTimeout(() => el.classList.remove('hit'), 110); }
    if (e.key === 'Escape') { e.preventDefault(); if (typedJamos.length === 0) endPractice(); else finish(true); }
  });
  els.input.addEventListener('focus', () => {
    if (pausedAt) { pausedTotal += performance.now() - pausedAt; pausedAt = 0; }
    els.focus.hidden = true;
  });
  els.input.addEventListener('blur', () => {
    if (started && !finished && !pausedAt) pausedAt = performance.now();
  });
  els.focus.addEventListener('click', () => els.input.focus());
  els.text.addEventListener('click', () => els.input.focus());
  els.text.addEventListener('touchstart', () => els.input.focus(), { passive: true });

  host.querySelector('[data-act="quit"]').addEventListener('click', () => {
    if (typedJamos.length === 0) { endPractice(); return; }
    finish(true);
  });

  // ---------------------------------------------------------------- 끝내기
  function finish(early) {
    if (finished) return;
    finished = true;
    clearInterval(ticker);
    // 조합 중인 마지막 글자를 확정시킨다 (blur → compositionend)
    try { els.input.blur(); } catch { /* noop */ }
    const finalRaw = els.input.value.replace(/\r/g, '');
    typedJamos = toJamoSeq(finalRaw);
    noteErrors();
    const m = metrics();
    const ms = m.ms;
    const min = Math.max(ms, 1000) / 60000;
    const chars = Math.min(finalRaw.length, text.length + 20);
    const cpm = Math.round(typedJamos.length / min);
    const spaces = (finalRaw.match(/\s/g) || []).length;
    const words = Math.max(1, spaces + (finalRaw.trim() ? 1 : 0));
    const wpm = Math.round(lang === 'en' ? (finalRaw.replace(/\s/g, '').length / 5) / min : words / min);
    const acc = typedJamos.length ? Math.round((m.correct / typedJamos.length) * 1000) / 10 : 100;
    const top = [...errKeys.values()].sort((a, b) => b.count - a.count).slice(0, 3);
    paint();

    showResult({ early, cpm, wpm, acc, ms, top, chars: finalRaw.length, keystrokes: typedJamos.length });
  }

  function showResult(r) {
    const record = {
      mode: cfg.mode,
      lang,
      stage: cfg.stage ?? null,
      text_id: cfg.textId ?? null,
      cpm: r.cpm,
      wpm: lang === 'en' ? r.wpm : null,
      accuracy: r.acc,
      duration_ms: r.ms,
      keystrokes: r.keystrokes,
      chars: r.chars,
      errors: [...errKeys.values()].sort((a, b) => b.count - a.count).slice(0, 8).map((x) => ({ key: x.key, shift: x.shift, label: x.label, count: x.count })),
    };
    const title = r.early ? '여기까지 연습했어요' : '연습 완료!';
    const hist = localRecords().filter((x) => x.mode === cfg.mode && x.lang === lang);
    const bestPrev = hist.reduce((m, x) => Math.max(m, Number(x.cpm) || 0), 0);
    const avgPrev = hist.length ? Math.round(hist.reduce((a, x) => a + (Number(x.cpm) || 0), 0) / hist.length) : 0;
    const weak = r.top.length
      ? r.top.map((x, i) => `<li><b>${i + 1}. ${esc(x.label === ' ' ? '스페이스' : x.label === '\n' ? 'Enter' : x.label)}</b><span>${x.key ? `(${esc(x.key.toUpperCase())})` : ''} · ${x.count}회 틀림</span></li>`).join('')
      : '<li class="none">오타 없이 깔끔했습니다.</li>';
    const closeResult = openModal(`
      <div class="result">
        <span class="eyebrow">${esc(cfg.badge || cfg.title || '연습 결과')}</span>
        <h3>${esc(title)}</h3>
        <div class="res-grid">
          <div class="res-big"><b>${r.cpm}</b><span>타/분 · CPM</span></div>
          <div><b>${r.acc.toFixed(1)}%</b><span>정확도</span></div>
          <div><b>${fmtTime(r.ms)}</b><span>걸린 시간</span></div>
          ${lang === 'en' ? `<div><b>${r.wpm}</b><span>WPM</span></div>` : `<div><b>${r.keystrokes}</b><span>입력한 타수</span></div>`}
        </div>
        <p class="res-hist">${bestPrev ? `이 모드 최고 <b>${bestPrev}</b>타/분 · 평균 <b>${avgPrev}</b>타/분 <span>(이 기기)</span>` : '이 모드 첫 기록입니다.'}</p>
        <div class="res-weak">
          <h4>오타가 많았던 글쇠</h4>
          <ul>${weak}</ul>
        </div>
        <p class="res-save" id="res-save">기록을 저장하는 중…</p>
        <div class="res-actions">
          <button type="button" class="btn primary" data-act="again">${ICON.reload(16)} 다시 하기</button>
          ${cfg.onNext ? `<button type="button" class="btn ok" data-act="next">${ICON.next(16)} ${esc(cfg.nextLabel || '다음 단계')}</button>` : ''}
          <button type="button" class="btn" data-act="close">닫기</button>
        </div>
      </div>`, { closable: false, onClose: () => { endPractice(); } });

    document.querySelector('[data-act="again"]')?.addEventListener('click', () => {
      closeModal();
      endPractice(false);
      startPractice(cfg);
    });
    document.querySelector('[data-act="next"]')?.addEventListener('click', () => {
      const nextCfg = typeof cfg.onNext === 'function' ? cfg.onNext() : null;
      closeModal();
      endPractice(false);
      if (nextCfg) startPractice(nextCfg);
    });
    document.querySelector('[data-act="close"]')?.addEventListener('click', () => {
      closeModal();
      endPractice();
    });

    saveResult(record).then((res) => {
      const el = document.getElementById('res-save');
      if (!el) return;
      if (res?.saved) el.innerHTML = `내 기록과 학교 랭킹에 저장했습니다.${res.isBest ? ' <b>개인 최고 기록!</b>' : ''}`;
      else if (res?.reason === 'guest') el.innerHTML = '이 기기에 저장했습니다. 로그인하면 기록이 남고 랭킹에 올라갑니다.';
      else el.innerHTML = '이 기기에 저장했습니다. (서버 저장은 실패: 잠시 뒤 다시 시도해 주세요)';
    });
  }

  function endPractice(notify = true) {
    clearInterval(ticker);
    if (host.parentNode) host.parentNode.removeChild(host);
    document.body.classList.remove('practice-open');
    if (notify && typeof cfg.onExit === 'function') cfg.onExit();
  }

  // 시작
  requestAnimationFrame(() => { els.input.focus(); });
  update();
  return { close: endPractice, focus: () => els.input.focus() };
}
