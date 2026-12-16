-- 004_storage.sql
-- Private storage bucket 'party-photos' and member-scoped RLS policies

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'party-photos',
  'party-photos',
  false,
  10485760,
  array['image/jpeg', 'image/webp', 'image/png']
)
on conflict (id) do update
  set public = false,
      file_size_limit = 10485760,
      allowed_mime_types = array['image/jpeg', 'image/webp', 'image/png'];

-- Path format: {room_id}/{member_id}/{filename}
drop policy if exists "party_photos_select_member" on storage.objects;
create policy "party_photos_select_member"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'party-photos'
    and public.is_room_member(public.try_uuid((storage.foldername(name))[1]))
  );

drop policy if exists "party_photos_insert_member" on storage.objects;
create policy "party_photos_insert_member"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'party-photos'
    and public.is_room_member(public.try_uuid((storage.foldername(name))[1]))
    and public.try_uuid((storage.foldername(name))[2]) = public.current_member_id(public.try_uuid((storage.foldername(name))[1]))
    and exists (
      select 1 from public.rooms r
      where r.id = public.try_uuid((storage.foldername(name))[1])
        and r.status <> 'closed'
    )
  );

drop policy if exists "party_photos_delete_owner_or_host" on storage.objects;
create policy "party_photos_delete_owner_or_host"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'party-photos'
    and (
      public.try_uuid((storage.foldername(name))[2]) = public.current_member_id(public.try_uuid((storage.foldername(name))[1]))
      or public.is_room_host(public.try_uuid((storage.foldername(name))[1]))
    )
    and exists (
      select 1 from public.rooms r
      where r.id = public.try_uuid((storage.foldername(name))[1])
        and r.status <> 'closed'
    )
  );
