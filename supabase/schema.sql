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
  region      text not null default 'namur' check (char_length(region) <= 40),
  lang        text not null default 'fr' check (lang in ('fr','nl','en','de')),
  photo_path  text check (photo_path is null or char_length(photo_path) <= 120),
  photo_vis   smallint not null default 0 check (photo_vis between 0 and 2),  -- 0 tous, 1 déjà croisés, 2 personne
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

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.sg_today() returns date
language sql stable as $$ select (now() at time zone 'Europe/Brussels')::date $$;

-- Création automatique du profil à l'inscription (données envoyées par le formulaire)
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
          left(coalesce(nullif(m->>'region', ''), 'namur'), 40),
          case when m->>'lang' in ('fr','nl','en','de') then m->>'lang' else 'fr' end)
  on conflict (id) do nothing;
  if coalesce(m->>'ref', '') <> '' then
    select id into v_ref from public.profiles where ref_code = m->>'ref' and id <> new.id;
  end if;
  insert into public.private_profiles (id, nom, referred_by, settings)
  values (new.id, v_nom, v_ref, case when jsonb_typeof(m->'settings') = 'object' then m->'settings' else '{}'::jsonb end)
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
  lieu        text not null check (char_length(lieu) between 1 and 40),
  rdv         text not null default '' check (char_length(rdv) <= 120),
  adr         text not null default '' check (char_length(adr) <= 160),
  lat         double precision check (lat is null or lat between -90 and 90),
  lng         double precision check (lng is null or lng between -180 and 180),
  jour        date not null,
  heure       time not null,
  duree       numeric(3,1) not null check (duree between 0.5 and 12),
  allure      numeric(4,1) not null check (allure between 1 and 60),
  max         smallint not null check (max between 2 and 50),
  velo        text not null default 'route' check (char_length(velo) <= 20),
  nerv        smallint not null default 2 check (nerv between 0 and 4),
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
-- 0 = tout public, 1 = sur invitation (visible seulement du chef de file, des invités et des inscrits)
alter table public.rides add column if not exists vis smallint not null default 0 check (vis in (0,1));

create or replace function public.sg_ride_end(r public.rides) returns timestamptz
language sql immutable as $$ select ((r.jour + r.heure) at time zone 'Europe/Brussels') + r.duree * interval '1 hour' $$;

create or replace function public.sg_check_ride() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.leader := auth.uid();
    new.cancelled := false;
    if new.jour < public.sg_today() or new.jour > public.sg_today() + 30 then
      raise exception 'Date hors de la période autorisée' using errcode = 'check_violation';
    end if;
  else
    new.id := old.id; new.leader := old.leader; new.sport := old.sport; new.created_at := old.created_at;
    if (new.jour, new.heure) is distinct from (old.jour, old.heure) and auth.uid() is not null and not public.is_admin()
       and (new.jour < public.sg_today() or new.jour > public.sg_today() + 30) then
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
  if r.vis = 1 and not exists (select 1 from public.ride_invites i where i.ride_id = new.ride_id and i.user_id = new.user_id) then
    raise exception 'Sortie sur invitation' using errcode = 'check_violation';
  end if;
  if (r.jour + r.heure) at time zone 'Europe/Brussels' < now() then raise exception 'Sortie déjà partie' using errcode = 'check_violation'; end if;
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
  select exists (select 1 from public.rides r where r.id = p_ride and r.leader = auth.uid()) $$;

-- « Peut-être » : même contrôles qu'une inscription, sans prendre de place
create or replace function public.sg_check_maybe() returns trigger
language plpgsql security definer set search_path = public as $$
declare r public.rides;
begin
  select * into r from public.rides where id = new.ride_id;
  if r.id is null or r.cancelled or (r.jour + r.heure) at time zone 'Europe/Brussels' < now() then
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
  lieu     text not null check (char_length(lieu) <= 40),
  lat      double precision, lng double precision,
  allure   numeric(4,1),
  meteo    boolean not null default false,
  primary key (user_id, sport, jour, slot)
);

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
  if new.jour < public.sg_today() or new.jour > public.sg_today() + 7 then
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
  v_score := 70 + 2 * v_clean + case when v_guide then 3 else 0 end + 3 * v_ref;
  for i in 1..7 loop v_score := v_score - 10 * c[i]; end loop;
  v_score := greatest(0, least(100, round(v_score)));
  return jsonb_build_object(
    'score', v_score, 'n', v_n, 'cleanRides', v_clean, 'guide', coalesce(v_guide, false),
    'crit', (select jsonb_agg(greatest(0, 100 - round(15 * x))) from unnest(c) x),
    'lowCrit', v_low, 'lowRide', coalesce(v_low_ride, ''), 'reportDate', v_low_date,
    'lvl', case when v_n < 3 then 0 when v_score < 60 then 1 when v_score < 85 then 2 when v_score < 95 or v_n < 50 then 3 else 4 end);
end $$;
revoke all on function public.sg_trust_raw(uuid) from public, anon, authenticated;

create or replace function public.sg_my_trust() returns jsonb
language sql stable security definer set search_path = public as $$ select public.sg_trust_raw(auth.uid()) $$;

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
  select ride_id, count(*)::int from public.ride_members where ride_id = any(p_ids[1:500]) and public.sg_ride_visible(ride_id) group by ride_id
$$;

-- Sorties à masquer parce qu'un membre m'évite (sans dire qui)
create or replace function public.sg_hidden_rides(p_ids uuid[])
returns setof uuid
language sql stable security definer set search_path = public as $$
  select distinct m.ride_id from public.ride_members m
    join public.lists l on l.owner = m.user_id and l.target = auth.uid() and l.kind = 'block'
   where m.ride_id = any(p_ids[1:500])
$$;

-- Ma semaine : combien de membres sont dispos par jour et créneau, à moins de 30 km (des nombres, jamais des noms)
create or replace function public.sg_slot_counts(p_sport text, p_lat double precision, p_lng double precision, p_from date, p_to date)
returns table (jour date, slot smallint, n int)
language sql stable security definer set search_path = public as $$
  select d.jour, d.slot, count(distinct d.user_id)::int
    from public.dispos d
   where auth.uid() is not null and d.sport = p_sport and d.jour between p_from and least(p_to, p_from + 14)
     and d.lat is not null
     and 6371 * 2 * asin(sqrt(power(sin(radians(d.lat - p_lat) / 2), 2)
         + cos(radians(p_lat)) * cos(radians(d.lat)) * power(sin(radians(d.lng - p_lng) / 2), 2))) <= 30
     and not exists (select 1 from public.lists l where l.kind = 'block'
                      and ((l.owner = d.user_id and l.target = auth.uid()) or (l.owner = auth.uid() and l.target = d.user_id)))
   group by d.jour, d.slot
$$;

-- Répartition des allures cibles des membres pour un sport (nombres seulement)
create or replace function public.sg_pace_hist(p_sport text)
returns table (v int, n int)
language sql stable security definer set search_path = public as $$
  select round((cibles->>p_sport)::numeric)::int, count(*)::int from public.profiles
   where auth.uid() is not null and cibles ? p_sport and jsonb_typeof(cibles->p_sport) = 'number'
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
         where r.sport = p_sport and not r.cancelled and date_trunc('month', r.jour) = date_trunc('month', public.sg_today())
           and (select count(*) from public.ride_members m where m.ride_id = r.id) >= 2
         group by p.id, p.prenom, p.initiale order by 2 desc limit 5) x), '[]'::jsonb),
    'cup', coalesce((select jsonb_agg(x) from (
        select r.lieu as l, round(sum(r.allure * r.duree * (select count(*) from public.ride_members m where m.ride_id = r.id)))::int as km
          from public.rides r
         where r.sport = p_sport and not r.cancelled and r.virtuel is null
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
   where f.referred_by = auth.uid()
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
        select r.id, r.reason, r.created_at, p.prenom || ' ' || p.initiale as who, q.prenom || ' ' || q.initiale as by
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
  where s.sport = p_sport and s.approved and r.jour between public.sg_today() and public.sg_today() + 7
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
  if auth.uid() is null then return false; end if;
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

-- ---------- Photos de profil (stockage privé) ----------------------------------------
-- Le site recadre et réenregistre la photo en JPEG 320 px (ce qui retire le GPS et l'appareil) avant l'envoi.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', false, 307200, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 307200, allowed_mime_types = array['image/jpeg'];

drop policy if exists "sg avatars lire" on storage.objects;
drop policy if exists "sg avatars ajouter" on storage.objects;
drop policy if exists "sg avatars remplacer" on storage.objects;
drop policy if exists "sg avatars supprimer" on storage.objects;
create policy "sg avatars lire" on storage.objects for select to authenticated using (
  bucket_id = 'avatars' and (
    (storage.foldername(name))[1] = auth.uid()::text
    or exists (select 1 from public.profiles p where p.id::text = (storage.foldername(name))[1]
               and (p.photo_vis = 0 or (p.photo_vis = 1 and public.sg_met(p.id, auth.uid()))))));
create policy "sg avatars ajouter" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sg avatars remplacer" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "sg avatars supprimer" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------- Durées de conservation (politique de confidentialité, art. 5.1.e RGPD) ------
-- Exécutée chaque nuit par pg_cron. Les durées ici doivent rester identiques à celles du site.
create or replace function public.sg_purge() returns jsonb
language plpgsql security definer set search_path = public, auth as $$
declare n_msg int; n_rev int; n_rep int; n_disp int; n_resp int; n_loc int; n_inv int; n_acc int := 0;
begin
  -- messages de groupe : 30 jours après la fin de la sortie
  delete from public.messages m using public.rides r where r.id = m.ride_id and public.sg_ride_end(r) < now() - interval '30 days';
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
  get diagnostics n_inv = row_count;
  delete from public.ride_maybe x using public.rides r where r.id = x.ride_id and public.sg_ride_end(r) < now() - interval '30 days';
  -- comptes sans connexion depuis 3 ans (la photo éventuelle est à effacer du stockage par l'équipe)
  if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = 'last_sign_in_at') then
    execute $q$delete from auth.users u where coalesce(u.last_sign_in_at, u.created_at) < now() - interval '3 years'
               and not coalesce((select is_admin from public.profiles p where p.id = u.id), false)$q$;
    get diagnostics n_acc = row_count;
  end if;
  return jsonb_build_object('messages', n_msg, 'avis', n_rev, 'signalements', n_rep, 'dispos', n_disp,
                            'reponses_rdv', n_resp, 'lieux_effaces', n_loc, 'invitations', n_inv, 'comptes', n_acc);
end $$;
revoke all on function public.sg_purge() from public, anon, authenticated;

do $$ begin
  create extension if not exists pg_cron;
  perform cron.schedule('sg-purge', '17 3 * * *', 'select public.sg_purge()');
exception when others then
  raise notice 'pg_cron indisponible (%). Active-le dans Database > Extensions puis relance ce script.', sqlerrm;
end $$;

-- ---------- Toi, administrateur ---------------------------------------------------------
-- Après t'être inscrit sur le site, relance seulement cette ligne en remplaçant l'adresse :
-- update public.profiles set is_admin = true where id = (select id from auth.users where email = 'ton-adresse@exemple.be');
