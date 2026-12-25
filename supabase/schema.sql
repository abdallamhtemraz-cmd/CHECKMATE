-- CHECKMATE Auth + player profile setup. Safe to run more than once.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (char_length(username) between 3 and 20),
  avatar_url text,
  rating integer not null default 1200 check (rating between 100 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
drop policy if exists "Profiles are publicly readable" on public.profiles;
create policy "Profiles are publicly readable" on public.profiles for select to anon, authenticated using (true);
drop policy if exists "Players create their own profile" on public.profiles;
create policy "Players create their own profile" on public.profiles for insert to authenticated with check (auth.uid() = id);
drop policy if exists "Players update their own profile" on public.profiles;
create policy "Players update their own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_checkmate_user()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  requested_name text;
  fallback_name text;
begin
  requested_name := coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, 'player'), '@', 1));
  requested_name := left(regexp_replace(requested_name, '[^a-zA-Z0-9_]', '', 'g'), 20);
  if char_length(requested_name) < 3 then requested_name := 'player'; end if;
  fallback_name := 'player_' || substr(new.id::text, 1, 8);

  -- A duplicate username must never block account creation.
  insert into public.profiles (id, username)
  values (new.id, requested_name)
  on conflict do nothing;

  -- If the requested name was already taken, use a deterministic unique fallback.
  if not exists (select 1 from public.profiles where id = new.id) then
    insert into public.profiles (id, username)
    values (new.id, fallback_name)
    on conflict do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists on_checkmate_auth_user_created on auth.users;
create trigger on_checkmate_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_checkmate_user();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-avatars','player-avatars',true,2097152,array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public=true, file_size_limit=2097152, allowed_mime_types=array['image/png','image/jpeg','image/webp'];

drop policy if exists "Avatar images are public" on storage.objects;
create policy "Avatar images are public" on storage.objects for select using (bucket_id='player-avatars');
drop policy if exists "Players upload their own avatar" on storage.objects;
create policy "Players upload their own avatar" on storage.objects for insert to authenticated
with check (bucket_id='player-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Players update their own avatar" on storage.objects;
create policy "Players update their own avatar" on storage.objects for update to authenticated
using (bucket_id='player-avatars' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='player-avatars' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Players delete their own avatar" on storage.objects;
create policy "Players delete their own avatar" on storage.objects for delete to authenticated
using (bucket_id='player-avatars' and (storage.foldername(name))[1]=auth.uid()::text);


-- Private online matches and friend invitations.
create table if not exists public.online_games (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique check (room_code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  white_player uuid not null references auth.users(id) on delete cascade,
  black_player uuid references auth.users(id) on delete set null,
  fen text not null,
  pgn text not null default '',
  status text not null default 'waiting' check (status in ('waiting','active','finished','cancelled')),
  time_seconds integer not null default 600 check (time_seconds between 60 and 7200),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.online_games enable row level security;
drop policy if exists "Players can view open and joined matches" on public.online_games;
create policy "Players can view open and joined matches" on public.online_games
for select to authenticated
using (status = 'waiting' or auth.uid() = white_player or auth.uid() = black_player);
drop policy if exists "Players create their own matches" on public.online_games;
create policy "Players create their own matches" on public.online_games
for insert to authenticated
with check (auth.uid() = white_player and black_player is null);
drop policy if exists "Participants and invitees update matches" on public.online_games;
create policy "Participants and invitees update matches" on public.online_games
for update to authenticated
using (auth.uid() = white_player or auth.uid() = black_player or (status = 'waiting' and black_player is null and auth.uid() <> white_player))
with check (auth.uid() = white_player or auth.uid() = black_player);
create index if not exists online_games_room_code_idx on public.online_games(room_code);
create index if not exists online_games_players_idx on public.online_games(white_player, black_player);
do $$
begin
  alter publication supabase_realtime add table public.online_games;
exception when duplicate_object then null;
end $$;


-- Online clock persistence and random matchmaking support (safe to re-run).
alter table public.online_games add column if not exists white_time_ms integer;
alter table public.online_games add column if not exists black_time_ms integer;
alter table public.online_games add column if not exists increment_seconds integer not null default 0;
update public.online_games
set white_time_ms = coalesce(white_time_ms, time_seconds * 1000),
    black_time_ms = coalesce(black_time_ms, time_seconds * 1000)
where white_time_ms is null or black_time_ms is null;
alter table public.online_games alter column white_time_ms set default 600000;
alter table public.online_games alter column black_time_ms set default 600000;


-- Store the exact reason and winner when an online match ends.
alter table public.online_games add column if not exists result_reason text;
alter table public.online_games add column if not exists winner_color text;
alter table public.online_games drop constraint if exists online_games_winner_color_check;
alter table public.online_games add constraint online_games_winner_color_check
  check (winner_color is null or winner_color in ('w','b'));
alter table public.online_games drop constraint if exists online_games_result_reason_check;
alter table public.online_games add constraint online_games_result_reason_check
  check (result_reason is null or result_reason in ('checkmate','timeout','resignation','stalemate','repetition','material','draw'));
