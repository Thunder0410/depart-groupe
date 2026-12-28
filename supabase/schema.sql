-- =====================================================================================
-- SportsGroup : base de données de la phase de test (Supabase, région UE)
--
-- À coller en une fois dans Supabase > SQL Editor > New query, puis « Run ».
-- Le script peut être relancé : il ne supprime aucune donnée existante.
--
-- Principes :
--  * chaque table a la sécurité par ligne (RLS) : le navigateur ne voit que ce qu'il a le droit de voir ;
--  * le nom de famille, l'e-mail, les références (poids, FTP), les listes favoris/évités, les dispos
--    et les avis ne sont lisibles que par leur propriétaire (les avis : par personne, seulement agrégés) ;
--    l'équipe voit le nom complet et l'e-mail dans sa liste des membres (sg_admin_members), jamais les autres membres ;
--  * les règles métier qui comptent (capacité d'un groupe, avis seulement entre membres d'une sortie
--    terminée, note de confiance) sont vérifiées ici, côté serveur, pas seulement dans le site.
-- =====================================================================================

create extension if not exists pgcrypto;

-- ---------- Profils ----------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users on delete cascade,
  prenom      text not null check (char_length(prenom) between 1 and 40),
  initiale    text not null default '' check (initiale ~ '^([[:upper:]]\.)?$'),
  sports      text[] not null default '{}',
  levels      jsonb not null default '{}'::jsonb,
  cibles      jsonb not null default '{}'::jsonb,       -- allure cible par sport (échelle interne du site)
  region      text not null default 'namur',   -- contrôlée par sg_place_ok (section « Lieux du monde entier »)
  lang        text not null default 'fr' check (lang in ('fr','nl','en','de')),
  photo_path  text check (photo_path is null or char_length(photo_path) <= 120),
  photo_vis   smallint not null default 1 check (photo_vis between 0 and 2),  -- 1 membres de mes sorties, 2 personne (0 « tous » n'existe plus : traité comme 1)
  guide_done  boolean not null default false,
  ref_code    text not null unique default substr(md5(gen_random_uuid()::text), 1, 8),
  is_admin    boolean not null default false,
  created_at  timestamptz not null default now(),
  check (pg_column_size(levels) < 2000 and pg_column_size(cibles) < 2000 and cardinality(sports) <= 10)
);

create table if not exists public.private_profiles (
  id          uuid primary key references public.profiles on delete cascade,
  nom         text not null default '' check (char_length(nom) <= 60),
  referred_by uuid references public.profiles on delete set null,
  settings    jsonb not null default '{}'::jsonb,       -- refs, refVis, agenda, suggest, notifications, news
  check (pg_column_size(settings) < 8000)
);

-- ---------- Double authentification (2FA, facultative) ---------------------------------
-- Le membre peut ajouter un code à 6 chiffres (application d'authentification, TOTP) : Supabase Auth
-- garde le secret (auth.mfa_factors). Si le membre a une double authentification active, une session
-- ouverte avec le seul mot de passe (aal1) ne lit ni ne modifie rien tant que le code n'est pas donné (aal2).
create or replace function public.sg_aal_ok() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select auth.uid() is null
      or coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
      or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status::text = 'verified')
$$;
revoke all on function public.sg_aal_ok() from public;
grant execute on function public.sg_aal_ok() to anon, authenticated;

-- L'équipe aussi : pas de droits d'admin sans le code quand la 2FA est active
-- Double authentification OBLIGATOIRE pour l'équipe (décision de Martin, 08/12/2026) : un compte admin n'a ses droits
-- que dans une session ouverte avec le code (aal2). Un mot de passe volé ne donne donc jamais les pouvoirs de modération.
-- Seule exception : la base de test locale (outils/test-mode-test/bootstrap.sql) règle sg.admin_2fa = 'off' ; aucune API ne peut le changer.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false) and public.sg_aal_ok()
     and (coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2' or coalesce(current_setting('sg.admin_2fa', true), '') = 'off')
$$;

-- Membres fictifs de démonstration (supabase/demo-fictifs.sql) : listés ici, visibles des seuls admins.
-- Table vide en temps normal ; personne ne la lit ni ne l'écrit depuis le site.
create table if not exists public.demo_users (id uuid primary key references public.profiles on delete cascade);
alter table public.demo_users enable row level security;
revoke all on public.demo_users from anon, authenticated;
create or replace function public.sg_is_demo(p uuid) returns boolean
language sql stable security definer set search_path = public as $$ select exists (select 1 from public.demo_users d where d.id = p) $$;
-- vrai si p est fictif et que la personne connectée n'est pas admin (donc : à cacher)
create or replace function public.sg_demo_hide(p uuid) returns boolean
language sql stable security definer set search_path = public as $$ select public.sg_is_demo(p) and not public.is_admin() $$;
revoke all on function public.sg_is_demo(uuid), public.sg_demo_hide(uuid) from public;
grant execute on function public.sg_is_demo(uuid), public.sg_demo_hide(uuid) to anon, authenticated;

create or replace function public.sg_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Brussels')::date $$;

-- Création automatique du profil à l'inscription (données envoyées par le formulaire)
-- ---------- Lieux du monde entier (28/12/2026) ----------------------------------------
-- Une ville est une clé qui se décrit elle-même : PAYS~lat~lng~Fuseau~Nom, par exemple FR~50.63~3.06~Europe/Paris~Lille
-- (code ISO du pays, centre de la commune à 2 décimales, fuseau IANA). Les 51 villes belges d'avant (« tournai »…) restent valables.
create or replace function public.sg_legacy_places() returns table (k text, ville text, lat double precision, lng double precision)
language sql immutable set search_path = public as $$
  select * from (values
    ('namur','Namur',50.4605,4.8606),('bxl','Bruxelles',50.8115,4.3760),('wavre','Wavre',50.7155,4.6110),('lln','Louvain-la-Neuve',50.6677,4.6120),
    ('liege','Liège',50.6170,5.5730),('spa','Spa (Ardennes)',50.4925,5.8640),('gand','Gand',51.0470,3.6930),('tournai','Tournai',50.6276,3.3826),
    ('oudenaarde','Audenarde',50.8460,3.6050),('mons','Mons',50.4542,3.9523),('charleroi','Charleroi',50.4108,4.4446),('laLouviere','La Louvière',50.4797,4.1867),
    ('mouscron','Mouscron',50.7446,3.2063),('ath','Ath',50.6292,3.7778),('leuze','Leuze-en-Hainaut',50.6000,3.6170),('peruwelz','Péruwelz',50.5090,3.5930),
    ('soignies','Soignies',50.5794,4.0710),('binche','Binche',50.4110,4.1650),('nivelles','Nivelles',50.5981,4.3285),('waterloo','Waterloo',50.7146,4.3995),
    ('gembloux','Gembloux',50.5610,4.6990),('huy','Huy',50.5193,5.2394),('andenne','Andenne',50.4880,5.0960),('dinant','Dinant',50.2606,4.9122),
    ('ciney','Ciney',50.2945,5.1000),('marche','Marche-en-Famenne',50.2271,5.3444),('durbuy','Durbuy',50.3530,5.4560),('verviers','Verviers',50.5891,5.8626),
    ('eupen','Eupen',50.6280,6.0360),('malmedy','Malmedy',50.4260,6.0280),('bastogne','Bastogne',50.0003,5.7158),('libramont','Libramont',49.9200,5.3790),
    ('arlon','Arlon',49.6833,5.8167),('chimay','Chimay',50.0480,4.3170),('halle','Hal',50.7340,4.2340),('leuven','Louvain',50.8798,4.7005),
    ('mechelen','Malines',51.0259,4.4776),('antwerpen','Anvers',51.2194,4.4025),('brugge','Bruges',51.2093,3.2247),('oostende','Ostende',51.2300,2.9200),
    ('kortrijk','Courtrai',50.8280,3.2650),('ieper','Ypres',50.8510,2.8850),('roeselare','Roulers',50.9440,3.1240),('ronse','Renaix',50.7460,3.6000),
    ('geraardsbergen','Grammont',50.7730,3.8820),('aalst','Alost',50.9380,4.0400),('sintniklaas','Saint-Nicolas',51.1650,4.1430),
    ('turnhout','Turnhout',51.3220,4.9440),('hasselt','Hasselt',50.9300,5.3378),('genk','Genk',50.9650,5.5000),('tongeren','Tongres',50.7800,5.4640)
    
  ) v(k, ville, lat, lng) $$;
-- Clé bien formée ? Les caractères < > " & ' ` sont refusés, le fuseau doit exister (un faux fuseau bloquerait les rappels de tous).
create or replace function public.sg_place_ok(p text) returns boolean
language plpgsql stable set search_path = public as $$
declare a text[];
begin
  if p is null then return false; end if;
  if position('~' in p) = 0 then return char_length(p) between 1 and 40; end if;
  if char_length(p) > 120 or p !~ '^[A-Z]{2}~-?[0-9]{1,2}(\.[0-9]{1,2})?~-?[0-9]{1,3}(\.[0-9]{1,2})?~[A-Za-z0-9_+/-]{1,40}~[^~<>"&''`[:cntrl:]]{1,60}$' then return false; end if;
  a := string_to_array(p, '~');
  if abs(a[2]::numeric) > 90 or abs(a[3]::numeric) > 180 then return false; end if;
  perform now() at time zone a[4];
  return true;
exception when others then return false;
end $$;
create or replace function public.sg_place(p text) returns table (pays text, ville text, lat double precision, lng double precision, tz text)
language sql immutable set search_path = public as $$
  select a[1], a[5], a[2]::double precision, a[3]::double precision, a[4] from (select string_to_array(p, '~') as a) x where p like '%~%~%~%~%'
  union all
  select 'BE', coalesce(l.ville, initcap(p)), l.lat, l.lng, 'Europe/Brussels'
    from (select 1) one left join public.sg_legacy_places() l on l.k = p where p not like '%~%~%~%~%' $$;
create or replace function public.sg_place_name(p text) returns text
language sql immutable set search_path = public as $$ select ville from public.sg_place(p) $$;
-- L'heure qu'il est chez un membre, d'après la ville de son profil (rappels, notifications, relances par e-mail)
create or replace function public.sg_local(p_region text, p_now timestamptz)
returns table (tz text, loc timestamp, today date, hm time, mon date, day boolean)
language sql stable set search_path = public as $$
  select z.tz, t.loc, t.loc::date, t.loc::time, date_trunc('week', t.loc)::date, t.loc::time between time '07:30' and time '22:00'
    from (select coalesce((select x.tz from public.sg_place(p_region) x limit 1), 'Europe/Brussels') as tz) z
    cross join lateral (select p_now at time zone z.tz as loc) t $$;
alter table public.profiles drop constraint if exists profiles_region_check;
alter table public.profiles add constraint profiles_region_check check (public.sg_place_ok(region)) not valid;

-- « Comment me reconnaître » (tenue, vélo) : texte court (80 caractères), montré seulement aux membres d'une même sortie (sg_ride_faces)
create or replace function public.sg_clean_settings(s jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select case when s ? 'look' then
           case when jsonb_typeof(s->'look') = 'string' and char_length(trim(s->>'look')) > 0
                then jsonb_set(s, '{look}', to_jsonb(left(trim(s->>'look'), 80))) else s - 'look' end
         else s end
$$;
create or replace function public.sg_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_nom text := left(trim(coalesce(m->>'nom', '')), 60);
  v_sports text[];
  v_ref uuid;
begin
  select coalesce(array_agg(s), '{}') into v_sports
    from jsonb_array_elements_text(case when jsonb_typeof(m->'sports') = 'array' then m->'sports' else '[]'::jsonb end) s
   where s in ('velo','course','natation','rando','muscu','padel');
  insert into public.profiles (id, prenom, initiale, sports, levels, cibles, region, lang)
  values (new.id,
          coalesce(nullif(left(trim(coalesce(m->>'prenom', '')), 40), ''), 'Membre'),
          case when upper(left(v_nom, 1)) ~ '^[[:upper:]]$' then upper(left(v_nom, 1)) || '.' else '' end,
          v_sports,
          case when jsonb_typeof(m->'levels') = 'object' then m->'levels' else '{}'::jsonb end,
          '{}'::jsonb,
          case when public.sg_place_ok(m->>'region') then m->>'region' else 'namur' end,
          case when m->>'lang' in ('fr','nl','en','de') then m->>'lang' else 'fr' end)
  on conflict (id) do nothing;
  if coalesce(m->>'ref', '') <> '' then
    select id into v_ref from public.profiles where ref_code = m->>'ref' and id <> new.id;
  end if;
  insert into public.private_profiles (id, nom, referred_by, settings)
  values (new.id, v_nom, v_ref, public.sg_clean_settings(case when jsonb_typeof(m->'settings') = 'object' then m->'settings' else '{}'::jsonb end))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists sg_on_auth_user_created on auth.users;
create trigger sg_on_auth_user_created after insert on auth.users
  for each row execute function public.sg_new_user();

-- Champs protégés : un membre ne peut pas se donner les droits admin ni changer son code de parrainage
create or replace function public.sg_protect_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.id := old.id; new.ref_code := old.ref_code; new.created_at := old.created_at;
  if auth.uid() is not null and not public.is_admin() then new.is_admin := old.is_admin; end if;  -- l'éditeur SQL (sans auth.uid) peut nommer un admin
  return new;
end $$;
drop trigger if exists sg_protect_profile on public.profiles;
create trigger sg_protect_profile before update on public.profiles
  for each row execute function public.sg_protect_profile();

create or replace function public.sg_protect_private() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.id := old.id;
  -- Le parrain est fixé à l'inscription ; seule exception : sg_set_referrer (inscription par Google), une fois, si aucun parrain
  if not (old.referred_by is null and current_setting('sg.set_ref', true) = '1') then new.referred_by := old.referred_by; end if;
  -- La preuve d'acceptation des conditions (date, version, majorité déclarée) ne peut plus être effacée ni réécrite
  if old.settings ? 'accept' then new.settings := jsonb_set(coalesce(new.settings, '{}'::jsonb), '{accept}', old.settings->'accept'); end if;
  new.settings := public.sg_clean_settings(new.settings);
  update public.profiles
     set initiale = case when upper(left(trim(new.nom), 1)) ~ '^[[:upper:]]$' then upper(left(trim(new.nom), 1)) || '.' else '' end
   where id = new.id;
  return new;
end $$;
drop trigger if exists sg_protect_private on public.private_profiles;
create trigger sg_protect_private before update on public.private_profiles
  for each row execute function public.sg_protect_private();

-- ---------- Sorties -----------------------------------------------------------------
create table if not exists public.rides (
  id          uuid primary key default gen_random_uuid(),
  sport       text not null check (sport in ('velo','course','natation','rando','muscu','padel')),
  leader      uuid not null references public.profiles on delete cascade,
  nom         text not null default '' check (char_length(nom) <= 80),
  lieu        text not null check (public.sg_place_ok(lieu)),
  rdv         text not null default '' check (char_length(rdv) <= 120),
  adr         text not null default '' check (char_length(adr) <= 160),
  lat         double precision check (lat is null or lat between -90 and 90),
  lng         double precision check (lng is null or lng between -180 and 180),
  jour        date not null,
  heure       time not null,
  duree       numeric(4,2) not null check (duree between 0.25 and 12),
  allure      numeric(4,1) not null check (allure between 1 and 60),
  max         smallint not null check (max between 2 and 50),
  velo        text not null default 'route' check (char_length(velo) <= 20),
  nerv        smallint not null default 2 check (nerv between 0 and 3),   -- 0 cool … 3 nerveux (« C'est la guerre » retiré le 01/12/2026)
  deniv       integer not null default 0 check (deniv between 0 and 10000),
  meteo       boolean not null default false,
  virtuel     jsonb check (virtuel is null or pg_column_size(virtuel) < 1000),
  org         jsonb check (org is null or pg_column_size(org) < 1000),
  mods        smallint[] not null default '{}' check (cardinality(mods) <= 10),
  fav_first   boolean not null default true,
  slot        smallint check (slot between 0 and 3),          -- groupe formé depuis « Ma semaine »
  cancelled   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists rides_sport_jour on public.rides (sport, jour);
-- Durées dès 15 minutes, par quarts d'heure (20/12/2026) : l'ancienne colonne numeric(3,1) arrondissait 0,25 en 0,3
do $$ begin
  if (select numeric_scale from information_schema.columns
       where table_schema = 'public' and table_name = 'rides' and column_name = 'duree') is distinct from 2 then
    alter table public.rides alter column duree type numeric(4,2);
  end if;
end $$;
alter table public.rides drop constraint if exists rides_duree_check;
alter table public.rides add constraint rides_duree_check check (duree between 0.25 and 12);
-- 0 = tout public, 1 = sur invitation (visible seulement du chef de file, des invités et des inscrits)
alter table public.rides add column if not exists vis smallint not null default 0 check (vis in (0,1));
-- Modifier un groupe / chef de file qui se retire (01/12/2026) : tenues par le serveur, voir plus bas
alter table public.rides add column if not exists orphan_since timestamptz;   -- le chef de file s'est retiré, personne n'a encore repris
alter table public.rides add column if not exists edited_at timestamptz;      -- dernière correction après qu'un membre a rejoint
alter table public.rides add column if not exists edit_fields text[] not null default '{}' check (cardinality(edit_fields) <= 20);
-- Heure de l'annulation (16/12/2026) : tenue par le serveur, sert à prévenir les inscrits sur leur téléphone
alter table public.rides add column if not exists cancelled_at timestamptz;
-- Photo d'étiquette du groupe (20/12/2026), facultative : chemin dans le bucket privé « tags » (voir la section « Photo d'étiquette »)
alter table public.rides add column if not exists tag_path text check (tag_path is null or char_length(tag_path) <= 120);
-- Sortie refaite (« Refaire ma dernière sortie », 20/12/2026) : la discussion de la sortie précédente continue (section « Discussion reprise »)
alter table public.rides add column if not exists prev_ride uuid references public.rides on delete set null;
-- Lieu, pays et fuseau (28/12/2026) : tenus par le serveur d'après « lieu » (sg_a_place). « jour » et « heure » sont ceux du lieu de départ ;
-- starts_at est l'instant du départ en temps universel (UTC), calculé par la base : c'est lui qui sert à comparer deux heures.
alter table public.rides add column if not exists tz text not null default 'Europe/Brussels' check (char_length(tz) <= 40);
alter table public.rides add column if not exists pays text not null default 'BE' check (pays ~ '^[A-Z]{2}$');
alter table public.rides add column if not exists ville text not null default '' check (char_length(ville) <= 60);
alter table public.rides add column if not exists starts_at timestamptz generated always as ((jour + heure) at time zone tz) stored;
create index if not exists rides_sport_start on public.rides (sport, starts_at);
alter table public.rides drop constraint if exists rides_lieu_check;
alter table public.rides add constraint rides_lieu_check check (public.sg_place_ok(lieu)) not valid;
create or replace function public.sg_a_place() returns trigger   -- « a » : passe avant sg_check_ride (ordre alphabétique)
language plpgsql security definer set search_path = public as $$
declare x record;
begin
  if not public.sg_place_ok(new.lieu) then raise exception 'Lieu inconnu' using errcode = 'check_violation'; end if;
  select * into x from public.sg_place(new.lieu) limit 1;
  new.tz := x.tz; new.pays := x.pays; new.ville := left(x.ville, 60);
  -- sans point précis, la sortie compte au centre de sa ville (la recherche par distance a toujours une position)
  if new.lat is null and new.virtuel is null and x.lat is not null and (tg_op = 'INSERT' or new.lieu is distinct from old.lieu) then
    new.lat := x.lat; new.lng := x.lng; end if;
  return new;
end $$;
drop trigger if exists sg_a_place on public.rides;
create trigger sg_a_place before insert or update on public.rides for each row execute function public.sg_a_place();
create or replace function public.sg_stamp_cancel() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.cancelled_at := null;
  elsif new.cancelled and not old.cancelled then new.cancelled_at := now();
  elsif not new.cancelled then new.cancelled_at := null;
  else new.cancelled_at := old.cancelled_at; end if;
  return new;
end $$;
drop trigger if exists sg_stamp_cancel on public.rides;
create trigger sg_stamp_cancel before insert or update on public.rides for each row execute function public.sg_stamp_cancel();

create or replace function public.sg_ride_end(r public.rides) returns timestamptz
language sql immutable as $$ select ((r.jour + r.heure) at time zone r.tz) + r.duree * interval '1 hour' $$;

create or replace function public.sg_check_ride() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_today date := (now() at time zone new.tz)::date;   -- le jour qu'il est au lieu de départ
begin
  if tg_op = 'INSERT' then
    new.leader := auth.uid();
    new.cancelled := false;
    perform public.sg_guard('lead');   -- faux profils : e-mail confirmé, pas en pause, plafonds (section « Anti-robots »)
    if new.jour < v_today or new.jour > v_today + 30 then
      raise exception 'Date hors de la période autorisée' using errcode = 'check_violation';
    end if;
  else
    new.id := old.id; new.sport := old.sport; new.created_at := old.created_at;
    -- Le chef de file ne change que par sg_take_lead (un membre reprend un groupe dont le chef s'est retiré) ou sg_wave_leader
    if coalesce(current_setting('sg.take_lead', true), '') <> '' and current_setting('sg.take_lead', true) = auth.uid()::text
       and old.orphan_since is not null and exists (select 1 from public.ride_members m where m.ride_id = old.id and m.user_id = auth.uid()) then
      new.leader := auth.uid();
    else
      new.leader := old.leader;
    end if;
    if (new.jour, new.heure) is distinct from (old.jour, old.heure) and auth.uid() is not null and not public.is_admin()
       and (new.jour < v_today or new.jour > v_today + 30) then
      raise exception 'Date hors de la période autorisée' using errcode = 'check_violation';
    end if;
  end if;
  -- Badge « club vérifié » : seulement par l'équipe
  if new.org is not null and not public.is_admin() then
    new.org := jsonb_set(new.org, '{verified}', 'false'::jsonb);
  end if;
  return new;
end $$;
drop trigger if exists sg_check_ride on public.rides;
create trigger sg_check_ride before insert or update on public.rides
  for each row execute function public.sg_check_ride();

create table if not exists public.ride_members (
  ride_id    uuid not null references public.rides on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ride_id, user_id)
);
create index if not exists ride_members_user on public.ride_members (user_id);

create or replace function public.sg_leader_joins() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.ride_members (ride_id, user_id) values (new.id, new.leader) on conflict do nothing;
  return new;
end $$;
drop trigger if exists sg_leader_joins on public.rides;
create trigger sg_leader_joins after insert on public.rides
  for each row execute function public.sg_leader_joins();

-- Rejoindre : groupe pas complet, pas annulé, pas déjà parti
create or replace function public.sg_check_join() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides; n int;
begin
  select * into r from public.rides where id = new.ride_id for update;
  if r.id is null or r.cancelled then raise exception 'Sortie indisponible' using errcode = 'check_violation'; end if;
  if r.leader = new.user_id then return new; end if;
  if new.user_id = auth.uid() then perform public.sg_guard('join'); end if;   -- faux profils (section « Anti-robots »)
  if r.vis = 1 and not exists (select 1 from public.ride_invites i where i.ride_id = new.ride_id and i.user_id = new.user_id) then
    raise exception 'Sortie sur invitation' using errcode = 'check_violation';
  end if;
  if (r.jour + r.heure) at time zone r.tz < now() then raise exception 'Sortie déjà partie' using errcode = 'check_violation'; end if;
  select count(*) into n from public.ride_members where ride_id = new.ride_id;
  if n >= r.max then raise exception 'Groupe complet' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop trigger if exists sg_check_join on public.ride_members;
create trigger sg_check_join before insert on public.ride_members
  for each row execute function public.sg_check_join();

create or replace function public.sg_is_member(p_ride uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ride_members where ride_id = p_ride and user_id = auth.uid())
$$;

-- Sécurité (audit du 30/11/2026) : ne répond que si l'on fait partie de la paire (ou admin),
-- sinon n'importe qui pouvait reconstituer qui sort avec qui.
create or replace function public.sg_met(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select (auth.uid() is not null and (auth.uid() in (a, b) or public.is_admin()))
     and exists (select 1 from public.ride_members x join public.ride_members y on y.ride_id = x.ride_id
                  where x.user_id = a and y.user_id = b)
$$;

-- ---------- Invitations, « peut-être », « je ne viens plus » -------------------------
create table if not exists public.ride_invites (
  ride_id    uuid not null references public.rides on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  declined   boolean not null default false,             -- l'invité a dit qu'il ne vient pas (ou plus)
  created_at timestamptz not null default now(),
  primary key (ride_id, user_id)
);
create index if not exists ride_invites_user on public.ride_invites (user_id);

create or replace function public.sg_check_invite() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_leader uuid;
begin
  select leader into v_leader from public.rides where id = new.ride_id;
  new.declined := false; new.created_at := now();
  if new.user_id = v_leader then raise exception 'Invitation impossible' using errcode = 'check_violation'; end if;
  -- quelqu'un qui t'a mis dans ses « évités » ne reçoit pas tes invitations (sans qu'on te dise pourquoi)
  if exists (select 1 from public.lists l where l.owner = new.user_id and l.target = v_leader and l.kind = 'block') then
    raise exception 'Invitation impossible' using errcode = 'check_violation'; end if;
  if (select count(*) from public.ride_invites where ride_id = new.ride_id) >= 50 then
    raise exception 'Trop d''invitations pour cette sortie' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop trigger if exists sg_check_invite on public.ride_invites;
create trigger sg_check_invite before insert on public.ride_invites
  for each row execute function public.sg_check_invite();

create table if not exists public.ride_maybe (
  ride_id    uuid not null references public.rides on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ride_id, user_id)
);

-- Une sortie est visible si elle est tout public, ou si on en est le chef de file, invité, inscrit, ou admin
create or replace function public.sg_ride_visible(p_ride uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rides r where r.id = p_ride and (r.vis = 0 or r.leader = auth.uid()))
      or exists (select 1 from public.ride_invites i where i.ride_id = p_ride and i.user_id = auth.uid())
      or exists (select 1 from public.ride_members m where m.ride_id = p_ride and m.user_id = auth.uid())
      or public.is_admin() $$;
create or replace function public.sg_is_leader(p_ride uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.rides r where r.id = p_ride and r.leader = auth.uid() and r.orphan_since is null) $$;

-- « Peut-être » : même contrôles qu'une inscription, sans prendre de place
create or replace function public.sg_check_maybe() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides;
begin
  select * into r from public.rides where id = new.ride_id;
  if r.id is null or r.cancelled or (r.jour + r.heure) at time zone r.tz < now() then
    raise exception 'Sortie indisponible' using errcode = 'check_violation'; end if;
  if r.vis = 1 and r.leader <> new.user_id and not exists (select 1 from public.ride_invites i where i.ride_id = new.ride_id and i.user_id = new.user_id) then
    raise exception 'Sortie sur invitation' using errcode = 'check_violation'; end if;
  update public.ride_invites set declined = false where ride_id = new.ride_id and user_id = new.user_id;
  return new;
end $$;
drop trigger if exists sg_check_maybe on public.ride_maybe;
create trigger sg_check_maybe before insert on public.ride_maybe
  for each row execute function public.sg_check_maybe();

-- S'inscrire retire le « peut-être » ; quitter marque l'invité comme « ne vient plus »
create or replace function public.sg_member_moves() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    delete from public.ride_maybe where ride_id = new.ride_id and user_id = new.user_id;
    update public.ride_invites set declined = false where ride_id = new.ride_id and user_id = new.user_id;
    return new;
  end if;
  update public.ride_invites set declined = true where ride_id = old.ride_id and user_id = old.user_id;
  -- groupe sans chef de file que tout le monde a quitté : il s'annule tout seul
  if exists (select 1 from public.rides r where r.id = old.ride_id and r.orphan_since is not null and not r.cancelled)
     and not exists (select 1 from public.ride_members m where m.ride_id = old.ride_id) then
    perform set_config('sg.sys', '1', true);
    update public.rides set cancelled = true where id = old.ride_id;
    perform set_config('sg.sys', '', true);
  end if;
  return old;
end $$;
drop trigger if exists sg_member_moves on public.ride_members;
create trigger sg_member_moves after insert or delete on public.ride_members
  for each row execute function public.sg_member_moves();

-- ---------- Messages du groupe ------------------------------------------------------
create table if not exists public.messages (
  id         bigint generated always as identity primary key,
  ride_id    uuid not null references public.rides on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  body       text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists messages_ride on public.messages (ride_id, created_at);

-- ---------- Ma semaine : disponibilités ---------------------------------------------
create table if not exists public.dispos (
  user_id  uuid not null references public.profiles on delete cascade default auth.uid(),
  sport    text not null check (sport in ('velo','course','natation','rando','muscu','padel')),
  jour     date not null,
  slot     smallint not null check (slot between 0 and 3),
  lieu     text not null check (public.sg_place_ok(lieu)),
  lat      double precision, lng double precision,
  allure   numeric(4,1),
  meteo    boolean not null default false,
  primary key (user_id, sport, jour, slot)
);

alter table public.dispos drop constraint if exists dispos_lieu_check;
alter table public.dispos add constraint dispos_lieu_check check (public.sg_place_ok(lieu)) not valid;

-- ---------- Listes privées : favoris (liste blanche) et évités (liste noire) ---------
create table if not exists public.lists (
  owner   uuid not null references public.profiles on delete cascade default auth.uid(),
  target  uuid not null references public.profiles on delete cascade,
  kind    text not null check (kind in ('fav','block')),
  alert   boolean not null default false,
  primary key (owner, target),
  check (owner <> target)
);

-- ---------- Avis après une sortie (anonymes) ----------------------------------------
-- crits : motifs de signalement (0 à 8, voir REASONS dans le site) ; vide = « RAS »
create table if not exists public.reviews (
  ride_id    uuid not null references public.rides on delete cascade,
  author     uuid not null references public.profiles on delete cascade default auth.uid(),
  target     uuid not null references public.profiles on delete cascade,
  crits      smallint[] not null default '{}' check (cardinality(crits) <= 9 and crits <@ array[0,1,2,3,4,5,6,7,8]::smallint[]),
  created_at timestamptz not null default now(),
  primary key (ride_id, author, target),
  check (author <> target)
);
create index if not exists reviews_target on public.reviews (target, created_at);

create or replace function public.sg_check_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides;
begin
  new.author := auth.uid(); new.created_at := now();
  select * into r from public.rides where id = new.ride_id;
  if r.id is null or r.cancelled or public.sg_ride_end(r) > now() or public.sg_ride_end(r) < now() - interval '14 days' then
    raise exception 'Avis impossible pour cette sortie' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.ride_members where ride_id = r.id and user_id = new.author)
     or not exists (select 1 from public.ride_members where ride_id = r.id and user_id = new.target) then
    raise exception 'Avis réservé aux membres de la sortie' using errcode = 'check_violation';
  end if;
  return new;
end $$;
drop trigger if exists sg_check_review on public.reviews;
create trigger sg_check_review before insert on public.reviews
  for each row execute function public.sg_check_review();

-- ---------- Signalements de profils --------------------------------------------------
create table if not exists public.reports (
  id         bigint generated always as identity primary key,
  reporter   uuid not null references public.profiles on delete cascade default auth.uid(),
  target     uuid not null references public.profiles on delete cascade,
  reason     text not null default '' check (char_length(reason) <= 500),
  status     text not null default 'open' check (status in ('open','done','dismissed')),
  created_at timestamptz not null default now()
);

create or replace function public.sg_check_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.reporter := auth.uid(); new.status := 'open'; new.created_at := now();
  if new.reporter = new.target then raise exception 'Signalement impossible' using errcode = 'check_violation'; end if;
  if (select count(*) from public.reports where reporter = new.reporter and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Trop de signalements aujourd''hui' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop trigger if exists sg_check_report on public.reports;
create trigger sg_check_report before insert on public.reports
  for each row execute function public.sg_check_report();

-- ---------- RDV habituels (départs publics non organisés) ---------------------------
create table if not exists public.rdv_spots (
  id         uuid primary key default gen_random_uuid(),
  sport      text not null check (sport in ('velo','course','natation','rando','muscu','padel')),
  ville      text not null check (char_length(ville) between 1 and 60),
  spot       text not null check (char_length(spot) between 1 and 120),
  wd         smallint not null check (wd between 0 and 6),
  h          time not null,
  saison     text not null default 'all' check (saison in ('all','low','summer')),
  allure     numeric(4,1),
  lat        double precision, lng double precision,
  author     uuid references public.profiles on delete set null default auth.uid(),
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);
-- Fuseau du RDV habituel (28/12/2026) : l'heure « h » est celle du lieu
alter table public.rdv_spots add column if not exists tz text not null default 'Europe/Brussels';
alter table public.rdv_spots drop constraint if exists rdv_spots_tz_check;
alter table public.rdv_spots add constraint rdv_spots_tz_check check (public.sg_place_ok('XX~0~0~' || tz || '~x')) not valid;
create or replace function public.sg_check_rdv() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then new.author := auth.uid(); new.approved := false; end if;
  end if;
  return new;
end $$;
drop trigger if exists sg_check_rdv on public.rdv_spots;
create trigger sg_check_rdv before insert or update on public.rdv_spots
  for each row execute function public.sg_check_rdv();

-- Réponses aux RDV habituels pour une date précise : participe / peut-être / ne vient pas, et groupe A ou B
create table if not exists public.rdv_responses (
  rdv_id     uuid not null references public.rdv_spots on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade default auth.uid(),
  jour       date not null,
  resp       text not null check (resp in ('yes','maybe','no')),
  split      smallint check (split in (0,1)),
  created_at timestamptz not null default now(),
  primary key (rdv_id, user_id, jour)
);
create or replace function public.sg_check_rdv_resp() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.user_id := auth.uid();
  if new.jour < public.sg_today() - 1 or new.jour > public.sg_today() + 8 then   -- un jour de marge : il n'est pas la même date partout
    raise exception 'Date hors de la période autorisée' using errcode = 'check_violation'; end if;
  if not exists (select 1 from public.rdv_spots s where s.id = new.rdv_id and s.approved) then
    raise exception 'RDV indisponible' using errcode = 'check_violation'; end if;
  if new.resp <> 'yes' then new.split := null; end if;
  return new;
end $$;
drop trigger if exists sg_check_rdv_resp on public.rdv_responses;
create trigger sg_check_rdv_resp before insert or update on public.rdv_responses
  for each row execute function public.sg_check_rdv_resp();

-- ---------- Sécurité par ligne (RLS) --------------------------------------------------
alter table public.profiles         enable row level security;
alter table public.private_profiles enable row level security;
alter table public.rides            enable row level security;
alter table public.ride_members     enable row level security;
alter table public.messages         enable row level security;
alter table public.dispos           enable row level security;
alter table public.lists            enable row level security;
alter table public.reviews          enable row level security;
alter table public.reports          enable row level security;
alter table public.rdv_spots        enable row level security;
alter table public.ride_invites     enable row level security;
alter table public.ride_maybe       enable row level security;
alter table public.rdv_responses    enable row level security;

do $$ declare p record; begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public'
           and tablename in ('profiles','private_profiles','rides','ride_members','messages','dispos','lists','reviews','reports','rdv_spots','ride_invites','ride_maybe','rdv_responses')
  loop execute format('drop policy %I on public.%I', p.policyname, p.tablename); end loop;
end $$;

create policy "profils lisibles par les membres" on public.profiles for select to authenticated using (true);
create policy "profil modifiable par soi" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "données privées : soi" on public.private_profiles for select to authenticated using (id = auth.uid());
create policy "données privées : modifier" on public.private_profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "sorties visibles" on public.rides for select to anon, authenticated using (vis = 0 or leader = auth.uid() or public.sg_ride_visible(id));
create policy "publier une sortie" on public.rides for insert to authenticated with check (leader = auth.uid());
create policy "modifier sa sortie" on public.rides for update to authenticated using (leader = auth.uid() or public.is_admin());
create policy "supprimer sa sortie" on public.rides for delete to authenticated using (leader = auth.uid() or public.is_admin());

create policy "membres visibles" on public.ride_members for select to authenticated using (public.sg_ride_visible(ride_id));
create policy "rejoindre" on public.ride_members for insert to authenticated with check (user_id = auth.uid());
create policy "quitter" on public.ride_members for delete to authenticated
  using (user_id = auth.uid() and not exists (select 1 from public.rides r where r.id = ride_id and r.leader = auth.uid()));

create policy "invitations : chef de file et invité" on public.ride_invites for select to authenticated using (user_id = auth.uid() or public.sg_is_leader(ride_id) or public.is_admin());
create policy "inviter" on public.ride_invites for insert to authenticated with check (public.sg_is_leader(ride_id));
create policy "retirer une invitation" on public.ride_invites for delete to authenticated using (public.sg_is_leader(ride_id));
create policy "invité : répondre" on public.ride_invites for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "peut-être visibles" on public.ride_maybe for select to authenticated using (public.sg_ride_visible(ride_id));
create policy "dire peut-être" on public.ride_maybe for insert to authenticated with check (user_id = auth.uid());
create policy "retirer son peut-être" on public.ride_maybe for delete to authenticated using (user_id = auth.uid());

create policy "mes réponses aux rdv" on public.rdv_responses for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "lire les messages de ses groupes" on public.messages for select to authenticated using (public.sg_is_member(ride_id) or public.is_admin());
create policy "écrire dans ses groupes" on public.messages for insert to authenticated with check (user_id = auth.uid() and public.sg_is_member(ride_id));
create policy "effacer ses messages" on public.messages for delete to authenticated using (user_id = auth.uid() or public.is_admin());

create policy "mes dispos" on public.dispos for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mes listes" on public.lists for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());

create policy "donner un avis" on public.reviews for insert to authenticated with check (author = auth.uid());
create policy "relire ses avis donnés" on public.reviews for select to authenticated using (author = auth.uid() or public.is_admin());

create policy "signaler" on public.reports for insert to authenticated with check (reporter = auth.uid());
create policy "signalements : équipe" on public.reports for select to authenticated using (public.is_admin() or reporter = auth.uid());
create policy "signalements : traiter" on public.reports for update to authenticated using (public.is_admin());

create policy "rdv publiés" on public.rdv_spots for select to anon, authenticated using (approved or author = auth.uid() or public.is_admin());
create policy "proposer un rdv" on public.rdv_spots for insert to authenticated with check (author = auth.uid() or public.is_admin());
create policy "rdv : équipe" on public.rdv_spots for update to authenticated using (public.is_admin());
create policy "rdv : supprimer" on public.rdv_spots for delete to authenticated using (public.is_admin() or (author = auth.uid() and not approved));

grant usage on schema public to anon, authenticated;
grant select on public.rides, public.rdv_spots to anon;
grant select, update on public.profiles, public.private_profiles to authenticated;
grant select, insert, update, delete on public.rides, public.ride_members, public.messages, public.dispos, public.lists, public.rdv_spots to authenticated;
grant select, insert on public.reviews to authenticated;
grant select, insert, update, delete on public.ride_invites, public.ride_maybe, public.rdv_responses to authenticated;
-- Sécurité (audit du 30/11/2026) : sans cela, un invité pouvait déplacer son invitation vers une autre sortie privée
revoke update on public.ride_invites from authenticated;
grant update (declined) on public.ride_invites to authenticated;
grant select, insert, update on public.reports to authenticated;

-- ---------- Note de confiance (règles de la fiche, version de test) ------------------
-- Base 70, +2 par sortie terminée sans signalement, +3 guide lu, +3 par filleul ayant fait 3 sorties propres.
-- Un critère ne compte que s'il est signalé par au moins 2 personnes différentes sur 90 jours ;
-- poids 100 % pendant 30 jours, 50 % jusqu'à 90 jours, puis effacé. -10 par personne pondérée.
-- Qui signale plus de la moitié des gens (6 avis minimum) voit le poids de ses avis divisé par 2.
create or replace function public.sg_trust_raw(p uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  map int[] := array[0,1,1,2,3,4,4,5,6];   -- motif → critère (1 à 9 en SQL)
  v_n int; v_clean int; v_guide boolean; v_ref int; v_score numeric; c numeric[] := array[0,0,0,0,0,0,0]::numeric[];
  v_low int := -1; v_low_ride text; v_low_date date; rec record; i int;
  v_wd numeric; v_wdn int; v_lt numeric; v_ltn int;
begin
  select count(*) into v_n from public.ride_members m join public.rides r on r.id = m.ride_id
   where m.user_id = p and not r.cancelled and public.sg_ride_end(r) < now()
     and exists (select 1 from public.ride_members o where o.ride_id = r.id and o.user_id <> p);
  select count(*) into v_clean from public.ride_members m join public.rides r on r.id = m.ride_id
   where m.user_id = p and not r.cancelled and public.sg_ride_end(r) < now()
     and exists (select 1 from public.ride_members o where o.ride_id = r.id and o.user_id <> p)
     and not exists (select 1 from public.reviews v where v.ride_id = r.id and v.target = p and cardinality(v.crits) > 0);
  select guide_done into v_guide from public.profiles where id = p;
  select count(*) into v_ref from public.private_profiles f where f.referred_by = p
     and (select count(*) from public.ride_members m join public.rides r on r.id = m.ride_id
           where m.user_id = f.id and not r.cancelled and public.sg_ride_end(r) < now()) >= 3;
  for rec in
    with w as (
      select v.author, v.created_at, unnest(v.crits) as motif,
             case when v.created_at > now() - interval '30 days' then 1.0 else 0.5 end
             * case when (select count(*) from public.reviews a where a.author = v.author) >= 6
                     and (select count(*) filter (where cardinality(a.crits) > 0)::numeric / count(*) from public.reviews a where a.author = v.author) > 0.5
                    then 0.5 else 1.0 end as poids
        from public.reviews v
       where v.target = p and v.created_at > now() - interval '90 days'
    ), per as (
      select map[motif + 1] as crit, author, max(poids) as poids, max(created_at) as last from w group by 1, 2
    )
    select crit, sum(poids) as poids, count(*) as n, max(last) as last from per group by crit having count(*) >= 2
  loop
    c[rec.crit + 1] := rec.poids;
    if v_low < 0 or rec.poids > c[v_low + 1] then v_low := rec.crit; v_low_date := rec.last::date; end if;
  end loop;
  if v_low >= 0 then
    select r.nom into v_low_ride from public.reviews v join public.rides r on r.id = v.ride_id
     where v.target = p and cardinality(v.crits) > 0 order by v.created_at desc limit 1;
  end if;
  -- Chef de file qui se retire moins de 24 h avant sans que personne ne reprenne : -5 (poids 100 % 30 jours, 50 % jusqu'à 90 jours)
  select coalesce(sum(case when w.created_at > now() - interval '30 days' then 1.0 else 0.5 end), 0), count(*)
    into v_wd, v_wdn from public.leader_withdrawals w
   where w.user_id = p and w.late and not w.taken_over and w.created_at > now() - interval '90 days';
  -- « J'arrive en retard » : les 2 premiers sur 90 jours sont gratuits, puis -2 chacun (même pondération)
  select coalesce(sum(case when x.rn > 2 then case when x.created_at > now() - interval '30 days' then 1.0 else 0.5 end else 0 end), 0), count(*)
    into v_lt, v_ltn from (select l.created_at, row_number() over (order by l.created_at) as rn
                             from public.ride_late l where l.user_id = p and l.created_at > now() - interval '90 days') x;
  v_score := 70 + 2 * v_clean + case when v_guide then 3 else 0 end + 3 * v_ref - 5 * v_wd - 2 * v_lt;
  for i in 1..7 loop v_score := v_score - 10 * c[i]; end loop;
  v_score := greatest(0, least(100, round(v_score)));
  return jsonb_build_object(
    'score', v_score, 'n', v_n, 'cleanRides', v_clean, 'guide', coalesce(v_guide, false),
    'crit', (select jsonb_agg(greatest(0, 100 - round(15 * x))) from unnest(c) x),
    'lowCrit', v_low, 'lowRide', coalesce(v_low_ride, ''), 'reportDate', v_low_date, 'lateLeave', v_wdn, 'lateArr', v_ltn,
    'lvl', case when v_n < 3 then 0 when v_score < 60 then 1 when v_score < 85 then 2 when v_score < 95 or v_n < 50 then 3 else 4 end);
end $$;
revoke all on function public.sg_trust_raw(uuid) from public, anon, authenticated;

create or replace function public.sg_my_trust() returns jsonb
language sql stable security definer set search_path = public as $$ select case when public.sg_aal_ok() then public.sg_trust_raw(auth.uid()) end $$;

-- Pour les autres : seulement le niveau et le nombre de sorties, jamais le score
create or replace function public.sg_member_stats(p_ids uuid[])
returns table (id uuid, n_rides int, lvl int)
language sql stable security definer set search_path = public as $$
  select u, (t->>'n')::int, (t->>'lvl')::int
    from unnest(p_ids[1:200]) u, lateral (select public.sg_trust_raw(u) as t) x
   where auth.uid() is not null
$$;

-- Nombre d'inscrits par sortie (pour les visiteurs non connectés)
create or replace function public.sg_ride_counts(p_ids uuid[])
returns table (ride_id uuid, n int)
language sql stable security definer set search_path = public as $$
  select ride_id, count(*)::int from public.ride_members where ride_id = any(p_ids[1:500]) and public.sg_ride_visible(ride_id) and not public.sg_demo_hide(user_id) group by ride_id
$$;

-- Sorties à masquer parce qu'un membre m'évite (sans dire qui)
create or replace function public.sg_hidden_rides(p_ids uuid[])
returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct m.ride_id from public.ride_members m
    join public.lists l on l.owner = m.user_id and l.target = auth.uid() and l.kind = 'block'
   where m.ride_id = any(p_ids[1:500])
$$;

-- Ma semaine : combien de membres sont dispos par jour et créneau, à moins de 30 km (des nombres, jamais des noms).
-- Un créneau n'est montré qu'à partir de 3 personnes : en dessous, on ne pourrait pas deviner qui.
create or replace function public.sg_slot_counts(p_sport text, p_lat double precision, p_lng double precision, p_from date, p_to date)
returns table (jour date, slot smallint, n int)
language sql stable security definer set search_path = public as $$
  select d.jour, d.slot, count(distinct d.user_id)::int
    from public.dispos d
   where auth.uid() is not null and d.sport = p_sport and d.jour between p_from and least(p_to, p_from + 14)
     and d.lat is not null and not public.sg_demo_hide(d.user_id)
     and 6371 * 2 * asin(sqrt(power(sin(radians(d.lat - p_lat) / 2), 2)
         + cos(radians(p_lat)) * cos(radians(d.lat)) * power(sin(radians(d.lng - p_lng) / 2), 2))) <= 30
     and not exists (select 1 from public.lists l where l.kind = 'block'
                      and ((l.owner = d.user_id and l.target = auth.uid()) or (l.owner = auth.uid() and l.target = d.user_id)))
   group by d.jour, d.slot
  having count(distinct d.user_id) >= 3
$$;

-- Répartition des allures cibles des membres pour un sport (nombres seulement)
create or replace function public.sg_pace_hist(p_sport text)
returns table (v int, n int)
language sql stable security definer set search_path = public as $$
  select round((cibles->>p_sport)::numeric)::int, count(*)::int from public.profiles
   where auth.uid() is not null and cibles ? p_sport and jsonb_typeof(cibles->p_sport) = 'number' and not public.sg_demo_hide(id)
   group by 1
$$;

-- Défis publics : rassembleurs du mois et coupe des communes (30 derniers jours)
create or replace function public.sg_challenges(p_sport text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'rally', coalesce((select jsonb_agg(x) from (
        select p.prenom || ' ' || p.initiale as k, sum(10 + (select count(*) from public.ride_members m where m.ride_id = r.id) - 1)::int as pts
          from public.rides r join public.profiles p on p.id = r.leader
         where r.sport = p_sport and not r.cancelled and date_trunc('month', r.jour) = date_trunc('month', public.sg_today()) and not public.sg_demo_hide(r.leader)
           and (select count(*) from public.ride_members m where m.ride_id = r.id) >= 2
         group by p.id, p.prenom, p.initiale order by 2 desc limit 5) x), '[]'::jsonb),
    'cup', coalesce((select jsonb_agg(x) from (
        select r.lieu as l, round(sum(r.allure * r.duree * (select count(*) from public.ride_members m where m.ride_id = r.id)))::int as km
          from public.rides r
         where r.sport = p_sport and not r.cancelled and r.virtuel is null and not public.sg_demo_hide(r.leader)
           and r.jour between public.sg_today() - 30 and public.sg_today() and public.sg_ride_end(r) < now()
         group by r.lieu order by 2 desc limit 30) x), '[]'::jsonb))
   where auth.uid() is not null
$$;

-- Mes filleuls et leur progression (prénom + initiale, nombre de sorties terminées)
create or replace function public.sg_my_referrals()
returns table (prenom text, initiale text, n int)
language sql stable security definer set search_path = public as $$
  select p.prenom, p.initiale,
         (select count(*) from public.ride_members m join public.rides r on r.id = m.ride_id
           where m.user_id = p.id and not r.cancelled and public.sg_ride_end(r) < now())::int
    from public.private_profiles f join public.profiles p on p.id = f.id
   where f.referred_by = auth.uid() and public.sg_aal_ok()
$$;

-- Tableau de bord de l'équipe (admin seulement)
create or replace function public.sg_admin_stats()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return jsonb_build_object(
    'members', (select count(*) from public.profiles),
    'active30', (select count(distinct m.user_id) from public.ride_members m join public.rides r on r.id = m.ride_id where r.jour > public.sg_today() - 30),
    'rides', (select count(*) from public.rides where not cancelled),
    'upcoming', (select count(*) from public.rides where not cancelled and jour >= public.sg_today()),
    'joins', (select count(*) from public.ride_members),
    'messages', (select count(*) from public.messages),
    'reviews', (select count(*) from public.reviews),
    'flagged', (select count(*) from public.reviews where cardinality(crits) > 0),
    'signups', (select jsonb_agg(n order by w) from (
        select w, (select count(*) from public.profiles p where p.created_at >= w and p.created_at < w + interval '7 days') as n
          from generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '7 days') w) s),
    'weekdays', (select jsonb_agg(coalesce(n, 0) order by d) from generate_series(0, 6) d
        left join (select extract(dow from jour)::int as dw, count(*) as n from public.rides where not cancelled group by 1) x on x.dw = d),
    'places', coalesce((select jsonb_agg(x) from (select lieu as l, count(*) as n from public.rides where not cancelled group by lieu order by 2 desc limit 5) x), '[]'::jsonb),
    'sports', coalesce((select jsonb_agg(x) from (select sport as s, count(*) as n from public.rides where not cancelled group by sport order by 2 desc) x), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(x order by x.created_at) from (
        select r.id, r.reason, r.created_at, p.prenom || ' ' || p.initiale as who, q.prenom || ' ' || q.initiale as by, r.target, r.item, r.motif
          from public.reports r join public.profiles p on p.id = r.target left join public.profiles q on q.id = r.reporter
         where r.status = 'open') x), '[]'::jsonb),
    'flags', coalesce((select jsonb_agg(x) from (
        select p.prenom || ' ' || p.initiale as who, count(distinct v.author) as n, max(r.nom) as g
          from public.reviews v join public.profiles p on p.id = v.target join public.rides r on r.id = v.ride_id
         where cardinality(v.crits) > 0 and v.created_at > now() - interval '90 days'
         group by p.id, p.prenom, p.initiale order by 2 desc limit 10) x), '[]'::jsonb)
  );
end $$;

-- Suppression de mon compte et de toutes mes données (la photo est effacée avant par le site)
create or replace function public.sg_delete_me() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if not public.sg_aal_ok() then raise exception 'Code de double authentification requis' using errcode = 'insufficient_privilege'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.sg_my_trust(), public.sg_member_stats(uuid[]), public.sg_hidden_rides(uuid[]),
  public.sg_slot_counts(text, double precision, double precision, date, date), public.sg_pace_hist(text),
  public.sg_challenges(text), public.sg_my_referrals(), public.sg_admin_stats(), public.sg_delete_me() from public, anon;
grant execute on function public.sg_my_trust(), public.sg_member_stats(uuid[]), public.sg_hidden_rides(uuid[]),
  public.sg_slot_counts(text, double precision, double precision, date, date), public.sg_pace_hist(text),
  public.sg_challenges(text), public.sg_my_referrals(), public.sg_admin_stats(), public.sg_delete_me() to authenticated;
grant execute on function public.sg_ride_counts(uuid[]) to anon, authenticated;

-- Jauge des RDV habituels : réponses des autres membres pour les 8 prochains jours (chiffres seulement)
create or replace function public.sg_rdv_counts(p_sport text)
returns table (rdv_id uuid, jour date, yes int, maybe int, a int, b int)
language sql stable security definer set search_path = public as $$
  select r.rdv_id, r.jour, count(*) filter (where resp = 'yes')::int, count(*) filter (where resp = 'maybe')::int,
         count(*) filter (where resp = 'yes' and split = 0)::int, count(*) filter (where resp = 'yes' and split = 1)::int
  from public.rdv_responses r join public.rdv_spots s on s.id = r.rdv_id
  where s.sport = p_sport and s.approved and r.jour between public.sg_today() - 1 and public.sg_today() + 8
    and r.user_id is distinct from auth.uid()
  group by r.rdv_id, r.jour $$;
revoke all on function public.sg_rdv_counts(text) from public;
grant execute on function public.sg_rdv_counts(text) to anon, authenticated;
grant execute on function public.sg_ride_visible(uuid) to anon, authenticated;
grant execute on function public.sg_is_leader(uuid) to authenticated;
revoke all on function public.sg_met(uuid, uuid), public.sg_is_member(uuid), public.sg_is_leader(uuid) from public, anon;
grant execute on function public.sg_met(uuid, uuid), public.sg_is_member(uuid), public.sg_is_leader(uuid) to authenticated;

-- ---------- Parrainage : prénom du parrain sur la page d'inscription, et parrain d'une inscription par Google ----------
create or replace function public.sg_ref_name(p_code text) returns text
language sql stable security definer set search_path = public as $$
  select prenom || case when coalesce(initiale, '') <> '' then ' ' || initiale else '' end
    from public.profiles where ref_code = p_code and p_code ~ '^[A-Za-z0-9]{6,12}$' limit 1 $$;
create or replace function public.sg_set_referrer(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v uuid; n int;
begin
  if auth.uid() is null or not public.sg_aal_ok() then return false; end if;
  select id into v from public.profiles where ref_code = p_code and id <> auth.uid();
  if v is null then return false; end if;
  if not exists (select 1 from public.profiles where id = auth.uid() and created_at > now() - interval '1 day') then return false; end if;
  perform set_config('sg.set_ref', '1', true);
  update public.private_profiles set referred_by = v where id = auth.uid() and referred_by is null;
  get diagnostics n = row_count;
  perform set_config('sg.set_ref', '', true);
  return n > 0;
end $$;
revoke all on function public.sg_ref_name(text), public.sg_set_referrer(text) from public;
grant execute on function public.sg_ref_name(text) to anon, authenticated;
grant execute on function public.sg_set_referrer(text) to authenticated;

-- ---------- Bonus chef de file : 1 semaine de Plus, seulement là où il manque des groupes ----------
-- Réglages modifiables depuis l'espace Admin (table app_settings, clé 'leader_bonus').
create table if not exists public.app_settings (
  key        text primary key check (char_length(key) <= 40),
  value      jsonb not null check (pg_column_size(value) < 4000),
  updated_at timestamptz not null default now()
);
insert into public.app_settings (key, value) values ('leader_bonus',
  '{"min_riders":3,"min_nonfav":1,"ratio_bonus":8,"ratio_join":4,"cap_week":1,"cap_year":12,"radius_km":30,"pace_tol":3}'::jsonb)
on conflict (key) do nothing;
-- Réglage des fonctions (sports/flags.js, docs/feature-flags.md) : {"plus":{"on":true,"since":"2026-12-15"}, …}.
-- Vide = valeurs par défaut du mode du site (mode « test » : périmètre réduit). Modifié depuis l'espace Admin uniquement.
insert into public.app_settings (key, value) values ('features', '{}'::jsonb) on conflict (key) do nothing;
alter table public.app_settings enable row level security;
drop policy if exists "réglages lisibles" on public.app_settings;
drop policy if exists "réglages : équipe" on public.app_settings;
create policy "réglages lisibles" on public.app_settings for select to anon, authenticated using (true);
create policy "réglages : équipe" on public.app_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.app_settings to anon, authenticated;
grant update on public.app_settings to authenticated;

create or replace function public.sg_setting(p_key text, p_field text, p_default numeric) returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce((select (value->>p_field)::numeric from public.app_settings where key = p_key), p_default) $$;

-- Créneau d'une heure de départ (comme « Ma semaine » : matin, midi, après-midi, soir)
create or replace function public.sg_slot_of(h time) returns smallint
language sql immutable as $$ select case when h < '11:00' then 0 when h < '13:00' then 1 when h < '17:00' then 2 else 3 end::smallint $$;

-- Offre et demande autour d'une sortie : cyclos disponibles sans groupe (même jour, créneau, zone, allure) par groupe ouvert
create or replace function public.sg_supply(p_sport text, p_jour date, p_heure time, p_lat double precision, p_lng double precision,
                                            p_lieu text, p_allure numeric, p_leader uuid, p_new boolean)
returns jsonb language sql stable security definer set search_path = public as $$
  with cfg as (select public.sg_setting('leader_bonus', 'radius_km', 30) as rad, public.sg_setting('leader_bonus', 'pace_tol', 3) as tol),
  avail as (
    select count(distinct d.user_id)::int n from public.dispos d, cfg
     where d.sport = p_sport and d.jour = p_jour and d.slot = public.sg_slot_of(p_heure) and d.user_id is distinct from p_leader and not public.sg_demo_hide(d.user_id)
       and (d.allure is null or abs(d.allure - p_allure) <= cfg.tol)
       and ((p_lat is not null and d.lat is not null and 6371 * 2 * asin(sqrt(power(sin(radians(d.lat - p_lat) / 2), 2)
             + cos(radians(p_lat)) * cos(radians(d.lat)) * power(sin(radians(d.lng - p_lng) / 2), 2))) <= cfg.rad)
            or (p_lat is null and d.lieu = p_lieu))
       and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                        where m.user_id = d.user_id and r.jour = p_jour and r.sport = p_sport and not r.cancelled)),
  grp as (
    select count(*)::int n from public.rides r, cfg
     where r.sport = p_sport and r.jour = p_jour and not r.cancelled and public.sg_slot_of(r.heure) = public.sg_slot_of(p_heure)
       and abs(r.allure - p_allure) <= cfg.tol and not public.sg_demo_hide(r.leader)
       and ((p_lat is not null and r.lat is not null and 6371 * 2 * asin(sqrt(power(sin(radians(r.lat - p_lat) / 2), 2)
             + cos(radians(p_lat)) * cos(radians(r.lat)) * power(sin(radians(r.lng - p_lng) / 2), 2))) <= cfg.rad)
            or r.lieu = p_lieu))
  select jsonb_build_object('avail', avail.n, 'groups', grp.n + case when p_new then 1 else 0 end,
                            'ratio', round(avail.n::numeric / greatest(grp.n + case when p_new then 1 else 0 end, 1), 2),
                            'ratio_bonus', public.sg_setting('leader_bonus', 'ratio_bonus', 8), 'ratio_join', public.sg_setting('leader_bonus', 'ratio_join', 4))
    from avail, grp $$;

-- À la publication : on fige le rapport offre/demande (le site l'affiche avant de publier, avec sg_leader_outlook)
alter table public.rides add column if not exists supply_ratio numeric(6,2);
create or replace function public.sg_ride_supply() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.supply_ratio := (public.sg_supply(new.sport, new.jour, new.heure, new.lat, new.lng, new.lieu, new.allure, new.leader, true)->>'ratio')::numeric;
  else
    new.supply_ratio := old.supply_ratio;
  end if;
  return new;
end $$;
drop trigger if exists sg_ride_supply on public.rides;
create trigger sg_ride_supply before insert or update on public.rides
  for each row execute function public.sg_ride_supply();

create or replace function public.sg_leader_outlook(p_sport text, p_jour date, p_heure time, p_lat double precision, p_lng double precision,
                                                    p_lieu text, p_allure numeric)
returns jsonb language sql stable security definer set search_path = public as $$
  -- moins de 3 personnes dispos : on affiche 0 (et le rapport qui va avec) pour ne laisser deviner personne
  select case when auth.uid() is null then null else (
    select o || jsonb_build_object('avail', m, 'ratio', round(m::numeric / greatest((o->>'groups')::int, 1), 2))
      from (select o, case when (o->>'avail')::int < 3 then 0 else (o->>'avail')::int end as m
              from (select public.sg_supply(p_sport, p_jour, p_heure, p_lat, p_lng, p_lieu, p_allure, auth.uid(), true) as o) a) b) end $$;

-- Semaines de Plus gagnées (appliquées quand Plus deviendra payant ; offert à tous pendant la phase de test)
create table if not exists public.plus_credits (
  id         bigserial primary key,
  user_id    uuid not null references public.profiles on delete cascade,
  ride_id    uuid references public.rides on delete set null,
  weeks      smallint not null default 1 check (weeks between 1 and 4),
  reason     text not null default 'leader' check (reason in ('leader','referral','admin')),
  created_at timestamptz not null default now(),
  unique (ride_id, user_id)
);
alter table public.plus_credits enable row level security;
drop policy if exists "mes semaines plus" on public.plus_credits;
create policy "mes semaines plus" on public.plus_credits for select to authenticated using (user_id = auth.uid() or public.is_admin());
grant select on public.plus_credits to authenticated;

-- Chaque nuit : sorties terminées depuis 2 à 10 jours (le temps des avis), parties avec le chef de file et au moins
-- min_riders membres dont min_nonfav hors de ses favoris, sans critère signalé contre lui, là où il manquait des groupes.
create or replace function public.sg_award_leaders() returns int
language plpgsql security definer set search_path = public as $$
declare
  c_riders int := public.sg_setting('leader_bonus', 'min_riders', 3);
  c_nonfav int := public.sg_setting('leader_bonus', 'min_nonfav', 1);
  c_ratio numeric := public.sg_setting('leader_bonus', 'ratio_bonus', 8);
  c_week int := public.sg_setting('leader_bonus', 'cap_week', 1);
  c_year int := public.sg_setting('leader_bonus', 'cap_year', 12);
  r record; n int := 0;
begin
  for r in
    select x.* from public.rides x
     where not x.cancelled and x.orphan_since is null and x.supply_ratio >= c_ratio and not public.sg_is_demo(x.leader)
       and public.sg_ride_end(x) between now() - interval '10 days' and now() - interval '2 days'
       and not exists (select 1 from public.plus_credits pc where pc.ride_id = x.id)
     order by x.jour, x.heure
  loop
    if (select count(*) from public.ride_members m where m.ride_id = r.id and m.user_id <> r.leader) < c_riders then continue; end if;
    if (select count(*) from public.ride_members m where m.ride_id = r.id and m.user_id <> r.leader
          and not exists (select 1 from public.lists l where l.owner = r.leader and l.target = m.user_id and l.kind = 'fav')) < c_nonfav then continue; end if;
    if exists (select 1 from public.reviews v where v.ride_id = r.id and v.target = r.leader and cardinality(v.crits) > 0) then continue; end if;
    if exists (select 1 from public.reports p where p.target = r.leader and p.created_at >= (r.jour + r.heure) at time zone r.tz and p.status <> 'dismissed') then continue; end if;
    if (select count(*) from public.plus_credits pc where pc.user_id = r.leader and pc.reason = 'leader'
          and date_trunc('week', pc.created_at at time zone 'Europe/Brussels') = date_trunc('week', now() at time zone 'Europe/Brussels')) >= c_week then continue; end if;
    if (select count(*) from public.plus_credits pc where pc.user_id = r.leader and pc.reason = 'leader' and pc.created_at > now() - interval '365 days') >= c_year then continue; end if;
    insert into public.plus_credits (user_id, ride_id, weeks, reason) values (r.leader, r.id, 1, 'leader') on conflict do nothing;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.sg_award_leaders(), public.sg_supply(text, date, time, double precision, double precision, text, numeric, uuid, boolean) from public, anon, authenticated;
revoke all on function public.sg_leader_outlook(text, date, time, double precision, double precision, text, numeric) from public, anon;
grant execute on function public.sg_leader_outlook(text, date, time, double precision, double precision, text, numeric) to authenticated;
do $$ begin
  perform cron.schedule('sg-award-leaders', '41 4 * * *', 'select public.sg_award_leaders()');
exception when others then
  raise notice 'pg_cron indisponible (%) : bonus chef de file non programmé.', sqlerrm;
end $$;

-- ---------- Photos de profil (stockage privé) ----------------------------------------
-- Le site recadre et réenregistre la photo en JPEG 320 px (ce qui retire le GPS et l'appareil) avant l'envoi.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 307200, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 307200, allowed_mime_types = array['image/jpeg'];

drop policy if exists "sg avatars lire" on storage.objects;
drop policy if exists "sg avatars ajouter" on storage.objects;
drop policy if exists "sg avatars remplacer" on storage.objects;
drop policy if exists "sg avatars supprimer" on storage.objects;
-- Photo visible seulement de soi-même et des membres d'une même sortie, une fois le groupe formé (décision du 01/12/2026,
-- docs/strategie-test.md) : il n'y a plus de photo « visible par tous » (photo_vis 0 est traité comme 1), 2 = personne.
create policy "sg avatars lire" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles p where p.id::text = (storage.foldername(name))[1]
               and p.photo_vis < 2 and public.sg_met(p.id, auth.uid()))
    or public.is_admin()));   -- l'équipe voit une photo pour la modérer (fiche de modération, 08/12/2026)
update public.profiles set photo_vis = 1 where photo_vis = 0;
alter table public.profiles alter column photo_vis set default 1;
create policy "sg avatars ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sg avatars remplacer" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sg avatars supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- Maillot (Plus), stories de sortie, défi photo du mois ----------------------
-- Maillot : deux couleurs et un motif, affiché à côté du prénom (gris uni sans Plus).
alter table public.profiles add column if not exists jersey jsonb;
alter table public.profiles drop constraint if exists profiles_jersey_check;
alter table public.profiles add constraint profiles_jersey_check check (jersey is null or (pg_column_size(jersey) < 200
  and jersey->>'a' ~ '^#[0-9a-fA-F]{6}$' and jersey->>'b' ~ '^#[0-9a-fA-F]{6}$'
  and jersey->>'m' in ('uni','bande','rayures','chevron','pois','damier')));
-- Apparaître (prénom + initiale + maillot) sur les stories que les autres partagent : non par défaut, chacun choisit.
alter table public.profiles add column if not exists story_ok boolean not null default false;

-- Défi du mois « plus belle photo de peloton » : 1 mois de Plus (4 semaines) pour la photo gagnante.
alter table public.plus_credits drop constraint if exists plus_credits_reason_check;
alter table public.plus_credits add constraint plus_credits_reason_check check (reason in ('leader','referral','admin','contest'));
create table if not exists public.photo_contest (
  id         bigserial primary key,
  user_id    uuid not null references public.profiles on delete cascade,
  month      text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  sport      text not null check (char_length(sport) <= 20),
  path       text not null check (char_length(path) <= 120),
  caption    text not null default '' check (char_length(caption) <= 140),
  consent    boolean not null check (consent),         -- l'auteur certifie avoir l'accord des personnes reconnaissables
  approved   boolean not null default false,           -- l'équipe valide avant affichage (droit à l'image)
  winner     boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, month)
);
create table if not exists public.photo_votes (
  entry_id bigint not null references public.photo_contest on delete cascade,
  user_id  uuid not null references public.profiles on delete cascade,
  month    text not null,
  primary key (user_id, month)
);
create or replace function public.sg_month() returns text language sql stable as $$ select to_char(now() at time zone 'Europe/Brussels', 'YYYY-MM') $$;
create or replace function public.sg_check_contest() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() and tg_op = 'UPDATE' then return new; end if;
  if tg_op = 'UPDATE' then raise exception 'Seule l''équipe valide les photos'; end if;
  new.user_id := auth.uid(); new.month := public.sg_month(); new.approved := false; new.winner := false;
  if new.path is null or split_part(new.path, '/', 1) <> auth.uid()::text then raise exception 'Photo invalide'; end if;
  return new;
end $$;
drop trigger if exists sg_check_contest on public.photo_contest;
create trigger sg_check_contest before insert or update on public.photo_contest for each row execute function public.sg_check_contest();
create or replace function public.sg_check_vote() returns trigger
language plpgsql security definer set search_path = public as $$
declare e public.photo_contest;
begin
  select * into e from public.photo_contest where id = new.entry_id;
  if e.id is null or not e.approved or e.month <> public.sg_month() then raise exception 'Vote fermé pour cette photo'; end if;
  if e.user_id = auth.uid() then raise exception 'On ne vote pas pour sa propre photo'; end if;
  new.user_id := auth.uid(); new.month := e.month;
  return new;
end $$;
drop trigger if exists sg_check_vote on public.photo_votes;
create trigger sg_check_vote before insert or update on public.photo_votes for each row execute function public.sg_check_vote();
alter table public.photo_contest enable row level security;
alter table public.photo_votes enable row level security;
drop policy if exists "défi : voir" on public.photo_contest;
drop policy if exists "défi : participer" on public.photo_contest;
drop policy if exists "défi : équipe" on public.photo_contest;
drop policy if exists "défi : retirer" on public.photo_contest;
create policy "défi : voir" on public.photo_contest for select to authenticated using (approved or user_id = auth.uid() or public.is_admin());
create policy "défi : participer" on public.photo_contest for insert to authenticated with check (user_id = auth.uid());
create policy "défi : équipe" on public.photo_contest for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "défi : retirer" on public.photo_contest for delete to authenticated using (user_id = auth.uid() or public.is_admin());
drop policy if exists "votes : le mien" on public.photo_votes;
drop policy if exists "votes : voter" on public.photo_votes;
drop policy if exists "votes : changer" on public.photo_votes;
drop policy if exists "votes : retirer" on public.photo_votes;
create policy "votes : le mien" on public.photo_votes for select to authenticated using (user_id = auth.uid());
create policy "votes : voter" on public.photo_votes for insert to authenticated with check (user_id = auth.uid());
create policy "votes : changer" on public.photo_votes for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "votes : retirer" on public.photo_votes for delete to authenticated using (user_id = auth.uid());
grant select, insert, delete on public.photo_contest to authenticated;
grant update (approved, winner) on public.photo_contest to authenticated;
grant select, insert, update, delete on public.photo_votes to authenticated;
grant usage on sequence public.photo_contest_id_seq to authenticated;
-- Nombre de votes par photo (sans dire qui a voté pour quoi)
create or replace function public.sg_contest_votes(p_month text) returns table (entry_id bigint, n int)
language sql stable security definer set search_path = public as $$
  select v.entry_id, count(*)::int from public.photo_votes v join public.photo_contest c on c.id = v.entry_id
   where v.month = p_month and (c.approved or public.is_admin()) and auth.uid() is not null group by v.entry_id $$;
revoke all on function public.sg_contest_votes(text) from public, anon;
grant execute on function public.sg_contest_votes(text) to authenticated;
-- L'équipe désigne la photo gagnante du mois : 4 semaines de Plus pour son auteur (une seule gagnante par mois et par sport)
create or replace function public.sg_contest_win(p_entry bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare e public.photo_contest;
begin
  if not public.is_admin() then raise exception 'Réservé à l''équipe'; end if;
  select * into e from public.photo_contest where id = p_entry and approved;
  if e.id is null then return false; end if;
  if exists (select 1 from public.photo_contest where month = e.month and sport = e.sport and winner) then return false; end if;
  update public.photo_contest set winner = true where id = e.id;
  insert into public.plus_credits (user_id, weeks, reason) values (e.user_id, 4, 'contest');
  return true;
end $$;
revoke all on function public.sg_contest_win(bigint) from public, anon;
grant execute on function public.sg_contest_win(bigint) to authenticated;

-- Photos du défi : stockage privé ; visibles par les membres une fois validées
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('contest', 'contest', false, 716800, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 716800, allowed_mime_types = array['image/jpeg'];
drop policy if exists "sg défi lire" on storage.objects;
drop policy if exists "sg défi ajouter" on storage.objects;
drop policy if exists "sg défi supprimer" on storage.objects;
create policy "sg défi lire" on storage.objects for select to authenticated using (
  bucket_id = 'contest' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()
    or exists (select 1 from public.photo_contest c where c.path = name and c.approved)));
create policy "sg défi ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'contest' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sg défi supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'contest' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- ---------- Parcours, accompagnement et Grand Départ mensuel ------------------------------
-- Parcours facultatif, visible avant le départ : lien Strava / Komoot / RideWithGPS, ou tracé simplifié tiré du .gpx (300 points max).
alter table public.rides add column if not exists route jsonb;
alter table public.rides drop constraint if exists rides_route_check;
alter table public.rides add constraint rides_route_check check (route is null or (pg_column_size(route) < 24000 and jsonb_typeof(route) = 'object'));
-- « Accompagné de » : voiture balai, ravitaillement, mécano ; covoiturage au départ de la commune de la sortie (tous sports)
alter table public.rides add column if not exists support text[] not null default '{}';
alter table public.rides drop constraint if exists rides_support_check;
alter table public.rides add constraint rides_support_check check (support <@ array['balai','ravito','meca','covoit']::text[] and cardinality(support) <= 4);

-- Grand Départ : un rendez-vous SportsGroup par mois, un parcours commun, plusieurs vagues d'allure (une sortie par vague).
-- Chaque vague reste sous 50 (code de la route, art. 43 bis : au-delà, capitaines de route et voitures obligatoires).
create table if not exists public.events (
  id         uuid primary key default gen_random_uuid(),
  sport      text not null check (char_length(sport) <= 20),
  nom        text not null check (char_length(nom) between 1 and 80),
  jour       date not null,
  lieu       text not null check (public.sg_place_ok(lieu)),
  rdv        text not null default '' check (char_length(rdv) <= 120),
  note       text not null default '' check (char_length(note) <= 500),
  cancelled  boolean not null default false,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
alter table public.events drop constraint if exists events_lieu_check;
alter table public.events add constraint events_lieu_check check (public.sg_place_ok(lieu)) not valid;
alter table public.events enable row level security;
drop policy if exists "événements visibles" on public.events;
drop policy if exists "événements : équipe" on public.events;
create policy "événements visibles" on public.events for select to anon, authenticated using (true);
create policy "événements : équipe" on public.events for all to authenticated using (public.is_admin()) with check (public.is_admin());
grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;
alter table public.rides add column if not exists event_id uuid references public.events on delete set null;
create index if not exists rides_event on public.rides (event_id) where event_id is not null;

-- Contrôles en plus de sg_check_ride (déclenché après lui : ordre alphabétique des noms)
create or replace function public.sg_check_ride_more() returns trigger
language plpgsql security definer set search_path = public as $$
declare r jsonb := new.route;
begin
  if tg_op = 'UPDATE' and new.event_id is distinct from old.event_id and not public.is_admin() then new.event_id := old.event_id; end if;
  if tg_op = 'INSERT' and new.event_id is not null and not public.is_admin() then raise exception 'Seule l''équipe crée les vagues du Grand Départ'; end if;
  if new.event_id is not null and new.max > 49 then new.max := 49; end if;
  -- Chef de file d'une vague : seule l'équipe le désigne (sg_wave_leader)
  if tg_op = 'UPDATE' and current_setting('sg.wave_leader', true) is not null and current_setting('sg.wave_leader', true) <> '' and public.is_admin() then
    new.leader := current_setting('sg.wave_leader', true)::uuid;
  end if;
  if r is not null then
    if coalesce(r->>'src', '') not in ('gpx','link','same') then raise exception 'Parcours invalide'; end if;
    if r ? 'url' and r->>'url' is not null and (char_length(r->>'url') > 300 or r->>'url' !~ '^https://([a-z0-9-]+\.)*(strava\.com|komoot\.com|komoot\.de|ridewithgps\.com)/[^\s<>"'']+$') then
      raise exception 'Lien de parcours non accepté (Strava, Komoot ou RideWithGPS)'; end if;
    if coalesce((r->>'km')::numeric, 0) not between 0 and 400 or coalesce((r->>'dplus')::numeric, 0) not between 0 and 10000
       or coalesce((r->>'diff')::numeric, 1) not between 1 and 5 then raise exception 'Parcours invalide'; end if;
    if r ? 'pts' and (jsonb_typeof(r->'pts') <> 'array' or jsonb_array_length(r->'pts') > 300) then raise exception 'Parcours trop détaillé'; end if;
    new.route := jsonb_strip_nulls(jsonb_build_object('src', r->'src', 'url', r->'url', 'name', left(r->>'name', 80), 'km', r->'km', 'dplus', r->'dplus',
                                                      'diff', r->'diff', 'pts', r->'pts', 'cut', r->'cut'));
  end if;
  return new;
end $$;
drop trigger if exists sg_check_ride_more on public.rides;
create trigger sg_check_ride_more before insert or update on public.rides for each row execute function public.sg_check_ride_more();

create or replace function public.sg_wave_leader(p_ride uuid, p_user uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Réservé à l''équipe'; end if;
  if not exists (select 1 from public.rides where id = p_ride and event_id is not null) then return false; end if;
  if not exists (select 1 from public.ride_members where ride_id = p_ride and user_id = p_user) then return false; end if;
  perform set_config('sg.wave_leader', p_user::text, true);
  update public.rides set leader = p_user, orphan_since = null where id = p_ride;
  perform set_config('sg.wave_leader', '', true);
  return true;
end $$;
revoke all on function public.sg_wave_leader(uuid, uuid) from public, anon;
grant execute on function public.sg_wave_leader(uuid, uuid) to authenticated;

-- ---------- Padel : classement officiel (série, niveau, points Elo, fiche facultative) et niveau réellement joué ----------
-- Les points sous-estiment souvent le niveau (un joueur classé 200 peut jouer en 300) : la recherche utilise le niveau joué.
-- Niveaux wallons (Piet, 08/12/2026) : série MD, WD ou MX (facultative, jamais un filtre) et niveau 100, 150, 200, 300, 400,
-- 500 ou 700, au lieu de P50 à P1000 (notation française). Le lien vers la fiche officielle devient facultatif ; s'il est
-- donné, il doit pointer vers un site officiel (AFPadel, Padel Wallonie-Bruxelles, Tennis en Padel Vlaanderen).
alter table public.profiles add column if not exists padel jsonb;
alter table public.profiles drop constraint if exists profiles_padel_check;
update public.profiles p set padel = p.padel
    || jsonb_build_object('play', case p.padel->>'play' when 'P25' then '100' when 'P50' then '100' when 'P100' then '100' when 'P200' then '200' when 'P300' then '300'
                                    when 'P400' then '400' when 'P500' then '500' when 'P700' then '700' when 'P1000' then '700' else p.padel->>'play' end,
                          'cat',  case coalesce(p.padel->>'cat', 'NC') when 'P25' then '100' when 'P50' then '100' when 'P100' then '100' when 'P200' then '200' when 'P300' then '300'
                                    when 'P400' then '400' when 'P500' then '500' when 'P700' then '700' when 'P1000' then '700' else coalesce(p.padel->>'cat', 'NC') end)
 where p.padel is not null and (coalesce(p.padel->>'play', '') like 'P%' or coalesce(p.padel->>'cat', '') like 'P%');
-- 09/12/2026 (Martin) : le niveau 1000 existe aussi au-dessus de 700 (rare) ; il est accepté.
alter table public.profiles add constraint profiles_padel_check check (padel is null or (pg_column_size(padel) < 600
  and coalesce(padel->>'play', '') in ('100','150','200','300','400','500','700','1000')
  and coalesce(padel->>'cat', 'NC') in ('NC','100','150','200','300','400','500','700','1000')
  and (padel->>'serie' is null or padel->>'serie' in ('MD','WD','MX'))
  and (padel->>'pts' is null or (padel->>'pts') ~ '^[0-9]{1,4}$')
  and (padel->>'url' is null or (char_length(padel->>'url') <= 200 and padel->>'url' ~
       '^https://([a-z0-9-]+\.)*(tppwb\.be|tennispadelwalloniebruxelles\.be|afpadel\.be|aftnet\.be|tennisenpadelvlaanderen\.be|tennisvlaanderen\.be)/[^\s<>"'']+$'))));

-- ---------- Agenda partagé avec mes amis, et disponibilités pour piloter le service ------
-- « Mes amis » = favoris réciproques (chacun a mis l'autre en favori). Un membre ne partage son agenda que s'il l'a choisi
-- (réglage « agendaFriends », sur « Personne » par défaut) ; ses amis voient le jour, le créneau et la commune, rien d'autre.
create or replace function public.sg_friend_dispos(p_sport text, p_from date, p_to date)
returns table (user_id uuid, prenom text, initiale text, sport text, jour date, slot smallint, lieu text)
language sql stable security definer set search_path = public as $$
  select d.user_id, p.prenom, p.initiale, d.sport, d.jour, d.slot, d.lieu
    from public.dispos d join public.profiles p on p.id = d.user_id join public.private_profiles pp on pp.id = d.user_id
   where auth.uid() is not null and public.sg_aal_ok() and d.user_id <> auth.uid()
     and coalesce(pp.settings->>'agendaFriends', 'false') = 'true'
     and exists (select 1 from public.lists a where a.owner = d.user_id and a.target = auth.uid() and a.kind = 'fav')
     and exists (select 1 from public.lists b where b.owner = auth.uid() and b.target = d.user_id and b.kind = 'fav')
     and (p_sport is null or d.sport = p_sport)
     and d.jour between greatest(p_from, public.sg_today() - 1) and least(p_to, p_from + 14)
   order by d.jour, d.slot, p.prenom
$$;
revoke all on function public.sg_friend_dispos(text, date, date) from public, anon;
grant execute on function public.sg_friend_dispos(text, date, date) to authenticated;
-- Mes amis (favoris réciproques) : pour le volet « Inviter des amis ». Ne répond qu'à propos de soi.
create or replace function public.sg_my_friends() returns table (id uuid)
language sql stable security definer set search_path = public as $$
  select a.target from public.lists a
    join public.lists b on b.owner = a.target and b.target = a.owner and b.kind = 'fav'
   where a.owner = auth.uid() and a.kind = 'fav' and public.sg_aal_ok()
$$;
revoke all on function public.sg_my_friends() from public, anon;
grant execute on function public.sg_my_friends() to authenticated;

-- Pour l'équipe : combien de personnes sont dispos par sport, jour, créneau et commune, combien n'ont pas encore de groupe,
-- combien de groupes existent et combien on pourrait en créer (libres ÷ taille minimale d'un groupe). Des nombres, jamais de noms.
create or replace function public.sg_admin_dispos(p_days int default 7)
returns table (sport text, jour date, slot smallint, lieu text, dispos int, libres int, groupes int, creables int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare v_min int := greatest(public.sg_setting('leader_bonus', 'min_riders', 3)::int, 1);
begin
  if not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return query
    with d as (
      select x.sport, x.jour, x.slot, x.lieu, x.user_id,
             exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                      where m.user_id = x.user_id and r.jour = x.jour and r.sport = x.sport and not r.cancelled) as pris
        from public.dispos x
       where x.jour between public.sg_today() and public.sg_today() + least(greatest(coalesce(p_days, 7), 1), 14))
    select d.sport, d.jour, d.slot, d.lieu, count(*)::int, (count(*) filter (where not d.pris))::int,
           (select count(*)::int from public.rides r where r.sport = d.sport and r.jour = d.jour and r.lieu = d.lieu
                                                       and not r.cancelled and public.sg_slot_of(r.heure) = d.slot),
           ((count(*) filter (where not d.pris)) / v_min)::int
      from d group by d.sport, d.jour, d.slot, d.lieu
     order by 2, 3, 1, 4;
end $$;
revoke all on function public.sg_admin_dispos(int) from public, anon;
grant execute on function public.sg_admin_dispos(int) to authenticated;

-- ---------- Modifier un groupe, chef de file qui se retire, retards annoncés (01/12/2026) ----------
-- Règles (CGU art. 5.2 bis) :
--  * tant que personne n'a rejoint, le chef de file corrige tout librement ;
--  * ensuite, corrections possibles jusqu'à 24 h avant le départ (les membres voient « modifié ») ;
--  * dans les 24 dernières heures : plus de changement de jour, d'heure, de lieu, de point de rendez-vous ni d'allure ;
--  * le chef de file n'annule plus un groupe que d'autres ont rejoint : il se retire (sg_leader_leave)
--    et le premier membre volontaire reprend le rôle (sg_take_lead). Sinon, chacun dit « je maintiens » ou se retire.
create or replace function public.sg_check_ride_edit() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_others int; v_all int; v_start timestamptz; v_f text[] := '{}';
begin
  if coalesce(current_setting('sg.sys', true), '') = '1' or auth.uid() is null or public.is_admin() then return new; end if;
  new.orphan_since := old.orphan_since; new.edited_at := old.edited_at; new.edit_fields := old.edit_fields;
  if old.orphan_since is not null then
    raise exception 'Tu t''es retiré de ce groupe : un membre peut reprendre le rôle de chef de file' using errcode = 'check_violation'; end if;
  if old.cancelled then raise exception 'Sortie annulée' using errcode = 'check_violation'; end if;
  select count(*), count(*) filter (where user_id <> old.leader) into v_all, v_others from public.ride_members where ride_id = old.id;
  v_start := (old.jour + old.heure) at time zone old.tz;
  if new.cancelled and v_others > 0 then
    raise exception 'Des membres ont rejoint ce groupe : retire-toi plutôt, un membre pourra reprendre le rôle' using errcode = 'check_violation'; end if;
  if new.jour is distinct from old.jour then v_f := v_f || 'jour'::text; end if;
  if new.heure is distinct from old.heure then v_f := v_f || 'heure'::text; end if;
  if new.lieu is distinct from old.lieu then v_f := v_f || 'lieu'::text; end if;
  if (new.rdv, new.adr, new.lat, new.lng) is distinct from (old.rdv, old.adr, old.lat, old.lng) then v_f := v_f || 'rdv'::text; end if;
  if new.allure is distinct from old.allure then v_f := v_f || 'allure'::text; end if;
  if new.duree is distinct from old.duree then v_f := v_f || 'duree'::text; end if;
  if new.deniv is distinct from old.deniv then v_f := v_f || 'deniv'::text; end if;
  if new.nerv is distinct from old.nerv then v_f := v_f || 'nerv'::text; end if;
  if new.max is distinct from old.max then v_f := v_f || 'max'::text; end if;
  if new.nom is distinct from old.nom then v_f := v_f || 'nom'::text; end if;
  if new.route is distinct from old.route then v_f := v_f || 'route'::text; end if;
  if new.support is distinct from old.support then v_f := v_f || 'support'::text; end if;
  if cardinality(v_f) = 0 then return new; end if;
  if now() >= v_start then raise exception 'Sortie déjà partie : elle ne se modifie plus' using errcode = 'check_violation'; end if;
  if v_others > 0 and v_start - now() < interval '24 hours' and v_f && array['jour','heure','lieu','rdv','allure','duree','deniv']::text[] then
    raise exception 'Moins de 24 h avant le départ : le jour, l''heure, le lieu et l''allure ne changent plus' using errcode = 'check_violation'; end if;
  if new.max < v_all then raise exception 'Le groupe compte déjà % membres', v_all using errcode = 'check_violation'; end if;
  if v_others > 0 then new.edited_at := now(); new.edit_fields := v_f; end if;
  return new;
end $$;
drop trigger if exists sg_check_ride_edit on public.rides;
create trigger sg_check_ride_edit before update on public.rides for each row execute function public.sg_check_ride_edit();

-- Supprimer une sortie que d'autres ont rejointe : non (seule l'équipe le peut)
create or replace function public.sg_check_ride_delete() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_admin()
     and exists (select 1 from public.ride_members m where m.ride_id = old.id and m.user_id <> old.leader) then
    raise exception 'Des membres ont rejoint ce groupe' using errcode = 'check_violation'; end if;
  return old;
end $$;
drop trigger if exists sg_check_ride_delete on public.rides;
create trigger sg_check_ride_delete before delete on public.rides for each row execute function public.sg_check_ride_delete();

-- Retraits de chef de file (pour la note de confiance : seulement les retraits à moins de 24 h que personne n'a repris)
create table if not exists public.leader_withdrawals (
  ride_id     uuid not null references public.rides on delete cascade,
  user_id     uuid not null references public.profiles on delete cascade,
  late        boolean not null default false,       -- moins de 24 h avant le départ
  taken_over  boolean not null default false,       -- un membre a repris le rôle : pas de malus
  created_at  timestamptz not null default now(),
  primary key (ride_id, user_id)
);
create index if not exists leader_withdrawals_user on public.leader_withdrawals (user_id);
alter table public.leader_withdrawals enable row level security;
drop policy if exists "retraits : soi" on public.leader_withdrawals;
create policy "retraits : soi" on public.leader_withdrawals for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke all on public.leader_withdrawals from anon, authenticated;
grant select on public.leader_withdrawals to authenticated;

-- « Je maintiens » quand le groupe n'a plus de chef de file (se retirer = quitter le groupe)
create table if not exists public.ride_keep (
  ride_id    uuid not null references public.rides on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ride_id, user_id)
);
alter table public.ride_keep enable row level security;
drop policy if exists "maintien : membres" on public.ride_keep;
drop policy if exists "maintien : dire" on public.ride_keep;
drop policy if exists "maintien : retirer" on public.ride_keep;
create policy "maintien : membres" on public.ride_keep for select to authenticated using (public.sg_is_member(ride_id) or public.is_admin());
create policy "maintien : dire" on public.ride_keep for insert to authenticated with check (user_id = auth.uid());
create policy "maintien : retirer" on public.ride_keep for delete to authenticated using (user_id = auth.uid());
revoke all on public.ride_keep from anon, authenticated;
grant select, insert, delete on public.ride_keep to authenticated;
create or replace function public.sg_check_keep() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides;
begin
  select * into r from public.rides where id = new.ride_id;
  if r.id is null or r.cancelled or r.orphan_since is null or (r.jour + r.heure) at time zone r.tz < now()
     or not exists (select 1 from public.ride_members m where m.ride_id = new.ride_id and m.user_id = new.user_id) then
    raise exception 'Action impossible' using errcode = 'check_violation'; end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists sg_check_keep on public.ride_keep;
create trigger sg_check_keep before insert on public.ride_keep for each row execute function public.sg_check_keep();

-- « J'arrive avec X min de retard » : une fois par sortie, de 3 h avant à 30 min après l'heure de départ, sans retour en arrière
create table if not exists public.ride_late (
  ride_id    uuid not null references public.rides on delete cascade,
  user_id    uuid not null references public.profiles on delete cascade,
  minutes    smallint not null check (minutes in (5, 10, 15, 30)),
  created_at timestamptz not null default now(),
  primary key (ride_id, user_id)
);
create index if not exists ride_late_user on public.ride_late (user_id, created_at);
alter table public.ride_late enable row level security;
drop policy if exists "retards : groupe" on public.ride_late;
drop policy if exists "retards : annoncer" on public.ride_late;
create policy "retards : groupe" on public.ride_late for select to authenticated using (public.sg_is_member(ride_id) or public.sg_is_leader(ride_id) or public.is_admin());
create policy "retards : annoncer" on public.ride_late for insert to authenticated with check (user_id = auth.uid());
revoke all on public.ride_late from anon, authenticated;
grant select, insert on public.ride_late to authenticated;
create or replace function public.sg_check_late() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides; v_start timestamptz;
begin
  select * into r from public.rides where id = new.ride_id;
  v_start := (r.jour + r.heure) at time zone r.tz;
  if r.id is null or r.cancelled or now() < v_start - interval '3 hours' or now() > v_start + interval '30 minutes'
     or not exists (select 1 from public.ride_members m where m.ride_id = new.ride_id and m.user_id = new.user_id) then
    raise exception 'Action impossible' using errcode = 'check_violation'; end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists sg_check_late on public.ride_late;
create trigger sg_check_late before insert on public.ride_late for each row execute function public.sg_check_late();

-- Le chef de file se retire : seul, la sortie est annulée ; avec d'autres, le groupe reste et attend un repreneur
create or replace function public.sg_leader_leave(p_ride uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rides; v_others int; v_late boolean;
begin
  if auth.uid() is null or not public.sg_aal_ok() then raise exception 'Connexion requise'; end if;
  select * into r from public.rides where id = p_ride for update;
  if r.id is null or r.leader <> auth.uid() or r.cancelled or r.orphan_since is not null then
    raise exception 'Action impossible' using errcode = 'check_violation'; end if;
  if (r.jour + r.heure) at time zone r.tz < now() then raise exception 'Sortie déjà partie' using errcode = 'check_violation'; end if;
  select count(*) into v_others from public.ride_members where ride_id = p_ride and user_id <> r.leader;
  perform set_config('sg.sys', '1', true);
  if v_others = 0 then
    update public.rides set cancelled = true where id = p_ride;
    perform set_config('sg.sys', '', true);
    return 'cancelled';
  end if;
  v_late := (r.jour + r.heure) at time zone r.tz - now() < interval '24 hours';
  insert into public.leader_withdrawals (ride_id, user_id, late) values (p_ride, r.leader, v_late)
    on conflict (ride_id, user_id) do update set late = excluded.late, taken_over = false, created_at = now();
  update public.rides set orphan_since = now() where id = p_ride;
  delete from public.ride_keep where ride_id = p_ride;
  perform set_config('sg.sys', '1', true);
  delete from public.ride_members where ride_id = p_ride and user_id = r.leader;
  perform set_config('sg.sys', '', true);
  return case when v_late then 'orphan_late' else 'orphan' end;
end $$;
revoke all on function public.sg_leader_leave(uuid) from public, anon;
grant execute on function public.sg_leader_leave(uuid) to authenticated;

-- Un membre reprend le rôle de chef de file (le premier qui clique)
create or replace function public.sg_take_lead(p_ride uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare r public.rides;
begin
  if auth.uid() is null or not public.sg_aal_ok() then raise exception 'Connexion requise'; end if;
  select * into r from public.rides where id = p_ride for update;
  if r.id is null or r.cancelled or r.orphan_since is null or public.sg_ride_end(r) < now() then return false; end if;
  if not exists (select 1 from public.ride_members where ride_id = p_ride and user_id = auth.uid()) then
    raise exception 'Réservé aux membres du groupe' using errcode = 'check_violation'; end if;
  perform set_config('sg.sys', '1', true);
  perform set_config('sg.take_lead', auth.uid()::text, true);
  update public.rides set leader = auth.uid(), orphan_since = null where id = p_ride;
  perform set_config('sg.take_lead', '', true);
  perform set_config('sg.sys', '', true);
  update public.leader_withdrawals set taken_over = true where ride_id = p_ride;
  delete from public.ride_keep where ride_id = p_ride;
  return true;
end $$;
revoke all on function public.sg_take_lead(uuid) from public, anon;
grant execute on function public.sg_take_lead(uuid) to authenticated;

-- ---------- Membres fictifs : invisibles pour les membres qui ne sont pas admin ----------
-- Règle « restrictive » en lecture (elle s'ajoute aux autres, n'ouvre rien) : une ligne d'un membre fictif
-- (demo_users) n'est lue que par un admin. Voir supabase/demo-fictifs.sql.
do $$ declare t record; begin
  for t in select * from (values ('profiles','id'), ('rides','leader'), ('ride_members','user_id'), ('messages','user_id'), ('ride_maybe','user_id'),
                                 ('ride_invites','user_id'), ('ride_keep','user_id'), ('ride_late','user_id'), ('dispos','user_id'),
                                 ('rdv_spots','author'), ('rdv_responses','user_id')) v(tb, col) loop
    execute format('drop policy if exists "sg démo" on public.%I', t.tb);
    execute format('create policy "sg démo" on public.%I as restrictive for select to anon, authenticated using ((select public.is_admin()) or %I is null or not public.sg_is_demo(%I))', t.tb, t.col, t.col);
  end loop;
end $$;

-- ---------- Double authentification : chaque table (voir sg_aal_ok en haut du fichier) ----
-- Une règle « restrictive » sur chaque table : elle s'ajoute aux autres règles, elle n'ouvre rien
do $$ declare t record; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity loop
    execute format('drop policy if exists "sg 2fa" on public.%I', t.relname);
    execute format('create policy "sg 2fa" on public.%I as restrictive for all to authenticated using ((select public.sg_aal_ok())) with check ((select public.sg_aal_ok()))', t.relname);
  end loop;
end $$;
drop policy if exists "sg 2fa" on storage.objects;
create policy "sg 2fa" on storage.objects as restrictive for all to authenticated
  using (bucket_id not in ('avatars', 'contest', 'tags') or (select public.sg_aal_ok()))
  with check (bucket_id not in ('avatars', 'contest', 'tags') or (select public.sg_aal_ok()));

-- ---------- Durées de conservation (politique de confidentialité, art. 5.1.e RGPD) ------
-- Exécutée chaque nuit par pg_cron. Les durées ici doivent rester identiques à celles du site.
create or replace function public.sg_purge() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare n_msg int; n_rev int; n_rep int; n_disp int; n_resp int; n_loc int; n_inv int; n_photo int; n_acc int := 0;
begin
  -- messages de groupe : 30 jours après la fin de la sortie ; pour un groupe habituel (sorties refaites l'une après l'autre,
  -- 20/12/2026), 30 jours après la fin de la dernière sortie de la suite, et jamais plus de 12 mois après la sortie du message
  delete from public.messages m using public.rides r where r.id = m.ride_id and public.sg_ride_end(r) < now() - interval '30 days'
     and (public.sg_ride_end(r) < now() - interval '12 months' or public.sg_chain_end(r.id) < now() - interval '30 days');
  get diagnostics n_msg = row_count;
  -- avis : 90 jours (au-delà, ils ne comptent plus dans la note)
  delete from public.reviews where created_at < now() - interval '90 days';
  get diagnostics n_rev = row_count;
  -- signalements traités : 12 mois (preuve en cas de contestation), les signalements ouverts restent
  delete from public.reports where status <> 'open' and created_at < now() - interval '12 months';
  get diagnostics n_rep = row_count;
  -- disponibilités et réponses aux RDV passées
  delete from public.dispos where jour < public.sg_today() - 1;
  get diagnostics n_disp = row_count;
  delete from public.rdv_responses where jour < public.sg_today() - 7;
  get diagnostics n_resp = row_count;
  -- sorties terminées depuis 30 jours : on efface le point de rendez-vous précis (on garde la commune)
  update public.rides r set rdv = '', adr = '', lat = null, lng = null
   where public.sg_ride_end(r) < now() - interval '30 days' and (rdv <> '' or adr <> '' or lat is not null);
  get diagnostics n_loc = row_count;
  delete from public.ride_invites i using public.rides r where r.id = i.ride_id and public.sg_ride_end(r) < now() - interval '30 days';
  -- photo d'étiquette d'un groupe (20/12/2026) : retirée des sorties terminées depuis 90 jours. Une photo reprise par une sortie
  -- plus récente (groupe habituel) reste ; une photo que plus aucune sortie n'utilise apparaît dans sg_orphan_files() pour être effacée.
  update public.rides r set tag_path = null where r.tag_path is not null and public.sg_ride_end(r) < now() - interval '90 days';
  -- liens d'invitation à un groupe (16/12/2026) : 30 jours après la fin de la sortie (la table peut ne pas encore exister)
  if to_regclass('public.ride_links') is not null then
    execute $q$delete from public.ride_links k using public.rides r where r.id = k.ride_id and public.sg_ride_end(r) < now() - interval '30 days'$q$;
  end if;
  get diagnostics n_inv = row_count;
  delete from public.ride_maybe x using public.rides r where r.id = x.ride_id and public.sg_ride_end(r) < now() - interval '30 days';
  -- padel : « ajouté par » (ami qui t'a inscrit) effacé 30 jours après la partie, comme les invitations (08/12/2026)
  perform set_config('sg.add_friend', '1', true);
  update public.ride_members m set added_by = null from public.rides r
   where r.id = m.ride_id and m.added_by is not null and public.sg_ride_end(r) < now() - interval '30 days';
  perform set_config('sg.add_friend', '', true);
  -- « je maintiens » : 30 jours après la sortie ; retraits de chef de file et retards annoncés : 90 jours (au-delà, ils ne comptent plus)
  delete from public.ride_keep x using public.rides r where r.id = x.ride_id and public.sg_ride_end(r) < now() - interval '30 days';
  delete from public.leader_withdrawals where created_at < now() - interval '90 days';
  delete from public.ride_late where created_at < now() - interval '90 days';
  -- indicateurs du test : sorties voulues et présences au départ, 6 mois
  delete from public.ride_wishes where created_at < now() - interval '6 months';
  delete from public.ride_presence where created_at < now() - interval '6 months';
  -- avis des testeurs sur les fonctions : 6 mois
  delete from public.feature_ratings where created_at < now() - interval '6 months';
  -- défi photo : 3 mois après la fin du mois, photo gagnante 12 mois (les votes partent avec, en cascade).
  -- Le fichier reste dans le bucket « contest » : la liste des fichiers orphelins est donnée par sg_orphan_files(),
  -- à effacer par l'API Storage ou le tableau de bord (jamais en SQL).
  delete from public.photo_contest
   where (to_date(month || '-01', 'YYYY-MM-DD') + interval '1 month') < now() - case when winner then interval '12 months' else interval '3 months' end;
  get diagnostics n_photo = row_count;
  -- pauses anti-robots : levées par l'équipe, sinon effacées au bout de 12 mois (l'équipe décide avant : lever ou supprimer le compte)
  delete from public.account_holds where created_at < now() - interval '12 months' or until < now();
  -- modération (08/12/2026) : décisions, contestations, journal et copies des textes retirés 12 mois ; verrous échus
  delete from public.moderation_decisions where created_at < now() - interval '12 months';
  delete from public.moderation_log where created_at < now() - interval '12 months';
  delete from public.field_locks where until < now();
  -- notifications (09/12/2026) : journal des envois 60 jours ; appareil sans visite du membre depuis 6 mois retiré
  delete from public.push_sent where at < now() - interval '60 days';
  delete from public.push_subs where last_seen < now() - interval '6 months';
  -- double authentification commencée mais jamais confirmée : effacée après 1 jour (le secret part avec)
  delete from auth.mfa_factors where status::text = 'unverified' and created_at < now() - interval '1 day';
  -- groupe choisi avant l'inscription (« Je viens ! », 19/12/2026) : effacé à la première connexion, sinon 30 jours après l'inscription
  update public.private_profiles pp set settings = pp.settings - 'want'
    from public.profiles p where p.id = pp.id and pp.settings ? 'want' and p.created_at < now() - interval '30 days';
  -- comptes sans connexion ni visite depuis 3 ans (la photo éventuelle est à effacer du stockage par l'équipe) ;
  -- la visite (member_activity, 16/12/2026) compte aussi : un membre resté connecté n'est pas un compte inactif
  if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'last_sign_in_at') then
    execute $q$delete from auth.users u where greatest(coalesce(u.last_sign_in_at, u.created_at), coalesce(public.sg_last_activity(u.id), '-infinity'::timestamptz)) < now() - interval '3 years'
               and not coalesce((select is_admin from public.profiles p where p.id = u.id), false)$q$;
    get diagnostics n_acc = row_count;
  end if;
  return jsonb_build_object('messages', n_msg, 'avis', n_rev, 'signalements', n_rep, 'dispos', n_disp,
                            'reponses_rdv', n_resp, 'lieux_effaces', n_loc, 'invitations', n_inv, 'photos_defi', n_photo, 'comptes', n_acc);
end $$;
revoke all on function public.sg_purge() from public, anon, authenticated;

-- Fichiers du stockage qui ne correspondent plus à rien (compte supprimé, photo du défi purgée) :
-- l'équipe les efface ensuite par l'API Storage ou dans Storage du tableau de bord Supabase.
create or replace function public.sg_orphan_files()
returns table (bucket text, name text, created_at timestamptz)
language plpgsql stable security definer set search_path = public, storage as $$
begin
  if not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return query
    select o.bucket_id::text, o.name::text, o.created_at from storage.objects o
     where (o.bucket_id = 'contest' and not exists (select 1 from public.photo_contest c where c.path = o.name))
        or (o.bucket_id = 'avatars' and not exists (select 1 from public.profiles p where p.id::text = (storage.foldername(o.name))[1]))
        -- photos d'étiquette qu'aucune sortie n'utilise plus (un jour de marge : l'envoi précède l'enregistrement du groupe)
        or (o.bucket_id = 'tags' and o.created_at < now() - interval '1 day' and not exists (select 1 from public.rides r where r.tag_path = o.name))
     order by o.created_at;
end $$;
revoke all on function public.sg_orphan_files() from public, anon;
grant execute on function public.sg_orphan_files() to authenticated;

do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('sg-purge', '17 3 * * *', 'select public.sg_purge()');
exception when others then
  raise notice 'pg_cron indisponible (%). Active-le dans Database > Extensions puis relance ce script.', sqlerrm;
end $$;

-- ---------- « Comment me reconnaître » : visible des seuls membres de la sortie (et de l'équipe) ----------
create or replace function public.sg_ride_faces(p_ride uuid)
returns table (id uuid, look text)
language sql stable security definer set search_path = public as $$
  select m.user_id, left(nullif(trim(f.settings->>'look'), ''), 80)
    from public.ride_members m join public.private_profiles f on f.id = m.user_id
   where m.ride_id = p_ride and auth.uid() is not null and public.sg_aal_ok()
     and (public.sg_is_member(p_ride) or public.is_admin())
     and not public.sg_demo_hide(m.user_id)
$$;
revoke all on function public.sg_ride_faces(uuid) from public, anon;
grant execute on function public.sg_ride_faces(uuid) to authenticated;

-- ---------- Test entre amis : indicateurs par cercle (docs/strategie-test.md, « Ce que le test doit mesurer ») ----------
-- Sortie voulue : ce que la personne demande sur l'accueil (« Quand veux-tu rouler ? »). Sert seulement à mesurer
-- la part des demandes qui trouvent un groupe en moins de 48 h. Conservée 6 mois (sg_purge). Lue par l'équipe (et par la personne elle-même).
create table if not exists public.ride_wishes (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles on delete cascade default auth.uid(),
  sport      text not null check (sport in ('velo','course','natation','rando','muscu','padel')),
  jour       date not null,
  heure      time not null,
  lieu       text not null check (public.sg_place_ok(lieu)),
  allure     numeric(4,1) check (allure is null or allure between 1 and 60),
  created_at timestamptz not null default now()
);
alter table public.ride_wishes drop constraint if exists ride_wishes_lieu_check;
alter table public.ride_wishes add constraint ride_wishes_lieu_check check (public.sg_place_ok(lieu)) not valid;
create index if not exists ride_wishes_user on public.ride_wishes (user_id, created_at);
alter table public.ride_wishes enable row level security;
drop policy if exists "sg souhait ajouter" on public.ride_wishes;
create policy "sg souhait ajouter" on public.ride_wishes for insert to authenticated with check (user_id = auth.uid() and public.sg_aal_ok());
drop policy if exists "sg souhait equipe" on public.ride_wishes;
create policy "sg souhait equipe" on public.ride_wishes for select to authenticated using (user_id = auth.uid() or public.is_admin());
revoke all on public.ride_wishes from anon, authenticated;
grant select, insert on public.ride_wishes to authenticated;
create or replace function public.sg_check_wish() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  new.user_id := auth.uid(); new.created_at := now();
  if new.jour < public.sg_today() - 1 or new.jour > public.sg_today() + 15 then   -- un jour de marge pour les autres fuseaux
    raise exception 'Date hors de la quinzaine' using errcode = 'check_violation'; end if;
  -- une même demande répétée (même jour) ne compte qu'une fois par heure
  if exists (select 1 from public.ride_wishes w where w.user_id = new.user_id and w.sport = new.sport and w.jour = new.jour
              and w.created_at > now() - interval '1 hour') then return null; end if;
  return new;
end $$;
drop trigger if exists sg_check_wish on public.ride_wishes;
create trigger sg_check_wish before insert on public.ride_wishes for each row execute function public.sg_check_wish();

-- Présence au départ : sur l'écran d'avis après la sortie, chaque membre coche qui était là (tout le monde coché par défaut).
-- Lue par l'équipe (et par qui l'a écrite), jamais montrée aux autres membres, n'entre pas dans la confiance. Conservée 6 mois.
-- Sert aussi à repérer les absences répétées (sg_check_ghost, section « Anti-robots » en fin de fichier).
create table if not exists public.ride_presence (
  ride_id    uuid not null references public.rides on delete cascade,
  reporter   uuid not null references public.profiles on delete cascade default auth.uid(),
  target     uuid not null references public.profiles on delete cascade,
  present    boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (ride_id, reporter, target)
);
alter table public.ride_presence enable row level security;
drop policy if exists "sg presence ajouter" on public.ride_presence;
create policy "sg presence ajouter" on public.ride_presence for insert to authenticated with check (reporter = auth.uid() and public.sg_aal_ok());
drop policy if exists "sg presence equipe" on public.ride_presence;
create policy "sg presence equipe" on public.ride_presence for select to authenticated using (reporter = auth.uid() or public.is_admin());
revoke all on public.ride_presence from anon, authenticated;
grant select, insert on public.ride_presence to authenticated;
create or replace function public.sg_check_presence() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides;
begin
  new.reporter := auth.uid(); new.created_at := now();
  select * into r from public.rides where id = new.ride_id;
  if r.id is null or r.cancelled or public.sg_ride_end(r) > now() or public.sg_ride_end(r) < now() - interval '14 days' then
    raise exception 'Présence impossible pour cette sortie' using errcode = 'check_violation'; end if;
  if not exists (select 1 from public.ride_members where ride_id = r.id and user_id = new.reporter)
     or not exists (select 1 from public.ride_members where ride_id = r.id and user_id = new.target) then
    raise exception 'Présence réservée aux membres de la sortie' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop trigger if exists sg_check_presence on public.ride_presence;
create trigger sg_check_presence before insert on public.ride_presence for each row execute function public.sg_check_presence();

-- Tableau de l'équipe : les indicateurs du test, semaine par semaine, pour un cercle (vélo ou padel). Aucun nom.
create or replace function public.sg_admin_kpis(p_sport text, p_weeks int default 4)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare res jsonb := '[]'::jsonb; w date; w0 date; nw int := least(greatest(coalesce(p_weeks, 4), 1), 12);
        n_wish int; n_match int; n_dep int; n_mem int; n_pres int; n_act int; n_back int;
begin
  if auth.uid() is null or not public.is_admin() or not public.sg_aal_ok() then
    raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  w0 := date_trunc('week', public.sg_today())::date;
  for i in reverse nw - 1 .. 0 loop
    w := w0 - 7 * i;
    -- 1. sorties voulues (une par personne et par jour demandé) et celles suivies, dans les 48 h, d'une inscription à un groupe
    --    du cercle qui part le jour demandé (à un jour près)
    with x as (
      select distinct on (wi.user_id, wi.jour) wi.user_id, wi.jour, wi.created_at
        from public.ride_wishes wi
       where wi.sport = p_sport and not public.sg_is_demo(wi.user_id)
         and (wi.created_at at time zone 'Europe/Brussels')::date >= w and (wi.created_at at time zone 'Europe/Brussels')::date < w + 7
       order by wi.user_id, wi.jour, wi.created_at)
    select count(*), count(*) filter (where exists (
             select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
              where m.user_id = x.user_id and r.sport = p_sport and not r.cancelled and abs(r.jour - x.jour) <= 1
                and m.created_at >= x.created_at - interval '5 minutes' and m.created_at < x.created_at + interval '48 hours'))
      into n_wish, n_match from x;
    -- 2 et 3. groupes réellement partis (2 présents au moins) et présence des inscrits (sorties où quelqu'un a répondu)
    with rr as (
      select r.id from public.rides r
       where r.sport = p_sport and not r.cancelled and r.jour >= w and r.jour < w + 7 and public.sg_ride_end(r) < now()
         and not public.sg_is_demo(r.leader)),
    pres as (
      select p.ride_id, p.reporter as uid from public.ride_presence p join rr on rr.id = p.ride_id
      union select p.ride_id, p.target from public.ride_presence p join rr on rr.id = p.ride_id where p.present),
    answered as (select distinct ride_id from public.ride_presence p join rr on rr.id = p.ride_id)
    select (select count(*) from (select ride_id from pres group by ride_id having count(distinct uid) >= 2) d),
           (select count(*) from public.ride_members m join answered a on a.ride_id = m.ride_id),
           (select count(*) from pres join public.ride_members m on m.ride_id = pres.ride_id and m.user_id = pres.uid)
      into n_dep, n_mem, n_pres;
    -- 4. testeurs actifs cette semaine (sortie voulue, groupe rejoint ou lancé) qui reviennent la semaine suivante
    with act as (
      select wi.user_id as uid, (wi.created_at at time zone 'Europe/Brussels')::date as d from public.ride_wishes wi where wi.sport = p_sport
      union all
      select m.user_id, (m.created_at at time zone 'Europe/Brussels')::date from public.ride_members m join public.rides r on r.id = m.ride_id where r.sport = p_sport),
    a1 as (select distinct uid from act where d >= w and d < w + 7 and not public.sg_is_demo(uid)),
    a2 as (select distinct uid from act where d >= w + 7 and d < w + 14)
    select count(*), count(*) filter (where uid in (select uid from a2)) into n_act, n_back from a1;
    res := res || jsonb_build_object('week', w, 'wishes', n_wish, 'matched48', n_match, 'departed', n_dep,
             'members', n_mem, 'present', n_pres, 'active', n_act, 'back', case when w + 7 <= public.sg_today() then n_back end);
  end loop;
  return jsonb_build_object('sport', p_sport, 'weeks', res);
end $$;
revoke all on function public.sg_admin_kpis(text, int) from public, anon;
grant execute on function public.sg_admin_kpis(text, int) to authenticated;

-- ---------- Avis des testeurs sur chaque fonction (test entre amis, idée de Martin du 01/12/2026) ----------
-- À la découverte d'une fonction (ou d'un concept : accueil, Ma semaine, RDV, groupe), puis 7 jours après qu'une
-- fonction a été rallumée : une note de 1 à 5 et un mot facultatif. score vide = « Non merci » (on ne redemande plus).
-- Facultatif, jamais montré aux autres membres ; l'équipe voit des moyennes par cercle et les mots, sans nom. 6 mois.
create table if not exists public.feature_ratings (
  user_id    uuid not null references public.profiles on delete cascade default auth.uid(),
  cercle     text not null check (cercle in ('velo','course','natation','rando','muscu','padel')),
  feature    text not null check (feature ~ '^[a-z0-9-]{1,30}$'),
  stage      text not null check (stage in ('decouverte','j7')),
  score      smallint check (score between 1 and 5),
  comment    text not null default '' check (char_length(comment) <= 300),
  created_at timestamptz not null default now(),
  primary key (user_id, cercle, feature, stage)
);
alter table public.feature_ratings enable row level security;
revoke all on public.feature_ratings from anon, authenticated;
grant select, insert on public.feature_ratings to authenticated;
drop policy if exists "sg avis fonction ajouter" on public.feature_ratings;
create policy "sg avis fonction ajouter" on public.feature_ratings for insert to authenticated with check (user_id = auth.uid() and public.sg_aal_ok());
drop policy if exists "sg avis fonction lire" on public.feature_ratings;
create policy "sg avis fonction lire" on public.feature_ratings for select to authenticated using (user_id = auth.uid() or public.is_admin());
create or replace function public.sg_check_rating() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  new.user_id := auth.uid(); new.created_at := now(); new.comment := left(trim(coalesce(new.comment, '')), 300);
  if new.score is null then new.comment := ''; end if;
  return new;
end $$;
drop trigger if exists sg_check_rating on public.feature_ratings;
create trigger sg_check_rating before insert on public.feature_ratings for each row execute function public.sg_check_rating();

create or replace function public.sg_admin_ratings(p_sport text)
returns table (feature text, stage text, answers int, declined int, average numeric, comments text[])
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() or not public.sg_aal_ok() then
    raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return query
    select f.feature, f.stage, count(f.score)::int, count(*) filter (where f.score is null)::int, round(avg(f.score), 1),
           coalesce(array_agg(f.comment order by f.created_at desc) filter (where f.comment <> ''), '{}')
      from public.feature_ratings f
     where f.cercle = p_sport and not public.sg_is_demo(f.user_id)
     group by f.feature, f.stage
     order by f.feature, f.stage;
end $$;
revoke all on function public.sg_admin_ratings(text) from public, anon;
grant execute on function public.sg_admin_ratings(text) to authenticated;

-- ---------- Padel : le site forme des parties de 4 (docs/strategie-test.md, décision 3) ----------
-- Depuis « Ma semaine », un joueur dispo sur un créneau demande une partie : on le place dans une partie ouverte du même
-- jour et créneau, à 15 km, de niveau proche (± 1 sur l'échelle 1 à 5 du profil), sans personne qu'il évite ou qui l'évite ;
-- sinon on ouvre une partie quand au moins 3 autres joueurs compatibles sont dispos (4 en tout), ou 2 autres à moins de 24 h
-- du créneau (on cherche alors le 4e). Les autres joueurs voient la partie en tête de leurs propositions et la rejoignent
-- eux-mêmes (jamais d'inscription à leur place). Pas de réservation : le terrain se réserve auprès du club.
create or replace function public.sg_padel_level(p uuid) returns int
language sql stable security definer set search_path = public as $$
  select least(5, greatest(1, coalesce(nullif(p2.levels->>'padel', '')::int, 2))) from public.profiles p2 where p2.id = p $$;
revoke all on function public.sg_padel_level(uuid) from public, anon;

create or replace function public.sg_padel_match(p_jour date, p_slot smallint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); d public.dispos; lv int; rid uuid; n_cand int; h time;
begin
  if me is null or not public.sg_aal_ok() then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  select * into d from public.dispos x where x.user_id = me and x.sport = 'padel' and x.jour = p_jour and x.slot = p_slot;
  if d.user_id is null then raise exception 'Indique d''abord ta disponibilité sur ce créneau' using errcode = 'check_violation'; end if;
  lv := public.sg_padel_level(me);
  h := (array['09:00','12:00','13:30','18:30'])[p_slot + 1]::time;
  -- déjà dans une partie ce jour-là
  select r.id into rid from public.rides r join public.ride_members m on m.ride_id = r.id
   where m.user_id = me and r.sport = 'padel' and r.jour = p_jour and not r.cancelled limit 1;
  if rid is not null then return jsonb_build_object('ride', rid, 'status', 'deja'); end if;
  -- une partie ouverte compatible : on la rejoint
  select r.id into rid from public.rides r
   where r.sport = 'padel' and r.jour = p_jour and not r.cancelled and public.sg_slot_of(r.heure) = p_slot and r.vis = 0
     and not public.sg_demo_hide(r.leader)
     and ((d.lat is not null and r.lat is not null and 6371 * 2 * asin(sqrt(power(sin(radians(r.lat - d.lat) / 2), 2)
           + cos(radians(d.lat)) * cos(radians(r.lat)) * power(sin(radians(r.lng - d.lng) / 2), 2))) <= 15) or r.lieu = d.lieu)
     and (select count(*) from public.ride_members m where m.ride_id = r.id) < least(r.max, 4)
     and not exists (select 1 from public.ride_members m where m.ride_id = r.id and abs(public.sg_padel_level(m.user_id) - lv) > 1)
     and not exists (select 1 from public.ride_members m join public.lists l on l.kind = 'block'
                      and ((l.owner = m.user_id and l.target = me) or (l.owner = me and l.target = m.user_id)) where m.ride_id = r.id)
   order by (select count(*) from public.ride_members m where m.ride_id = r.id) desc, r.created_at
   limit 1;
  if rid is not null then
    insert into public.ride_members(ride_id, user_id) values (rid, me) on conflict do nothing;
    return jsonb_build_object('ride', rid, 'status', 'rejoint');
  end if;
  -- sinon : assez de joueurs compatibles dispos pour ouvrir une partie ?
  select count(distinct o.user_id) into n_cand from public.dispos o
   where o.sport = 'padel' and o.jour = p_jour and o.slot = p_slot and o.user_id <> me and not public.sg_demo_hide(o.user_id)
     and ((d.lat is not null and o.lat is not null and 6371 * 2 * asin(sqrt(power(sin(radians(o.lat - d.lat) / 2), 2)
           + cos(radians(d.lat)) * cos(radians(o.lat)) * power(sin(radians(o.lng - d.lng) / 2), 2))) <= 15) or o.lieu = d.lieu)
     and abs(public.sg_padel_level(o.user_id) - lv) <= 1
     and not exists (select 1 from public.lists l where l.kind = 'block'
                      and ((l.owner = o.user_id and l.target = me) or (l.owner = me and l.target = o.user_id)))
     and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                      where m.user_id = o.user_id and r.sport = 'padel' and r.jour = p_jour and not r.cancelled);
  if n_cand >= 3 or (n_cand = 2 and ((p_jour + h) at time zone (select x.tz from public.sg_place(d.lieu) x limit 1)) < now() + interval '24 hours') then
    insert into public.rides(sport, leader, lieu, lat, lng, jour, heure, duree, allure, max, slot, nerv)
    values ('padel', me, d.lieu, d.lat, d.lng, p_jour, h, 1.5,
            coalesce(d.allure, (array[16,19,22,25,28])[lv]), 4, p_slot, 1)
    returning id into rid;
    return jsonb_build_object('ride', rid, 'status', 'ouverte', 'candidats', n_cand);
  end if;
  return jsonb_build_object('ride', null, 'status', 'attente', 'candidats', case when n_cand < 3 then 0 else n_cand end);
end $$;
revoke all on function public.sg_padel_match(date, smallint) from public, anon;
grant execute on function public.sg_padel_match(date, smallint) to authenticated;

-- ---------- Ambiance arrêtée à « Nerveux » (décision du 01/12/2026, docs/strategie-test.md) ----------
-- Les sorties encore à 4 (« C'est la guerre ») passent à 3 (« Nerveux »), puis la contrainte n'accepte plus que 0 à 3.
-- Les déclencheurs de « rides » sont suspendus le temps de la mise à jour : sinon ils traiteraient ce changement
-- comme une modification faite par un membre (badge du club retiré, verrou des 24 h).
do $$ begin
  if exists (select 1 from public.rides where nerv > 3) then
    alter table public.rides disable trigger user;
    update public.rides set nerv = 3 where nerv > 3;
    alter table public.rides enable trigger user;
  end if;
end $$;
alter table public.rides drop constraint if exists rides_nerv_check;
alter table public.rides add constraint rides_nerv_check check (nerv between 0 and 3);

-- ---------- Équipe : liste des membres avec nom complet, e-mail et historique (02/12/2026) ----------
-- Pour vérifier que les inscrits font bien partie du test entre amis, répondre au support et attribuer les avantages
-- (parrainage, semaines de Plus, fidélité). Aucune donnée nouvelle : tout existe déjà (compte, sorties, parrainage,
-- plus_credits). Réservé à l'équipe (is_admin, avec le code si la 2FA est active) ; jamais lisible par un membre ni
-- montré sur la vitrine. Pas d'adresse postale : elle n'est pas collectée.
-- (02/12/2026, anti-robots : e-mail confirmé et pause éventuelle ; le type de retour change, d'où le drop)
drop function if exists public.sg_admin_members();
create or replace function public.sg_admin_members()
returns table (id uuid, prenom text, nom text, email text, inscrit timestamptz, derniere_connexion timestamptz, via text,
               sports text[], region text, parrain text, filleuls int, sorties int, menees int, derniere_sortie date,
               semaines_plus int, fictif boolean, historique jsonb, email_ok boolean, pause text, pause_note text, pause_le timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if auth.uid() is null or not public.is_admin() or not public.sg_aal_ok() then
    raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege';
  end if;
  return query
    select p.id, p.prenom, coalesce(f.nom, ''), u.email::text, p.created_at, u.last_sign_in_at,
           case when f.settings->'accept'->>'via' = 'google' then 'google' else 'e-mail' end,
           p.sports, p.region,
           (select q.prenom || coalesce(nullif(' ' || g.nom, ' '), '') from public.profiles q join public.private_profiles g on g.id = q.id where q.id = f.referred_by),
           (select count(*) from public.private_profiles x where x.referred_by = p.id)::int,
           (select count(*) from public.ride_members m join public.rides r on r.id = m.ride_id
             where m.user_id = p.id and not r.cancelled and public.sg_ride_end(r) < now())::int,
           (select count(*) from public.rides r where r.leader = p.id and not r.cancelled and public.sg_ride_end(r) < now())::int,
           (select max(r.jour) from public.ride_members m join public.rides r on r.id = m.ride_id
             where m.user_id = p.id and not r.cancelled and public.sg_ride_end(r) < now()),
           coalesce((select sum(c.weeks) from public.plus_credits c where c.user_id = p.id), 0)::int,
           public.sg_is_demo(p.id),
           jsonb_build_object(
             'sorties', coalesce((select jsonb_agg(h order by h.jour desc) from (
                 select r.jour, r.sport, r.lieu, r.leader = p.id as chef from public.ride_members m join public.rides r on r.id = m.ride_id
                  where m.user_id = p.id and not r.cancelled and public.sg_ride_end(r) < now() order by r.jour desc limit 10) h), '[]'::jsonb),
             'plus', coalesce((select jsonb_agg(jsonb_build_object('le', c.created_at, 'semaines', c.weeks, 'motif', c.reason) order by c.created_at desc)
                 from public.plus_credits c where c.user_id = p.id), '[]'::jsonb)),
           u.email_confirmed_at is not null, ah.reason, ah.note, ah.created_at
      from public.profiles p
      left join public.account_holds ah on ah.user_id = p.id
      left join public.private_profiles f on f.id = p.id
      left join auth.users u on u.id = p.id
     order by p.created_at desc;
end $$;
revoke all on function public.sg_admin_members() from public, anon;
grant execute on function public.sg_admin_members() to authenticated;

-- ---------- Anti-robots et faux profils (02/12/2026) ------------------------------------
-- But : qu'une vague de faux comptes ne puisse pas inventer des sorties ni remplir des groupes sans venir.
-- Rien de nouveau n'est demandé au membre (aucun captcha, aucun script d'un autre site) : la base vérifie
--  1. l'adresse e-mail confirmée avant de publier, rejoindre, écrire ou donner ses dispos ;
--  2. un compte « en pause » (vague d'inscriptions, validation demandée par l'équipe, absences répétées, décision
--     de l'équipe) ne publie et ne rejoint rien ; il voit la raison et peut écrire à l'équipe (DSA art. 17) ;
--  3. des plafonds : plus serrés tant que le compte n'a fait aucune sortie avec d'autres (rodage), larges ensuite.
-- Réglages (espace Admin) : app_settings 'anti_bot'. Une pause est toujours revue par une personne de l'équipe.
insert into public.app_settings (key, value) values ('anti_bot',
  '{"hour_max":20,"review_all":false,"new_led":2,"new_joined":4,"open_led":8,"open_joined":12,"day_led":4,"ghost_rides":2}'::jsonb)
on conflict (key) do nothing;

create table if not exists public.account_holds (
  user_id    uuid primary key references public.profiles on delete cascade,
  reason     text not null check (reason in ('wave','review','ghost','admin')),
  note       text not null default '' check (char_length(note) <= 300),   -- mot de l'équipe, montré au membre
  created_at timestamptz not null default now()
);
alter table public.account_holds enable row level security;
drop policy if exists "pause : soi et équipe" on public.account_holds;
create policy "pause : soi et équipe" on public.account_holds for select to authenticated
  using ((user_id = auth.uid() or public.is_admin()) and public.sg_aal_ok());
revoke all on public.account_holds from anon, authenticated;
grant select on public.account_holds to authenticated;   -- écrire : seulement par les fonctions ci-dessous

-- Sorties faites avec au moins une autre personne (même définition que la note de confiance)
create or replace function public.sg_rides_done(p uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from public.ride_members m join public.rides r on r.id = m.ride_id
   where m.user_id = p and not r.cancelled and public.sg_ride_end(r) < now()
     and exists (select 1 from public.ride_members o where o.ride_id = r.id and o.user_id <> p)
$$;
revoke all on function public.sg_rides_done(uuid) from public, anon, authenticated;

-- Appelée par les déclencheurs (publier, rejoindre, écrire). Les messages commencent par un code lu par le site.
create or replace function public.sg_guard(p_kind text) returns void
language plpgsql stable security definer set search_path = public, auth as $$
declare u uuid := auth.uid(); s jsonb; h text; n int; lim int; seasoned boolean;
begin
  if u is null or public.is_admin() then return; end if;   -- éditeur SQL, fonctions système, équipe
  if not exists (select 1 from auth.users x where x.id = u and x.email_confirmed_at is not null) then
    raise exception 'SG_MAIL : confirme d''abord ton adresse e-mail (lien reçu à l''inscription)' using errcode = 'check_violation'; end if;
  select reason into h from public.account_holds where user_id = u and (until is null or until > now());
  if h is not null then
    raise exception 'SG_HOLD : compte en pause (%) en attendant l''équipe', h using errcode = 'check_violation'; end if;
  if p_kind = 'write' then return; end if;
  s := coalesce((select value from public.app_settings where key = 'anti_bot'), '{}'::jsonb);
  seasoned := public.sg_rides_done(u) > 0;
  if p_kind = 'lead' then
    select count(*) into n from public.rides r where r.leader = u and not r.cancelled and public.sg_ride_end(r) > now();
    lim := case when seasoned then coalesce((s->>'open_led')::int, 8) else coalesce((s->>'new_led')::int, 2) end;
    if n >= lim then
      raise exception 'SG_LIMIT_% : déjà % groupes à venir', case when seasoned then 'LEAD' else 'NEW' end, n using errcode = 'check_violation'; end if;
    select count(*) into n from public.rides r where r.leader = u and r.created_at > now() - interval '1 day';
    if n >= coalesce((s->>'day_led')::int, 4) then
      raise exception 'SG_LIMIT_DAY : % groupes publiés en 24 h', n using errcode = 'check_violation'; end if;
  elsif p_kind = 'join' then
    select count(*) into n from public.ride_members m join public.rides r on r.id = m.ride_id
     where m.user_id = u and r.leader <> u and not r.cancelled and (r.jour + r.heure) at time zone r.tz > now();
    lim := case when seasoned then coalesce((s->>'open_joined')::int, 12) else coalesce((s->>'new_joined')::int, 4) end;
    if n >= lim then
      raise exception 'SG_LIMIT_% : déjà % groupes rejoints à venir', case when seasoned then 'JOIN' else 'NEWJ' end, n using errcode = 'check_violation'; end if;
  end if;
end $$;
revoke all on function public.sg_guard(text) from public, anon, authenticated;

create or replace function public.sg_guard_write() returns trigger
language plpgsql security definer set search_path = public as $$
begin perform public.sg_guard('write'); return new; end $$;
drop trigger if exists sg_guard_write on public.messages;
create trigger sg_guard_write before insert on public.messages for each row execute function public.sg_guard_write();
drop trigger if exists sg_guard_write on public.rdv_spots;
create trigger sg_guard_write before insert on public.rdv_spots for each row execute function public.sg_guard_write();
drop trigger if exists sg_guard_write on public.dispos;
create trigger sg_guard_write before insert on public.dispos for each row execute function public.sg_guard_write();

-- Nouveau compte : en pause si l'équipe valide chaque compte, ou si plus de « hour_max » comptes sont arrivés en une heure
-- (membres fictifs de démonstration exclus : adresses en .invalid)
create or replace function public.sg_new_user_hold() returns trigger
language plpgsql security definer set search_path = public, auth as $$
declare s jsonb := coalesce((select value from public.app_settings where key = 'anti_bot'), '{}'::jsonb); n int;
begin
  if coalesce(new.email, '') like '%.invalid' or not exists (select 1 from public.profiles where id = new.id) then return new; end if;
  if coalesce((s->>'review_all')::boolean, false) then
    insert into public.account_holds (user_id, reason) values (new.id, 'review') on conflict do nothing;
    return new;
  end if;
  select count(*) into n from auth.users x where x.created_at > now() - interval '1 hour' and coalesce(x.email, '') not like '%.invalid';
  if n > coalesce((s->>'hour_max')::int, 20) then
    insert into public.account_holds (user_id, reason) values (new.id, 'wave') on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists sg_on_auth_user_hold on auth.users;   -- après sg_on_auth_user_created (ordre alphabétique) : le profil existe
create trigger sg_on_auth_user_hold after insert on auth.users for each row execute function public.sg_new_user_hold();

-- Absences répétées : noté absent au départ (écran d'avis, ride_presence) par au moins 2 membres de la sortie
-- (ou par le seul autre membre), plus d'absents que de présents, sur « ghost_rides » sorties en 90 jours → pause.
-- N'entre pas dans la note de confiance ; l'équipe revoit chaque pause.
create or replace function public.sg_ghost_rides(p uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from (
    select x.ride_id,
           count(*) filter (where not x.present) as absent, count(*) filter (where x.present) as present,
           (select count(*) from public.ride_members m where m.ride_id = x.ride_id and m.user_id <> p) as others
      from public.ride_presence x
     where x.target = p and x.reporter <> p and x.created_at > now() - interval '90 days'
     group by x.ride_id) t
   where t.absent >= least(2, t.others) and t.absent > t.present
$$;
revoke all on function public.sg_ghost_rides(uuid) from public, anon, authenticated;
create or replace function public.sg_check_ghost() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not new.present and new.target <> new.reporter
     and public.sg_ghost_rides(new.target) >= coalesce(public.sg_setting('anti_bot', 'ghost_rides', 2), 2)::int
     and not coalesce((select is_admin from public.profiles where id = new.target), false) then
    insert into public.account_holds (user_id, reason) values (new.target, 'ghost') on conflict do nothing;
  end if;
  return new;
end $$;
drop trigger if exists sg_check_ghost on public.ride_presence;
create trigger sg_check_ghost after insert on public.ride_presence for each row execute function public.sg_check_ghost();

-- Équipe : mettre en pause (avec un mot pour le membre, et au besoin annuler ses groupes à venir sans autre membre) ou lever la pause
create or replace function public.sg_admin_hold(p_user uuid, p_hold boolean, p_note text default '', p_cancel boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; m int := 0;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  if p_user = auth.uid() then raise exception 'Pas sur ton propre compte' using errcode = 'check_violation'; end if;
  if not p_hold then delete from public.account_holds where user_id = p_user; return 0; end if;
  insert into public.account_holds (user_id, reason, note) values (p_user, 'admin', left(coalesce(p_note, ''), 300))
  on conflict (user_id) do update set reason = 'admin', note = excluded.note, created_at = now();
  if p_cancel then
    -- groupes à venir : supprimés s'il n'y a personne d'autre, annulés sinon (les membres sont prévenus par le site)
    delete from public.rides r where r.leader = p_user and (r.jour + r.heure) at time zone r.tz > now()
       and not exists (select 1 from public.ride_members m where m.ride_id = r.id and m.user_id <> p_user);
    get diagnostics n = row_count;
    update public.rides r set cancelled = true where r.leader = p_user and not r.cancelled and (r.jour + r.heure) at time zone r.tz > now();
    get diagnostics m = row_count;
    n := n + m;
    delete from public.ride_members m using public.rides r where r.id = m.ride_id and m.user_id = p_user and r.leader <> p_user
       and (r.jour + r.heure) at time zone r.tz > now();
  end if;
  return n;
end $$;
revoke all on function public.sg_admin_hold(uuid, boolean, text, boolean) from public, anon;
grant execute on function public.sg_admin_hold(uuid, boolean, text, boolean) to authenticated;

-- ---------- Équipe : supprimer un compte (20/12/2026) ----------
-- Pour une inscription restée sans suite (e-mail de confirmation jamais reçu : la personne peut ensuite se réinscrire
-- avec la même adresse), un faux compte, ou à la demande du membre (CGU art. 3 et 15.3). Même effet que « Supprimer
-- mon compte » : le compte et toutes ses données partent en cascade ; le journal de modération garde ses lignes sans
-- le lien vers lui (sg_log_frozen). Garde-fous : équipe avec le code 2FA, jamais son propre compte ni un autre membre
-- de l'équipe, et l'e-mail du compte retapé en entier (aucune suppression par erreur de ligne).
-- Renvoie le chemin de la photo, que le site efface ensuite du stockage (la politique « sg avatars supprimer »
-- l'autorise à l'équipe ; un oubli est rattrapé par sg_orphan_files).
create or replace function public.sg_admin_delete(p_user uuid, p_email text)
returns text language plpgsql security definer set search_path = public, auth as $$
declare v_mail text; v_photo text;
begin
  if auth.uid() is null or not public.is_admin() or not public.sg_aal_ok() then
    raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege';
  end if;
  if p_user is null or p_user = auth.uid() then raise exception 'Pas sur ton propre compte' using errcode = 'check_violation'; end if;
  if exists (select 1 from public.profiles where id = p_user and is_admin) then
    raise exception 'Compte de l''équipe : retirer d''abord le rôle admin' using errcode = 'check_violation';
  end if;
  select u.email::text into v_mail from auth.users u where u.id = p_user;
  if not found then raise exception 'Compte introuvable' using errcode = 'no_data_found'; end if;
  if v_mail is null or lower(trim(coalesce(p_email, ''))) <> lower(v_mail) then
    raise exception 'L''e-mail retapé ne correspond pas à ce compte' using errcode = 'check_violation';
  end if;
  select photo_path into v_photo from public.profiles where id = p_user;
  delete from auth.users where id = p_user;
  return v_photo;
end $$;
revoke all on function public.sg_admin_delete(uuid, text) from public, anon;
grant execute on function public.sg_admin_delete(uuid, text) to authenticated;

-- ---------- Regrouper sans chef de file et appel aux chefs de file volontaires (02/12/2026) ----------
-- Deux leviers pour équilibrer les groupes et les cyclos qui ont mis leurs dispos, ÉTEINTS par défaut :
-- l'équipe les allume dans l'espace Admin selon ce que montrent les chiffres (tableau des dispos).
--  * auto_groups : dans « Ma semaine », « Je roule avec eux » forme un groupe SANS chef de file (le site regroupe les dispos
--    compatibles, même jour, créneau, zone et allure). Tant que personne n'a pris le rôle, un membre peut cliquer
--    « Je veux être chef de file et proposer le parcours » (sg_take_lead). Sinon, comme un groupe dont le chef s'est retiré :
--    chacun dit « je maintiens », et à 2 ou plus la sortie a lieu.
--  * leader_calls : les membres qui ont déjà mené au moins min_led sortie(s) voient « N cyclos dispos sans groupe près
--    de chez toi, tu lances le groupe ? » quand il manque des groupes sur un créneau où ils sont eux-mêmes dispos.
--    « Ne plus me proposer » : réglage leadCall = false dans private_profiles.settings (retirable dans Mon profil).
-- Aucune nouvelle donnée personnelle : on réutilise les dispos, les listes d'évités et l'historique des sorties.
-- Seuils : min_riders (taille mini d'un groupe formé, jamais sous 3), ratio_call (dispos sans groupe ÷ groupes à partir
-- duquel on appelle les chefs de file), radius_km, pace_tol, min_led.
insert into public.app_settings (key, value) values ('matching',
  '{"auto_groups":false,"leader_calls":false,"min_riders":3,"ratio_call":4,"radius_km":30,"pace_tol":3,"min_led":1}'::jsonb)
on conflict (key) do nothing;
create or replace function public.sg_matching_on(p_field text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (value->>p_field)::boolean from public.app_settings where key = 'matching'), false) $$;

-- Groupe formé par le site, sans chef de file au départ (tenu par le serveur, jamais par le membre)
alter table public.rides add column if not exists open_start boolean not null default false;
create or replace function public.sg_protect_open_start() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('sg.sys', true), '') = '1' then return new; end if;
  if tg_op = 'INSERT' then new.open_start := false; new.orphan_since := null;
  else new.open_start := old.open_start; end if;
  return new;
end $$;
drop trigger if exists sg_protect_open_start on public.rides;
create trigger sg_protect_open_start before insert or update on public.rides
  for each row execute function public.sg_protect_open_start();

-- Distance en km entre deux points (formule de haversine, comme ailleurs dans ce fichier)
create or replace function public.sg_km(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns double precision language sql immutable as $$
  select 6371 * 2 * asin(sqrt(power(sin(radians(b_lat - a_lat) / 2), 2) + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2))) $$;

-- « Je roule avec eux » (Ma semaine, vélo) quand auto_groups est allumé.
-- Rejoint un groupe ouvert compatible ; sinon forme un groupe sans chef de file si au moins min_riders personnes
-- dispos et libres (dont soi, sans personne qu'on évite ou qui nous évite) ; sinon on attend.
-- Réponse : {status: 'off' | 'joined' | 'opened' | 'wait', ride}
create or replace function public.sg_form_open(p_sport text, p_jour date, p_slot smallint)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid(); d public.dispos; r_id uuid; n int;
  v_min int := greatest(public.sg_setting('matching', 'min_riders', 3)::int, 3);
  v_rad numeric := public.sg_setting('matching', 'radius_km', 30);
  v_tol numeric := public.sg_setting('matching', 'pace_tol', 3);
begin
  if me is null or not public.sg_aal_ok() then raise exception 'Connexion requise'; end if;
  if not public.sg_matching_on('auto_groups') or p_sport = 'padel' then return jsonb_build_object('status', 'off'); end if;
  if p_jour < public.sg_today() - 1 or p_jour > public.sg_today() + 15 then raise exception 'Date hors de la période autorisée' using errcode = 'check_violation'; end if;
  select * into d from public.dispos where user_id = me and sport = p_sport and jour = p_jour and slot = p_slot;
  if d.user_id is null or d.lat is null then raise exception 'Coche d''abord ce créneau dans Ma semaine' using errcode = 'check_violation'; end if;
  -- déjà dans un groupe ce jour-là
  select r.id into r_id from public.ride_members m join public.rides r on r.id = m.ride_id
   where m.user_id = me and r.sport = p_sport and r.jour = p_jour and not r.cancelled limit 1;
  if r_id is not null then return jsonb_build_object('status', 'joined', 'ride', r_id); end if;
  -- un groupe ouvert compatible (même créneau, zone, allure, pas complet, sans personne évitée)
  select r.id into r_id from public.rides r
   where r.sport = p_sport and r.jour = p_jour and not r.cancelled and r.vis = 0 and public.sg_slot_of(r.heure) = p_slot
     and (r.jour + r.heure) at time zone r.tz > now()
     and r.lat is not null and public.sg_km(d.lat, d.lng, r.lat, r.lng) <= v_rad
     and (d.allure is null or abs(r.allure - d.allure) <= v_tol)
     and (select count(*) from public.ride_members m where m.ride_id = r.id) < r.max
     and not exists (select 1 from public.ride_members m join public.lists l on l.kind = 'block'
                      and ((l.owner = m.user_id and l.target = me) or (l.owner = me and l.target = m.user_id)) where m.ride_id = r.id)
   order by r.open_start desc, public.sg_km(d.lat, d.lng, r.lat, r.lng) limit 1;
  if r_id is not null then
    insert into public.ride_members (ride_id, user_id) values (r_id, me) on conflict do nothing;
    return jsonb_build_object('status', 'joined', 'ride', r_id);
  end if;
  -- assez de monde dispo et libre pour former un groupe ?
  select count(*) + 1 into n from public.dispos x
   where x.sport = p_sport and x.jour = p_jour and x.slot = p_slot and x.user_id <> me and x.lat is not null
     and not public.sg_demo_hide(x.user_id)
     and not exists (select 1 from public.account_holds h where h.user_id = x.user_id)   -- comptes en pause (anti-robots) : jamais comptés
     and public.sg_km(d.lat, d.lng, x.lat, x.lng) <= v_rad
     and (d.allure is null or x.allure is null or abs(x.allure - d.allure) <= v_tol)
     and not exists (select 1 from public.lists l where l.kind = 'block'
                      and ((l.owner = x.user_id and l.target = me) or (l.owner = me and l.target = x.user_id)))
     and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                      where m.user_id = x.user_id and r.jour = p_jour and r.sport = p_sport and not r.cancelled);
  if n < v_min then return jsonb_build_object('status', 'wait'); end if;
  perform set_config('sg.sys', '1', true);
  insert into public.rides (sport, lieu, lat, lng, jour, heure, duree, allure, max, velo, nerv, slot, fav_first, orphan_since, open_start)
  values (p_sport, d.lieu, d.lat, d.lng, p_jour, (array['09:00','12:00','13:30','18:30']::time[])[p_slot + 1], 2.5,
          coalesce(d.allure, 25), least(greatest(8, n + 2), 20), 'route', 2, p_slot, false, now(), true)
  returning id into r_id;
  perform set_config('sg.sys', '', true);
  return jsonb_build_object('status', 'opened', 'ride', r_id);
end $$;
revoke all on function public.sg_form_open(text, date, smallint) from public, anon;
grant execute on function public.sg_form_open(text, date, smallint) to authenticated;

-- Appel aux chefs de file volontaires (leader_calls allumé) : créneaux de la semaine où je suis dispos et libre,
-- où au moins min_riders personnes (dont moi) sont dispos sans groupe et où il manque des groupes
-- (aucun groupe ouvert, ou dispos sans groupe ÷ groupes ouverts ≥ ratio_call). Seulement si j'ai déjà mené min_led sortie(s) et pas dit « Ne plus me proposer ».
-- Des nombres seulement, jamais de noms, jamais sous 3.
create or replace function public.sg_lead_calls(p_sport text)
returns table (jour date, slot smallint, n int, groupes int)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare
  me uuid := auth.uid();
  v_min int := greatest(public.sg_setting('matching', 'min_riders', 3)::int, 3);
  v_rad numeric := public.sg_setting('matching', 'radius_km', 30);
  v_tol numeric := public.sg_setting('matching', 'pace_tol', 3);
  v_ratio numeric := public.sg_setting('matching', 'ratio_call', 4);
  v_led int := greatest(public.sg_setting('matching', 'min_led', 1)::int, 1);
begin
  if me is null or not public.sg_aal_ok() or not public.sg_matching_on('leader_calls') then return; end if;
  if coalesce((select settings->>'leadCall' from public.private_profiles where id = me), 'true') = 'false' then return; end if;
  if (select count(*) from public.rides r where r.leader = me and not r.cancelled and r.orphan_since is null
        and public.sg_ride_end(r) < now()) < v_led then return; end if;
  return query
    with mine as (
      select d.* from public.dispos d
       where d.user_id = me and d.sport = p_sport and d.lat is not null
         and d.jour between public.sg_today() - 1 and public.sg_today() + 7
         and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                          where m.user_id = me and r.jour = d.jour and r.sport = p_sport and not r.cancelled)),
    c as (
      select d.jour, d.slot,
        (select count(*) from public.dispos x
          where x.sport = p_sport and x.jour = d.jour and x.slot = d.slot and x.lat is not null and not public.sg_demo_hide(x.user_id)
            and not exists (select 1 from public.account_holds h where h.user_id = x.user_id)
            and public.sg_km(d.lat, d.lng, x.lat, x.lng) <= v_rad
            and (d.allure is null or x.allure is null or abs(x.allure - d.allure) <= v_tol)
            and not exists (select 1 from public.lists l where l.kind = 'block'
                             and ((l.owner = x.user_id and l.target = me) or (l.owner = me and l.target = x.user_id)))
            and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                             where m.user_id = x.user_id and r.jour = d.jour and r.sport = p_sport and not r.cancelled))::int as n,
        (select count(*) from public.rides r
          where r.sport = p_sport and r.jour = d.jour and not r.cancelled and public.sg_slot_of(r.heure) = d.slot
            and r.lat is not null and public.sg_km(d.lat, d.lng, r.lat, r.lng) <= v_rad
            and (d.allure is null or abs(r.allure - d.allure) <= v_tol))::int as g
        from mine d)
    select c.jour, c.slot, c.n, c.g from c
     where c.n >= v_min and (c.g = 0 or c.n::numeric / c.g >= v_ratio)
     order by c.jour, c.slot;
end $$;
revoke all on function public.sg_lead_calls(text) from public, anon;
grant execute on function public.sg_lead_calls(text) to authenticated;
-- ---------- Fiche membre ouverte à tous les membres et recherche d'amis (08/12/2026) ----------
-- Fiche : on n'affiche plus de kilomètres ni d'heures estimés (vitesse théorique × durée prévue, trop approximatif).
-- Seulement trois nombres sûrs, comptés dans la base sur les sorties terminées (non annulées, avec au moins un autre membre) :
-- groupes rejoints (menés par quelqu'un d'autre), groupes créés (menés par la personne), partenaires différents.
-- Des totaux, jamais la liste des sorties ni des noms. Ils suivent la durée de conservation des sorties (sg_purge).
create or replace function public.sg_member_counts(p_id uuid)
returns table (joined int, led int, partners int)
language sql stable security definer set search_path = public as $$
  with mine as (
    select r.id, r.leader from public.rides r
      join public.ride_members m on m.ride_id = r.id and m.user_id = p_id
     where not r.cancelled and r.jour < public.sg_today()
       and exists (select 1 from public.ride_members o where o.ride_id = r.id and o.user_id <> p_id))
  select (select count(*) from mine where leader <> p_id)::int,
         (select count(*) from mine where leader = p_id)::int,
         (select count(distinct o.user_id) from public.ride_members o join mine on mine.id = o.ride_id where o.user_id <> p_id)::int
   where auth.uid() is not null and public.sg_aal_ok() and p_id is not null and not public.sg_demo_hide(p_id)
$$;
revoke all on function public.sg_member_counts(uuid) from public, anon;
grant execute on function public.sg_member_counts(uuid) to authenticated;

-- Recherche d'un membre par son prénom (pour l'ajouter en favori ★ ; deux favoris réciproques = amis).
-- Au moins 2 caractères, 20 résultats au plus, rien pour un visiteur. Jamais : soi-même, un compte en pause (faux profils),
-- un membre fictif (sauf admin), un membre qui t'évite (l'absence ne trahit rien : on peut aussi refuser d'apparaître),
-- ni un membre qui a choisi de ne pas apparaître dans la recherche (réglage « findable » dans private_profiles.settings).
-- Ne renvoie que des identifiants : le site relit ensuite le prénom, l'initiale, les sports et la région, déjà lisibles par les membres.
create or replace function public.sg_find_members(p_q text)
returns table (id uuid)
language sql stable security definer set search_path = public as $$
  select p.id from public.profiles p join public.private_profiles pp on pp.id = p.id
   where auth.uid() is not null and public.sg_aal_ok()
     and char_length(btrim(coalesce(p_q, ''))) between 2 and 40
     and position(lower(btrim(p_q)) in lower(p.prenom || ' ' || p.initiale)) > 0
     and p.id <> auth.uid()
     and coalesce(pp.settings->>'findable', 'true') <> 'false'
     and not public.sg_demo_hide(p.id)
     and not exists (select 1 from public.account_holds h where h.user_id = p.id)
     and not exists (select 1 from public.lists l where l.owner = p.id and l.target = auth.uid() and l.kind = 'block')
   order by p.prenom, p.initiale, p.created_at
   limit 20
$$;
revoke all on function public.sg_find_members(text) from public, anon;
grant execute on function public.sg_find_members(text) to authenticated;

-- ---------- Padel : créneaux de 1 h 30, clubs et amis déjà partants (idées de Piet, feu vert de Martin le 08/12/2026) ----------
-- 1. Une partie peut garder d'autres créneaux encore possibles (« rides.creneaux ») tant que le terrain n'est pas réservé ;
--    le chef de file fixe ensuite l'heure (sg_padel_fix_slot). Seulement des heures de début de créneau (09:00 … 21:00).
alter table public.rides add column if not exists creneaux time[];
alter table public.rides drop constraint if exists rides_creneaux_check;
-- 09/12/2026 (Martin) : le premier créneau est 09h00 – 10h30 (et non 08h30). Les créneaux encore possibles à 08h30 des
-- parties existantes deviennent 09h00 ; l'heure déjà fixée d'une partie (rides.heure) n'est jamais changée.
update public.rides set creneaux = (select array_agg(distinct x order by x) from unnest(array_replace(creneaux, '08:30'::time, '09:00'::time)) x)
 where creneaux is not null and '08:30'::time = any(creneaux);
update public.rides set creneaux = nullif(array_remove(creneaux, heure), '{}') where creneaux is not null and heure = any(creneaux);
alter table public.rides add constraint rides_creneaux_check check (creneaux is null or (sport = 'padel' and cardinality(creneaux) <= 9
  and creneaux <@ array['09:00','10:30','12:00','13:30','15:00','16:30','18:00','19:30','21:00']::time[]));
-- 2. Amis déjà partants : le chef de file d'une partie de padel ajoute des amis (favoris réciproques) qui lui ont dit oui.
--    « added_by » dit qui t'a ajouté ; il n'est posé que par sg_padel_add_friends (un membre ne peut pas l'inventer).
--    Même durée de conservation que l'inscription à la partie (effacée avec elle, sg_purge).
alter table public.ride_members add column if not exists added_by uuid references public.profiles on delete set null;
create or replace function public.sg_member_added_by() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('sg.add_friend', true), '') <> '1' then
    if tg_op = 'INSERT' then new.added_by := null; else new.added_by := old.added_by; end if;
  end if;
  return new;
end $$;
drop trigger if exists sg_member_added_by on public.ride_members;
create trigger sg_member_added_by before insert or update on public.ride_members
  for each row execute function public.sg_member_added_by();

create or replace function public.sg_padel_add_friends(p_ride uuid, p_ids uuid[])
returns int language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.rides; n int; f uuid; added int := 0;
begin
  if me is null or not public.sg_aal_ok() then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  select * into r from public.rides where id = p_ride for update;
  if r.id is null or r.leader <> me or r.sport <> 'padel' or r.cancelled then
    raise exception 'Réservé au chef de file de la partie' using errcode = 'insufficient_privilege'; end if;
  if (r.jour + r.heure) at time zone r.tz < now() then raise exception 'Partie déjà commencée' using errcode = 'check_violation'; end if;
  if p_ids is null or cardinality(p_ids) = 0 then return 0; end if;
  select count(*) into n from public.ride_members where ride_id = p_ride;
  -- au moins une place doit rester à trouver (sinon il n'y a rien à chercher sur le site)
  if n + cardinality(p_ids) > r.max - 1 then raise exception 'Laisse au moins une place à trouver' using errcode = 'check_violation'; end if;
  perform set_config('sg.add_friend', '1', true);
  foreach f in array p_ids loop
    if f = me then continue; end if;
    -- ami = favori réciproque ; jamais quelqu'un qui évite le chef de file (ou que le chef de file évite), ni un compte en pause
    if not exists (select 1 from public.lists a join public.lists b on b.owner = a.target and b.target = a.owner and b.kind = 'fav'
                    where a.owner = me and a.target = f and a.kind = 'fav') then
      raise exception 'Seulement des amis (favoris réciproques)' using errcode = 'insufficient_privilege'; end if;
    if exists (select 1 from public.lists l where l.kind = 'block' and ((l.owner = f and l.target = me) or (l.owner = me and l.target = f)))
       or exists (select 1 from public.account_holds h where h.user_id = f) then
      raise exception 'Ce membre ne peut pas être ajouté' using errcode = 'check_violation'; end if;
    insert into public.ride_members (ride_id, user_id, added_by) values (p_ride, f, me) on conflict do nothing;
    if found then added := added + 1; end if;
  end loop;
  perform set_config('sg.add_friend', '', true);
  return added;
end $$;
revoke all on function public.sg_padel_add_friends(uuid, uuid[]) from public, anon;
grant execute on function public.sg_padel_add_friends(uuid, uuid[]) to authenticated;

-- 3. Fixer le créneau : le chef de file choisit une des heures encore possibles ; les membres voient « modifié : heure ».
--    Permis jusqu'au début du créneau choisi, même dans les dernières 24 h : l'heure faisait partie de l'annonce.
create or replace function public.sg_padel_fix_slot(p_ride uuid, p_heure time)
returns boolean language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); r public.rides;
begin
  if me is null or not public.sg_aal_ok() then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  select * into r from public.rides where id = p_ride for update;
  if r.id is null or r.leader <> me or r.sport <> 'padel' or r.cancelled or r.orphan_since is not null then
    raise exception 'Réservé au chef de file de la partie' using errcode = 'insufficient_privilege'; end if;
  if p_heure is distinct from r.heure and not (p_heure = any(coalesce(r.creneaux, '{}'))) then
    raise exception 'Ce créneau ne faisait pas partie de la partie' using errcode = 'check_violation'; end if;
  if (r.jour + least(r.heure, p_heure)) at time zone r.tz < now() then raise exception 'Partie déjà commencée' using errcode = 'check_violation'; end if;
  perform set_config('sg.sys', '1', true);
  update public.rides set heure = p_heure, creneaux = null,
         edited_at = case when p_heure is distinct from r.heure and exists (select 1 from public.ride_members m where m.ride_id = r.id and m.user_id <> r.leader) then now() else edited_at end,
         edit_fields = case when p_heure is distinct from r.heure and exists (select 1 from public.ride_members m where m.ride_id = r.id and m.user_id <> r.leader) then array['heure'] else edit_fields end
   where id = p_ride;
  perform set_config('sg.sys', '', true);
  return true;
end $$;
revoke all on function public.sg_padel_fix_slot(uuid, time) from public, anon;
grant execute on function public.sg_padel_fix_slot(uuid, time) to authenticated;

-- ---------- Modération : signalements précis, fiche de modération, décisions motivées, recours (08/12/2026) ----------
-- Règles (CGU art. 7 et 11, DSA art. 16, 17, 20 et 23) :
--  * un signalement dit quel élément pose problème (photo, prénom, « Comment me reconnaître », message, groupe…) et pourquoi ;
--  * seule une personne de l'équipe décide : effacer un contenu, avertir, verrouiller un champ, suspendre, lever ;
--  * chaque décision est motivée et montrée au membre (moderation_decisions), qui peut la contester une fois ;
--  * le membre qui a signalé apprend que son signalement a été examiné (sans le détail) ;
--  * chaque geste est inscrit au journal (moderation_log, ajout seulement), avec une copie du texte retiré, effacés après 12 mois.
-- Tout passe par les fonctions ci-dessous : aucune de ces tables n'est lisible ni modifiable directement depuis le site.
alter table public.reports add column if not exists item text not null default 'profil';
alter table public.reports add column if not exists motif text not null default 'autre';
alter table public.reports add column if not exists ref text not null default '';
alter table public.reports add column if not exists decided_at timestamptz;
alter table public.reports add column if not exists reporter_seen boolean not null default false;
alter table public.reports drop constraint if exists reports_item_check;
alter table public.reports add constraint reports_item_check check (item in ('profil','photo','prenom','look','message','groupe','autre'));
alter table public.reports drop constraint if exists reports_motif_check;
alter table public.reports add constraint reports_motif_check check (motif in ('obscene','haine','harcelement','image','faux','pub','danger','autre'));
alter table public.reports drop constraint if exists reports_ref_check;
alter table public.reports add constraint reports_ref_check check (char_length(ref) <= 60);
-- Le membre qui signale ne choisit ni le statut, ni la date de décision, ni l'accusé de lecture
revoke update on public.reports from authenticated;
grant update (status) on public.reports to authenticated;   -- l'équipe seulement (règle « signalements : traiter »)

create or replace function public.sg_check_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.reporter := auth.uid(); new.status := 'open'; new.created_at := now(); new.decided_at := null; new.reporter_seen := false;
  new.ref := left(coalesce(new.ref, ''), 60);
  if new.reporter = new.target then raise exception 'Signalement impossible' using errcode = 'check_violation'; end if;
  if (select count(*) from public.reports where reporter = new.reporter and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Trop de signalements aujourd''hui' using errcode = 'check_violation'; end if;
  return new;
end $$;

alter table public.account_holds add column if not exists until timestamptz;   -- fin d'une suspension décidée par l'équipe (vide = sans date)

create table if not exists public.field_locks (
  user_id    uuid not null references public.profiles on delete cascade,
  field      text not null check (field in ('look','prenom','photo','messages','publier')),
  until      timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (user_id, field)
);
create table if not exists public.moderation_decisions (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.profiles on delete cascade,
  action        text not null check (action in ('erase','lock','warn','suspend','lift')),
  item          text not null check (item in ('look','prenom','nom','photo','message','groupe','rdv','legende','messages','publier','compte')),
  motif         text not null check (motif in ('obscene','haine','harcelement','image','faux','pub','danger','autre')),
  note          text not null default '' check (char_length(note) <= 500),          -- mot de l'équipe, montré au membre
  until         timestamptz,
  removed       jsonb check (removed is null or pg_column_size(removed) < 4000),   -- copie du texte retiré : équipe seulement (preuve, annulation)
  seen_at       timestamptz,
  appeal        text not null default '' check (char_length(appeal) <= 500),
  appeal_at     timestamptz,
  appeal_status text not null default 'none' check (appeal_status in ('none','pending','upheld','reverted')),
  appeal_reply  text not null default '' check (char_length(appeal_reply) <= 500),
  created_at    timestamptz not null default now()
);
create index if not exists moderation_decisions_user on public.moderation_decisions (user_id, created_at desc);
create table if not exists public.moderation_log (
  id          bigint generated always as identity primary key,
  admin_id    uuid references public.profiles on delete set null,     -- vide : geste du membre (contestation)
  target      uuid references public.profiles on delete set null,
  action      text not null check (action in ('erase','lock','warn','suspend','lift','dismiss','contest','uphold','revert')),
  item        text not null default 'compte',
  motif       text not null default 'autre',
  note        text not null default '' check (char_length(note) <= 500),
  removed     jsonb check (removed is null or pg_column_size(removed) < 4000),
  until       timestamptz,
  decision_id bigint,
  reports     int not null default 0,
  created_at  timestamptz not null default now()
);
alter table public.field_locks enable row level security;
alter table public.moderation_decisions enable row level security;
alter table public.moderation_log enable row level security;
revoke all on public.field_locks, public.moderation_decisions, public.moderation_log from anon, authenticated;
-- Le journal ne se corrige pas : même l'éditeur SQL doit passer par la purge des 12 mois pour l'effacer
create or replace function public.sg_log_frozen() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'UPDATE' then
    -- seule exception : un compte supprimé (le membre ou l'admin) laisse la ligne, sans le lien vers lui
    if (new.target is null or new.target = old.target) and (new.admin_id is null or new.admin_id = old.admin_id)
       and (new.id, new.action, new.item, new.motif, new.note, new.removed, new.until, new.decision_id, new.reports, new.created_at)
           is not distinct from (old.id, old.action, old.item, old.motif, old.note, old.removed, old.until, old.decision_id, old.reports, old.created_at) then
      return new; end if;
    raise exception 'Journal de modération : aucune modification' using errcode = 'insufficient_privilege'; end if;
  if old.created_at > now() - interval '12 months' then
    raise exception 'Journal de modération : effacé seulement après 12 mois' using errcode = 'insufficient_privilege'; end if;
  return old;
end $$;
drop trigger if exists sg_log_frozen on public.moderation_log;
create trigger sg_log_frozen before update or delete on public.moderation_log for each row execute function public.sg_log_frozen();

-- Champ verrouillé par l'équipe pour le membre connecté ? (date de fin, ou vide)
create or replace function public.sg_locked(p_field text) returns timestamptz
language sql stable security definer set search_path = public as $$
  select max(until) from public.field_locks where user_id = auth.uid() and field = p_field and until > now()
$$;
revoke all on function public.sg_locked(text) from public, anon, authenticated;
create or replace function public.sg_lock_raise(p_field text) returns void
language plpgsql stable security definer set search_path = public as $$
declare u timestamptz;
begin
  if auth.uid() is null or public.is_admin() then return; end if;
  u := public.sg_locked(p_field);
  if u is not null then
    raise exception 'SG_LOCK_% : verrouillé par l''équipe jusqu''au %', upper(p_field), to_char(u at time zone 'Europe/Brussels', 'YYYY-MM-DD') using errcode = 'check_violation'; end if;
end $$;
revoke all on function public.sg_lock_raise(text) from public, anon, authenticated;

-- Verrous appliqués par la base : « Comment me reconnaître » et nom, prénom, photo, messages, publier (groupes et RDV habituels)
create or replace function public.sg_lock_private() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(new.settings->>'look', '') <> '' and coalesce(new.settings->>'look', '') is distinct from coalesce(old.settings->>'look', '') then perform public.sg_lock_raise('look'); end if;
  if new.nom is distinct from old.nom and new.nom <> '' then perform public.sg_lock_raise('prenom'); end if;
  return new;
end $$;
drop trigger if exists sg_lock_private on public.private_profiles;
create trigger sg_lock_private before update on public.private_profiles for each row execute function public.sg_lock_private();
create or replace function public.sg_lock_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.prenom is distinct from old.prenom then perform public.sg_lock_raise('prenom'); end if;
  if new.photo_path is not null and new.photo_path is distinct from old.photo_path then perform public.sg_lock_raise('photo'); end if;
  return new;
end $$;
drop trigger if exists sg_lock_profile on public.profiles;
create trigger sg_lock_profile before update on public.profiles for each row execute function public.sg_lock_profile();
create or replace function public.sg_lock_write() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'messages' then perform public.sg_lock_raise('messages');
  elsif tg_op = 'INSERT' then perform public.sg_lock_raise('publier');
  elsif tg_table_name = 'rides' then
    if (new.nom, new.rdv, new.adr) is distinct from (old.nom, old.rdv, old.adr) then perform public.sg_lock_raise('publier'); end if;
  end if;
  return new;
end $$;
drop trigger if exists sg_lock_write on public.messages;
create trigger sg_lock_write before insert on public.messages for each row execute function public.sg_lock_write();
drop trigger if exists sg_lock_write on public.rides;
create trigger sg_lock_write before insert or update on public.rides for each row execute function public.sg_lock_write();
drop trigger if exists sg_lock_write on public.rdv_spots;
create trigger sg_lock_write before insert on public.rdv_spots for each row execute function public.sg_lock_write();

-- Équipe : file « À modérer » (signalements ouverts regroupés par membre, contestations en attente)
create or replace function public.sg_mod_queue() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return jsonb_build_object(
    'reports', coalesce((select jsonb_agg(x order by x.first) from (
        select r.target as id, p.prenom || ' ' || p.initiale as who, count(distinct r.reporter) as n, min(r.created_at) as first,
               array_agg(distinct r.item) as items, array_agg(distinct r.motif) as motifs
          from public.reports r join public.profiles p on p.id = r.target
         where r.status = 'open' group by r.target, p.prenom, p.initiale) x), '[]'::jsonb),
    'appeals', coalesce((select jsonb_agg(x order by x.appeal_at) from (
        select d.id, d.user_id, p.prenom || ' ' || p.initiale as who, d.action, d.item, d.motif, d.note, d.until, d.created_at, d.appeal, d.appeal_at
          from public.moderation_decisions d join public.profiles p on p.id = d.user_id
         where d.appeal_status = 'pending') x), '[]'::jsonb));
end $$;
revoke all on function public.sg_mod_queue() from public, anon;
grant execute on function public.sg_mod_queue() to authenticated;

-- Équipe : fiche de modération d'un membre. Tout ce qu'il a publié, y compris ce que seuls ses partenaires voient ;
-- des messages, seulement ceux des groupes cités dans un signalement (pas de lecture systématique des conversations).
create or replace function public.sg_mod_member(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = public, auth as $$
declare v jsonb; v_rides uuid[];
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  select coalesce(array_agg(distinct r.ref::uuid), '{}') into v_rides from public.reports r
   where r.target = p_user and r.item in ('message','groupe') and r.ref ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  -- discussion reprise d'une sortie à l'autre (20/12/2026) : les messages des sorties précédentes de ces groupes aussi
  v_rides := v_rides || coalesce((select array_agg(x) from unnest(v_rides) u(id), lateral public.sg_chain_up(u.id) x), '{}');
  select jsonb_build_object(
    'id', p.id, 'prenom', p.prenom, 'initiale', p.initiale, 'nom', f.nom, 'look', coalesce(f.settings->>'look', ''),
    'photo_path', p.photo_path, 'sports', p.sports, 'created_at', p.created_at, 'is_admin', p.is_admin, 'self', p.id = auth.uid(),
    'email', (select u.email from auth.users u where u.id = p.id),
    'hold', (select jsonb_build_object('reason', h.reason, 'note', h.note, 'until', h.until, 'at', h.created_at) from public.account_holds h where h.user_id = p.id),
    'locks', coalesce((select jsonb_agg(jsonb_build_object('field', l.field, 'until', l.until)) from public.field_locks l where l.user_id = p.id and l.until > now()), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select r.id, r.item, r.motif, r.reason, r.ref, r.status, r.outcome, r.created_at, case when r.reporter = r.target then 'automatique' else q.prenom || ' ' || q.initiale end as by,
               (select coalesce(nullif(g.nom, ''), public.sg_place_name(g.lieu)) || ' · ' || to_char(g.jour, 'DD/MM') from public.rides g where g.id::text = r.ref) as ride
          from public.reports r left join public.profiles q on q.id = r.reporter
         where r.target = p.id and r.created_at > now() - interval '12 months') x), '[]'::jsonb),
    'messages', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select m.id, m.ride_id, m.body, m.created_at from public.messages m
         where m.user_id = p.id and m.ride_id = any(v_rides) order by m.created_at desc limit 50) x), '[]'::jsonb),
    'rides', coalesce((select jsonb_agg(x order by x.jour desc) from (
        select g.id, g.nom, g.lieu, g.rdv, g.adr, g.jour, g.sport, g.tag_path from public.rides g
         where g.leader = p.id and g.jour >= public.sg_today() - 30 and (g.nom <> '' or g.rdv <> '' or g.adr <> '' or g.tag_path is not null) order by g.jour desc limit 30) x), '[]'::jsonb),
    'rdv', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'ville', s.ville, 'spot', s.spot, 'approved', s.approved)) from public.rdv_spots s where s.author = p.id), '[]'::jsonb),
    'captions', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'caption', c.caption, 'month', c.month)) from public.photo_contest c where c.user_id = p.id and c.caption <> ''), '[]'::jsonb),
    'decisions', coalesce((select jsonb_agg(x order by x.created_at desc) from (
        select d.id, d.action, d.item, d.motif, d.note, d.until, d.removed, d.seen_at, d.appeal, d.appeal_status, d.appeal_reply, d.created_at
          from public.moderation_decisions d where d.user_id = p.id) x), '[]'::jsonb),
    'warns', (select count(*) from public.moderation_decisions d where d.user_id = p.id and d.action = 'warn' and d.created_at > now() - interval '12 months'))
  into v
  from public.profiles p join public.private_profiles f on f.id = p.id where p.id = p_user;
  return v;
end $$;
revoke all on function public.sg_mod_member(uuid) from public, anon;
grant execute on function public.sg_mod_member(uuid) to authenticated;

-- Équipe : une décision (une seule fonction, un seul chemin, un seul journal)
--  erase   : p_item = look | prenom | nom | photo | message (p_ref = id) | groupe (p_ref = id : titre, point et adresse du RDV) | rdv (p_ref) | legende (p_ref)
--  lock    : p_item = look | prenom | photo | messages | publier, p_days = 7, 30 ou 90
--  warn    : avertissement motivé, sans autre effet
--  suspend : pause du compte (p_days = 7 ou 30, 0 = sans date), p_cancel = annuler aussi ses groupes à venir
--  lift    : lève la suspension et les verrous
--  dismiss : classe les signalements ouverts sans suite (rien n'est montré au membre signalé)
create or replace function public.sg_mod_act(p_user uuid, p_action text, p_item text default 'compte', p_motif text default 'autre',
  p_note text default '', p_ref text default '', p_days int default 0, p_cancel boolean default false)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_removed jsonb; v_until timestamptz; v_path text; v_dec bigint; v_n int := 0; v_rows int := 0; v_note text := left(btrim(coalesce(p_note, '')), 500); v_item text := coalesce(p_item, 'compte');
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  if p_user = auth.uid() then raise exception 'Pas sur ton propre compte' using errcode = 'check_violation'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'Membre introuvable' using errcode = 'check_violation'; end if;
  if p_action not in ('erase','lock','warn','suspend','lift','dismiss') then raise exception 'Action inconnue' using errcode = 'check_violation'; end if;
  if p_motif not in ('obscene','haine','harcelement','image','faux','pub','danger','autre') then raise exception 'Motif inconnu' using errcode = 'check_violation'; end if;
  if p_action in ('warn','suspend') and char_length(v_note) < 5 then raise exception 'Écris la raison montrée au membre' using errcode = 'check_violation'; end if;
  if p_action = 'erase' then
    if v_item = 'look' then
      select jsonb_build_object('look', settings->>'look') into v_removed from public.private_profiles where id = p_user and coalesce(settings->>'look', '') <> '';
      update public.private_profiles set settings = settings - 'look' where id = p_user and coalesce(settings->>'look', '') <> '';
    elsif v_item = 'prenom' then
      select jsonb_build_object('prenom', prenom) into v_removed from public.profiles where id = p_user and prenom <> 'Membre';
      update public.profiles set prenom = 'Membre' where id = p_user and prenom <> 'Membre';
    elsif v_item = 'nom' then
      select jsonb_build_object('nom', nom) into v_removed from public.private_profiles where id = p_user and nom <> '';
      update public.private_profiles set nom = '' where id = p_user and nom <> '';
    elsif v_item = 'photo' then
      select photo_path into v_path from public.profiles where id = p_user and photo_path is not null;
      update public.profiles set photo_path = null where id = p_user and photo_path is not null;
      v_removed := jsonb_build_object('photo', true);   -- l'image elle-même n'est pas copiée : seul l'effacement est noté
    elsif v_item = 'message' then
      delete from public.messages where id::text = p_ref and user_id = p_user returning jsonb_build_object('message', body, 'ride', ride_id) into v_removed;
    elsif v_item = 'groupe' then
      select jsonb_build_object('ride', id, 'nom', nom, 'rdv', rdv, 'adr', adr) into v_removed from public.rides where id::text = p_ref and leader = p_user;
      update public.rides set nom = '', rdv = '', adr = '' where id::text = p_ref and leader = p_user;
    elsif v_item = 'rdv' then
      delete from public.rdv_spots where id::text = p_ref and author = p_user returning jsonb_build_object('rdv', ville || ' · ' || spot) into v_removed;
    elsif v_item = 'legende' then
      select jsonb_build_object('legende', caption, 'id', id) into v_removed from public.photo_contest where id::text = p_ref and user_id = p_user and caption <> '';
      update public.photo_contest set caption = '' where id::text = p_ref and user_id = p_user;
    else raise exception 'Élément inconnu' using errcode = 'check_violation';
    end if;
    get diagnostics v_rows = row_count;
    if v_rows = 0 or v_removed is null then raise exception 'Rien à effacer (déjà retiré ?)' using errcode = 'check_violation'; end if;
  elsif p_action = 'lock' then
    if v_item not in ('look','prenom','photo','messages','publier') then raise exception 'Champ inconnu' using errcode = 'check_violation'; end if;
    v_until := now() + make_interval(days => case when p_days in (7, 30, 90) then p_days else 30 end);
    insert into public.field_locks (user_id, field, until) values (p_user, v_item, v_until)
    on conflict (user_id, field) do update set until = excluded.until, created_at = now();
  elsif p_action = 'suspend' then
    v_item := 'compte';
    v_n := public.sg_admin_hold(p_user, true, left(v_note, 300), coalesce(p_cancel, false));
    v_until := case when p_days in (7, 30, 90) then now() + make_interval(days => p_days) end;
    update public.account_holds set until = v_until where user_id = p_user;
  elsif p_action = 'lift' then
    v_item := 'compte';
    delete from public.account_holds where user_id = p_user;
    delete from public.field_locks where user_id = p_user;
  else
    v_item := 'compte';
  end if;
  -- Signalements ouverts sur ce membre : examinés (le membre qui a signalé en est informé, sans le détail)
  update public.reports set status = case when p_action = 'dismiss' then 'dismissed' else 'done' end, decided_at = now()
   where target = p_user and status = 'open';
  get diagnostics v_rows = row_count;
  if p_action <> 'dismiss' then
    insert into public.moderation_decisions (user_id, action, item, motif, note, until, removed)
    values (p_user, p_action, v_item, p_motif, v_note, v_until, v_removed) returning id into v_dec;
  end if;
  insert into public.moderation_log (admin_id, target, action, item, motif, note, removed, until, decision_id, reports)
  values (auth.uid(), p_user, p_action, v_item, p_motif, v_note, v_removed, v_until, v_dec, v_rows);
  return jsonb_build_object('decision', v_dec, 'path', v_path, 'reports', v_rows, 'cancelled', v_n);
end $$;
revoke all on function public.sg_mod_act(uuid, text, text, text, text, text, int, boolean) from public, anon;
grant execute on function public.sg_mod_act(uuid, text, text, text, text, text, int, boolean) to authenticated;

-- Équipe : réponse à une contestation. Maintenir, ou annuler la décision (le texte retiré revient quand c'est possible ;
-- un message, un RDV habituel ou une photo effacés ne reviennent pas : le membre peut les republier).
create or replace function public.sg_mod_appeal(p_decision bigint, p_revert boolean, p_reply text default '')
returns void language plpgsql security definer set search_path = public as $$
declare d public.moderation_decisions; r jsonb;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  select * into d from public.moderation_decisions where id = p_decision and appeal_status = 'pending' for update;
  if d.id is null then raise exception 'Pas de contestation en attente' using errcode = 'check_violation'; end if;
  if d.user_id = auth.uid() then raise exception 'Pas sur ton propre compte' using errcode = 'check_violation'; end if;
  if char_length(btrim(coalesce(p_reply, ''))) < 5 then raise exception 'Écris la réponse montrée au membre' using errcode = 'check_violation'; end if;
  if p_revert then
    r := coalesce(d.removed, '{}'::jsonb);
    if d.action = 'erase' then
      if d.item = 'look' and r ? 'look' then update public.private_profiles set settings = jsonb_set(settings, '{look}', r->'look') where id = d.user_id; end if;
      if d.item = 'prenom' and r ? 'prenom' then update public.profiles set prenom = r->>'prenom' where id = d.user_id and prenom = 'Membre'; end if;
      if d.item = 'nom' and r ? 'nom' then update public.private_profiles set nom = r->>'nom' where id = d.user_id and nom = ''; end if;
      if d.item = 'groupe' and r ? 'ride' then update public.rides set nom = coalesce(r->>'nom', ''), rdv = coalesce(r->>'rdv', ''), adr = coalesce(r->>'adr', '') where id::text = r->>'ride'; end if;
      if d.item = 'legende' and r ? 'id' then update public.photo_contest set caption = coalesce(r->>'legende', '') where id::text = r->>'id'; end if;
    elsif d.action = 'lock' then delete from public.field_locks where user_id = d.user_id and field = d.item;
    elsif d.action = 'suspend' then delete from public.account_holds where user_id = d.user_id and reason = 'admin';
    end if;
  end if;
  update public.moderation_decisions set appeal_status = case when p_revert then 'reverted' else 'upheld' end,
         appeal_reply = left(btrim(p_reply), 500), seen_at = null where id = d.id;
  insert into public.moderation_log (admin_id, target, action, item, motif, note, decision_id)
  values (auth.uid(), d.user_id, case when p_revert then 'revert' else 'uphold' end, d.item, d.motif, left(btrim(p_reply), 500), d.id);
end $$;
revoke all on function public.sg_mod_appeal(bigint, boolean, text) from public, anon;
grant execute on function public.sg_mod_appeal(bigint, boolean, text) to authenticated;

-- Membre : mes décisions de l'équipe (non lues, ou contestation en cours) et la suite de mes signalements.
-- Jamais la copie du texte retiré ni le nom de qui a signalé.
create or replace function public.sg_mod_inbox() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or not public.sg_aal_ok() then null else jsonb_build_object(
    'decisions', coalesce((select jsonb_agg(x order by x.created_at) from (
        select d.id, d.action, d.item, d.motif, d.note, d.until, d.created_at, d.appeal_status, d.appeal_at, d.appeal_reply,
               d.appeal_status = 'none' and d.action <> 'lift' and d.created_at > now() - interval '6 months' as can_appeal
          from public.moderation_decisions d
         where d.user_id = auth.uid() and (d.seen_at is null or d.appeal_status = 'pending')) x), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'status', r.status, 'created_at', r.created_at) order by r.created_at)
          from public.reports r where r.reporter = auth.uid() and r.status <> 'open' and not r.reporter_seen), '[]'::jsonb)) end
$$;
revoke all on function public.sg_mod_inbox() from public, anon;
grant execute on function public.sg_mod_inbox() to authenticated;

create or replace function public.sg_mod_seen(p_kind text, p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.sg_aal_ok() then raise exception 'Non connecté' using errcode = 'insufficient_privilege'; end if;
  if p_kind = 'decision' then update public.moderation_decisions set seen_at = now() where id = p_id and user_id = auth.uid();
  elsif p_kind = 'report' then update public.reports set reporter_seen = true where id = p_id and reporter = auth.uid();
  end if;
end $$;
revoke all on function public.sg_mod_seen(text, bigint) from public, anon;
grant execute on function public.sg_mod_seen(text, bigint) to authenticated;

-- Membre : contester une décision (une fois, dans les 6 mois, 5 à 500 caractères). Une personne de l'équipe répond.
create or replace function public.sg_mod_contest(p_decision bigint, p_text text) returns void
language plpgsql security definer set search_path = public as $$
declare d public.moderation_decisions; t text := left(btrim(coalesce(p_text, '')), 500);
begin
  if auth.uid() is null or not public.sg_aal_ok() then raise exception 'Non connecté' using errcode = 'insufficient_privilege'; end if;
  if char_length(t) < 5 then raise exception 'SG_APPEAL_SHORT : explique en quelques mots' using errcode = 'check_violation'; end if;
  select * into d from public.moderation_decisions where id = p_decision and user_id = auth.uid() for update;
  if d.id is null or d.appeal_status <> 'none' or d.action = 'lift' or d.created_at < now() - interval '6 months' then
    raise exception 'SG_APPEAL_DONE : cette décision ne peut plus être contestée' using errcode = 'check_violation'; end if;
  update public.moderation_decisions set appeal = t, appeal_at = now(), appeal_status = 'pending', seen_at = now() where id = d.id;
  insert into public.moderation_log (admin_id, target, action, item, motif, note, decision_id) values (null, auth.uid(), 'contest', d.item, d.motif, t, d.id);
end $$;
revoke all on function public.sg_mod_contest(bigint, text) from public, anon;
grant execute on function public.sg_mod_contest(bigint, text) to authenticated;

-- ---------- Liste noire de mots (09/12/2026) ----------
-- L'équipe tient la liste dans l'Espace admin (lisible d'elle seule). La base vérifie chaque texte écrit par un membre :
-- prénom, nom, « Comment me reconnaître », titre, point et adresse de RDV d'un groupe, messages, RDV habituels, légendes.
--  * « bloquer » : l'enregistrement est refusé (le mot n'est jamais cité au membre, pour ne pas apprendre à contourner) ;
--  * « surveiller » : le texte est accepté et un signalement automatique arrive dans la file « À modérer ».
-- Aucune sanction automatique : une personne de l'équipe décide toujours (fiche de modération).
-- Avant comparaison : minuscules, sans accents, chiffres et symboles ramenés aux lettres (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s),
-- lettres répétées réduites (« ziiizi » → « zizi »), lettres isolées recollées (« z.i.z.i » → « zizi »). Mots entiers seulement
-- (« con » ne bloque pas « contre »), sauf les termes marqués « aussi dans un mot ». Le reste (périphrases) relève des signalements.
-- La liste de départ n'est pas dans ce dépôt public : l'équipe la colle dans l'Espace admin (« Importer »).
create table if not exists public.banned_words (
  id         bigint generated always as identity primary key,
  term       text not null check (char_length(term) between 2 and 60),
  norm       text not null unique,
  level      text not null default 'block' check (level in ('block','watch')),
  inside     boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.banned_words enable row level security;
revoke all on public.banned_words from anon, authenticated;

alter table public.moderation_log drop constraint if exists moderation_log_action_check;
alter table public.moderation_log add constraint moderation_log_action_check
  check (action in ('erase','lock','warn','suspend','lift','dismiss','gone','reopen','contest','uphold','revert','words'));  -- liste complète : la base réelle a déjà des lignes « gone » et « reopen » (24, plus bas)

create or replace function public.sg_norm(p text) returns text
language sql immutable set search_path = public as $$
  select ' ' || btrim(regexp_replace(regexp_replace(regexp_replace(
           translate(translate(lower(coalesce(p, '')),
             'àáâãäåāăąçćčďèéêëēėęěìíîïīįłñńňòóôõöøōőœùúûüūůűÿýžźżšśşßæ',
             'aaaaaaaaacccdeeeeeeeeiiiiiilnnnooooooooouuuuuuuyyzzzssssa'),
             '0134578@$€!|', 'oieastbaseii'),
           '[^a-z]+', ' ', 'g'), '([a-z])\1+', '\1', 'g'), ' +', ' ', 'g')) || ' '
$$;
-- Même texte, lettres isolées recollées : « z i z i » → « zizi »
create or replace function public.sg_norm_join(p text) returns text
language sql immutable set search_path = public as $$
  select regexp_replace(public.sg_norm(p), '(?<= [a-z]) (?=[a-z] )', '', 'g')
$$;

-- Premier mot de la liste trouvé dans un texte (« bloquer » avant « surveiller »)
create or replace function public.sg_word_hit(p text, out level text, out term text)
language sql stable security definer set search_path = public as $$
  with t as (select public.sg_norm(p) a, public.sg_norm_join(p) c)
  select w.level, w.term from public.banned_words w, t
   where coalesce(btrim(p), '') <> ''
     and (position(w.norm in t.a) > 0 or position(w.norm in t.c) > 0
          or (w.inside and position(replace(btrim(w.norm), ' ', '') in replace(t.a, ' ', '')) > 0))
   order by (w.level = 'block') desc, w.id limit 1
$$;
revoke all on function public.sg_word_hit(text) from public, anon, authenticated;
revoke all on function public.sg_norm(text), public.sg_norm_join(text) from public, anon;

-- Signalement automatique (mot à surveiller) : visible de l'équipe seule, jamais du membre lui-même
create or replace function public.sg_word_flag(p_user uuid, p_item text, p_ref text, p_term text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_user is null or exists (select 1 from public.reports where reporter = p_user and target = p_user and status = 'open' and item = p_item and ref = coalesce(p_ref, '')) then return; end if;
  perform set_config('sg.auto_report', '1', true);
  insert into public.reports (reporter, target, item, motif, reason, ref)
  values (p_user, p_user, p_item, 'obscene', left('Automatique : mot à surveiller « ' || p_term || ' »', 500), coalesce(p_ref, ''));
  perform set_config('sg.auto_report', '', true);
end $$;
revoke all on function public.sg_word_flag(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.sg_check_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(current_setting('sg.auto_report', true), '') = '1' then   -- signalement automatique de la liste noire (sg_word_flag)
    new.status := 'open'; new.created_at := now(); new.decided_at := null; new.reporter_seen := true; return new; end if;
  new.reporter := auth.uid(); new.status := 'open'; new.created_at := now(); new.decided_at := null; new.reporter_seen := false;
  new.ref := left(coalesce(new.ref, ''), 60);
  if new.reporter = new.target then raise exception 'Signalement impossible' using errcode = 'check_violation'; end if;
  if (select count(*) from public.reports where reporter = new.reporter and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Trop de signalements aujourd''hui' using errcode = 'check_violation'; end if;
  return new;
end $$;
drop policy if exists "signalements : équipe" on public.reports;
create policy "signalements : équipe" on public.reports for select to authenticated using (public.is_admin() or (reporter = auth.uid() and reporter <> target));

-- Contrôle des textes : avant l'écriture (bloquer), après l'écriture (surveiller → signalement automatique)
create or replace function public.sg_words_guard() returns trigger
language plpgsql security definer set search_path = public as $$
declare f text[] := '{}'; it text[] := '{}'; v_user uuid; v_ref text := ''; h record; i int;
begin
  if coalesce(current_setting('sg.sys', true), '') = '1' or public.is_admin() then return new; end if;
  if not exists (select 1 from public.banned_words) then return new; end if;
  if tg_table_name = 'profiles' then
    v_user := new.id;
    if tg_op = 'INSERT' or new.prenom is distinct from old.prenom then f := f || new.prenom; it := it || 'prenom'::text; end if;
  elsif tg_table_name = 'private_profiles' then
    v_user := new.id;
    if tg_op = 'INSERT' or new.nom is distinct from old.nom then f := f || new.nom; it := it || 'prenom'::text; end if;
    if tg_op = 'INSERT' or (new.settings->>'look') is distinct from (old.settings->>'look') then f := f || coalesce(new.settings->>'look', ''); it := it || 'look'::text; end if;
  elsif tg_table_name = 'rides' then
    v_user := new.leader; v_ref := new.id::text;
    if tg_op = 'INSERT' or (new.nom, new.rdv, new.adr) is distinct from (old.nom, old.rdv, old.adr) then
      f := f || new.nom || new.rdv || new.adr; it := it || array['groupe','groupe','groupe']; end if;
  elsif tg_table_name = 'messages' then
    v_user := new.user_id; v_ref := new.ride_id::text; f := array[new.body]; it := array['message'];
  elsif tg_table_name = 'rdv_spots' then
    v_user := new.author; f := array[new.ville, new.spot]; it := array['autre','autre'];
  elsif tg_table_name = 'photo_contest' then
    v_user := new.user_id;
    if tg_op = 'INSERT' or new.caption is distinct from old.caption then f := array[new.caption]; it := array['autre']; end if;
  end if;
  for i in 1 .. coalesce(array_length(f, 1), 0) loop
    select * into h from public.sg_word_hit(f[i]);
    if h.level is null then continue; end if;
    if tg_when = 'BEFORE' then
      -- inscription (pas encore de session) : jamais bloquée, elle passe en signalement automatique (après l'écriture)
      if h.level = 'block' and auth.uid() is not null then
        raise exception 'SG_WORD : ce texte contient un mot qui n''est pas accepté' using errcode = 'check_violation'; end if;
    else
      perform public.sg_word_flag(v_user, it[i], v_ref, h.term);
    end if;
  end loop;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['profiles','private_profiles','rides','messages','rdv_spots','photo_contest'] loop
    execute format('drop trigger if exists sg_words_before on public.%I', t);
    execute format('create trigger sg_words_before before insert or update on public.%I for each row execute function public.sg_words_guard()', t);
    execute format('drop trigger if exists sg_words_after on public.%I', t);
    execute format('create trigger sg_words_after after insert or update on public.%I for each row execute function public.sg_words_guard()', t);
  end loop;
end $$;

-- Équipe : lire, ajouter, retirer, importer, tester, chercher dans l'existant
create or replace function public.sg_words() returns setof public.banned_words
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return query select * from public.banned_words order by level, term;
end $$;
revoke all on function public.sg_words() from public, anon;
grant execute on function public.sg_words() to authenticated;

create or replace function public.sg_word_set(p_term text, p_level text default 'block', p_inside boolean default false) returns bigint
language plpgsql security definer set search_path = public as $$
declare t text := btrim(coalesce(p_term, '')); n text := public.sg_norm(p_term); v bigint;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  if char_length(t) not between 2 and 60 or char_length(btrim(n)) < 2 then raise exception 'Terme de 2 à 60 caractères (lettres)' using errcode = 'check_violation'; end if;
  if p_level not in ('block','watch') then raise exception 'Niveau inconnu' using errcode = 'check_violation'; end if;
  insert into public.banned_words (term, norm, level, inside) values (t, n, p_level, coalesce(p_inside, false))
  on conflict (norm) do update set level = excluded.level, inside = excluded.inside returning id into v;
  insert into public.moderation_log (admin_id, action, item, note) values (auth.uid(), 'words', p_level, left('Ajout ou changement : ' || t, 500));
  return v;
end $$;
revoke all on function public.sg_word_set(text, text, boolean) from public, anon;
grant execute on function public.sg_word_set(text, text, boolean) to authenticated;

create or replace function public.sg_word_del(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare t text;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  delete from public.banned_words where id = p_id returning term into t;
  if t is not null then insert into public.moderation_log (admin_id, action, note) values (auth.uid(), 'words', left('Retrait : ' || t, 500)); end if;
end $$;
revoke all on function public.sg_word_del(bigint) from public, anon;
grant execute on function public.sg_word_del(bigint) to authenticated;

-- Importer une liste : un terme par ligne ; « [bloquer] » ou « [surveiller] » change le niveau des lignes suivantes ;
-- « * » à la fin d'un terme = aussi à l'intérieur d'un mot ; lignes vides et « # … » ignorées. Renvoie le nombre de termes lus.
create or replace function public.sg_words_import(p_text text) returns int
language plpgsql security definer set search_path = public as $$
declare l text; lv text := 'block'; n int := 0; ins boolean;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  if char_length(coalesce(p_text, '')) > 50000 then raise exception 'Liste trop longue (50 000 caractères au plus)' using errcode = 'check_violation'; end if;
  foreach l in array regexp_split_to_array(coalesce(p_text, ''), E'\\r?\\n') loop
    l := btrim(l);
    if l = '' or left(l, 1) = '#' then continue; end if;
    if lower(l) = '[bloquer]' then lv := 'block'; continue; end if;
    if lower(l) = '[surveiller]' then lv := 'watch'; continue; end if;
    ins := right(l, 1) = '*'; if ins then l := btrim(left(l, -1)); end if;
    if char_length(l) not between 2 and 60 or char_length(btrim(public.sg_norm(l))) < 2 then continue; end if;
    insert into public.banned_words (term, norm, level, inside) values (l, public.sg_norm(l), lv, ins)
    on conflict (norm) do update set level = excluded.level, inside = excluded.inside;
    n := n + 1;
  end loop;
  insert into public.moderation_log (admin_id, action, note) values (auth.uid(), 'words', 'Import : ' || n || ' termes');
  return n;
end $$;
revoke all on function public.sg_words_import(text) from public, anon;
grant execute on function public.sg_words_import(text) to authenticated;

-- Tester une phrase (faux positifs) : niveau et terme trouvés, sans rien enregistrer
create or replace function public.sg_words_test(p_text text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare h record;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  select * into h from public.sg_word_hit(left(p_text, 1000));
  return jsonb_build_object('level', h.level, 'term', h.term, 'norm', btrim(public.sg_norm(left(p_text, 1000))));
end $$;
revoke all on function public.sg_words_test(text) from public, anon;
grant execute on function public.sg_words_test(text) to authenticated;

-- Chercher dans l'existant : profils, groupes récents, RDV habituels, légendes (pas les messages : pas de lecture systématique
-- des conversations ; elles s'effacent 30 jours après la sortie). Rien n'est effacé : l'équipe décide sur la fiche.
create or replace function public.sg_words_scan() returns table (user_id uuid, who text, field text, excerpt text, term text)
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return query
  with src as (
    select p.id as uid, 'prénom'::text as fld, p.prenom as txt from public.profiles p
    union all select f.id, 'nom', f.nom from public.private_profiles f where f.nom <> ''
    union all select f.id, '« Comment me reconnaître »', f.settings->>'look' from public.private_profiles f where coalesce(f.settings->>'look', '') <> ''
    union all select r.leader, 'groupe du ' || to_char(r.jour, 'DD/MM'), concat_ws(' · ', nullif(r.nom, ''), nullif(r.rdv, ''), nullif(r.adr, '')) from public.rides r
      where r.jour >= public.sg_today() - 30 and (r.nom <> '' or r.rdv <> '' or r.adr <> '')
    union all select s.author, 'RDV habituel', s.ville || ' · ' || s.spot from public.rdv_spots s
    union all select c.user_id, 'légende du défi photo', c.caption from public.photo_contest c where c.caption <> '')
  select s.uid, p.prenom || ' ' || p.initiale, s.fld, left(s.txt, 160), h.term
    from src s join public.profiles p on p.id = s.uid
    cross join lateral public.sg_word_hit(s.txt) h
   where h.term is not null
   order by p.prenom, s.fld
   limit 200;
end $$;
revoke all on function public.sg_words_scan() from public, anon;
grant execute on function public.sg_words_scan() to authenticated;

-- ---------- Notifications sur le téléphone et l'ordinateur (Web Push, 09/12/2026) ------------------
-- Le membre active les notifications sur un appareil (« Mon profil », puis la permission du navigateur).
-- Le navigateur crée une adresse d'envoi chez son fabricant (Google, Apple, Mozilla ou Microsoft) et deux clés :
-- on les garde ici. Le contenu de chaque notification est chiffré pour l'appareil : le fabricant ne peut pas le lire.
-- Toutes les 5 minutes, pg_cron appelle la fonction Edge « push-send » (supabase/functions/push-send) : elle demande
-- à sg_push_due() ce qui est à envoyer maintenant, l'envoie, puis rend compte à sg_push_done().
-- Réglages du membre (private_profiles.settings) : notifMsg (messages), notifFav (un favori lance une sortie),
-- notifRemind (rappel la veille vers 19 h, ou 2 h avant si l'inscription est plus tardive),
-- notifNudge (relance quand aucun rendez-vous cette semaine : 0 jamais, 1 chaque semaine, 2 toutes les deux semaines).
-- notifMatch (un groupe se forme sur un créneau coché dans Ma semaine ou avec « Me prévenir »), notifLead (chef de file :
-- quelqu'un rejoint, groupe encore seul la veille), ajoutés le 16/12/2026. Changement, retrait du chef de file et annulation
-- d'une sortie où l'on est inscrit partent toujours (dès qu'un appareil est activé) : sécurité, personne ne vient pour rien.
-- Rien n'est envoyé entre 22 h et 7 h 30 (heure de Bruxelles), sauf l'essai demandé par le membre.
create table if not exists public.push_subs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles on delete cascade,
  -- seuls les services d'envoi des navigateurs (pas d'adresse arbitraire : la fonction d'envoi n'appelle qu'eux)
  endpoint   text not null unique check (char_length(endpoint) <= 800 and
               endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)/'),
  p256dh     text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
  auth       text not null check (auth ~ '^[A-Za-z0-9_-]{16,32}$'),
  sport      text not null default 'velo' check (sport in ('velo','course','natation','rando','muscu','padel')),  -- site où l'appareil a été activé
  test_at    timestamptz,                       -- essai demandé par le membre, envoyé au prochain passage
  fails      smallint not null default 0,
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()  -- dernière visite du membre avec cet appareil
);
create index if not exists push_subs_user on public.push_subs (user_id);
-- Ce qui a déjà été envoyé (pour ne jamais envoyer deux fois le même rappel) : effacé après 60 jours
create table if not exists public.push_sent (
  user_id uuid not null references public.profiles on delete cascade,
  k       text not null check (char_length(k) <= 60),
  at      timestamptz not null default now(),
  primary key (user_id, k)
);
alter table public.push_subs enable row level security;
alter table public.push_sent enable row level security;
revoke all on public.push_subs, public.push_sent from anon, authenticated;
-- Le membre voit et supprime ses appareils (droit d'accès et d'effacement) ; il les ajoute par sg_push_subscribe
drop policy if exists "appareils : soi" on public.push_subs;
create policy "appareils : soi" on public.push_subs for select to authenticated using (user_id = auth.uid() and public.sg_aal_ok());
drop policy if exists "appareils : soi supprime" on public.push_subs;
create policy "appareils : soi supprime" on public.push_subs for delete to authenticated using (user_id = auth.uid() and public.sg_aal_ok());
grant select (id, sport, created_at, last_seen), delete on public.push_subs to authenticated;
drop policy if exists "envois : soi" on public.push_sent;
create policy "envois : soi" on public.push_sent for select to authenticated using (user_id = auth.uid() and public.sg_aal_ok());
grant select on public.push_sent to authenticated;
-- Clé publique d'envoi (VAPID), créée par l'équipe dans l'espace Admin ; la clé privée n'est jamais dans la base
insert into public.app_settings (key, value) values ('push', '{}'::jsonb) on conflict (key) do nothing;

-- Activer (ou rafraîchir) cet appareil. Un appareil repris par un autre compte quitte l'ancien.
create or replace function public.sg_push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_sport text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté' using errcode = 'insufficient_privilege'; end if;
  if not public.sg_aal_ok() then raise exception 'Code de double authentification requis' using errcode = 'insufficient_privilege'; end if;
  insert into public.push_subs as s (user_id, endpoint, p256dh, auth, sport)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, coalesce(p_sport, 'velo'))
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, sport = excluded.sport, last_seen = now(), fails = 0,
        created_at = case when s.user_id = excluded.user_id then s.created_at else now() end,
        test_at = case when s.user_id = excluded.user_id then s.test_at end,
        user_id = excluded.user_id;
  -- 10 appareils au plus par membre : les plus anciens partent
  delete from public.push_subs where user_id = auth.uid()
     and id not in (select id from public.push_subs where user_id = auth.uid() order by last_seen desc limit 10);
  return true;
end $$;
create or replace function public.sg_push_unsubscribe(p_endpoint text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté' using errcode = 'insufficient_privilege'; end if;
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid();
  return found;
end $$;
-- « M'envoyer un essai » : une fois par minute au plus
create or replace function public.sg_push_test(p_endpoint text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté' using errcode = 'insufficient_privilege'; end if;
  update public.push_subs set test_at = now()
   where endpoint = p_endpoint and user_id = auth.uid() and (test_at is null or test_at < now() - interval '1 minute');
  return found;
end $$;
revoke all on function public.sg_push_subscribe(text, text, text, text), public.sg_push_unsubscribe(text), public.sg_push_test(text) from public, anon;
grant execute on function public.sg_push_subscribe(text, text, text, text), public.sg_push_unsubscribe(text), public.sg_push_test(text) to authenticated;

-- Textes des notifications, dans la langue du membre ({1}, {2}, {3} remplacés)
create or replace function public.sg_push_txt(p_lang text, p_key text, a1 text default '', a2 text default '', a3 text default '')
returns text language sql immutable set search_path = public as $$
  with d(j) as (select '{
   "fr":{"sp_velo":"Sortie vélo","sp_course":"Course à pied","sp_rando":"Rando","sp_natation":"Natation","sp_muscu":"Séance de muscu","sp_padel":"Partie de padel",
     "msg_t":"💬 {1}","msg_b":"{1} : {2}","inv_t":"✉️ {1} t''invite","inv_b":"{1} · {2} · {3}","fav_t":"★ {1} lance : {2}","fav_b":"{1} · {2}",
     "r1_t":"⏰ Demain : {1}","r2_t":"⏰ Dans 2 h : {1}","r_b":"{1} · {2}. Un empêchement ? Préviens le groupe dans l''appli.",
     "test_t":"✅ Notifications activées","test_b":"Tout fonctionne : tes rappels et les messages de tes groupes arriveront ici.",
     "n_t_velo":"🚴 Et si tu venais rouler cette semaine ?","n_t_course":"🏃 On court ensemble cette semaine ?","n_t_rando":"🥾 Une rando à plusieurs cette semaine ?",
     "n_t_natation":"🏊 On nage ensemble cette semaine ?","n_t_muscu":"💪 Une séance à plusieurs cette semaine ?","n_t_padel":"🎾 Une partie de padel cette semaine ?",
     "n_b0":"Tu n''as pas encore de rendez-vous cette semaine. Jette un œil à ce qui se prépare près de chez toi : il reste peut-être une place pour toi.",
     "n_b1":"À plusieurs, la motivation vient toute seule. Indique tes disponibilités : on te propose des partenaires à ton niveau.",
     "n_b2":"Ça te dit, {1} avant dimanche ? Regarde qui est dispo ou propose ton propre créneau.",
     "w_velo":"une petite sortie","w_course":"un petit footing","w_rando":"une balade","w_natation":"quelques longueurs","w_muscu":"une séance","w_padel":"une partie",
     "x_t":"❌ Annulation : {1}","x_b":"{1} · {2}. Rien d''autre de prévu ? Regarde les autres groupes près de chez toi.",
     "o_t":"⚠️ Plus de chef de file : {1}","o_b":"{1}. Reprends le groupe ou dis dans l''appli si tu maintiens.",
     "e_t":"✏️ Changement : {1}","e_b":"Nouveau rendez-vous : {1} · {2}.",
     "j_t":"👋 {1} rejoint ton groupe","j2_t":"👋 {1} et {2} autres rejoignent ton groupe","j_b":"{1} · {2}/{3} inscrits.",
     "d_t":"🤝 Un groupe se forme sur ton créneau","d_t_padel":"🎾 Une partie se forme sur ton créneau","d_b":"{1} · {2} · {3}",
     "a_t":"🙋 Personne n''a encore rejoint {1}","a_b":"Demain, {1}. Partage le lien à des amis : il reste du temps pour compléter.",
     "stop":"Plus de relances","today":"aujourd''hui","tomorrow":"demain"},
   "nl":{"sp_velo":"Fietstocht","sp_course":"Looptraining","sp_rando":"Wandeling","sp_natation":"Zwemmen","sp_muscu":"Krachttraining","sp_padel":"Padelmatch",
     "msg_t":"💬 {1}","msg_b":"{1}: {2}","inv_t":"✉️ {1} nodigt je uit","inv_b":"{1} · {2} · {3}","fav_t":"★ {1} start: {2}","fav_b":"{1} · {2}",
     "r1_t":"⏰ Morgen: {1}","r2_t":"⏰ Over 2 uur: {1}","r_b":"{1} · {2}. Toch verhinderd? Laat het de groep weten in de app.",
     "test_t":"✅ Meldingen staan aan","test_b":"Alles werkt: je herinneringen en de berichten van je groepen komen hier binnen.",
     "n_t_velo":"🚴 Kom je deze week mee fietsen?","n_t_course":"🏃 Samen lopen deze week?","n_t_rando":"🥾 Samen wandelen deze week?",
     "n_t_natation":"🏊 Samen zwemmen deze week?","n_t_muscu":"💪 Samen trainen deze week?","n_t_padel":"🎾 Een partijtje padel deze week?",
     "n_b0":"Je hebt deze week nog geen afspraak. Kijk eens wat er bij jou in de buurt gepland is: misschien is er nog een plekje vrij.",
     "n_b1":"Samen komt de motivatie vanzelf. Geef je beschikbaarheden op en we stellen partners op jouw niveau voor.",
     "n_b2":"Zin in {1} voor zondag? Kijk wie er vrij is of stel zelf een moment voor.",
     "w_velo":"een ritje","w_course":"een loopje","w_rando":"een wandeling","w_natation":"een zwembeurt","w_muscu":"een training","w_padel":"een partijtje",
     "x_t":"❌ Geannuleerd: {1}","x_b":"{1} · {2}. Niets anders gepland? Bekijk de andere groepen in je buurt.",
     "o_t":"⚠️ Geen groepsleider meer: {1}","o_b":"{1}. Neem de groep over of laat in de app weten of je blijft komen.",
     "e_t":"✏️ Gewijzigd: {1}","e_b":"Nieuwe afspraak: {1} · {2}.",
     "j_t":"👋 {1} doet mee in je groep","j2_t":"👋 {1} en {2} anderen doen mee in je groep","j_b":"{1} · {2}/{3} ingeschreven.",
     "d_t":"🤝 Er vormt zich een groep op jouw moment","d_t_padel":"🎾 Er vormt zich een match op jouw moment","d_b":"{1} · {2} · {3}",
     "a_t":"🙋 Nog niemand doet mee aan {1}","a_b":"Morgen, {1}. Deel de link met vrienden: er is nog tijd om aan te vullen.",
     "stop":"Geen aanmoedigingen meer","today":"vandaag","tomorrow":"morgen"},
   "en":{"sp_velo":"Bike ride","sp_course":"Run","sp_rando":"Hike","sp_natation":"Swim","sp_muscu":"Gym session","sp_padel":"Padel match",
     "msg_t":"💬 {1}","msg_b":"{1}: {2}","inv_t":"✉️ {1} invited you","inv_b":"{1} · {2} · {3}","fav_t":"★ {1} posted: {2}","fav_b":"{1} · {2}",
     "r1_t":"⏰ Tomorrow: {1}","r2_t":"⏰ In 2 hours: {1}","r_b":"{1} · {2}. Can''t make it? Let the group know in the app.",
     "test_t":"✅ Notifications are on","test_b":"All set: your reminders and group messages will show up here.",
     "n_t_velo":"🚴 Coming for a ride this week?","n_t_course":"🏃 Run together this week?","n_t_rando":"🥾 A group hike this week?",
     "n_t_natation":"🏊 Swim together this week?","n_t_muscu":"💪 Train together this week?","n_t_padel":"🎾 A game of padel this week?",
     "n_b0":"You don''t have anything planned this week yet. Have a look at what''s coming up near you: there may still be a spot for you.",
     "n_b1":"Motivation comes easier in a group. Share when you''re free and we''ll suggest partners at your level.",
     "n_b2":"Up for {1} before Sunday? See who''s free or suggest your own time.",
     "w_velo":"a ride","w_course":"a run","w_rando":"a hike","w_natation":"a swim","w_muscu":"a session","w_padel":"a match",
     "x_t":"❌ Cancelled: {1}","x_b":"{1} · {2}. Nothing else planned? Check the other groups near you.",
     "o_t":"⚠️ No leader any more: {1}","o_b":"{1}. Take over the group or say in the app whether you''re still going.",
     "e_t":"✏️ Changed: {1}","e_b":"New meet-up: {1} · {2}.",
     "j_t":"👋 {1} joined your group","j2_t":"👋 {1} and {2} others joined your group","j_b":"{1} · {2}/{3} signed up.",
     "d_t":"🤝 A group is forming in your time slot","d_t_padel":"🎾 A match is forming in your time slot","d_b":"{1} · {2} · {3}",
     "a_t":"🙋 Nobody has joined {1} yet","a_b":"Tomorrow, {1}. Share the link with friends: there''s still time to fill it.",
     "stop":"No more nudges","today":"today","tomorrow":"tomorrow"},
   "de":{"sp_velo":"Radtour","sp_course":"Lauf","sp_rando":"Wanderung","sp_natation":"Schwimmen","sp_muscu":"Krafttraining","sp_padel":"Padel-Match",
     "msg_t":"💬 {1}","msg_b":"{1}: {2}","inv_t":"✉️ {1} lädt dich ein","inv_b":"{1} · {2} · {3}","fav_t":"★ {1} startet: {2}","fav_b":"{1} · {2}",
     "r1_t":"⏰ Morgen: {1}","r2_t":"⏰ In 2 Stunden: {1}","r_b":"{1} · {2}. Verhindert? Sag der Gruppe in der App Bescheid.",
     "test_t":"✅ Benachrichtigungen sind aktiv","test_b":"Alles klappt: Hier erscheinen deine Erinnerungen und die Nachrichten deiner Gruppen.",
     "n_t_velo":"🚴 Kommst du diese Woche mit radeln?","n_t_course":"🏃 Diese Woche zusammen laufen?","n_t_rando":"🥾 Diese Woche gemeinsam wandern?",
     "n_t_natation":"🏊 Diese Woche zusammen schwimmen?","n_t_muscu":"💪 Diese Woche zusammen trainieren?","n_t_padel":"🎾 Diese Woche eine Runde Padel?",
     "n_b0":"Du hast diese Woche noch keinen Termin. Schau dir an, was in deiner Nähe geplant ist: Vielleicht ist noch ein Platz für dich frei.",
     "n_b1":"Zusammen fällt die Motivation leichter. Gib an, wann du Zeit hast, und wir schlagen dir Partner auf deinem Niveau vor.",
     "n_b2":"Lust auf {1} vor Sonntag? Schau, wer Zeit hat, oder schlag selbst einen Termin vor.",
     "w_velo":"eine Runde","w_course":"einen Lauf","w_rando":"eine Wanderung","w_natation":"eine Schwimmrunde","w_muscu":"ein Training","w_padel":"ein Match",
     "x_t":"❌ Abgesagt: {1}","x_b":"{1} · {2}. Sonst nichts geplant? Schau dir die anderen Gruppen in deiner Nähe an.",
     "o_t":"⚠️ Keine Leitung mehr: {1}","o_b":"{1}. Übernimm die Gruppe oder sag in der App, ob du trotzdem kommst.",
     "e_t":"✏️ Geändert: {1}","e_b":"Neuer Termin: {1} · {2}.",
     "j_t":"👋 {1} ist deiner Gruppe beigetreten","j2_t":"👋 {1} und {2} weitere sind deiner Gruppe beigetreten","j_b":"{1} · {2}/{3} angemeldet.",
     "d_t":"🤝 In deinem Zeitfenster bildet sich eine Gruppe","d_t_padel":"🎾 In deinem Zeitfenster bildet sich ein Match","d_b":"{1} · {2} · {3}",
     "a_t":"🙋 Noch niemand ist bei {1} dabei","a_b":"Morgen, {1}. Teile den Link mit Freunden: Es ist noch Zeit, die Gruppe zu füllen.",
     "stop":"Keine Anstupser mehr","today":"heute","tomorrow":"morgen"}}'::jsonb)
  select replace(replace(replace(coalesce(j->(case when p_lang in ('fr','nl','en','de') then p_lang else 'fr' end)->>p_key, j->'fr'->>p_key, p_key),
         '{1}', coalesce(a1, '')), '{2}', coalesce(a2, '')), '{3}', coalesce(a3, '')) from d
$$;
-- « samedi 13/12, 9 h 00 », « demain, 9 h 00 »… (p_hour_only : l'heure seule)
create or replace function public.sg_push_when(p_lang text, p_jour date, p_heure time, p_today date, p_hour_only boolean default false)
returns text language sql immutable set search_path = public as $$
  select case when p_hour_only then h
              when p_jour = p_today then public.sg_push_txt(p_lang, 'today') || ', ' || h
              when p_jour = p_today + 1 then public.sg_push_txt(p_lang, 'tomorrow') || ', ' || h
              else (case p_lang when 'nl' then (array['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'])
                                when 'en' then (array['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'])
                                when 'de' then (array['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'])
                                else (array['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi']) end)[extract(dow from p_jour)::int + 1]
                   || ' ' || to_char(p_jour, case when p_lang = 'de' then 'DD.MM.' else 'DD/MM' end) || ', ' || h end
    from (select to_char(p_heure, case p_lang when 'nl' then 'FMHH24.MI "u"' when 'de' then 'FMHH24:MI "Uhr"' when 'en' then 'FMHH24:MI' else 'FMHH24 "h" MI' end) as h) x
$$;

-- Ce qu'il faut envoyer maintenant (appelée par la fonction d'envoi avec la clé serveur, jamais par un membre).
-- Marque chaque envoi dans push_sent, donc deux appels de suite n'envoient pas deux fois. p_now : pour les tests.
create or replace function public.sg_push_due(p_now timestamptz default null)
returns table (sub_id bigint, endpoint text, p256dh text, auth text, payload jsonb, ttl int)
language plpgsql security definer set search_path = public as $$
declare
  v_now timestamptz := coalesce(p_now, now());
  v_rad numeric := public.sg_setting('matching', 'radius_km', 30);
  v_tol numeric := public.sg_setting('matching', 'pace_tol', 3);
begin
  if auth.uid() is not null or coalesce(auth.jwt()->>'role', '') in ('anon', 'authenticated') then
    raise exception 'Réservé au serveur' using errcode = 'insufficient_privilege';
  end if;
  if p_now is not null and p_now <> now() and current_setting('sg.push_test', true) is distinct from 'on' then
    raise exception 'p_now réservé aux tests' using errcode = 'insufficient_privilege';
  end if;
  return query
  with due as (
    -- 1. messages dans un de mes groupes (au plus un toutes les 20 minutes par groupe)
    select m.user_id as uid, 'm:' || r.id as k, r.sport, 21600 as ttl, false as nudge,
           public.sg_push_txt(p.lang, 'msg_t', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))) as t,
           public.sg_push_txt(p.lang, 'msg_b', last.prenom, left(regexp_replace(last.body, '\s+', ' ', 'g'), 100)) as b,
           '#groupe-' || r.id as h
      from public.ride_members m
      join public.rides r on r.id = m.ride_id
      join public.profiles p on p.id = m.user_id
      cross join lateral public.sg_local(p.region, v_now) z
      left join public.private_profiles pp on pp.id = m.user_id
      left join public.push_sent s on s.user_id = m.user_id and s.k = 'm:' || r.id
      cross join lateral (
        select x.body, a.prenom from public.messages x join public.profiles a on a.id = x.user_id
         where x.ride_id = r.id and x.user_id <> m.user_id and x.created_at <= v_now
           and x.created_at > greatest(coalesce(s.at, '-infinity'::timestamptz), m.created_at, v_now - interval '12 hours')
           and not exists (select 1 from public.lists l where l.owner = m.user_id and l.target = x.user_id and l.kind = 'block')
         order by x.created_at desc limit 1) last
     where z.day and not r.cancelled and public.sg_ride_end(r) > v_now - interval '1 day'
       and coalesce(pp.settings->>'notifMsg', 'true') <> 'false'
       and (s.at is null or s.at < v_now - interval '20 minutes')
       and exists (select 1 from public.push_subs ps where ps.user_id = m.user_id)
    union all
    -- 2. invitation reçue
    select i.user_id, 'i:' || r.id, r.sport, 86400, false,
           public.sg_push_txt(p.lang, 'inv_t', ld.prenom),
           public.sg_push_txt(p.lang, 'inv_b', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport)),
                              public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today), coalesce(nullif(r.rdv, ''), public.sg_place_name(r.lieu))),
           '#groupe-' || r.id
      from public.ride_invites i
      join public.rides r on r.id = i.ride_id
      join public.profiles p on p.id = i.user_id
      cross join lateral public.sg_local(p.region, v_now) z
      join public.profiles ld on ld.id = r.leader
     where z.day and not i.declined and i.created_at > v_now - interval '2 days' and not r.cancelled
       and r.starts_at > v_now
       and not exists (select 1 from public.push_sent s where s.user_id = i.user_id and s.k = 'i:' || r.id)
       and not exists (select 1 from public.ride_members x where x.ride_id = r.id and x.user_id = i.user_id)
       and exists (select 1 from public.push_subs ps where ps.user_id = i.user_id)
    union all
    -- 3. un favori lance une sortie ouverte à tous (2 au plus par passage)
    select f.uid, f.k, f.sport, 43200, false, f.t, f.b, f.h from (
      select l.owner as uid, 'f:' || r.id as k, r.sport,
             public.sg_push_txt(p.lang, 'fav_t', ld.prenom, coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))) as t,
             public.sg_push_txt(p.lang, 'fav_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today), coalesce(nullif(r.rdv, ''), public.sg_place_name(r.lieu))) as b,
             '#groupe-' || r.id as h, row_number() over (partition by l.owner order by r.created_at desc) as n
        from public.rides r
        join public.lists l on l.target = r.leader and l.kind = 'fav'
        join public.profiles p on p.id = l.owner
        cross join lateral public.sg_local(p.region, v_now) z
        join public.profiles ld on ld.id = r.leader
        left join public.private_profiles pp on pp.id = l.owner
       where z.day and r.vis = 0 and not r.cancelled and r.created_at > v_now - interval '1 day' and r.created_at <= v_now
         and r.starts_at > v_now
         and coalesce(pp.settings->>'notifFav', 'true') <> 'false'
         and (cardinality(p.sports) = 0 or r.sport = any(p.sports))
         and not exists (select 1 from public.demo_users d where d.id = r.leader)
         and not exists (select 1 from public.lists b where b.owner = r.leader and b.target = l.owner and b.kind = 'block')
         and not exists (select 1 from public.ride_members x where x.ride_id = r.id and x.user_id = l.owner)
         and not exists (select 1 from public.push_sent s where s.user_id = l.owner and s.k = 'f:' || r.id)
         and exists (select 1 from public.push_subs ps where ps.user_id = l.owner)) f
     where f.n <= 2
    union all
    -- 4. rappel d'un engagement (heure du membre, sg_local) : la veille entre 19 h et 21 h 30, sinon 2 h avant (entre 7 h et 21 h 30)
    select m.user_id, 'r:' || r.id, r.sport, case when (r.starts_at at time zone z.tz)::date = z.today + 1 then 43200 else 7200 end, false,
           public.sg_push_txt(p.lang, case when (r.starts_at at time zone z.tz)::date = z.today + 1 then 'r1_t' else 'r2_t' end, coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))),
           public.sg_push_txt(p.lang, 'r_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today, true), coalesce(nullif(r.rdv, ''), public.sg_place_name(r.lieu))),
           '#groupe-' || r.id
      from public.ride_members m
      join public.rides r on r.id = m.ride_id
      join public.profiles p on p.id = m.user_id
      cross join lateral public.sg_local(p.region, v_now) z
      left join public.private_profiles pp on pp.id = m.user_id
     where not r.cancelled and coalesce(pp.settings->>'notifRemind', 'true') <> 'false'
       and (((r.starts_at at time zone z.tz)::date = z.today + 1 and z.hm between time '19:00' and time '21:30')
         or (r.starts_at between v_now and v_now + interval '2 hours'
             and z.hm between time '07:00' and time '21:30' and m.created_at < v_now - interval '30 minutes'))
       and not exists (select 1 from public.push_sent s where s.user_id = m.user_id and s.k = 'r:' || r.id)
       and exists (select 1 from public.push_subs ps where ps.user_id = m.user_id)
    union all
    -- 6. sortie annulée (par l'équipe, ou tout le monde parti) : les inscrits qui ne l'ont pas annulée eux-mêmes (16/12/2026)
    select m.user_id, 'x:' || r.id, r.sport, 21600, false,
           public.sg_push_txt(p.lang, 'x_t', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))),
           public.sg_push_txt(p.lang, 'x_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today), coalesce(nullif(r.rdv, ''), public.sg_place_name(r.lieu))),
           '#accueil'
      from public.rides r
      join public.ride_members m on m.ride_id = r.id
      join public.profiles p on p.id = m.user_id
      cross join lateral public.sg_local(p.region, v_now) z
     where z.day and r.cancelled and r.cancelled_at > v_now - interval '1 day' and m.user_id <> r.leader
       and r.starts_at > v_now
       and not exists (select 1 from public.push_sent s where s.user_id = m.user_id and s.k = 'x:' || r.id)
       and exists (select 1 from public.push_subs ps where ps.user_id = m.user_id)
    union all
    -- 7. le chef de file s'est retiré : les membres reprennent le groupe ou disent s'ils maintiennent
    select m.user_id, 'o:' || r.id || ':' || floor(extract(epoch from r.orphan_since))::bigint, r.sport, 21600, false,
           public.sg_push_txt(p.lang, 'o_t', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))),
           public.sg_push_txt(p.lang, 'o_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today)),
           '#groupe-' || r.id
      from public.rides r
      join public.ride_members m on m.ride_id = r.id
      join public.profiles p on p.id = m.user_id
      cross join lateral public.sg_local(p.region, v_now) z
     where z.day and not r.cancelled and r.orphan_since is not null and r.orphan_since > v_now - interval '1 day'
       and r.orphan_since <= v_now and r.starts_at > v_now
       and not exists (select 1 from public.push_sent s where s.user_id = m.user_id
                        and s.k = 'o:' || r.id || ':' || floor(extract(epoch from r.orphan_since))::bigint)
       and exists (select 1 from public.push_subs ps where ps.user_id = m.user_id)
    union all
    -- 8. jour, heure, lieu ou point de rendez-vous changés après l'inscription
    select m.user_id, 'e:' || r.id || ':' || floor(extract(epoch from r.edited_at))::bigint, r.sport, 21600, false,
           public.sg_push_txt(p.lang, 'e_t', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))),
           public.sg_push_txt(p.lang, 'e_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today), coalesce(nullif(r.rdv, ''), public.sg_place_name(r.lieu))),
           '#groupe-' || r.id
      from public.rides r
      join public.ride_members m on m.ride_id = r.id
      join public.profiles p on p.id = m.user_id
      cross join lateral public.sg_local(p.region, v_now) z
     where z.day and not r.cancelled and r.edited_at > v_now - interval '1 day' and r.edited_at <= v_now
       and r.edit_fields && array['jour','heure','lieu','rdv']::text[]
       and m.user_id <> r.leader and m.created_at < r.edited_at
       and r.starts_at > v_now
       and not exists (select 1 from public.push_sent s where s.user_id = m.user_id
                        and s.k = 'e:' || r.id || ':' || floor(extract(epoch from r.edited_at))::bigint)
       and exists (select 1 from public.push_subs ps where ps.user_id = m.user_id)
    union all
    -- 9. le chef de file : quelqu'un rejoint son groupe (au plus un envoi toutes les 30 minutes par groupe)
    select r.leader, 'j:' || r.id, r.sport, 21600, false,
           case when nj.n > 1 then public.sg_push_txt(p.lang, 'j2_t', nj.prenom, (nj.n - 1)::text)
                else public.sg_push_txt(p.lang, 'j_t', nj.prenom) end,
           public.sg_push_txt(p.lang, 'j_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today),
                              (select count(*) from public.ride_members x where x.ride_id = r.id)::text, r.max::text),
           '#groupe-' || r.id
      from public.rides r
      join public.profiles p on p.id = r.leader
      cross join lateral public.sg_local(p.region, v_now) z
      left join public.private_profiles pp on pp.id = r.leader
      left join public.push_sent s on s.user_id = r.leader and s.k = 'j:' || r.id
      cross join lateral (
        select count(*) as n, (array_agg(a.prenom order by x.created_at desc))[1] as prenom
          from public.ride_members x join public.profiles a on a.id = x.user_id
         where x.ride_id = r.id and x.user_id <> r.leader and x.created_at <= v_now
           and x.created_at > greatest(coalesce(s.at, '-infinity'::timestamptz), r.created_at, v_now - interval '12 hours')
           and not public.sg_is_demo(x.user_id)) nj
     where z.day and nj.n > 0 and not r.cancelled and r.orphan_since is null
       and r.starts_at > v_now
       and coalesce(pp.settings->>'notifLead', 'true') <> 'false'
       and (s.at is null or s.at < v_now - interval '30 minutes')
       and exists (select 1 from public.push_subs ps where ps.user_id = r.leader)
    union all
    -- 10. un groupe ouvert à tous se forme là où je me suis dit dispo (Ma semaine ou « Me prévenir ») : 2 au plus par passage
    select g.uid, g.k, g.sport, 43200, false, g.t, g.b, g.h from (
      select d.user_id as uid, 'd:' || r.id as k, r.sport,
             public.sg_push_txt(p.lang, case when r.sport = 'padel' then 'd_t_padel' else 'd_t' end) as t,
             public.sg_push_txt(p.lang, 'd_b', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport)),
                                public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today), coalesce(nullif(r.rdv, ''), public.sg_place_name(r.lieu))) as b,
             '#groupe-' || r.id as h, row_number() over (partition by d.user_id order by r.created_at desc) as n
        from public.rides r
        join public.dispos d on d.sport = r.sport and d.jour = r.jour and d.slot = public.sg_slot_of(r.heure) and d.user_id <> r.leader
        join public.profiles p on p.id = d.user_id
        cross join lateral public.sg_local(p.region, v_now) z
        left join public.private_profiles pp on pp.id = d.user_id
       where z.day and r.vis = 0 and not r.cancelled and r.created_at > v_now - interval '1 day' and r.created_at <= v_now
         and r.starts_at > v_now
         and coalesce(pp.settings->>'notifMatch', 'true') <> 'false'
         and not public.sg_is_demo(r.leader) and not public.sg_is_demo(d.user_id)
         and case when r.sport = 'padel'
                  then ((d.lat is not null and r.lat is not null and public.sg_km(d.lat, d.lng, r.lat, r.lng) <= 15) or d.lieu = r.lieu)
                       and abs(public.sg_padel_level(d.user_id) - public.sg_padel_level(r.leader)) <= 1
                  else d.lat is not null and r.lat is not null and public.sg_km(d.lat, d.lng, r.lat, r.lng) <= v_rad
                       and (d.allure is null or abs(r.allure - d.allure) <= v_tol) end
         and (select count(*) from public.ride_members x where x.ride_id = r.id) < r.max
         and not exists (select 1 from public.ride_members x join public.rides y on y.id = x.ride_id
                          where x.user_id = d.user_id and y.sport = r.sport and y.jour = r.jour and not y.cancelled)
         and not exists (select 1 from public.ride_members x join public.lists l on l.kind = 'block'
                          and ((l.owner = x.user_id and l.target = d.user_id) or (l.owner = d.user_id and l.target = x.user_id))
                          where x.ride_id = r.id)
         and not exists (select 1 from public.push_sent s where s.user_id = d.user_id and s.k in ('d:' || r.id, 'f:' || r.id))
         and not exists (select 1 from public.account_holds h where h.user_id = d.user_id and (h.until is null or h.until > v_now))
         and exists (select 1 from public.push_subs ps where ps.user_id = d.user_id)) g
     where g.n <= 2
    union all
    -- 11. le chef de file, la veille entre 17 h et 19 h : son groupe est encore seul
    select r.leader, 'a:' || r.id, r.sport, 14400, false,
           public.sg_push_txt(p.lang, 'a_t', coalesce(nullif(r.nom, ''), public.sg_push_txt(p.lang, 'sp_' || r.sport))),
           public.sg_push_txt(p.lang, 'a_b', public.sg_push_when(p.lang, (r.starts_at at time zone z.tz)::date, (r.starts_at at time zone z.tz)::time, z.today, true)),
           '#groupe-' || r.id
      from public.rides r
      join public.profiles p on p.id = r.leader
      cross join lateral public.sg_local(p.region, v_now) z
      left join public.private_profiles pp on pp.id = r.leader
     where (r.starts_at at time zone z.tz)::date = z.today + 1 and z.hm between time '17:00' and time '19:00'
       and not r.cancelled and r.orphan_since is null and r.created_at < v_now - interval '2 hours'
       and not exists (select 1 from public.ride_members x where x.ride_id = r.id and x.user_id <> r.leader)
       and coalesce(pp.settings->>'notifLead', 'true') <> 'false'
       and not public.sg_is_demo(r.leader)
       and not exists (select 1 from public.push_sent s where s.user_id = r.leader and s.k = 'a:' || r.id)
       and exists (select 1 from public.push_subs ps where ps.user_id = r.leader)
    union all
    -- 5. relance amicale : le jeudi entre 18 h et 20 h, si aucun rendez-vous de toute la semaine (lundi à dimanche)
    select p.id, 'n', ns.sport, 43200, true,
           public.sg_push_txt(p.lang, 'n_t_' || ns.sport),
           public.sg_push_txt(p.lang, 'n_b' || (extract(week from z.loc)::int % 3), public.sg_push_txt(p.lang, 'w_' || ns.sport)),
           '#semaine'
      from public.profiles p
      cross join lateral public.sg_local(p.region, v_now) z
      join public.private_profiles pp on pp.id = p.id
      cross join lateral (select ps.sport from public.push_subs ps where ps.user_id = p.id order by ps.last_seen desc limit 1) ns
      left join public.push_sent s on s.user_id = p.id and s.k = 'n'
     where extract(isodow from z.loc) = 4 and z.hm between time '18:00' and time '20:00'
       and coalesce(pp.settings->>'notifNudge', '1') in ('1', '2')
       and (s.at is null or s.at < v_now - case when pp.settings->>'notifNudge' = '2' then interval '13 days' else interval '6 days' end)
       and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                        where m.user_id = p.id and not r.cancelled and r.jour between z.mon and z.mon + 6)
       and not exists (select 1 from public.rdv_responses x where x.user_id = p.id and x.resp in ('yes', 'maybe') and x.jour between z.mon and z.mon + 6)
       and not exists (select 1 from public.account_holds h where h.user_id = p.id and (h.until is null or h.until > v_now))
       and not exists (select 1 from public.demo_users d where d.id = p.id)
  ),
  mark as (
    insert into public.push_sent as ps (user_id, k, at) select d.uid, d.k, v_now from due d
    on conflict (user_id, k) do update set at = excluded.at
    returning ps.user_id
  ),
  tests as (
    update public.push_subs x set test_at = null where x.test_at is not null
    returning x.id, x.user_id
  )
  select ps.id, ps.endpoint, ps.p256dh, ps.auth,
         jsonb_build_object('t', d.t, 'b', d.b, 'tag', d.k,
                            'u', case when d.sport = 'velo' then '/' else '/' || d.sport || '/' end || d.h,
                            'stop', case when d.nudge then public.sg_push_txt(p.lang, 'stop') end),
         d.ttl
    from due d
    join public.profiles p on p.id = d.uid
    join public.push_subs ps on ps.user_id = d.uid
   -- un même téléphone peut avoir activé deux sites (vélo et padel) : on envoie à ceux du bon sport s'il y en a
   where ps.sport = d.sport or not exists (select 1 from public.push_subs y where y.user_id = d.uid and y.sport = d.sport)
  union all
  select ps.id, ps.endpoint, ps.p256dh, ps.auth,
         jsonb_build_object('t', public.sg_push_txt(p.lang, 'test_t'), 'b', public.sg_push_txt(p.lang, 'test_b'), 'tag', 'test',
                            'u', case when ps.sport = 'velo' then '/' else '/' || ps.sport || '/' end),
         600
    from tests t join public.push_subs ps on ps.id = t.id join public.profiles p on p.id = t.user_id;
end $$;

-- Compte rendu de la fonction d'envoi : appareils qui répondent, disparus (désinstallés, permission retirée), en erreur
create or replace function public.sg_push_done(p_ok bigint[], p_gone bigint[], p_failed bigint[]) returns jsonb
language plpgsql security definer set search_path = public as $$
declare n_gone int; n_fail int;
begin
  if auth.uid() is not null or coalesce(auth.jwt()->>'role', '') in ('anon', 'authenticated') then
    raise exception 'Réservé au serveur' using errcode = 'insufficient_privilege';
  end if;
  update public.push_subs set fails = 0 where id = any(coalesce(p_ok, '{}')) and fails > 0;
  delete from public.push_subs where id = any(coalesce(p_gone, '{}'));
  get diagnostics n_gone = row_count;
  update public.push_subs set fails = fails + 1 where id = any(coalesce(p_failed, '{}'));
  delete from public.push_subs where fails >= 5;
  get diagnostics n_fail = row_count;
  return jsonb_build_object('supprimes', n_gone, 'abandonnes', n_fail);
end $$;
revoke all on function public.sg_push_due(timestamptz), public.sg_push_done(bigint[], bigint[], bigint[]) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.sg_push_due(timestamptz), public.sg_push_done(bigint[], bigint[], bigint[]) to service_role;
    grant select, insert, update, delete on public.push_subs, public.push_sent to service_role;
  end if;
end $$;

-- Chiffres pour l'équipe : appareils actifs et envois des 7 derniers jours
create or replace function public.sg_push_admin() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return jsonb_build_object('devices', (select count(*) from public.push_subs), 'members', (select count(distinct user_id) from public.push_subs),
    'sent7', (select count(*) from public.push_sent where at > now() - interval '7 days'),
    'nudge_off', (select count(*) from public.private_profiles where settings->>'notifNudge' = '0'));
end $$;
revoke all on function public.sg_push_admin() from public, anon;
grant execute on function public.sg_push_admin() to authenticated;

-- Envoi toutes les 5 minutes. Il faut pg_net, et deux secrets dans le coffre (Vault) : l'adresse de la fonction
-- (« sg_push_url ») et le mot de passe partagé avec elle (« sg_push_cron ») : voir supabase/LISEZMOI.md.
-- Sans eux, rien n'est programmé et le reste du site fonctionne normalement.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net')
     and exists (select 1 from pg_namespace where nspname = 'vault')
     and (select count(*) from vault.decrypted_secrets where name in ('sg_push_url', 'sg_push_cron')) = 2 then
    perform cron.schedule('sg-push', '*/5 * * * *', $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'sg_push_url'),
        headers := jsonb_build_object('Content-Type', 'application/json',
                                      'x-sg-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'sg_push_cron')),
        body := '{}'::jsonb, timeout_milliseconds := 25000)
    $job$);
  else
    raise notice 'Notifications : envoi pas encore programmé (pg_net et les secrets sg_push_url / sg_push_cron du Vault, voir supabase/LISEZMOI.md).';
  end if;
exception when others then
  raise notice 'Notifications : envoi pas programmé (%).', sqlerrm;
end $$;

-- ---------- Toi, administrateur ---------------------------------------------------------
-- Après t'être inscrit sur le site, relance seulement cette ligne en remplaçant l'adresse :
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'ton-adresse@exemple.be');

-- ---------- Modération depuis le signalement (09/12/2026) ----------
-- Retour de l'exploitant : un signalement pouvait être marqué « Traité » sans rien changer au contenu, le membre qui avait
-- signalé lisait alors « l'équipe a pris une mesure », et le signalement disparaissait sans historique.
-- Désormais :
--  * un signalement ne se ferme que par une décision (effacer, verrouiller, avertir, suspendre), par « aucune action »
--    (classé sans suite) ou par « contenu déjà retiré » ; plus aucune mise à jour directe de la table depuis le site ;
--  * chaque signalement garde la suite donnée (decision_id, outcome) et qui de l'équipe l'a décidée ;
--  * l'équipe voit le contenu signalé là où il apparaît (fiche, sortie, groupe) et l'efface en un geste depuis le signalement ;
--  * historique complet des signalements (12 mois) ; un signalement clos peut être rouvert.
alter table public.reports add column if not exists decision_id bigint references public.moderation_decisions on delete set null;
alter table public.reports add column if not exists decided_by uuid references public.profiles on delete set null;
alter table public.reports add column if not exists outcome text;
alter table public.reports drop constraint if exists reports_outcome_check;
alter table public.reports add constraint reports_outcome_check check (outcome is null or outcome in ('action','none','gone','legacy'));
-- Anciens signalements clos : reliés à la décision prise au même moment sur le même membre, sinon « clos sans décision »
update public.reports r set decision_id = d.id, outcome = 'action'
  from public.moderation_decisions d
 where r.status = 'done' and r.outcome is null and r.decision_id is null and d.user_id = r.target
   and r.decided_at is not null and abs(extract(epoch from d.created_at - r.decided_at)) < 5;
update public.reports set outcome = case when status = 'dismissed' then 'none' else 'legacy' end where status <> 'open' and outcome is null;

-- Le site ne modifie plus jamais un signalement directement (fin du bouton « Traité ») : tout passe par sg_mod_act
drop policy if exists "signalements : traiter" on public.reports;
revoke update on public.reports from authenticated;

alter table public.moderation_log drop constraint if exists moderation_log_action_check;
alter table public.moderation_log add constraint moderation_log_action_check
  check (action in ('erase','lock','warn','suspend','lift','dismiss','gone','reopen','contest','uphold','revert','words'));

-- Décision de l'équipe. Nouveautés : p_reports (les signalements que la décision règle ; vide = tous les signalements
-- ouverts sur ce membre, comme depuis la fiche), p_lock_days (effacer ET bloquer le champ 7, 30 ou 90 jours en un geste),
-- action « gone » (contenu déjà retiré ou corrigé par le membre : le signalement est clos sans mesure).
drop function if exists public.sg_mod_act(uuid, text, text, text, text, text, int, boolean);
create or replace function public.sg_mod_act(p_user uuid, p_action text, p_item text default 'compte', p_motif text default 'autre',
  p_note text default '', p_ref text default '', p_days int default 0, p_cancel boolean default false,
  p_reports bigint[] default null, p_lock_days int default 0)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_removed jsonb; v_until timestamptz; v_path text; v_dec bigint; v_lock bigint; v_n int := 0; v_rows int := 0;
        v_note text := left(btrim(coalesce(p_note, '')), 500); v_item text := coalesce(p_item, 'compte'); v_lu timestamptz; v_tag text;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  if p_user = auth.uid() then raise exception 'Pas sur ton propre compte' using errcode = 'check_violation'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'Membre introuvable' using errcode = 'check_violation'; end if;
  if p_action not in ('erase','lock','warn','suspend','lift','dismiss','gone') then raise exception 'Action inconnue' using errcode = 'check_violation'; end if;
  if p_motif not in ('obscene','haine','harcelement','image','faux','pub','danger','autre') then raise exception 'Motif inconnu' using errcode = 'check_violation'; end if;
  if p_action in ('warn','suspend') and char_length(v_note) < 5 then raise exception 'Écris la raison montrée au membre' using errcode = 'check_violation'; end if;
  if p_reports is not null and exists (select 1 from unnest(p_reports) x(id) left join public.reports r on r.id = x.id where r.id is null or r.target <> p_user) then
    raise exception 'Signalement d''un autre membre' using errcode = 'check_violation'; end if;
  if p_action in ('dismiss','gone') and not exists (select 1 from public.reports r where r.target = p_user and r.status = 'open'
       and (p_reports is null or r.id = any(p_reports))) then
    raise exception 'Aucun signalement ouvert à clore' using errcode = 'check_violation'; end if;
  if p_action = 'erase' then
    if v_item = 'look' then
      select jsonb_build_object('look', settings->>'look') into v_removed from public.private_profiles where id = p_user and coalesce(settings->>'look', '') <> '';
      update public.private_profiles set settings = settings - 'look' where id = p_user and coalesce(settings->>'look', '') <> '';
    elsif v_item = 'prenom' then
      select jsonb_build_object('prenom', prenom) into v_removed from public.profiles where id = p_user and prenom <> 'Membre';
      update public.profiles set prenom = 'Membre' where id = p_user and prenom <> 'Membre';
    elsif v_item = 'nom' then
      select jsonb_build_object('nom', nom) into v_removed from public.private_profiles where id = p_user and nom <> '';
      update public.private_profiles set nom = '' where id = p_user and nom <> '';
    elsif v_item = 'photo' then
      select photo_path into v_path from public.profiles where id = p_user and photo_path is not null;
      update public.profiles set photo_path = null where id = p_user and photo_path is not null;
      v_removed := jsonb_build_object('photo', true);   -- l'image elle-même n'est pas copiée : seul l'effacement est noté
    elsif v_item = 'message' then
      delete from public.messages where id::text = p_ref and user_id = p_user returning jsonb_build_object('message', body, 'ride', ride_id) into v_removed;
    elsif v_item = 'groupe' then
      select jsonb_build_object('ride', id, 'nom', nom, 'rdv', rdv, 'adr', adr) into v_removed from public.rides where id::text = p_ref and leader = p_user;
      update public.rides set nom = '', rdv = '', adr = '' where id::text = p_ref and leader = p_user;
    elsif v_item = 'etiquette' then
      -- photo d'étiquette d'un groupe (20/12/2026) : retirée de tous les groupes du membre qui l'utilisent ; le site efface ensuite le fichier
      select tag_path into v_tag from public.rides where id::text = p_ref and leader = p_user and tag_path is not null;
      update public.rides set tag_path = null where leader = p_user and tag_path = v_tag;
      v_removed := case when v_tag is not null then jsonb_build_object('etiquette', true, 'ride', p_ref) end;   -- l'image n'est pas copiée
    elsif v_item = 'rdv' then
      delete from public.rdv_spots where id::text = p_ref and author = p_user returning jsonb_build_object('rdv', ville || ' · ' || spot) into v_removed;
    elsif v_item = 'legende' then
      select jsonb_build_object('legende', caption, 'id', id) into v_removed from public.photo_contest where id::text = p_ref and user_id = p_user and caption <> '';
      update public.photo_contest set caption = '' where id::text = p_ref and user_id = p_user;
    else raise exception 'Élément inconnu' using errcode = 'check_violation';
    end if;
    get diagnostics v_rows = row_count;
    if v_rows = 0 or v_removed is null then raise exception 'Rien à effacer (déjà retiré ?)' using errcode = 'check_violation'; end if;
  elsif p_action = 'lock' then
    if v_item not in ('look','prenom','photo','messages','publier') then raise exception 'Champ inconnu' using errcode = 'check_violation'; end if;
    v_until := now() + make_interval(days => case when p_days in (7, 30, 90) then p_days else 30 end);
    insert into public.field_locks (user_id, field, until) values (p_user, v_item, v_until)
    on conflict (user_id, field) do update set until = excluded.until, created_at = now();
  elsif p_action = 'suspend' then
    v_item := 'compte';
    v_n := public.sg_admin_hold(p_user, true, left(v_note, 300), coalesce(p_cancel, false));
    v_until := case when p_days in (7, 30, 90) then now() + make_interval(days => p_days) end;
    update public.account_holds set until = v_until where user_id = p_user;
  elsif p_action = 'lift' then
    v_item := 'compte';
    delete from public.account_holds where user_id = p_user;
    delete from public.field_locks where user_id = p_user;
  else
    v_item := case when p_action = 'gone' then v_item else 'compte' end;
  end if;
  if p_action not in ('dismiss','gone') then
    insert into public.moderation_decisions (user_id, action, item, motif, note, until, removed)
    values (p_user, p_action, v_item, p_motif, v_note, v_until, v_removed) returning id into v_dec;
  end if;
  -- Effacer ET bloquer le champ (pour que le texte ne revienne pas le lendemain) : deuxième décision, montrée elle aussi au membre
  if p_action = 'erase' and coalesce(p_lock_days, 0) in (7, 30, 90) and v_item in ('look','prenom','photo') then
    v_lu := now() + make_interval(days => p_lock_days);
    insert into public.field_locks (user_id, field, until) values (p_user, v_item, v_lu)
    on conflict (user_id, field) do update set until = excluded.until, created_at = now();
    insert into public.moderation_decisions (user_id, action, item, motif, note, until)
    values (p_user, 'lock', v_item, p_motif, v_note, v_lu) returning id into v_lock;
    insert into public.moderation_log (admin_id, target, action, item, motif, note, until, decision_id)
    values (auth.uid(), p_user, 'lock', v_item, p_motif, v_note, v_lu, v_lock);
  end if;
  -- Signalements réglés par cette décision : la suite donnée et qui l'a décidée restent sur le signalement
  update public.reports set status = case when p_action in ('dismiss','gone') then 'dismissed' else 'done' end, decided_at = now(),
         decision_id = v_dec, decided_by = auth.uid(), reporter_seen = (reporter = target),
         outcome = case p_action when 'dismiss' then 'none' when 'gone' then 'gone' else 'action' end
   where target = p_user and status = 'open' and (p_reports is null or id = any(p_reports));
  get diagnostics v_rows = row_count;
  insert into public.moderation_log (admin_id, target, action, item, motif, note, removed, until, decision_id, reports)
  values (auth.uid(), p_user, p_action, v_item, p_motif, v_note, v_removed, v_until, v_dec, v_rows);
  return jsonb_build_object('decision', v_dec, 'lock', v_lock, 'path', v_path, 'tag', v_tag, 'reports', v_rows, 'cancelled', v_n);
end $$;
revoke all on function public.sg_mod_act(uuid, text, text, text, text, text, int, boolean, bigint[], int) from public, anon;
grant execute on function public.sg_mod_act(uuid, text, text, text, text, text, int, boolean, bigint[], int) to authenticated;

-- Équipe : signalements avec le contenu en cause tel qu'il est maintenant, là où il apparaît.
--  p_scope = 'open' : la file à traiter (le plus ancien d'abord) ; 'all' : l'historique des 12 mois (le plus récent d'abord).
-- Messages : seulement ceux de la personne visée dans le groupe cité par le signalement (pas de lecture des conversations).
create or replace function public.sg_mod_reports(p_scope text default 'open', p_limit int default 200) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  return coalesce((select jsonb_agg(x order by case when p_scope = 'open' then extract(epoch from x.created_at) else -extract(epoch from x.created_at) end) from (
    select r.id, r.created_at, r.status, r.outcome, r.item, r.motif, r.reason, r.ref, r.decided_at,
           r.reporter = r.target as auto, case when r.reporter = r.target then null else q.prenom || ' ' || q.initiale end as by,
           r.target, p.prenom || ' ' || p.initiale as who, p.id = auth.uid() as self,
           jsonb_build_object('prenom', p.prenom, 'nom', f.nom, 'look', coalesce(f.settings->>'look', ''), 'photo_path', p.photo_path) as now,
           (select jsonb_build_object('id', g.id, 'title', coalesce(nullif(g.nom, ''), public.sg_place_name(g.lieu)), 'jour', g.jour, 'sport', g.sport,
                   'leader', g.leader = r.target, 'nom', g.nom, 'rdv', g.rdv, 'adr', g.adr, 'tag', g.tag_path)
              from public.rides g where g.id::text = r.ref) as ride,
           case when r.item = 'message' and r.status = 'open' then coalesce((select jsonb_agg(m order by m.created_at desc) from (
               select m.id, m.body, m.created_at from public.messages m
                where m.user_id = r.target and (m.ride_id::text = r.ref   -- et les sorties précédentes dont la discussion continue
                   or m.ride_id in (select public.sg_chain_up(case when r.ref ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then r.ref::uuid end)))
                order by m.created_at desc limit 5) m), '[]'::jsonb) end as messages,
           (select jsonb_build_object('action', d.action, 'item', d.item, 'note', d.note, 'until', d.until, 'removed', d.removed, 'appeal_status', d.appeal_status)
              from public.moderation_decisions d where d.id = r.decision_id) as decision,
           a.prenom || ' ' || a.initiale as decided_by
      from public.reports r
      join public.profiles p on p.id = r.target join public.private_profiles f on f.id = r.target
      left join public.profiles q on q.id = r.reporter left join public.profiles a on a.id = r.decided_by
     where (p_scope = 'open' and r.status = 'open') or (p_scope <> 'open' and r.created_at > now() - interval '12 months')
     order by case when p_scope = 'open' then r.created_at end asc, r.created_at desc
     limit least(greatest(coalesce(p_limit, 200), 1), 500)) x), '[]'::jsonb);
end $$;
revoke all on function public.sg_mod_reports(text, int) from public, anon;
grant execute on function public.sg_mod_reports(text, int) to authenticated;

-- Équipe : rouvrir un signalement clos (par exemple clos avec l'ancien bouton « Traité » sans rien changer)
create or replace function public.sg_mod_reopen(p_report bigint) returns void
language plpgsql security definer set search_path = public as $$
declare r public.reports;
begin
  if auth.uid() is null or not public.is_admin() then raise exception 'Réservé à l''équipe' using errcode = 'insufficient_privilege'; end if;
  select * into r from public.reports where id = p_report and status <> 'open' for update;
  if r.id is null then raise exception 'Signalement introuvable ou déjà ouvert' using errcode = 'check_violation'; end if;
  if r.target = auth.uid() then raise exception 'Pas sur ton propre compte' using errcode = 'check_violation'; end if;
  update public.reports set status = 'open', decided_at = null, decision_id = null, decided_by = null, outcome = null,
         reporter_seen = (reporter = target) where id = r.id;
  insert into public.moderation_log (admin_id, target, action, item, motif, note, reports)
  values (auth.uid(), r.target, 'reopen', r.item, r.motif, 'Signalement n° ' || r.id || ' rouvert', 1);
end $$;
revoke all on function public.sg_mod_reopen(bigint) from public, anon;
grant execute on function public.sg_mod_reopen(bigint) to authenticated;

-- Membre qui a signalé : la suite exacte (mesure prise, classé sans suite, contenu déjà retiré, examiné)
create or replace function public.sg_mod_inbox() returns jsonb
language sql stable security definer set search_path = public as $$
  select case when auth.uid() is null or not public.sg_aal_ok() then null else jsonb_build_object(
    'decisions', coalesce((select jsonb_agg(x order by x.created_at) from (
        select d.id, d.action, d.item, d.motif, d.note, d.until, d.created_at, d.appeal_status, d.appeal_at, d.appeal_reply,
               d.appeal_status = 'none' and d.action <> 'lift' and d.created_at > now() - interval '6 months' as can_appeal
          from public.moderation_decisions d
         where d.user_id = auth.uid() and (d.seen_at is null or d.appeal_status = 'pending')) x), '[]'::jsonb),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'status', r.status, 'outcome', r.outcome, 'created_at', r.created_at) order by r.created_at)
          from public.reports r where r.reporter = auth.uid() and r.reporter <> r.target and r.status <> 'open' and not r.reporter_seen), '[]'::jsonb)) end
$$;
revoke all on function public.sg_mod_inbox() from public, anon;
grant execute on function public.sg_mod_inbox() to authenticated;

-- Le membre qui signale ne choisit pas non plus la suite donnée, la décision liée ni qui l'a décidée
create or replace function public.sg_check_report() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.decision_id := null; new.decided_by := null; new.outcome := null; new.decided_at := null; new.status := 'open'; new.created_at := now();
  if coalesce(current_setting('sg.auto_report', true), '') = '1' then   -- signalement automatique de la liste noire (sg_word_flag)
    new.reporter_seen := true; return new; end if;
  new.reporter := auth.uid(); new.reporter_seen := false;
  new.ref := left(coalesce(new.ref, ''), 60);
  if new.reporter = new.target then raise exception 'Signalement impossible' using errcode = 'check_violation'; end if;
  if (select count(*) from public.reports where reporter = new.reporter and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Trop de signalements aujourd''hui' using errcode = 'check_violation'; end if;
  return new;
end $$;

-- ---------- Relance par e-mail des comptes endormis (16/12/2026) ----------
-- Demande de Martin : relancer les membres qui ne passent plus. Au plus deux e-mails par période d'absence :
--   1. après 3 semaines sans visite (entre le 21e et le 59e jour) ;
--   2. après 2 mois sans visite (entre le 60e et le 89e jour), seulement si le 1er est parti pendant cette absence.
-- Après 90 jours, plus rien : on ne relance jamais jusqu'à la purge des comptes inactifs (3 ans, sg_purge).
-- Une visite remet le compteur à zéro. Base légale : article 13.2 de la directive ePrivacy (art. XII.13 CDE et
-- arrêté royal du 4 avril 2003) : membre inscrit, service semblable, case « M'écrire si je ne passe plus » montrée
-- et décochable à l'inscription et dans Mon profil (réglage mailBack), lien de désinscription en un clic dans chaque
-- e-mail (sans connexion). Un membre inscrit avant ce réglage n'en reçoit pas tant qu'il ne l'a pas coché lui-même.
-- Pas de relance non plus si le membre a refusé les relances du jeudi (notifNudge = 0), si son compte est en pause,
-- si son e-mail n'est pas confirmé ou s'il a déjà une sortie prévue.
-- Envoi : fonction Edge « mail-nudge » (SMTP OVH), appelée toutes les heures par pg_cron (sg_mail_due / sg_mail_done).
create table if not exists public.member_activity (
  user_id    uuid primary key references public.profiles on delete cascade,
  last_visit date not null default public.sg_today(),          -- dernier jour où le membre a ouvert le site connecté
  stop_token text not null unique default (md5(gen_random_uuid()::text) || md5(gen_random_uuid()::text)),  -- lien « ne plus m'écrire »
  mail1_at   timestamptz,                                       -- dernière relance « 3 semaines »
  mail2_at   timestamptz                                        -- dernière relance « 2 mois »
);
alter table public.member_activity enable row level security;
revoke all on public.member_activity from anon, authenticated;
-- Le membre voit ses dates (droit d'accès) ; jamais le jeton, qui ne sert qu'au lien de l'e-mail
drop policy if exists "activité : soi" on public.member_activity;
create policy "activité : soi" on public.member_activity for select to authenticated using (user_id = auth.uid() and public.sg_aal_ok());
grant select (user_id, last_visit, mail1_at, mail2_at) on public.member_activity to authenticated;

-- Visite du jour : appelée au chargement du site par un membre connecté (au plus une écriture par jour)
create or replace function public.sg_seen() returns date
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté' using errcode = 'insufficient_privilege'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then return null; end if;
  insert into public.member_activity as a (user_id, last_visit) values (auth.uid(), public.sg_today())
  on conflict (user_id) do update set last_visit = excluded.last_visit where a.last_visit < excluded.last_visit;
  return public.sg_today();
end $$;
revoke all on function public.sg_seen() from public, anon;
grant execute on function public.sg_seen() to authenticated;

-- « Ne plus m'écrire » depuis l'e-mail, sans se connecter : le jeton secret (64 caractères) suffit, et ne fait que couper
create or replace function public.sg_mail_stop(p_token text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{64}$' then return false; end if;
  select user_id into v from public.member_activity where stop_token = p_token;
  if v is null then return false; end if;
  update public.private_profiles set settings = jsonb_set(coalesce(settings, '{}'::jsonb), '{mailBack}', 'false'::jsonb) where id = v;
  return true;
end $$;
revoke all on function public.sg_mail_stop(text) from public;
grant execute on function public.sg_mail_stop(text) to anon, authenticated;

-- Qui relancer maintenant (appelée par la fonction d'envoi avec la clé serveur, jamais par un membre).
-- Rien n'est marqué ici : sg_mail_done marque seulement les e-mails réellement partis. p_now : pour les tests.
create or replace function public.sg_mail_due(p_now timestamptz default null, p_limit int default 40)
returns table (user_id uuid, email text, lang text, step int, sport text, token text, n_groups int, n_rdv int)
language plpgsql security definer set search_path = public as $$
declare
  v_now timestamptz := coalesce(p_now, now());
begin
  if auth.uid() is not null or coalesce(auth.jwt()->>'role', '') in ('anon', 'authenticated') then
    raise exception 'Réservé au serveur' using errcode = 'insufficient_privilege';
  end if;
  if p_now is not null and p_now <> now() and current_setting('sg.push_test', true) is distinct from 'on' then
    raise exception 'p_now réservé aux tests' using errcode = 'insufficient_privilege';
  end if;
  -- en journée seulement (9 h - 19 h, à l'heure du membre), jamais le dimanche
  return query
  with c as (
    select a.user_id, z.today, u.email::text as email, p.lang, a.stop_token,
           case when 'velo' = any(p.sports) then 'velo' when 'padel' = any(p.sports) then 'padel' else coalesce(p.sports[1], 'velo') end as sport,
           case
             when a.last_visit <= z.today - 60 and a.last_visit > z.today - 90
                  and a.mail1_at is not null and (a.mail1_at at time zone z.tz)::date > a.last_visit
                  and (a.mail2_at is null or (a.mail2_at at time zone z.tz)::date <= a.last_visit) then 2
             when a.last_visit <= z.today - 21 and a.last_visit > z.today - 60
                  and (a.mail1_at is null or (a.mail1_at at time zone z.tz)::date <= a.last_visit) then 1
           end as step
      from public.member_activity a
      join public.profiles p on p.id = a.user_id
      cross join lateral public.sg_local(p.region, v_now) z
      join public.private_profiles pp on pp.id = a.user_id
      join auth.users u on u.id = a.user_id
     where z.hm between time '09:00' and time '19:00' and extract(isodow from z.loc) <> 7
       and coalesce(pp.settings->>'mailBack', 'false') = 'true'
       and coalesce(pp.settings->>'notifNudge', '1') <> '0'
       and u.email_confirmed_at is not null and coalesce(u.email, '') <> ''
       and not exists (select 1 from public.account_holds h where h.user_id = a.user_id and (h.until is null or h.until > v_now))
       and not exists (select 1 from public.demo_users d where d.id = a.user_id)
       and not exists (select 1 from public.ride_members m join public.rides r on r.id = m.ride_id
                        where m.user_id = a.user_id and not r.cancelled and r.jour >= z.today)
       and not exists (select 1 from public.rdv_responses x where x.user_id = a.user_id and x.resp in ('yes', 'maybe') and x.jour >= z.today)
  )
  select c.user_id, c.email, c.lang, c.step, c.sport, c.stop_token,
         (select count(*)::int from public.rides r where r.sport = c.sport and not r.cancelled and coalesce(r.vis, 0) = 0
             and r.jour between c.today and c.today + 7),
         (select count(*)::int from public.rdv_spots s where s.sport = c.sport)
    from c where c.step is not null
   order by c.step desc, c.user_id
   limit greatest(1, least(coalesce(p_limit, 40), 100));
end $$;

-- Compte rendu : les relances réellement envoyées
create or replace function public.sg_mail_done(p_users uuid[], p_steps int[]) returns int
language plpgsql security definer set search_path = public as $$
declare n int := 0; i int;
begin
  if auth.uid() is not null or coalesce(auth.jwt()->>'role', '') in ('anon', 'authenticated') then
    raise exception 'Réservé au serveur' using errcode = 'insufficient_privilege';
  end if;
  for i in 1 .. coalesce(array_length(p_users, 1), 0) loop
    if p_steps[i] = 1 then update public.member_activity set mail1_at = now() where user_id = p_users[i];
    elsif p_steps[i] = 2 then update public.member_activity set mail2_at = now() where user_id = p_users[i]; end if;
    n := n + 1;
  end loop;
  return n;
end $$;
revoke all on function public.sg_mail_due(timestamptz, int), public.sg_mail_done(uuid[], int[]) from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.sg_mail_due(timestamptz, int), public.sg_mail_done(uuid[], int[]), public.sg_mail_stop(text) to service_role;
  end if;
end $$;

-- Purge : un compte reste « actif » tant que le membre visite le site, même sans se reconnecter (session gardée) ;
-- la règle des 3 ans de sg_purge compte donc aussi la dernière visite (sg_last_activity).
create or replace function public.sg_last_activity(p uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select (a.last_visit::timestamp at time zone 'Europe/Brussels') from public.member_activity a where a.user_id = p $$;
revoke all on function public.sg_last_activity(uuid) from public, anon, authenticated;

-- Relances : une fois par heure. Il faut pg_net et deux secrets dans le coffre (Vault) : l'adresse de la fonction
-- (« sg_mail_url ») et le mot de passe partagé (« sg_mail_cron ») : voir supabase/LISEZMOI.md.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') and exists (select 1 from pg_extension where extname = 'pg_net')
     and exists (select 1 from pg_namespace where nspname = 'vault')
     and (select count(*) from vault.decrypted_secrets where name in ('sg_mail_url', 'sg_mail_cron')) = 2 then
    perform cron.schedule('sg-mail-nudge', '7 * * * *', $job$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'sg_mail_url'),
        headers := jsonb_build_object('Content-Type', 'application/json',
                                      'x-sg-cron', (select decrypted_secret from vault.decrypted_secrets where name = 'sg_mail_cron')),
        body := '{}'::jsonb, timeout_milliseconds := 60000)
    $job$);
  else
    raise notice 'Relances par e-mail : envoi pas encore programmé (pg_net et les secrets sg_mail_url / sg_mail_cron du Vault, voir supabase/LISEZMOI.md).';
  end if;
exception when others then
  raise notice 'Relances par e-mail : envoi pas programmé (%).', sqlerrm;
end $$;

-- ---------- Inviter quelqu'un dans un groupe précis par un lien (16/12/2026) ----------
-- Demande de Martin : un participant partage un lien (WhatsApp, SMS…) vers SA sortie. La personne qui l'ouvre :
--   * sans compte : voit un aperçu (sport, nom du groupe, jour, heure, commune, nombre de places, prénom de qui l'invite),
--     jamais le nom des participants, et une courte présentation du site ; elle crée son compte ou se connecte ;
--   * connectée : est ajoutée au groupe (c'est elle qui a ouvert le lien), puis voit tout de suite un récapitulatif
--     (type de sortie, groupe, jour, heure, lieu, participants) avec le bouton « Sortez-moi du groupe ».
-- Refusé sans rien dire de plus si : sortie annulée, déjà partie, complète, ou si l'invité et un participant s'évitent.
-- Le lien vaut jusqu'au départ ; il est effacé avec la sortie (et 30 jours après sa fin, sg_purge).
create table if not exists public.ride_links (
  token      text primary key check (token ~ '^[0-9a-f]{32}$'),
  ride_id    uuid not null references public.rides on delete cascade,
  inviter    uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  unique (ride_id, inviter)
);
alter table public.ride_links enable row level security;
revoke all on public.ride_links from anon, authenticated;   -- tout passe par les fonctions ci-dessous

-- Mon lien pour cette sortie (créé une fois, puis toujours le même). Réservé aux participants, avant le départ.
create or replace function public.sg_ride_link(p_ride uuid) returns text
language plpgsql security definer set search_path = public as $$
declare r public.rides; t text;
begin
  if auth.uid() is null or not public.sg_aal_ok() then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  select * into r from public.rides where id = p_ride;
  if r.id is null or not exists (select 1 from public.ride_members m where m.ride_id = p_ride and m.user_id = auth.uid()) then
    raise exception 'Réservé aux participants' using errcode = 'insufficient_privilege'; end if;
  if r.cancelled or (r.jour + r.heure) at time zone r.tz < now() then
    raise exception 'Sortie terminée ou annulée' using errcode = 'check_violation'; end if;
  select token into t from public.ride_links where ride_id = p_ride and inviter = auth.uid();
  if t is null then
    t := md5(gen_random_uuid()::text);
    insert into public.ride_links (token, ride_id, inviter) values (t, p_ride, auth.uid());
  end if;
  return t;
end $$;

-- Aperçu d'un lien, même sans compte : jamais le nom des participants
create or replace function public.sg_ride_link_info(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare l public.ride_links; r public.rides; n int; who text; code text;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return null; end if;
  select * into l from public.ride_links where token = p_token;
  if l.token is null then return null; end if;
  select * into r from public.rides where id = l.ride_id;
  select count(*) into n from public.ride_members where ride_id = r.id;
  select p.prenom || case when coalesce(p.initiale, '') <> '' then ' ' || p.initiale else '' end, p.ref_code into who, code
    from public.profiles p where p.id = l.inviter;
  return jsonb_build_object('ride', r.id, 'sport', r.sport, 'nom', r.nom, 'jour', r.jour, 'heure', to_char(r.heure, 'HH24:MI'),
    'lieu', r.lieu, 'tz', r.tz, 'n', n, 'max', r.max, 'by', who, 'ref', code,
    'state', case when r.cancelled then 'cancelled' when (r.jour + r.heure) at time zone r.tz < now() then 'started'
                  when n >= r.max then 'full' else 'open' end);
end $$;

-- Ouvrir le lien en étant connecté : la personne est ajoutée au groupe (ou y était déjà)
create or replace function public.sg_ride_link_join(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); l public.ride_links; r public.rides; n int;
begin
  if me is null or not public.sg_aal_ok() then raise exception 'Connexion requise' using errcode = 'insufficient_privilege'; end if;
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return jsonb_build_object('state', 'invalid'); end if;
  select * into l from public.ride_links where token = p_token;
  if l.token is null then return jsonb_build_object('state', 'invalid'); end if;
  select * into r from public.rides where id = l.ride_id for update;
  if exists (select 1 from public.ride_members where ride_id = r.id and user_id = me) then
    return jsonb_build_object('state', 'already', 'ride', r.id, 'sport', r.sport); end if;
  if r.cancelled then return jsonb_build_object('state', 'cancelled', 'sport', r.sport); end if;
  if (r.jour + r.heure) at time zone r.tz < now() then return jsonb_build_object('state', 'started', 'sport', r.sport); end if;
  select count(*) into n from public.ride_members where ride_id = r.id;
  if n >= r.max then return jsonb_build_object('state', 'full', 'sport', r.sport); end if;
  -- personne qui s'évite (dans un sens ou dans l'autre) entre l'invité et un participant : refus, sans dire qui
  if exists (select 1 from public.lists x join public.ride_members m on m.ride_id = r.id
              where x.kind = 'block' and ((x.owner = me and x.target = m.user_id) or (x.owner = m.user_id and x.target = me)))
     or exists (select 1 from public.account_holds h where h.user_id = me and (h.until is null or h.until > now())) then
    return jsonb_build_object('state', 'refused', 'sport', r.sport); end if;
  -- sortie sur invitation : le lien d'un participant vaut invitation
  if r.vis = 1 then
    insert into public.ride_invites (ride_id, user_id) values (r.id, me) on conflict (ride_id, user_id) do update set declined = false;
  end if;
  perform set_config('sg.add_friend', '1', true);   -- « ajouté par » = la personne qui a partagé le lien
  insert into public.ride_members (ride_id, user_id, added_by) values (r.id, me, l.inviter);
  perform set_config('sg.add_friend', '', true);
  return jsonb_build_object('state', 'joined', 'ride', r.id, 'sport', r.sport);
end $$;
revoke all on function public.sg_ride_link(uuid), public.sg_ride_link_info(text), public.sg_ride_link_join(text) from public;
grant execute on function public.sg_ride_link(uuid), public.sg_ride_link_join(text) to authenticated;
grant execute on function public.sg_ride_link_info(text) to anon, authenticated;

-- ---------- Visiteurs sans compte (19/12/2026) ----------------------------------------
-- La connexion n'est plus obligatoire pour regarder : un visiteur voit les sorties publiques à venir,
-- mais seulement ces colonnes. Ni chef de file, ni point de rendez-vous, ni adresse, ni coordonnées, ni parcours :
-- la commune suffit pour juger si une sortie l'intéresse ; le reste est visible une fois inscrit (membres connectés).
-- Placé en fin de fichier : toutes les colonnes existent, et le droit par table donné plus haut (ou par défaut par Supabase) est retiré.
revoke select on public.rides from anon;
grant select (id, sport, vis, nom, lieu, jour, heure, duree, allure, max, velo, nerv, deniv, meteo, virtuel, org, mods, fav_first,
              slot, cancelled, created_at, support, event_id, orphan_since, edited_at, edit_fields, open_start, creneaux,
              tz, pays, ville, starts_at) on public.rides to anon;

-- ---------- Photo d'étiquette d'un groupe (20/12/2026, demande de Martin) ----------------------------------
-- Le chef de file peut mettre sa propre photo sur le groupe qu'il crée, pour que les groupes habituels se reconnaissent
-- d'un coup d'œil dans les listes. Facultative, jamais mise par défaut. Le site la recadre en carré et la réenregistre
-- en JPEG 256 px (ce qui retire le GPS et l'appareil) avant l'envoi. Rangée dans le bucket privé « tags » sous
-- <id du chef de file>/tag-<horodatage>.jpg ; « Refaire ma dernière sortie » et « Reprendre une photo » réutilisent la même.
-- Vue des seuls membres connectés qui voient le groupe (jamais des visiteurs : colonne non accordée à anon, plus bas).
-- Conservation : retirée des sorties terminées depuis 90 jours (sg_purge) ; le chef de file la retire en un clic ; l'équipe peut l'effacer.
create index if not exists rides_tag_path on public.rides (tag_path) where tag_path is not null;
create or replace function public.sg_check_ride_tag() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.tag_path is null then return new; end if;   -- retirer la photo : toujours permis
  if tg_op = 'UPDATE' and new.tag_path is not distinct from old.tag_path then return new; end if;
  -- Seulement une photo rangée dans le dossier du chef de file (pas celle d'un autre membre)
  if new.tag_path !~ ('^' || new.leader::text || '/tag-[a-z0-9]{1,20}\.jpg$') then
    raise exception 'Photo d''étiquette invalide' using errcode = 'check_violation'; end if;
  perform public.sg_lock_raise('photo');   -- photo verrouillée par l'équipe : pas de nouvelle photo d'étiquette non plus
  return new;
end $$;
drop trigger if exists sg_check_ride_tag on public.rides;
create trigger sg_check_ride_tag before insert or update on public.rides for each row execute function public.sg_check_ride_tag();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tags', 'tags', false, 204800, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 204800, allowed_mime_types = array['image/jpeg'];
drop policy if exists "sg étiquettes lire" on storage.objects;
drop policy if exists "sg étiquettes ajouter" on storage.objects;
drop policy if exists "sg étiquettes remplacer" on storage.objects;
drop policy if exists "sg étiquettes supprimer" on storage.objects;
-- Lire : sa propre photo, celle d'une sortie que l'on voit (la règle RLS « sorties visibles » s'applique dans la sous-requête), l'équipe
create policy "sg étiquettes lire" on storage.objects for select to authenticated using (
  bucket_id = 'tags' and (
    (storage.foldername(storage.objects.name))[1] = auth.uid()::text
    or exists (select 1 from public.rides r where r.tag_path = storage.objects.name)
    or public.is_admin()));
create policy "sg étiquettes ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'tags' and (storage.foldername(name))[1] = auth.uid()::text and name ~ '^[0-9a-f-]{36}/tag-[a-z0-9]{1,20}\.jpg$');
create policy "sg étiquettes remplacer" on storage.objects for update to authenticated
  using (bucket_id = 'tags' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sg étiquettes supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'tags' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));

-- Modération : « etiquette » (photo d'étiquette d'un groupe) parmi les éléments que l'équipe peut effacer (sg_mod_act)
alter table public.moderation_decisions drop constraint if exists moderation_decisions_item_check;
alter table public.moderation_decisions add constraint moderation_decisions_item_check
  check (item in ('look','prenom','nom','photo','etiquette','message','groupe','rdv','legende','messages','publier','compte'));

-- ---------- Discussion reprise d'une sortie à l'autre (20/12/2026, choix de Martin) ----------------------------
-- « Refaire ma dernière sortie » enregistre la sortie d'origine (prev_ride). La page du groupe montre alors aussi la discussion
-- des sorties précédentes de la suite, pour qu'un groupe habituel garde sa discussion comme un groupe WhatsApp, mais
-- seulement à ceux qui ont fait partie de ces sorties (un nouveau venu ne lit pas ce qui s'est dit avant lui).
-- Conservation : 30 jours après la fin de la dernière sortie de la suite, 12 mois au plus (sg_purge).
create or replace function public.sg_chain_up(p_ride uuid) returns setof uuid
language sql stable security definer set search_path = public as $$
  with recursive up(id, prev, n) as (
    select r.id, r.prev_ride, 0 from public.rides r where r.id = p_ride
    union all
    select r.id, r.prev_ride, up.n + 1 from public.rides r join up on r.id = up.prev
     where up.n < 60 and public.sg_ride_end(r) > now() - interval '12 months')
  select id from up where n > 0
$$;
create or replace function public.sg_chain_end(p_ride uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  with recursive down(id, n) as (
    select p_ride, 0
    union all
    select r.id, down.n + 1 from public.rides r join down on r.prev_ride = down.id where down.n < 60)
  select max(public.sg_ride_end(r)) from down join public.rides r on r.id = down.id
$$;
revoke all on function public.sg_chain_up(uuid), public.sg_chain_end(uuid) from public, anon, authenticated;

-- La sortie d'origine : une sortie plus ancienne du même chef de file, même sport ; fixée à la publication, ne change plus
create or replace function public.sg_check_ride_prev() returns trigger
language plpgsql security definer set search_path = public as $$
declare o public.rides;
begin
  if tg_op = 'UPDATE' then new.prev_ride := old.prev_ride; return new; end if;
  if new.prev_ride is null then return new; end if;
  select * into o from public.rides where id = new.prev_ride;
  if o.id is null or o.leader is distinct from new.leader or o.sport <> new.sport or (o.jour, o.heure) >= (new.jour, new.heure) then
    new.prev_ride := null;   -- lien douteux : la sortie est publiée sans reprendre de discussion
  end if;
  return new;
end $$;
drop trigger if exists sg_check_ride_prev on public.rides;
create trigger sg_check_ride_prev before insert or update on public.rides for each row execute function public.sg_check_ride_prev();

-- Membre : les sorties précédentes d'une sortie dont il fait partie, seulement celles auxquelles il a lui-même participé
-- (il en lit déjà les messages : règle « lire les messages de ses groupes »)
create or replace function public.sg_ride_chain(p_ride uuid) returns table (id uuid, jour date)
language sql stable security definer set search_path = public as $$
  select r.id, r.jour from public.rides r
   where auth.uid() is not null and public.sg_is_member(p_ride)
     and r.id in (select public.sg_chain_up(p_ride))
     and exists (select 1 from public.ride_members m where m.ride_id = r.id and m.user_id = auth.uid())
   order by r.jour, r.heure
$$;
revoke all on function public.sg_ride_chain(uuid) from public, anon;
grant execute on function public.sg_ride_chain(uuid) to authenticated;

-- ---------- Ouverture mondiale : sorties et disponibilités déjà enregistrées (28/12/2026) ----------------
-- Donne ville, pays, fuseau et coordonnées (centre de la ville) à ce qui existe déjà. Relançable : ne touche que ce qui manque.
-- Les sorties passées restent sans coordonnées : sg_purge les efface exprès 30 jours après.
do $$ begin
  perform set_config('sg.sys', '1', true);
  update public.rides r set ville = left(public.sg_place_name(r.lieu), 60) where r.ville = '';
  update public.rides r set lat = l.lat, lng = l.lng from public.sg_legacy_places() l
   where l.k = r.lieu and r.lat is null and r.virtuel is null and r.jour >= public.sg_today() - 1;
  update public.dispos d set lat = l.lat, lng = l.lng from public.sg_legacy_places() l
   where l.k = d.lieu and d.lat is null and d.jour >= public.sg_today() - 1;
  perform set_config('sg.sys', '', true);
end $$;
