// 데이터 접근 — 브라우저는 공개(publishable) 키와 로그인 토큰으로만 typing 스키마를 읽고 쓴다.
// 누가 무엇을 볼지는 RLS 가 정한다. (typing_records = 내 것만, typing_profiles·typing_best = 랭킹용 공개)
import { supabase, FN_URL } from './supabase.js';
import { local } from './store.js';
import { currentUser } from './auth.js';

const LOCAL_KEY = 'records';
const MAX_LOCAL = 120;

// ------------------------------------------------------------------ 기기 기록
export function localRecords() {
  const list = local.get(LOCAL_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function addLocalRecord(rec) {
  const list = localRecords();
  list.unshift({ ...rec, id: `local-${Date.now()}`, saved_at: new Date().toISOString() });
  local.set(LOCAL_KEY, list.slice(0, MAX_LOCAL));
}

export function clearLocalRecords() {
  local.remove(LOCAL_KEY);
}

// ------------------------------------------------------------------ 내 기록
export async function listMyRecords(limit = 40) {
  const user = await currentUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('typing_records')
    .select('id, mode, lang, stage, text_id, cpm, wpm, accuracy, duration_ms, keystrokes, chars, errors, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data ?? [];
}

export async function listMyBests() {
  const user = await currentUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('typing_best')
    .select('owner, mode, lang, cpm, accuracy, updated_at');
  if (error) throw error;
  return data ?? [];
}

// ------------------------------------------------------------------ 프로필
export async function getMyProfile() {
  const user = await currentUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('typing_profiles')
    .select('owner, display_name, org, goal_cpm, created_at, updated_at')
    .eq('owner', user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function saveMyProfile({ display_name, org, goal_cpm }) {
  const user = await currentUser();
  if (!user) throw new Error('로그인이 필요합니다.');
  const { data, error } = await supabase
    .from('typing_profiles')
    .upsert({
      owner: user.id,
      display_name: String(display_name ?? '').slice(0, 30),
      org: String(org ?? '').slice(0, 30),
      goal_cpm: Number(goal_cpm) || null,
    }, { onConflict: 'owner' })
    .select()
    .maybeSingle();
  if (error) throw error;
  return data;
}

// ------------------------------------------------------------------ 기록 저장
async function saveCloudRecord(rec) {
  const user = await currentUser();
  if (!user) return { saved: false, reason: 'guest' };
  const payload = {
    mode: rec.mode,
    lang: rec.lang,
    stage: rec.stage ?? null,
    text_id: rec.text_id ?? null,
    cpm: Math.max(0, Math.round(rec.cpm)),
    wpm: rec.wpm == null ? null : Math.max(0, Math.round(rec.wpm)),
    accuracy: Math.round(rec.accuracy * 10) / 10,
    duration_ms: Math.max(0, Math.round(rec.duration_ms)),
    keystrokes: Math.max(0, Math.round(rec.keystrokes || 0)),
    chars: Math.max(0, Math.round(rec.chars || 0)),
    errors: Array.isArray(rec.errors) ? rec.errors.slice(0, 12) : [],
  };
  const { data, error } = await supabase.from('typing_records').insert(payload).select('id').maybeSingle();
  if (error) throw error;

  // 최고 기록 갱신 (내 기존 최고보다 좋을 때만)
  const { data: prev, error: pErr } = await supabase
    .from('typing_best')
    .select('cpm')
    .eq('owner', user.id)
    .eq('mode', rec.mode)
    .eq('lang', rec.lang)
    .maybeSingle();
  if (pErr) throw pErr;
  let isBest = false;
  if (!prev || payload.cpm > prev.cpm) {
    const { error: bErr } = await supabase.from('typing_best').upsert({
      owner: user.id,
      mode: rec.mode,
      lang: rec.lang,
      cpm: payload.cpm,
      accuracy: payload.accuracy,
      record_id: data?.id ?? null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'owner,mode,lang' });
    if (bErr) throw bErr;
    isBest = true;
  }
  return { saved: true, isBest, id: data?.id ?? null };
}

/** 연습 결과 저장 — 기기 기록은 항상, 로그인했으면 서버에도. 실패해도 연습은 끝난 것으로 본다. */
export async function saveResult(rec) {
  addLocalRecord(rec);
  try {
    return await saveCloudRecord(rec);
  } catch (e) {
    console.warn('기록 저장 실패', e?.message || e);
    return { saved: false, reason: 'error', error: String(e?.message || e) };
  }
}

// ------------------------------------------------------------------ 랭킹
export async function listRanking(mode, lang, limit = 50) {
  const { data, error } = await supabase
    .from('typing_best')
    .select('owner, mode, lang, cpm, accuracy, updated_at')
    .eq('mode', mode)
    .eq('lang', lang)
    .order('cpm', { ascending: false })
    .limit(limit);
  if (error) throw error;
  const rows = data ?? [];
  if (!rows.length) return [];
  const owners = [...new Set(rows.map((r) => r.owner))];
  const { data: people, error: pErr } = await supabase
    .from('typing_profiles')
    .select('owner, display_name, org')
    .in('owner', owners);
  if (pErr) throw pErr;
  const map = new Map((people ?? []).map((p) => [p.owner, p]));
  return rows.map((r, i) => ({
    rank: i + 1,
    owner: r.owner,
    cpm: r.cpm,
    accuracy: r.accuracy,
    updated_at: r.updated_at,
    display_name: map.get(r.owner)?.display_name || '이름 미설정',
    org: map.get(r.owner)?.org || '',
  }));
}

export async function myRank(cpm, mode, lang) {
  const { count, error } = await supabase
    .from('typing_best')
    .select('owner', { count: 'exact', head: true })
    .eq('mode', mode)
    .eq('lang', lang)
    .gt('cpm', cpm);
  if (error) return null;
  return (count ?? 0) + 1;
}

// ------------------------------------------------------------------ AI 문장
export async function generateText({ topic, kind, lang, count = 12 }) {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('AI 문장은 로그인 후에 쓸 수 있습니다.');
  const r = await fetch(`${FN_URL}/ai-text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
    body: JSON.stringify({ topic, kind, lang, count }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.error || `AI 문장을 받지 못했습니다 (${r.status})`);
  const items = Array.isArray(j.items) ? j.items.filter((x) => typeof x === 'string' && x.trim()).slice(0, 20) : [];
  if (!items.length) throw new Error('AI가 문장을 만들지 못했습니다. 주제를 바꿔 다시 시도해 주세요.');
  return { items, model: j.model || '' };
}
