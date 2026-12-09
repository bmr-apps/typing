// 내 기록 — 최고 타수·평균 정확도·최근 기록·약점 자판
import { ICON, esc, toast } from '../ui.js';
import { KB_ROWS, fingerClass } from '../keymap.js';
import { MODES } from '../content.js';
import { localRecords, listMyRecords, getMyProfile, saveMyProfile, clearLocalRecords } from '../api.js';

const MODE_NAME = Object.fromEntries(Object.values(MODES).map((m) => [m.id, m.name]));

function summarize(records) {
  const list = records ?? [];
  const cpms = list.map((r) => Number(r.cpm) || 0);
  const accs = list.map((r) => Number(r.accuracy) || 0).filter((n) => n > 0);
  const weak = new Map();
  for (const r of list) {
    for (const e of Array.isArray(r.errors) ? r.errors : []) {
      if (!e || typeof e !== 'object') continue;
      const id = `${e.key ?? ''}|${e.label ?? ''}`;
      const cur = weak.get(id) || { key: e.key, label: e.label, count: 0 };
      cur.count += Number(e.count) || 0;
      weak.set(id, cur);
    }
  }
  return {
    count: list.length,
    best: cpms.length ? Math.max(...cpms) : 0,
    avgAcc: accs.length ? accs.reduce((a, b) => a + b, 0) / accs.length : 0,
    totalMs: list.reduce((a, r) => a + (Number(r.duration_ms) || 0), 0),
    weak: [...weak.values()].sort((a, b) => b.count - a.count),
  };
}

const fmtTime = (ms) => {
  const s = Math.round((ms || 0) / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}시간 ${m}분` : m ? `${m}분` : `${s}초`;
};
const fmtDate = (iso) => {
  try { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  catch { return ''; }
};

function heatKeyboard(weak) {
  const max = weak.reduce((m, w) => Math.max(m, w.count), 0) || 1;
  const byKey = new Map();
  for (const w of weak) {
    if (!w.key) continue;
    const k = String(w.key).toLowerCase();
    byKey.set(k, (byKey.get(k) || 0) + w.count);
  }
  return KB_ROWS.map((row) => `
    <div class="kb-row">${row.filter((k) => !k.code || k.code === 'Space').map((key) => {
      const c = byKey.get(String(key.k).toLowerCase()) || 0;
      const lv = c === 0 ? 0 : c >= max * 0.66 ? 4 : c >= max * 0.33 ? 3 : c >= max * 0.12 ? 2 : 1;
      return `<div class="kb-key heat h${lv} ${fingerClass(key.k)}" title="${key.k.toUpperCase()}${c ? ` · ${c}회` : ''}">
        <b>${esc(key.space ? '스페이스' : key.k.toUpperCase())}</b>${c ? `<i>${c}</i>` : ''}</div>`;
    }).join('')}</div>`).join('');
}

export function renderStats(app, ctx = {}) {
  let cloudRecords = [];
  let profile = null;
  let loading = true;
  let error = '';

  function render() {
    const isUser = Boolean(ctx.user);
    const records = isUser && cloudRecords.length ? cloudRecords : localRecords();
    const s = summarize(records);
    const source = isUser && cloudRecords.length ? '서버에 저장된 내 기록' : '이 기기에 저장된 기록';

    app.innerHTML = `
      <div class="wrap">
        <div class="page-head">
          <div>
            <span class="eyebrow">내 기록 · MY STATS</span>
            <h2 class="page-title">연습 기록</h2>
            <p class="page-sub">${esc(source)}${isUser ? '' : ' · 로그인하면 기기를 바꿔도 기록이 남습니다'}</p>
          </div>
          <div class="row">
            ${isUser ? `<button type="button" class="btn sm" id="reload">${ICON.reload(14)} 새로고침</button>` : `<button type="button" class="btn sm primary" id="login-btn">${ICON.login(14)} 구글로 로그인</button>`}
          </div>
        </div>

        ${loading ? '<div class="loading">기록을 불러오는 중…</div>' : ''}
        ${error ? `<div class="notice err">${esc(error)}</div>` : ''}

        <div class="stat-cards">
          <div class="stat-card"><span>최고 타수</span><b>${s.best}</b><i>타/분</i></div>
          <div class="stat-card"><span>평균 정확도</span><b>${s.avgAcc ? s.avgAcc.toFixed(1) : '0'}</b><i>%</i></div>
          <div class="stat-card"><span>연습 횟수</span><b>${s.count}</b><i>회</i></div>
          <div class="stat-card"><span>연습한 시간</span><b>${fmtTime(s.totalMs)}</b><i></i></div>
        </div>

        <div class="stats-grid">
          <section class="card panel">
            <h3>약점 자판</h3>
            <p class="small muted">오타가 많았던 글쇠일수록 진하게 표시됩니다.</p>
            <div class="kb-heat">${heatKeyboard(s.weak)}</div>
            <ol class="weak-list">
              ${s.weak.slice(0, 5).map((w, i) => `<li><b>${i + 1}. ${esc(w.label === ' ' ? '스페이스' : w.label === '\n' ? 'Enter' : w.label)}</b><span>${w.key ? esc(String(w.key).toUpperCase()) + ' · ' : ''}${w.count}회</span></li>`).join('') || '<li class="none">아직 오타 기록이 없습니다. 연습을 마치면 채워집니다.</li>'}
            </ol>
          </section>

          <section class="card panel">
            <h3>최근 기록</h3>
            <p class="small muted">${isUser ? '최근 40건' : '이 기기에서 마지막 40건'}</p>
            <div class="rec-list">
              ${records.slice(0, 40).map((r) => `
                <div class="rec">
                  <span class="rec-mode chip">${esc(MODE_NAME[r.mode] || r.mode || '연습')} · ${r.lang === 'en' ? 'EN' : '한글'}</span>
                  <b>${Number(r.cpm) || 0}<small>타/분</small></b>
                  <span class="rec-acc">${Number(r.accuracy || 0).toFixed(1)}%</span>
                  <span class="rec-date">${esc(fmtDate(r.created_at || r.saved_at))}</span>
                </div>`).join('') || '<p class="empty">아직 기록이 없습니다. 첫 연습을 시작해 보세요.</p>'}
            </div>
          </section>
        </div>

        ${isUser ? `
        <section class="card panel profile-panel">
          <h3>내 프로필</h3>
          <p class="small muted">이 이름과 소속이 학교 랭킹에 표시됩니다.</p>
          <div class="profile-form">
            <label class="field"><span>표시 이름</span><input type="text" class="inp" id="pf-name" maxlength="30" value="${esc(profile?.display_name || '')}" placeholder="예: 김은길"></label>
            <label class="field"><span>소속</span><input type="text" class="inp" id="pf-org" maxlength="30" value="${esc(profile?.org || '')}" placeholder="예: 10학년 · 교직원"></label>
            <label class="field"><span>목표 타수 (타/분)</span><input type="number" class="inp" id="pf-goal" min="0" max="2000" value="${profile?.goal_cpm ?? ''}" placeholder="예: 400"></label>
            <button type="button" class="btn primary" id="pf-save">저장</button>
          </div>
          <p class="small muted">계정: ${esc(ctx.user?.email || '')}</p>
        </section>` : `
        <section class="card panel login-panel">
          <h3>로그인하면 좋은 점</h3>
          <ul class="plain-list">
            <li>연습 기록이 서버에 남아 기기를 바꿔도 이어집니다.</li>
            <li>모드·언어별 학교 랭킹에 내 최고 기록이 올라갑니다.</li>
            <li>AI 맞춤 문장(주제별 낱말·짧은 글)을 만들 수 있습니다.</li>
          </ul>
          <button type="button" class="btn primary" id="login-btn2">${ICON.login(16)} 구글로 시작하기</button>
        </section>`}
      </div>`;

    app.querySelector('#login-btn')?.addEventListener('click', () => ctx.login?.());
    app.querySelector('#login-btn2')?.addEventListener('click', () => ctx.login?.());
    app.querySelector('#reload')?.addEventListener('click', () => { load(); });
    app.querySelector('#pf-save')?.addEventListener('click', async () => {
      const btn = app.querySelector('#pf-save');
      btn.disabled = true;
      try {
        profile = await saveMyProfile({
          display_name: app.querySelector('#pf-name').value,
          org: app.querySelector('#pf-org').value,
          goal_cpm: app.querySelector('#pf-goal').value,
        });
        toast('프로필을 저장했습니다.');
      } catch (e) { toast(e?.message || '프로필을 저장하지 못했습니다.', 'err'); }
      btn.disabled = false;
      render();
    });
  }

  async function load() {
    loading = true;
    error = '';
    render();
    if (ctx.user) {
      try {
        [cloudRecords, profile] = await Promise.all([listMyRecords(40), getMyProfile()]);
      } catch (e) {
        error = `기록을 불러오지 못했습니다: ${e?.message || e}`;
      }
    }
    loading = false;
    render();
  }

  render();
  load();
}
