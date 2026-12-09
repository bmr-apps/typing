-- 별무리 타자 연습 · 핵심 표 (프로필 · 연습 기록 · 최고 기록)
-- 규칙: 모든 객체는 typing. 스키마 안, 정책에서는 auth.uid() 대신 bmr.uid().
-- 푸시하면 GitHub Actions(deploy.yml)가 npm run db:migrate 로 자동 반영한다.

-- 0) updated_at 자동 갱신 ---------------------------------------------------
create or replace function typing.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1) 프로필 — 랭킹에 보이는 이름·소속·목표 타수 -----------------------------
create table if not exists typing.typing_profiles (
  owner        uuid primary key default bmr.uid(),
  display_name text not null default '',
  org          text not null default '',
  goal_cpm     int check (goal_cpm is null or (goal_cpm >= 0 and goal_cpm <= 2000)),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table typing.typing_profiles enable row level security;

-- 이름·소속은 랭킹에 보이므로 누구나 읽는다. 이메일 같은 값은 두지 않는다.
create policy "프로필은 누구나 읽기" on typing.typing_profiles
  for select to anon, authenticated using (true);
create policy "내 프로필 쓰기" on typing.typing_profiles
  for insert to authenticated with check (owner = (select bmr.uid()));
create policy "내 프로필 고치기" on typing.typing_profiles
  for update to authenticated using (owner = (select bmr.uid())) with check (owner = (select bmr.uid()));

drop trigger if exists typing_profiles_touch on typing.typing_profiles;
create trigger typing_profiles_touch before update on typing.typing_profiles
  for each row execute function typing.touch_updated_at();

-- 2) 연습 기록 — 내 것만 --------------------------------------------------
create table if not exists typing.typing_records (
  id          bigint generated always as identity primary key,
  owner       uuid not null default bmr.uid(),
  mode        text not null check (mode in ('position', 'word', 'short', 'long')),
  lang        text not null check (lang in ('ko', 'en')),
  stage       text,
  text_id     text,
  cpm         int not null default 0 check (cpm >= 0),
  wpm         int check (wpm is null or wpm >= 0),
  accuracy    numeric(5, 1) not null default 0 check (accuracy >= 0 and accuracy <= 100),
  duration_ms int not null default 0 check (duration_ms >= 0),
  keystrokes  int not null default 0 check (keystrokes >= 0),
  chars       int not null default 0 check (chars >= 0),
  errors      jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now()
);

alter table typing.typing_records enable row level security;

create policy "내 기록 읽기" on typing.typing_records
  for select to authenticated using (owner = (select bmr.uid()));
create policy "내 기록 쓰기" on typing.typing_records
  for insert to authenticated with check (owner = (select bmr.uid()));
create policy "내 기록 지우기" on typing.typing_records
  for delete to authenticated using (owner = (select bmr.uid()));

create index if not exists typing_records_owner_time_idx
  on typing.typing_records (owner, created_at desc);
create index if not exists typing_records_mode_idx
  on typing.typing_records (mode, lang, cpm desc);

-- 3) 최고 기록 — 랭킹에 쓰는 공개 표 ---------------------------------------
create table if not exists typing.typing_best (
  owner      uuid not null default bmr.uid(),
  mode       text not null check (mode in ('position', 'word', 'short', 'long')),
  lang       text not null check (lang in ('ko', 'en')),
  cpm        int not null default 0 check (cpm >= 0),
  accuracy   numeric(5, 1) not null default 0 check (accuracy >= 0 and accuracy <= 100),
  record_id  bigint references typing.typing_records(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (owner, mode, lang)
);

alter table typing.typing_best enable row level security;

create policy "최고 기록은 누구나 읽기" on typing.typing_best
  for select to anon, authenticated using (true);
create policy "내 최고 기록 쓰기" on typing.typing_best
  for insert to authenticated with check (owner = (select bmr.uid()));
create policy "내 최고 기록 고치기" on typing.typing_best
  for update to authenticated using (owner = (select bmr.uid())) with check (owner = (select bmr.uid()));

create index if not exists typing_best_rank_idx
  on typing.typing_best (mode, lang, cpm desc);

-- 4) 권한 (기본은 읽기만 주어지므로 쓰기를 직접 준다) ----------------------
grant select on typing.typing_profiles to anon, authenticated;
grant insert, update on typing.typing_profiles to authenticated;
grant select, insert, delete on typing.typing_records to authenticated;
grant select on typing.typing_best to anon, authenticated;
grant insert, update on typing.typing_best to authenticated;
grant usage, select on all sequences in schema typing to authenticated;
