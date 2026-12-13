create table if not exists public.letter_reads (
  letter_id uuid not null references public.letters(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (letter_id,user_id)
);
alter table public.letter_reads enable row level security;
drop policy if exists letter_reads_select_owner on public.letter_reads;
create policy letter_reads_select_owner on public.letter_reads for select to authenticated using (user_id = auth.uid());
drop policy if exists letter_reads_insert_owner on public.letter_reads;
create policy letter_reads_insert_owner on public.letter_reads for insert to authenticated with check (user_id = auth.uid() and exists(select 1 from public.letters l where l.id = letter_id));
drop policy if exists letter_reads_update_owner on public.letter_reads;
create policy letter_reads_update_owner on public.letter_reads for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid() and exists(select 1 from public.letters l where l.id = letter_id));
