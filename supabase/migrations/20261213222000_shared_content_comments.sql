create table if not exists public.content_comments (
  id uuid primary key default gen_random_uuid(),
  target_type text not null check (target_type in ('letters','memories','photos','couple_media','music')),
  target_id uuid not null,
  parent_id uuid references public.content_comments(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_by uuid not null references auth.users(id) on delete cascade,
  partner_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists content_comments_target_created_idx on public.content_comments (target_type, target_id, created_at);
alter table public.content_comments enable row level security;

drop policy if exists content_comments_select_pair on public.content_comments;
create policy content_comments_select_pair on public.content_comments for select to authenticated using (
  (created_by = auth.uid() or (partner_id = auth.uid() and are_linked_profiles(auth.uid(), created_by)))
  and case target_type
    when 'letters' then exists(select 1 from public.letters x where x.id = target_id)
    when 'memories' then exists(select 1 from public.memories x where x.id = target_id)
    when 'photos' then exists(select 1 from public.photos x where x.id = target_id)
    when 'couple_media' then exists(select 1 from public.couple_media x where x.id = target_id)
    when 'music' then exists(select 1 from public.music x where x.id = target_id)
    else false
  end
);

drop policy if exists content_comments_insert_owner on public.content_comments;
create policy content_comments_insert_owner on public.content_comments for insert to authenticated with check (
  created_by = auth.uid()
  and (partner_id is null or (partner_id = (select p.partner_id from public.profiles p where p.id = auth.uid()) and are_linked_profiles(auth.uid(), partner_id)))
  and case target_type
    when 'letters' then exists(select 1 from public.letters x where x.id = target_id)
    when 'memories' then exists(select 1 from public.memories x where x.id = target_id)
    when 'photos' then exists(select 1 from public.photos x where x.id = target_id)
    when 'couple_media' then exists(select 1 from public.couple_media x where x.id = target_id)
    when 'music' then exists(select 1 from public.music x where x.id = target_id)
    else false
  end
);

drop policy if exists content_comments_delete_owner on public.content_comments;
create policy content_comments_delete_owner on public.content_comments for delete to authenticated using (created_by = auth.uid());

create or replace function public.validate_comment_parent()
returns trigger language plpgsql set search_path = public, pg_temp as $$
begin
  if new.parent_id is not null and not exists (
    select 1 from public.content_comments c
    where c.id = new.parent_id and c.target_type = new.target_type and c.target_id = new.target_id
  ) then
    raise exception 'Reply must belong to the same shared item';
  end if;
  return new;
end;
$$;
drop trigger if exists content_comments_validate_parent on public.content_comments;
create trigger content_comments_validate_parent before insert or update of target_type, target_id, parent_id
on public.content_comments for each row execute function public.validate_comment_parent();
