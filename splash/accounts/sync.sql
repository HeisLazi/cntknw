create table public.workspace_heads (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 revision uuid not null,
 previous uuid,
 changed_at timestamptz not null default now()
);
alter table public.workspace_heads enable row level security;
revoke all on public.workspace_heads from public,anon,authenticated;
grant select,insert,update on public.workspace_heads to authenticated;
create policy "Own workspace only" on public.workspace_heads for all to authenticated
using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
create function public.advance_workspace(expected uuid, next_id uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if expected is null then
  insert into public.workspace_heads(revision) values(next_id) on conflict do nothing;
 else
  update public.workspace_heads set previous=revision,revision=next_id,changed_at=now()
  where owner=(select auth.uid()) and revision=expected;
 end if;
 return found;
end $$;
revoke all on function public.advance_workspace(uuid,uuid) from public,anon;
grant execute on function public.advance_workspace(uuid,uuid) to authenticated;
