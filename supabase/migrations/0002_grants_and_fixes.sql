-- TutorHub fix: table privileges (permission denied for table ...)
-- Run this in the Supabase Dashboard -> SQL Editor.
-- Safe to run more than once. It does not delete data.
--
-- Cause: newer Supabase projects do not give roles access to tables created
-- with SQL. Row Level Security (RLS) was on, but PostgreSQL privileges (GRANT)
-- were missing, so every request failed with code 42501
-- "permission denied for table sessions" before RLS was even checked.

-- ---------------------------------------------------------------------------
-- 1. Schema access
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Table privileges
-- RLS still limits each row. These GRANTs only let a role reach the table.
-- ---------------------------------------------------------------------------
grant select, insert, update on public.profiles to authenticated;
grant select on public.sessions to authenticated;
grant select, insert, update, delete on public.bookings to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Keep the same access for tables created later by this migration user
-- ---------------------------------------------------------------------------
alter default privileges in schema public
  grant select on tables to authenticated;
alter default privileges in schema public
  grant insert, update, delete on tables to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Make sure the ownership rows are correct if the tables already existed
-- No table, column or row is dropped or changed here.
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'bookings_user_id_fkey'
      and conrelid = 'public.bookings'::regclass
  ) then
    alter table public.bookings
      add constraint bookings_user_id_fkey
      foreign key (user_id) references auth.users (id) on delete cascade;
  end if;

  if not exists (
    select 1 from pg_constraint
    where conname = 'bookings_session_id_fkey'
      and conrelid = 'public.bookings'::regclass
  ) then
    alter table public.bookings
      add constraint bookings_session_id_fkey
      foreign key (session_id) references public.sessions (id) on delete cascade;
  end if;
end
$$;

-- Duplicate booking protection, in case it is missing.
create unique index if not exists bookings_one_active_per_session
  on public.bookings (user_id, session_id)
  where status = 'confirmed';

-- ---------------------------------------------------------------------------
-- 5. Storage access for the avatars bucket (already exists in a default project)
-- ---------------------------------------------------------------------------
-- Wrapped because storage.objects is owned by the storage admin role.
-- If the SQL Editor user cannot change it, the file still finishes.
do $$
begin
  grant usage on schema storage to authenticated;
  grant select on storage.objects to authenticated;
  grant insert, update, delete on storage.objects to authenticated;
exception
  when insufficient_privilege then
    raise notice 'Storage grants skipped: %. Avatar upload may still work with the default bucket policies.', sqlerrm;
end
$$;

-- ---------------------------------------------------------------------------
-- 6. Result: show what the roles can now do on these tables
-- ---------------------------------------------------------------------------
select table_name, privilege_type, grantee
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('profiles', 'sessions', 'bookings')
  and grantee in ('anon', 'authenticated')
order by table_name, grantee, privilege_type;
