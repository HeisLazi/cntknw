insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('workspaces','workspaces',false,52428800,array['application/octet-stream']);
create policy "Read own workspace versions" on storage.objects for select to authenticated
using (bucket_id='workspaces' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Add own workspace versions" on storage.objects for insert to authenticated
with check (bucket_id='workspaces' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy "Remove own workspace versions" on storage.objects for delete to authenticated
using (bucket_id='workspaces' and (storage.foldername(name))[1]=(select auth.uid())::text);
