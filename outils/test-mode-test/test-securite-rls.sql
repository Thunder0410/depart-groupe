-- Preuves de l'audit de sécurité (docs/conformite/audit-securite.md), rejouées sur la base de test.
-- psql -v ON_ERROR_STOP=1 -f test-securite-rls.sql  →  chaque ligne « OK … » doit s'afficher ; une attaque
-- qui réussit arrête le script avec « FAILLE … ». Tout est annulé à la fin (rollback).
begin;
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('a0000000-0000-0000-0000-000000000001','chef@t.be','{"prenom":"Chef"}', now()),
 ('a0000000-0000-0000-0000-000000000002','invite@t.be','{"prenom":"Invité"}', now()),
 ('a0000000-0000-0000-0000-000000000003','autre@t.be','{"prenom":"Autre"}', now()),
 ('a0000000-0000-0000-0000-000000000004','vieux@t.be','{"prenom":"Vieux"}', now() - interval '4 years');
insert into public.profiles(id,prenom) select id, raw_user_meta_data->>'prenom' from auth.users where email like '%@t.be' on conflict do nothing;

-- deux sorties privées du chef : l'invité n'est invité qu'à la première
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max,vis) values
 ('b0000000-0000-0000-0000-000000000001','velo','a0000000-0000-0000-0000-000000000001','namur',current_date+2,'09:00',2,28,10,1),
 ('b0000000-0000-0000-0000-000000000002','velo','a0000000-0000-0000-0000-000000000001','namur',current_date+3,'09:00',2,28,10,1);
insert into public.ride_invites(ride_id,user_id) values ('b0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002');

-- ---------- 1. Détournement d'invitation (corrigé le 30/11/2026) ----------
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
do $$ begin
  begin
    update public.ride_invites set ride_id = 'b0000000-0000-0000-0000-000000000002'
     where user_id = 'a0000000-0000-0000-0000-000000000002';
    raise exception 'FAILLE 1 : un invité a déplacé son invitation vers une autre sortie privée';
  exception when insufficient_privilege then raise notice 'OK 1 : seule la réponse (declined) est modifiable';
  end;
  if exists (select 1 from public.rides where id = 'b0000000-0000-0000-0000-000000000002') then
    raise exception 'FAILLE 1b : sortie privée visible sans invitation';
  end if;
  update public.ride_invites set declined = true where user_id = 'a0000000-0000-0000-0000-000000000002';
  raise notice 'OK 1c : l''invité peut toujours décliner';
end $$;

-- ---------- 2. Graphe social par sg_met (corrigé le 30/11/2026) ----------
reset role;
set local role anon;
do $$ begin
  begin
    perform public.sg_met('a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002');
    raise exception 'FAILLE 2 : un visiteur anonyme interroge qui a roulé avec qui';
  exception when insufficient_privilege then raise notice 'OK 2 : sg_met refusé aux visiteurs anonymes';
  end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
do $$ begin
  if public.sg_met('a0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002') then
    raise exception 'FAILLE 2b : un tiers obtient une réponse sur deux autres membres';
  end if;
  raise notice 'OK 2b : un membre ne peut interroger que ses propres rencontres';
end $$;

-- ---------- 3. Signalements : pas d'auto-signalement, statut imposé ----------
do $$ begin
  begin
    insert into public.reports(reporter,target,reason,status) values
      ('a0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000003','test','closed');
    raise exception 'FAILLE 3 : signalement de soi-même ou statut choisi par l''auteur';
  exception when others then
    if sqlerrm like 'FAILLE%' then raise; end if;
    raise notice 'OK 3 : signalement refusé (%)', sqlerrm;
  end;
end $$;

-- ---------- 4. Toutes les tables publiques sous RLS ----------
reset role;
do $$ declare t text; begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity loop
    raise exception 'FAILLE 4 : table public.% sans RLS', t;
  end loop;
  raise notice 'OK 4 : RLS active sur toutes les tables publiques';
end $$;

-- ---------- 5. Purge alignée sur la politique de confidentialité ----------
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
insert into public.photo_contest(user_id,month,sport,path,consent) values
 ('a0000000-0000-0000-0000-000000000003', to_char(now(),'YYYY-MM'),'velo','a0000000-0000-0000-0000-000000000003/vieille.jpg',true);
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
insert into public.photo_contest(user_id,month,sport,path,consent) values
 ('a0000000-0000-0000-0000-000000000002', to_char(now(),'YYYY-MM'),'velo','a0000000-0000-0000-0000-000000000002/recente.jpg',true);
-- la photo « vieille » date d'il y a 5 mois (le déclencheur impose le mois courant à l'envoi)
set local session_replication_role = replica;
update public.photo_contest set month = to_char(now() - interval '5 months','YYYY-MM') where path like '%vieille%';
set local session_replication_role = origin;
do $$ declare r jsonb; begin
  r := public.sg_purge();
  if (r->>'photos_defi')::int <> 1 or exists (select 1 from public.photo_contest where path like '%vieille%')
     or not exists (select 1 from public.photo_contest where path like '%recente%') then
    raise exception 'FAILLE 5 : purge du défi photo incorrecte %', r;
  end if;
  if exists (select 1 from auth.users where email = 'vieux@t.be') then
    raise exception 'FAILLE 5b : compte sans connexion depuis 4 ans conservé';
  end if;
  raise notice 'OK 5 : purge %', r;
end $$;
insert into storage.objects(bucket_id,name) values ('contest','a0000000-0000-0000-0000-000000000003/vieille.jpg');
set local session_replication_role = replica;  -- le déclencheur de protection empêche de se nommer admin soi-même
update public.profiles set is_admin = true where id = 'a0000000-0000-0000-0000-000000000001';
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
do $$ begin
  if not exists (select 1 from public.sg_orphan_files() where name like '%vieille%') then
    raise exception 'FAILLE 5c : fichier orphelin du défi non listé';
  end if;
  raise notice 'OK 5c : fichiers orphelins listés pour l''équipe';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
do $$ begin
  begin perform public.sg_orphan_files(); raise exception 'FAILLE 5d : liste des fichiers ouverte à un membre';
  exception when insufficient_privilege then raise notice 'OK 5d : liste des fichiers réservée à l''équipe'; end;
end $$;
rollback;
