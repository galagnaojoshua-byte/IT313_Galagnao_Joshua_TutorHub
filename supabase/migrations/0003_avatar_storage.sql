-- TutorHub: profile photo storage (avatars bucket)
-- Run this in the Supabase Dashboard -> SQL Editor.
-- Safe to run more than once. It does not delete files or rows.
--
-- Object layout: <user-id>/profile.jpg or <user-id>/profile.png
-- One file per user, so replacing a photo never piles up old files.

-- ---------------------------------------------------------------------------
-- 1. Bucket: public read (the app renders a public URL), 5 MB limit
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

-- ---------------------------------------------------------------------------
-- 2. Storage privileges for signed-in users
-- storage.objects is owned by the storage admin, so a failure here is reported
-- as a notice instead of stopping the rest of the migration.
-- ---------------------------------------------------------------------------
do $$
begin
  grant usage on schema storage to authenticated;
  grant select, insert, update, delete on storage.objects to authenticated;
exception
  when insufficient_privilege then
    raise notice 'Storage grants skipped: %', sqlerrm;
end
$$;

-- ---------------------------------------------------------------------------
-- 3. Row Level Security policies
-- Owner check: the first folder of the path must be auth.uid().
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'avatars_public_read'
  ) then
    create policy "avatars_public_read"
      on storage.objects for select
      using (bucket_id = 'avatars');
  end if;
exception
  when insufficient_privilege then
    raise notice 'avatars_public_read skipped: %', sqlerrm;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'avatars_insert_own_folder'
  ) then
    create policy "avatars_insert_own_folder"
      on storage.objects for insert
      to authenticated
      with check (
        bucket_id = 'avatars'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
exception
  when insufficient_privilege then
    raise notice 'avatars_insert_own_folder skipped: %', sqlerrm;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'avatars_update_own_folder'
  ) then
    create policy "avatars_update_own_folder"
      on storage.objects for update
      to authenticated
      using (
        bucket_id = 'avatars'
        and (storage.foldername(name))[1] = auth.uid()::text
      )
      with check (
        bucket_id = 'avatars'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
exception
  when insufficient_privilege then
    raise notice 'avatars_update_own_folder skipped: %', sqlerrm;
end
$$;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage' and tablename = 'objects'
      and policyname = 'avatars_delete_own_folder'
  ) then
    create policy "avatars_delete_own_folder"
      on storage.objects for delete
      to authenticated
      using (
        bucket_id = 'avatars'
        and (storage.foldername(name))[1] = auth.uid()::text
      );
  end if;
exception
  when insufficient_privilege then
    raise notice 'avatars_delete_own_folder skipped: %', sqlerrm;
end
$$;

-- The profile row that stores the URL stays limited by the profiles RLS
-- policies (update only where auth.uid() = id). No extra policy is needed.

-- ---------------------------------------------------------------------------
-- 4. Result
-- ---------------------------------------------------------------------------
select id, name, public, file_size_limit, allowed_mime_types
from storage.buckets
where id = 'avatars';

select policyname, cmd, roles
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
  and policyname like 'avatars%'
order by policyname;
