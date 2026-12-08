-- Socle minimal « façon Supabase » pour tester supabase/schema.sql sur un Postgres 16 local.
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
end $$;
create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text unique, raw_user_meta_data jsonb, created_at timestamptz default now(), last_sign_in_at timestamptz);
-- Comme Supabase : date de confirmation de l'e-mail (ici confirmée par défaut ; CONFIRM=1 dans server.js la laisse vide jusqu'au lien)
alter table auth.users add column if not exists email_confirmed_at timestamptz default now();
create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
create schema if not exists storage;
create table if not exists storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, created_at timestamptz default now());
create or replace function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(name, '/') $$;
alter table storage.objects enable row level security;
grant usage on schema storage to anon, authenticated;
grant select, insert, update, delete on storage.objects to authenticated;
-- Double authentification (comme Supabase Auth) : jeton complet et facteurs TOTP
create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
grant execute on function auth.jwt() to anon, authenticated;
create table if not exists auth.mfa_factors (id uuid primary key, user_id uuid not null references auth.users(id) on delete cascade, friendly_name text, factor_type text default 'totp',
  status text not null default 'unverified', secret text, created_at timestamptz default now(), updated_at timestamptz default now());
alter database postgres set sg.admin_2fa = 'off';   -- tests : la 2FA obligatoire des admins (is_admin) est vérifiée à part dans test-securite-rls.sql
