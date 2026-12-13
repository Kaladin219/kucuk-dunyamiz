alter table public.notifications drop constraint if exists notifications_item_type_check;
alter table public.notifications add constraint notifications_item_type_check
  check (item_type in ('letter','memory','photo','music','media'));

drop policy if exists notifications_insert_comment on public.notifications;
create policy notifications_insert_comment on public.notifications
  for insert to authenticated with check (
    actor_id = auth.uid()
    and recipient_id = (select p.partner_id from public.profiles p where p.id = auth.uid())
    and are_linked_profiles(auth.uid(), recipient_id)
    and exists (
      select 1 from public.content_comments c
      where c.target_id = item_id and c.created_by = auth.uid()
        and c.partner_id = recipient_id
        and ((c.target_type = 'letters' and item_type = 'letter')
          or (c.target_type = 'memories' and item_type = 'memory')
          or (c.target_type = 'photos' and item_type = 'photo')
          or (c.target_type = 'couple_media' and item_type = 'media')
          or (c.target_type = 'music' and item_type = 'music'))
    )
    and case item_type
      when 'letter' then exists(select 1 from public.letters x where x.id = item_id and x.is_shared = true and x.partner_id = recipient_id)
      when 'memory' then exists(select 1 from public.memories x where x.id = item_id and x.partner_id = recipient_id)
      when 'photo' then exists(select 1 from public.photos x where x.id = item_id and x.partner_id = recipient_id)
      when 'media' then exists(select 1 from public.couple_media x where x.id = item_id and x.partner_id = recipient_id)
      when 'music' then exists(select 1 from public.music x where x.id = item_id and x.partner_id = recipient_id)
      else false
    end
  );
