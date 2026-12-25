-- CHECKMATE: run this entire script once in Supabase SQL Editor.
-- Creates player profiles, auto-creates a profile for new Auth users,
-- and enables private-per-user avatar uploads.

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
create policy "Profiles are publicly readable"
on public.profiles for select
to anon, authenticated
using (true);

drop policy if exists "Players create their own profile" on public.profiles;
create policy "Players create their own profile"
on public.profiles for insert
to authenticated
with check (auth.uid() = id);

drop policy if exists "Players update their own profile" on public.profiles;
create policy "Players update their own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

create or replace function public.handle_new_checkmate_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_name text;
  fallback_name text;
begin
  requested_name := coalesce(
    new.raw_user_meta_data ->> 'username',
    split_part(coalesce(new.email, 'player'), '@', 1)
  );
  requested_name := regexp_replace(requested_name, '[^a-zA-Z0-9_]', '', 'g');
  requested_name := left(requested_name, 20);

  if char_length(requested_name) < 3 then
    requested_name := 'player';
  end if;

  fallback_name := 'player_' || substr(new.id::text, 1, 8);

  insert into public.profiles (id, username)
  values (new.id, requested_name)
  on conflict (id) do nothing;

  if not exists (select 1 from public.profiles where id = new.id) then
    insert into public.profiles (id, username)
    values (new.id, fallback_name)
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_checkmate_auth_user_created on auth.users;
create trigger on_checkmate_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_checkmate_user();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'player-avatars',
  'player-avatars',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "Avatar images are public" on storage.objects;
create policy "Avatar images are public"
on storage.objects for select
using (bucket_id = 'player-avatars');

drop policy if exists "Players upload their own avatar" on storage.objects;
create policy "Players upload their own avatar"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'player-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Players update their own avatar" on storage.objects;
create policy "Players update their own avatar"
on storage.objects for update
to authenticated
using (
  bucket_id = 'player-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'player-avatars'
  and (storage.foldername(name))[1] = auth.uid()::text
);
