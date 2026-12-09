import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './style.css';
import { applyAppInfo } from './app-info.js';
import { loginWithGoogle, logout, onUserChange } from './auth.js';
import { ICON, esc, toast } from './ui.js';
import { renderHome } from './views/home.js';
import { renderStats } from './views/stats.js';
import { renderRanking } from './views/ranking.js';

applyAppInfo(' · 별무리학교');

const app = document.getElementById('app');
const nav = document.getElementById('nav');
const account = document.getElementById('account');
let user = null;
let routeName = 'home';

function currentRoute() {
  const h = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (h.startsWith('stats')) return 'stats';
  if (h.startsWith('rank')) return 'ranking';
  return 'home';
}

function setNav() {
  nav.querySelectorAll('a').forEach((a) => {
    const on = a.dataset.nav === routeName;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function renderAccount() {
  if (!user) {
    account.innerHTML = `<button type="button" class="btn sm" id="login-btn">${ICON.login(15)} 로그인</button>`;
    account.querySelector('#login-btn')?.addEventListener('click', doLogin);
    return;
  }
  const label = user.email || '로그인됨';
  account.innerHTML = `<span class="who" title="${esc(label)}">${esc(label.split('@')[0])}</span>
    <button type="button" class="btn sm" id="logout-btn">로그아웃</button>`;
  account.querySelector('#logout-btn')?.addEventListener('click', async () => {
    await logout();
    toast('로그아웃했습니다.');
  });
}

async function doLogin() {
  const { error } = await loginWithGoogle();
  if (error) toast(`로그인에 실패했습니다: ${error.message}`, 'err');
}

const ctx = {
  get user() { return user; },
  login: doLogin,
  refresh: () => route(true),
};

function route(force = false) {
  const next = currentRoute();
  if (!force && next === routeName && app.dataset.rendered === '1') { setNav(); return; }
  routeName = next;
  app.dataset.rendered = '1';
  setNav();
  // 연습 화면이 떠 있으면 닫는다 (다른 화면으로 이동)
  document.querySelectorAll('.practice').forEach((el) => el.remove());
  document.body.classList.remove('practice-open');
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  if (routeName === 'stats') renderStats(app, ctx);
  else if (routeName === 'ranking') renderRanking(app, ctx);
  else renderHome(app, ctx);
}

window.addEventListener('hashchange', () => { app.dataset.rendered = '0'; route(); });

onUserChange((u) => {
  const changed = (u?.id ?? null) !== (user?.id ?? null);
  user = u;
  renderAccount();
  if (changed) route(true);
});

// 모바일 키보드가 올라올 때 연습 화면 높이를 실제 보이는 영역에 맞춘다
function fitViewport() {
  const h = window.visualViewport?.height;
  if (h) document.documentElement.style.setProperty('--vvh', `${Math.round(h)}px`);
}
window.visualViewport?.addEventListener('resize', fitViewport);
fitViewport();

renderAccount();
route();
