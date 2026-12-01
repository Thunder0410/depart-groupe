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

-- ---------- 6. Double authentification : le mot de passe seul ne suffit plus (ajouté le 01/12/2026) ----------
reset role;
insert into auth.mfa_factors(id,user_id,status,secret) values
 ('c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000001','verified','JBSWY3DPEHPK3PXP');
insert into auth.mfa_factors(id,user_id,status,secret,created_at) values
 ('c0000000-0000-0000-0000-000000000003','a0000000-0000-0000-0000-000000000003','unverified','JBSWY3DPEHPK3PXQ', now() - interval '2 days');
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal1"}',true);
do $$ declare n int; begin
  if exists (select 1 from public.profiles) or exists (select 1 from public.private_profiles) or exists (select 1 from public.rides) then
    raise exception 'FAILLE 6 : compte protégé par la 2FA lu avec le seul mot de passe';
  end if;
  update public.profiles set prenom = 'Pirate' where id = auth.uid(); get diagnostics n = row_count;
  if n > 0 then raise exception 'FAILLE 6b : profil modifié sans le code'; end if;
  begin perform public.sg_orphan_files(); raise exception 'FAILLE 6c : droits d''équipe sans le code';
  exception when insufficient_privilege then null; end;
  begin perform public.sg_delete_me(); raise exception 'FAILLE 6d : compte supprimé sans le code';
  exception when insufficient_privilege then null; end;
  if public.sg_my_trust() is not null then raise exception 'FAILLE 6e : note de confiance lue sans le code'; end if;
  raise notice 'OK 6 : sans le code, un compte protégé ne lit ni ne modifie rien (ni droits d''équipe, ni suppression)';
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ begin
  if not exists (select 1 from public.profiles where id = auth.uid()) or not exists (select 1 from public.rides) then
    raise exception 'FAILLE 6f : le code donné, le compte reste bloqué';
  end if;
  perform public.sg_orphan_files();
  raise notice 'OK 6f : avec le code, tout fonctionne (droits d''équipe compris)';
end $$;
-- un membre sans 2FA n'est pas gêné
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000002","aal":"aal1"}',true);
do $$ begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'FAILLE 6g : membre sans 2FA bloqué'; end if;
  raise notice 'OK 6g : membre sans 2FA inchangé';
end $$;
reset role;
do $$ begin
  perform public.sg_purge();
  if exists (select 1 from auth.mfa_factors where id = 'c0000000-0000-0000-0000-000000000003')
     or not exists (select 1 from auth.mfa_factors where id = 'c0000000-0000-0000-0000-000000000001') then
    raise exception 'FAILLE 6h : purge des 2FA jamais confirmées incorrecte';
  end if;
  raise notice 'OK 6h : 2FA commencée mais jamais confirmée effacée après 1 jour';
end $$;
rollback;
