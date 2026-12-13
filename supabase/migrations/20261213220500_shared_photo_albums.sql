-- Shared albums for the existing couple media collection.
-- Keep ungrouped legacy media visible; album_id is intentionally nullable.
create table if not exists public.photo_albums (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  created_by uuid not null references auth.users(id) on delete cascade,
  partner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists photo_albums_pair_created_idx
  on public.photo_albums (created_by, partner_id, created_at desc);
alter table public.photo_albums enable row level security;

drop policy if exists photo_albums_select_pair on public.photo_albums;
create policy photo_albums_select_pair on public.photo_albums
  for select to authenticated
  using (created_by = auth.uid() or (partner_id = auth.uid() and are_linked_profiles(auth.uid(), created_by)));

drop policy if exists photo_albums_insert_owner on public.photo_albums;
create policy photo_albums_insert_owner on public.photo_albums
  for insert to authenticated
  with check (created_by = auth.uid()
    and (partner_id is null or (partner_id = (select p.partner_id from public.profiles p where p.id = auth.uid())
      and are_linked_profiles(auth.uid(), partner_id))));

drop policy if exists photo_albums_update_owner on public.photo_albums;
create policy photo_albums_update_owner on public.photo_albums
  for update to authenticated using (created_by = auth.uid())
  with check (created_by = auth.uid()
    and (partner_id is null or (partner_id = (select p.partner_id from public.profiles p where p.id = auth.uid())
      and are_linked_profiles(auth.uid(), partner_id)));

drop policy if exists photo_albums_delete_owner on public.photo_albums;
create policy photo_albums_delete_owner on public.photo_albums
  for delete to authenticated using (created_by = auth.uid());

alter table public.couple_media
  add column if not exists album_id uuid references public.photo_albums(id) on delete set null;
create index if not exists couple_media_album_created_idx
  on public.couple_media (album_id, created_at desc) where album_id is not null;

drop policy if exists couple_media_insert_owner on public.couple_media;
create policy couple_media_insert_owner on public.couple_media
  for insert to authenticated with check (
    created_by = auth.uid()
    and (partner_id is null or partner_id = (select p.partner_id from public.profiles p where p.id = auth.uid()))
    and (partner_id is null or are_linked_profiles(auth.uid(), partner_id))
    and storage_path like auth.uid()::text || '/%'
    and (album_id is null or exists (select 1 from public.photo_albums a where a.id = album_id
      and (a.created_by = auth.uid() or (a.partner_id = auth.uid() and are_linked_profiles(auth.uid(), a.created_by)))))
  );

drop policy if exists couple_media_update_owner on public.couple_media;
create policy couple_media_update_owner on public.couple_media
  for update to authenticated using (created_by = auth.uid()) with check (
    created_by = auth.uid()
    and (partner_id is null or partner_id = (select p.partner_id from public.profiles p where p.id = auth.uid()))
    and (partner_id is null or are_linked_profiles(auth.uid(), partner_id))
    and storage_path like auth.uid()::text || '/%'
    and (album_id is null or exists (select 1 from public.photo_albums a where a.id = album_id
      and (a.created_by = auth.uid() or (a.partner_id = auth.uid() and are_linked_profiles(auth.uid(), a.created_by))))
  );
