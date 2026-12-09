// 랭킹 — 모드·언어별 학교 최고 기록 (로그인 없이도 조회)
import { ICON, esc } from '../ui.js';
import { MODES } from '../content.js';
import { listRanking, listMyBests, myRank } from '../api.js';

const MODE_IDS = Object.values(MODES).map((m) => ({ id: m.id, name: m.name, short: m.short }));
const fmtDate = (iso) => {
  try { const d = new Date(iso); return `${d.getFullYear() % 100}.${d.getMonth() + 1}.${d.getDate()}`; }
  catch { return ''; }
};

export function renderRanking(app, ctx = {}) {
  const state = { mode: 'position', lang: 'ko', rows: [], loading: true, error: '', mine: null, myPos: null };
  let seq = 0;

  function render() {
    const rows = state.rows;
    app.innerHTML = `
      <div class="wrap">
        <div class="page-head">
          <div>
            <span class="eyebrow">학교 랭킹 · LEADERBOARD</span>
            <h2 class="page-title">별무리 타자 랭킹</h2>
            <p class="page-sub">모드와 언어별 최고 타수 순위입니다. 로그인하지 않아도 볼 수 있습니다.</p>
          </div>
          <div class="rank-mine">
            ${ctx.user
              ? (state.mine
                ? `<span class="chip yellow">내 최고 ${state.mine.cpm}타/분${state.myPos ? ` · ${state.myPos}위` : ''}</span>`
                : '<span class="chip">이 모드 기록 없음</span>')
              : `<button type="button" class="btn sm" id="rank-login">${ICON.login(14)} 로그인</button>`}
          </div>
        </div>

        <div class="filter-bar">
          <div class="tabs" role="group" aria-label="연습 모드">
            ${MODE_IDS.map((m) => `<button type="button" class="tab ${state.mode === m.id ? 'on' : ''}" data-mode="${m.id}">${m.name}</button>`).join('')}
          </div>
          <div class="tabs sm" role="group" aria-label="언어">
            <button type="button" class="tab ${state.lang === 'ko' ? 'on' : ''}" data-lang="ko">한글</button>
            <button type="button" class="tab ${state.lang === 'en' ? 'on' : ''}" data-lang="en">영문</button>
          </div>
        </div>

        ${state.loading ? '<div class="loading">순위를 불러오는 중…</div>' : ''}
        ${state.error ? `<div class="notice err">${esc(state.error)}</div>` : ''}

        ${!state.loading && !state.error ? (rows.length ? `
        <div class="rank-table">
          <div class="rank-head"><span>순위</span><span>이름</span><span>타수</span><span>정확도</span><span>기록일</span></div>
          ${rows.map((r) => `
            <div class="rank-row ${ctx.user && r.owner === ctx.user.id ? 'me' : ''}">
              <span class="rk ${r.rank <= 3 ? `top t${r.rank}` : ''}">${r.rank <= 3 ? '★' : ''}${r.rank}</span>
              <span class="who"><b>${esc(r.display_name)}</b><i>${esc(r.org || '')}</i>${ctx.user && r.owner === ctx.user.id ? ' <em class="badge-me">나</em>' : ''}</span>
              <span class="cpm"><b>${r.cpm}</b><i>타/분</i></span>
              <span class="acc">${Number(r.accuracy || 0).toFixed(1)}%</span>
              <span class="when">${esc(fmtDate(r.updated_at))}</span>
            </div>`).join('')}
        </div>` : `
        <div class="card empty-rank">
          <b>아직 이 모드의 기록이 없습니다.</b>
          <p>첫 연습을 마치면 이 자리에 이름이 올라갑니다.</p>
          <a class="btn primary" href="#/">연습하러 가기</a>
        </div>`) : ''} 

        <p class="small muted rank-note">로그인한 뒤 연습을 마치면 내 최고 기록이 자동으로 올라갑니다. 이름·소속은 <a href="#/stats">내 기록</a>에서 바꿀 수 있습니다.</p>
      </div>`;

    app.querySelectorAll('[data-mode]').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; state.rows = []; load(); }));
    app.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => { state.lang = b.dataset.lang; state.rows = []; load(); }));
    app.querySelector('#rank-login')?.addEventListener('click', () => ctx.login?.());
  }

  async function load() {
    const my = ++seq;
    state.loading = true;
    state.error = '';
    render();
    try {
      const rows = await listRanking(state.mode, state.lang, 50);
      if (my !== seq) return;
      state.rows = rows;
      state.mine = null;
      state.myPos = null;
      if (ctx.user) {
        const bests = await listMyBests();
        if (my !== seq) return;
        const b = bests.find((x) => x.mode === state.mode && x.lang === state.lang);
        if (b) {
          state.mine = b;
          state.myPos = rows.find((r) => r.owner === ctx.user.id)?.rank ?? await myRank(b.cpm, state.mode, state.lang);
        }
      }
    } catch (e) {
      if (my !== seq) return;
      state.error = `순위를 불러오지 못했습니다: ${e?.message || e}`;
    }
    if (my !== seq) return;
    state.loading = false;
    render();
  }

  render();
  load();
}
