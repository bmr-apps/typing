// typing-fn — 별무리 타자 연습 서버 함수
//   GET  /health     DB·AI 준비 상태 (허브 운영 현황이 읽는다)
//   GET  /hello      부른 사람과 비밀값 설정 여부
//   POST /ai-text    (로그인 필요) 주제에 맞는 낱말·짧은 글을 hub-ai 로 만든다
//
// 주소: https://psupfmarnyxontorftio.supabase.co/functions/v1/typing-fn/<경로>
import postgres from 'npm:postgres@3.4.5';
import { checkHubAuth, healthJson, askHubAi, type HubUser } from './lib/hub.ts';

const FN = 'typing-fn';
const SCHEMA = 'typing';
const PREFIX = 'TYPING_';
const ORIGINS = ['https://apps.bmrschool.net', 'http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:4173', 'http://127.0.0.1:4173'];

const secret = (name: string) => Deno.env.get(PREFIX + name) ?? '';
const DB_URL = secret('DB_URL');
const db = DB_URL ? postgres(DB_URL, { prepare: false, max: 2, idle_timeout: 20, connect_timeout: 10, onnotice: () => {} }) : null;

function cors(req: Request): Record<string, string> {
  const o = req.headers.get('Origin') ?? '';
  return {
    'Access-Control-Allow-Origin': ORIGINS.includes(o) ? o : ORIGINS[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Max-Age': '600', Vary: 'Origin',
  };
}
const json = (req: Request, status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const route = (req: Request) => {
  const p = new URL(req.url).pathname; const i = p.indexOf('/' + FN);
  return (i < 0 ? '/' : p.slice(i + FN.length + 1)).replace(/\/+$/, '') || '/';
};

// 한 사람이 1분에 10번까지만 (실수로 누르는 것·장난 방지)
const usage = new Map<string, number[]>();
function rateLimited(userId: string): boolean {
  const now = Date.now();
  const list = (usage.get(userId) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= 10) { usage.set(userId, list); return true; }
  list.push(now);
  usage.set(userId, list);
  return false;
}

type Body = { topic?: unknown; kind?: unknown; lang?: unknown; count?: unknown };

function cleanItems(raw: unknown, max: number): string[] {
  const arr = Array.isArray(raw) ? raw : [];
  const out: string[] = [];
  for (const v of arr) {
    if (typeof v !== 'string') continue;
    const t = v.replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').replace(/^["'“”‘’\s]+|["'“”‘’\s]+$/g, '').trim();
    if (!t) continue;
    if (t.length > 120) continue;
    if (out.includes(t)) continue;
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}

function parseItems(text: string): string[] {
  let t = String(text || '').trim();
  t = t.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const tryParse = (s: string): unknown => { try { return JSON.parse(s); } catch { return null; } };
  let v = tryParse(t);
  if (v == null) {
    const m = t.match(/\[[\s\S]*\]/) ?? t.match(/\{[\s\S]*\}/);
    if (m) v = tryParse(m[0]);
  }
  if (Array.isArray(v)) return v.filter((x) => typeof x === 'string') as string[];
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>;
    for (const k of ['items', 'words', 'sentences', 'list', 'result']) {
      if (Array.isArray(o[k])) return (o[k] as unknown[]).filter((x) => typeof x === 'string') as string[];
    }
  }
  return [];
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const o = req.headers.get('Origin');
  if (o && !ORIGINS.includes(o)) return json(req, 403, { error: '허용되지 않은 출처입니다.' });
  const path = route(req);
  try {
    if (path === '/health') {
      if (!db) return json(req, 503, healthJson(false));
      try { await db`select 1`; } catch { return json(req, 503, healthJson(false)); }
      return json(req, 200, healthJson(true, { ai_token: Boolean(secret('AI_TOKEN')) }));
    }

    const user: HubUser | null = await checkHubAuth(req);

    if (path === '/hello') {
      return json(req, 200, { app: SCHEMA, user, ai_token_set: Boolean(secret('AI_TOKEN')), db: Boolean(db), time: new Date().toISOString() });
    }

    // 임시 자체 점검 — AI 토큰·hub-ai 연결 확인용 (확인 뒤 제거)
    if (path === '/ai-selftest' && req.method === 'POST') {
      if (req.headers.get('x-typing-selftest') !== 'st-9f3a71c4e2') return json(req, 404, { error: '없는 경로입니다.' });
      try {
        let mt = 800;
        try { const b = await req.json() as { max_tokens?: unknown }; mt = Math.max(100, Math.min(3000, Number(b?.max_tokens) || 800)); } catch { /* 기본값 */ }
        const r = await askHubAi({
          prompt: '주제: 우리 학교. 규칙: 서로 다른 한국어 낱말 16개, 공백 없는 2~10자, 조사·문장부호 없이. 출력: {"items": ["낱말1", "낱말2"]}',
          system: '너는 타자 연습 문장 도우미다. JSON만 출력한다.',
          response_mime_type: 'application/json',
          max_tokens: mt,
          temperature: 0.85,
        });
        return json(req, 200, { max_tokens: mt, model: r.model, provider: r.provider, text: r.text, items: cleanItems(parseItems(r.text), 20) });
      } catch (e) {
        return json(req, 502, { error: String((e as Error)?.message || e) });
      }
    }

    if (path === '/ai-text' && req.method === 'POST') {
      if (!user) return json(req, 401, { error: 'AI 문장은 로그인 후에 쓸 수 있습니다.' });
      if (rateLimited(user.id)) return json(req, 429, { error: '잠시 뒤에 다시 시도해 주세요. (1분에 10번까지)' });
      const raw = await req.text();
      if (raw.length > 4096) return json(req, 413, { error: '요청이 너무 큽니다.' });
      let b: Body;
      try { b = JSON.parse(raw); } catch { return json(req, 400, { error: 'JSON 형식이 아닙니다.' }); }

      const topic = typeof b.topic === 'string' ? b.topic.replace(/[\r\n]+/g, ' ').trim().slice(0, 60) : '';
      const kind = b.kind === 'word' ? 'word' : b.kind === 'short' ? 'short' : '';
      const lang = b.lang === 'en' ? 'en' : 'ko';
      const count = Math.max(3, Math.min(20, Number(b.count) || (kind === 'word' ? 16 : 4)));
      if (!topic) return json(req, 400, { error: '주제를 적어 주세요.' });
      if (!kind) return json(req, 400, { error: '연습 종류를 확인해 주세요.' });

      const ko = lang === 'ko';
      const system = ko
        ? '너는 별무리학교 타자 연습 앱의 문장 도우미다. 초·중·고 학생이 타자 연습에 쓸 바르고 짧은 한국어 자료를 만든다. 설명 없이 JSON만 출력한다.'
        : 'You write short, school-appropriate typing practice material for Korean middle and high school students. Output JSON only, with no explanation.';
      const rules = ko
        ? (kind === 'word'
          ? `규칙:
- 주제와 관련된 서로 다른 낱말 ${count}개
- 한 낱말은 공백 없는 2~10자, 조사·문장부호 없이 낱말만
- 중복 금지, 이모지·따옴표·특수문자 금지
- 학생에게 적절한 낱말만`
          : `규칙:
- 주제에 맞는 짧은 글 ${count}편
- 각 글은 25~60자의 한두 문장, 마침표로 끝맺음
- 줄바꿈·이모지·따옴표 금지, 긍정적이고 차분한 내용
- 서로 다른 내용`)
        : (kind === 'word'
          ? `Rules:
- ${count} distinct single words related to the topic
- each word 2-14 characters, no spaces, no punctuation
- no duplicates, no emoji or quotation marks`
          : `Rules:
- ${count} short passages about the topic
- each 40-110 characters, one or two sentences ending with a period
- no line breaks, no emoji, no quotation marks, calm and positive`);

      const prompt = `${ko ? '주제' : 'Topic'}: ${topic}\n${rules}\n\n${ko ? '출력 형식' : 'Output'}: {"items": [${ko ? '"첫 번째", "두 번째"' : '"first", "second"'}]}`;

      try {
        const { text, model } = await askHubAi({
          prompt,
          system,
          response_mime_type: 'application/json',
          max_tokens: kind === 'word' ? 500 : 900,
          temperature: 0.85,
        });
        let items = cleanItems(parseItems(text), kind === 'word' ? count : Math.min(count, 6));
        if (!items.length) {
          // JSON 이 아니면 줄 단위로라도 건져 본다
          items = cleanItems(text.split(/\n|·|,/).map((s) => s.replace(/^[\s\-*\d.)]+/, '')), count);
        }
        if (!items.length) return json(req, 502, { error: 'AI가 문장을 만들지 못했습니다. 주제를 바꿔 다시 시도해 주세요.' });
        return json(req, 200, { items, model, kind, lang, topic });
      } catch (e) {
        console.error(FN, 'ai-text', (e as Error)?.message ?? e);
        return json(req, 502, { error: 'AI 문장을 만들지 못했습니다. 잠시 뒤 다시 시도해 주세요.' });
      }
    }

    return json(req, 404, { error: '없는 경로입니다.' });
  } catch (e) {
    console.error(FN, (e as { code?: string })?.code ?? '', (e as Error)?.message ?? e);
    return json(req, 500, { error: '서버 오류가 났습니다.', code: (e as { code?: string })?.code });
  }
});
