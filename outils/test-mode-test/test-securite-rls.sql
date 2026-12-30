-- Preuves de l'audit de sécurité (docs/conformite/audit-securite.md), rejouées sur la base de test.
-- psql -v ON_ERROR_STOP=1 -f test-securite-rls.sql  →  chaque ligne « OK … » doit s'afficher ; une attaque
-- qui réussit arrête le script avec « FAILLE … ». Tout est annulé à la fin (rollback).
begin;
-- Plafonds anti-robots relevés pour les contrôles 1 à 17 (ils créent beaucoup de sorties avec des comptes neufs) ; testés en 18
update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot';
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

-- ---------- 7. Disponibilités : comptes anonymes (3 au moins), agenda partagé avec les seuls amis, tableau de l'équipe (01/12/2026) ----------
reset role;
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('a0000000-0000-0000-0000-000000000005','ami1@t.be','{"prenom":"Ami1"}', now()),
 ('a0000000-0000-0000-0000-000000000006','ami2@t.be','{"prenom":"Ami2"}', now()),
 ('a0000000-0000-0000-0000-000000000007','fan@t.be','{"prenom":"Fan"}', now());
insert into public.profiles(id,prenom) select id, raw_user_meta_data->>'prenom' from auth.users where email in ('ami1@t.be','ami2@t.be','fan@t.be') on conflict do nothing;
insert into public.private_profiles(id) select id from auth.users where email in ('ami1@t.be','ami2@t.be','fan@t.be') on conflict do nothing;
update public.private_profiles set settings = '{"agendaFriends":true,"accept":{"terms":"2026-11-30","adult":true,"at":"2026-12-01T08:00:00Z"}}' where id = 'a0000000-0000-0000-0000-000000000005';
insert into public.lists(owner,target,kind) values
 ('a0000000-0000-0000-0000-000000000005','a0000000-0000-0000-0000-000000000006','fav'),
 ('a0000000-0000-0000-0000-000000000006','a0000000-0000-0000-0000-000000000005','fav'),
 ('a0000000-0000-0000-0000-000000000005','a0000000-0000-0000-0000-000000000007','fav');
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng) values
 ('a0000000-0000-0000-0000-000000000005','velo',current_date+2,0,'namur',50.46,4.87),
 ('a0000000-0000-0000-0000-000000000006','velo',current_date+2,0,'namur',50.46,4.87);
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000007',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000007","aal":"aal1"}',true);
do $$ begin
  if exists (select 1 from public.sg_slot_counts('velo', 50.46, 4.87, current_date, current_date + 7)) then
    raise exception 'FAILLE 7 : créneau avec 2 personnes seulement montré (on pourrait deviner qui)';
  end if;
  if exists (select 1 from public.sg_friend_dispos('velo', current_date, current_date + 7)) then
    raise exception 'FAILLE 7b : agenda vu par quelqu''un qui n''est pas un ami réciproque';
  end if;
  if (public.sg_leader_outlook('velo', current_date + 2, '09:00', 50.46, 4.87, 'namur', 28)->>'avail')::int <> 0 then
    raise exception 'FAILLE 7c : nombre de dispos inférieur à 3 montré au chef de file';
  end if;
  begin perform public.sg_admin_dispos(7); raise exception 'FAILLE 7d : tableau des dispos ouvert à un membre';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 7 : moins de 3 dispos = rien de montré ; pas d''agenda sans amitié réciproque ; tableau réservé à l''équipe';
end $$;
reset role;
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng) values ('a0000000-0000-0000-0000-000000000007','velo',current_date+2,0,'namur',50.46,4.87);
set local role authenticated;
do $$ begin
  if (select n from public.sg_slot_counts('velo', 50.46, 4.87, current_date, current_date + 7) where slot = 0) is distinct from 3 then
    raise exception 'FAILLE 7e : créneau de 3 personnes non compté';
  end if;
  raise notice 'OK 7e : à 3 personnes, le créneau est compté';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
do $$ declare n int; begin
  select count(*) into n from public.sg_friend_dispos('velo', current_date, current_date + 7);
  if n <> 1 or exists (select 1 from public.sg_friend_dispos(null, current_date, current_date + 7) where user_id <> 'a0000000-0000-0000-0000-000000000005') then
    raise exception 'FAILLE 7f : agenda partagé incorrect (% lignes)', n;
  end if;
  raise notice 'OK 7f : un ami réciproque voit l''agenda partagé (jour, créneau, commune)';
end $$;
reset role;
update public.private_profiles set settings = '{"agendaFriends":false,"accept":{"terms":"2026-11-30","adult":true,"at":"2026-12-01T08:00:00Z"}}' where id = 'a0000000-0000-0000-0000-000000000005';
set local role authenticated;
do $$ begin
  if exists (select 1 from public.sg_friend_dispos('velo', current_date, current_date + 7)) then raise exception 'FAILLE 7g : agenda encore visible après « Personne »'; end if;
  raise notice 'OK 7g : « Personne » coupe le partage tout de suite';
end $$;
-- La preuve d'acceptation résiste à un enregistrement du profil (et à une réécriture)
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000005","aal":"aal1"}',true);
update public.private_profiles set settings = '{"agendaFriends":false}' where id = auth.uid();
update public.private_profiles set settings = settings || '{"accept":{"terms":"faux","adult":true}}' where id = auth.uid();
do $$ begin
  if (select settings->'accept'->>'terms' from public.private_profiles where id = auth.uid()) is distinct from '2026-11-30' then
    raise exception 'FAILLE 7h : preuve d''acceptation effacée ou réécrite par le membre';
  end if;
  raise notice 'OK 7h : preuve d''acceptation conservée telle quelle';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare r record; begin
  select * into r from public.sg_admin_dispos(7) where sport = 'velo' and slot = 0;
  if r.dispos <> 3 or r.libres <> 3 or r.creables <> 1 then raise exception 'FAILLE 7i : tableau de l''équipe faux %', r; end if;
  raise notice 'OK 7i : équipe : % dispos, % sans groupe, % groupe(s) créable(s)', r.dispos, r.libres, r.creables;
end $$;
-- ---------- 8. Modifier un groupe, chef de file qui se retire, retards (01/12/2026) ----------
-- Chef : Ami1 (5) ; membres : Ami2 (6), Fan (7)
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000005","aal":"aal1"}',true);
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values
 ('c0000000-0000-0000-0000-000000000001','velo','a0000000-0000-0000-0000-000000000005','namur',current_date+3,'09:00',2,28,3),
 ('c0000000-0000-0000-0000-000000000002','velo','a0000000-0000-0000-0000-000000000005','namur',
   ((now() at time zone 'Europe/Brussels') + interval '2 hours')::date, date_trunc('minute', (now() at time zone 'Europe/Brussels') + interval '2 hours')::time,2,28,10),
 ('c0000000-0000-0000-0000-000000000003','velo','a0000000-0000-0000-0000-000000000005','namur',current_date+4,'09:00',2,28,10),
 ('c0000000-0000-0000-0000-000000000004','velo','a0000000-0000-0000-0000-000000000005','namur',current_date+5,'09:00',2,28,10);
update public.rides set heure = '09:30', edited_at = now(), orphan_since = now() where id = 'c0000000-0000-0000-0000-000000000001';
do $$ begin
  if (select edited_at from public.rides where id = 'c0000000-0000-0000-0000-000000000001') is not null
     or (select orphan_since from public.rides where id = 'c0000000-0000-0000-0000-000000000001') is not null then
    raise exception 'FAILLE 8 : colonnes tenues par le serveur modifiées par le chef de file'; end if;
  raise notice 'OK 8 : personne n''a rejoint : correction libre, sans marque « modifié »';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
insert into public.ride_members(ride_id,user_id) values ('c0000000-0000-0000-0000-000000000001',auth.uid()),('c0000000-0000-0000-0000-000000000002',auth.uid()),('c0000000-0000-0000-0000-000000000004',auth.uid());
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000007',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000007","aal":"aal1"}',true);
insert into public.ride_members(ride_id,user_id) values ('c0000000-0000-0000-0000-000000000001',auth.uid()),('c0000000-0000-0000-0000-000000000004',auth.uid());
-- un membre ne prend pas la place du chef de file
do $$ declare n int; begin
  update public.rides set leader = auth.uid(), orphan_since = now() where id = 'c0000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  if n > 0 or public.sg_take_lead('c0000000-0000-0000-0000-000000000001') then raise exception 'FAILLE 8a : un membre s''est fait chef de file'; end if;
  raise notice 'OK 8a : un membre ne devient pas chef de file tant que le chef est là';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000005","aal":"aal1"}',true);
update public.rides set heure = '10:00' where id = 'c0000000-0000-0000-0000-000000000001';
do $$ begin
  if (select edit_fields from public.rides where id = 'c0000000-0000-0000-0000-000000000001') <> array['heure'] then
    raise exception 'FAILLE 8b : correction à 3 jours non signalée aux membres'; end if;
  begin update public.rides set max = 2 where id = 'c0000000-0000-0000-0000-000000000001'; raise exception 'FAILLE 8c : places réduites sous le nombre de membres';
  exception when check_violation then null; end;
  begin update public.rides set cancelled = true where id = 'c0000000-0000-0000-0000-000000000001'; raise exception 'FAILLE 8d : groupe rejoint annulé par le chef';
  exception when check_violation then null; end;
  begin delete from public.rides where id = 'c0000000-0000-0000-0000-000000000001'; raise exception 'FAILLE 8e : groupe rejoint supprimé par le chef';
  exception when check_violation then null; end;
  begin update public.rides set heure = heure + interval '30 minutes' where id = 'c0000000-0000-0000-0000-000000000002'; raise exception 'FAILLE 8f : heure changée à moins de 24 h';
  exception when check_violation then null; end;
  begin update public.rides set rdv = 'ailleurs' where id = 'c0000000-0000-0000-0000-000000000002'; raise exception 'FAILLE 8f2 : lieu changé à moins de 24 h';
  exception when check_violation then null; end;
  update public.rides set nom = 'Nouveau nom', max = 12 where id = 'c0000000-0000-0000-0000-000000000002';
  raise notice 'OK 8b : à 3 jours, correction notée « modifié » ; places >= membres ; pas d''annulation ni de suppression ; à moins de 24 h, heure et lieu bloqués (le nom reste corrigeable)';
end $$;
-- le chef se retire à moins de 24 h
do $$ declare t jsonb; begin
  if public.sg_leader_leave('c0000000-0000-0000-0000-000000000002') <> 'orphan_late' then raise exception 'FAILLE 8g : retrait mal compté'; end if;
  if exists (select 1 from public.ride_members where ride_id = 'c0000000-0000-0000-0000-000000000002' and user_id = auth.uid()) then raise exception 'FAILLE 8g2 : le chef est resté membre'; end if;
  begin update public.rides set nom = 'x' where id = 'c0000000-0000-0000-0000-000000000002'; raise exception 'FAILLE 8g3 : l''ancien chef modifie encore';
  exception when check_violation then null; end;
  if public.sg_is_leader('c0000000-0000-0000-0000-000000000002') then raise exception 'FAILLE 8g4 : l''ancien chef garde ses droits'; end if;
  t := public.sg_my_trust();
  if (t->>'lateLeave')::int <> 1 or (t->>'score')::int <> 65 then raise exception 'FAILLE 8g5 : malus de retrait tardif absent %', t; end if;
  raise notice 'OK 8g : retrait à moins de 24 h : le groupe reste, l''ancien chef perd la main et 5 points (score %)', t->>'score';
end $$;
-- un non-membre ne reprend pas ; un membre dit « je maintiens » puis reprend
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000007',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000007","aal":"aal1"}',true);
do $$ begin
  begin perform public.sg_take_lead('c0000000-0000-0000-0000-000000000002'); raise exception 'FAILLE 8h : un non-membre reprend le groupe';
  exception when check_violation then null; end;
  begin insert into public.ride_keep(ride_id,user_id) values ('c0000000-0000-0000-0000-000000000002',auth.uid()); raise exception 'FAILLE 8h2 : « je maintiens » d''un non-membre';
  exception when check_violation then null; end;
  begin insert into public.ride_late(ride_id,user_id,minutes) values ('c0000000-0000-0000-0000-000000000002',auth.uid(),10); raise exception 'FAILLE 8h3 : retard annoncé par un non-membre';
  exception when check_violation then null; end;
  raise notice 'OK 8h : un non-membre ne reprend pas, ne vote pas et n''annonce pas de retard';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
insert into public.ride_keep(ride_id,user_id) values ('c0000000-0000-0000-0000-000000000002',auth.uid());
do $$ begin
  if not public.sg_take_lead('c0000000-0000-0000-0000-000000000002') then raise exception 'FAILLE 8i : reprise refusée'; end if;
  if (select leader from public.rides where id = 'c0000000-0000-0000-0000-000000000002') <> auth.uid()
     or (select orphan_since from public.rides where id = 'c0000000-0000-0000-0000-000000000002') is not null then raise exception 'FAILLE 8i2 : reprise incomplète'; end if;
  if public.sg_take_lead('c0000000-0000-0000-0000-000000000002') then raise exception 'FAILLE 8i3 : deuxième reprise'; end if;
  raise notice 'OK 8i : le premier membre volontaire reprend le rôle en un clic';
end $$;
-- retard annoncé : une fois, dans la fenêtre, impossible à effacer
insert into public.ride_late(ride_id,user_id,minutes) values ('c0000000-0000-0000-0000-000000000002',auth.uid(),10);
do $$ begin
  begin insert into public.ride_late(ride_id,user_id,minutes) values ('c0000000-0000-0000-0000-000000000004',auth.uid(),10); raise exception 'FAILLE 8j : retard annoncé 5 jours avant';
  exception when check_violation then null; end;
  begin delete from public.ride_late where user_id = auth.uid(); raise exception 'FAILLE 8j2 : retard effacé (pour échapper au malus)';
  exception when insufficient_privilege then null; end;
  begin update public.ride_late set minutes = 5 where user_id = auth.uid(); raise exception 'FAILLE 8j3 : retard modifié';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 8j : retard annoncé une fois, 3 h avant au plus tôt, ni effacé ni modifié';
end $$;
reset role;
alter table public.ride_late disable trigger sg_check_late;
insert into public.ride_late(ride_id,user_id,minutes,created_at) values
 ('c0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000006',5, now() - interval '10 days'),
 ('c0000000-0000-0000-0000-000000000004','a0000000-0000-0000-0000-000000000006',15, now() - interval '60 days');
alter table public.ride_late enable trigger sg_check_late;
do $$ declare a jsonb := public.sg_trust_raw('a0000000-0000-0000-0000-000000000006'); b jsonb; begin
  if (a->>'lateArr')::int <> 3 or (a->>'score')::int <> 68 then raise exception 'FAILLE 8k : malus de retards répétés absent %', a; end if;
  if (public.sg_trust_raw('a0000000-0000-0000-0000-000000000005')->>'lateLeave')::int <> 0 then raise exception 'FAILLE 8k2 : malus gardé alors qu''un membre a repris'; end if;
  raise notice 'OK 8k : 3 retards en 90 jours = -2 (les 2 premiers gratuits) ; retrait repris = pas de malus';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000005","aal":"aal1"}',true);
do $$ begin
  if public.sg_leader_leave('c0000000-0000-0000-0000-000000000003') <> 'cancelled' then raise exception 'FAILLE 8l : groupe vide non annulé'; end if;
  if not (select cancelled from public.rides where id = 'c0000000-0000-0000-0000-000000000003') then raise exception 'FAILLE 8l1 : groupe vide non annulé'; end if;
  if public.sg_leader_leave('c0000000-0000-0000-0000-000000000004') <> 'orphan' then raise exception 'FAILLE 8l2'; end if;
  if (public.sg_my_trust()->>'lateLeave')::int <> 0 then raise exception 'FAILLE 8l3 : malus pour un retrait plus de 24 h avant'; end if;
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
delete from public.ride_members where ride_id = 'c0000000-0000-0000-0000-000000000004' and user_id = auth.uid();
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000007',true);
delete from public.ride_members where ride_id = 'c0000000-0000-0000-0000-000000000004' and user_id = auth.uid();
do $$ begin
  if not (select cancelled from public.rides where id = 'c0000000-0000-0000-0000-000000000004') then raise exception 'FAILLE 8m : groupe sans chef ni membres resté ouvert'; end if;
  raise notice 'OK 8l : seul, le chef annule ; plus de 24 h avant, pas de malus ; sans chef, quand tout le monde se retire, la sortie s''annule';
end $$;
-- ---------- 9. Membres fictifs de démonstration : visibles des seuls admins (01/12/2026) ----------
reset role;
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values ('a0000000-0000-0000-0000-000000000009','fictif99@demo.sportsgroup.invalid','{"prenom":"Fictif"}', now());
insert into public.demo_users(id) values ('a0000000-0000-0000-0000-000000000009');
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000009',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000009","aal":"aal1"}',true);
insert into public.rides(id,sport,lieu,jour,heure,duree,allure,max) values ('d0000000-0000-0000-0000-000000000001','velo','namur',current_date+2,'09:00',2,28,10);
insert into public.rdv_spots(id,sport,ville,spot,wd,h) values ('d0000000-0000-0000-0000-000000000002','velo','Namur','Démo',1,'09:00');
update public.rdv_spots set approved = true where id = 'd0000000-0000-0000-0000-000000000002';
insert into public.ride_members(ride_id,user_id) values ('c0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000009');
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
do $$ begin
  if exists (select 1 from public.profiles where id = 'a0000000-0000-0000-0000-000000000009')
     or exists (select 1 from public.rides where id = 'd0000000-0000-0000-0000-000000000001')
     or exists (select 1 from public.rdv_spots where id = 'd0000000-0000-0000-0000-000000000002')
     or exists (select 1 from public.ride_members where user_id = 'a0000000-0000-0000-0000-000000000009') then
    raise exception 'FAILLE 9 : un membre fictif est visible d''un vrai membre'; end if;
  if (select n from public.sg_ride_counts(array['c0000000-0000-0000-0000-000000000002'::uuid])) <> 1 then
    raise exception 'FAILLE 9b : un membre fictif compte dans les chiffres'; end if;
  begin perform 1 from public.demo_users; raise exception 'FAILLE 9c : liste des fictifs lisible';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 9 : fictifs invisibles pour un membre (profil, groupes, inscriptions, RDV, comptages, liste)';
end $$;
reset role;
set local role anon;
do $$ begin
  if exists (select 1 from public.rides where id = 'd0000000-0000-0000-0000-000000000001') or exists (select 1 from public.rdv_spots where id = 'd0000000-0000-0000-0000-000000000002') then
    raise exception 'FAILLE 9d : fictifs visibles sans compte'; end if;
  raise notice 'OK 9d : invisibles sans compte';
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ begin
  if not exists (select 1 from public.profiles where id = 'a0000000-0000-0000-0000-000000000009')
     or not exists (select 1 from public.rides where id = 'd0000000-0000-0000-0000-000000000001') then
    raise exception 'FAILLE 9e : l''admin ne voit pas les fictifs'; end if;
  raise notice 'OK 9e : l''admin voit les fictifs';
end $$;
-- 10. Réglage des fonctions (drapeaux) : lisible par tous, modifiable par l'admin seulement
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
update public.app_settings set value = '{"plus":{"on":true}}' where key = 'features';
reset role;
do $$ begin
  if (select value from public.app_settings where key = 'features') ? 'plus' then
    raise exception 'FAILLE 10 : un membre rallume une fonction pour tout le site'; end if;
  raise notice 'OK 10 : un membre ne peut pas changer le réglage des fonctions';
end $$;
set local role anon;
do $$ begin
  if not exists (select 1 from public.app_settings where key = 'features') then raise exception 'FAILLE 10b : réglage illisible sans compte'; end if;
  raise notice 'OK 10b : réglage des fonctions lisible sans compte';
end $$;
reset role;
-- 11. Ambiance : « C'est la guerre » (4) n'existe plus
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
do $$ begin
  begin
    insert into public.rides(sport,lieu,jour,heure,duree,allure,max,nerv) values ('velo','namur',current_date+2,'09:00',2,28,10,4);
    raise exception 'FAILLE 11 : sortie publiée avec l''ambiance « C''est la guerre »';
  exception when check_violation then null; end;
  raise notice 'OK 11 : ambiance limitée à « Nerveux »';
end $$;
reset role;
-- 12. « Comment me reconnaître » : 80 caractères au plus, visible des seuls membres de la même sortie (01/12/2026)
-- sortie dédiée : chef Ami1 (5), membre Ami2 (6)
set local session_replication_role = replica;
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values ('e0000000-0000-0000-0000-000000000001','velo','a0000000-0000-0000-0000-000000000005','namur',current_date+6,'09:00',2,28,10);
insert into public.ride_members(ride_id,user_id) values ('e0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000005'),('e0000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000006');
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000005","aal":"aal1"}',true);
update public.private_profiles set settings = settings || jsonb_build_object('look', '  Maillot rouge, vélo gris ' || repeat('x', 200)) where id = auth.uid();
do $$ declare l text; begin
  select settings->>'look' into l from public.private_profiles where id = auth.uid();
  if l is null or char_length(l) <> 80 or l not like 'Maillot rouge%' then raise exception 'FAILLE 12 : « Comment me reconnaître » non limité (%)', l; end if;
  raise notice 'OK 12 : « Comment me reconnaître » nettoyé et limité à 80 caractères';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
do $$ begin
  if not exists (select 1 from public.sg_ride_faces('e0000000-0000-0000-0000-000000000001') where id = 'a0000000-0000-0000-0000-000000000005' and look like 'Maillot rouge%') then
    raise exception 'FAILLE 12b : un membre de la sortie ne voit pas comment reconnaître le chef de file'; end if;
  raise notice 'OK 12b : un membre de la sortie voit « Comment me reconnaître »';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  if exists (select 1 from public.sg_ride_faces('e0000000-0000-0000-0000-000000000001')) then
    raise exception 'FAILLE 12c : « Comment me reconnaître » lu par quelqu''un hors de la sortie'; end if;
  raise notice 'OK 12c : hors de la sortie, rien n''est lisible';
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.sg_ride_faces('e0000000-0000-0000-0000-000000000001'); raise exception 'FAILLE 12d : « Comment me reconnaître » lisible sans compte';
  exception when insufficient_privilege then raise notice 'OK 12d : rien sans compte'; end;
end $$;
reset role;
-- 13. Photo : plus de « visible par tous » ; seulement soi-même et les membres d'une même sortie
insert into storage.objects(bucket_id,name) values ('avatars','a0000000-0000-0000-0000-000000000005/avatar-test.jpg');
set local session_replication_role = replica;
update public.profiles set photo_path = 'a0000000-0000-0000-0000-000000000005/avatar-test.jpg', photo_vis = 0 where id = 'a0000000-0000-0000-0000-000000000005';
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  if exists (select 1 from storage.objects where name = 'a0000000-0000-0000-0000-000000000005/avatar-test.jpg') then
    raise exception 'FAILLE 13 : photo vue par un membre qui n''a jamais roulé avec la personne (ancien « tous »)'; end if;
  raise notice 'OK 13 : photo invisible hors des sorties communes, même avec l''ancien réglage « tous »';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
do $$ begin
  if not exists (select 1 from storage.objects where name = 'a0000000-0000-0000-0000-000000000005/avatar-test.jpg') then
    raise exception 'FAILLE 13b : un membre de la même sortie ne voit pas la photo'; end if;
  raise notice 'OK 13b : photo visible d''un membre de la même sortie';
end $$;
reset role;
-- 14. Indicateurs du test : sorties voulues et présences écrites par soi-même, lues par l'équipe seule
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
insert into public.ride_wishes(user_id,sport,jour,heure,lieu) values ('a0000000-0000-0000-0000-000000000003','velo',current_date+1,'09:00','namur');
reset role;
insert into public.ride_wishes(user_id,sport,jour,heure,lieu) select 'a0000000-0000-0000-0000-000000000002','velo',current_date+1,'09:00','namur';
set local role authenticated;
do $$ begin
  if exists (select 1 from public.ride_wishes where user_id <> auth.uid()) then raise exception 'FAILLE 14 : un membre lit les sorties voulues des autres'; end if;
  raise notice 'OK 14 : un membre ne lit que ses propres sorties voulues';
end $$;
reset role;
do $$ begin
  if exists (select 1 from public.ride_wishes where user_id = 'a0000000-0000-0000-0000-000000000003') then raise exception 'FAILLE 14b : sortie voulue écrite au nom d''un autre'; end if;
  raise notice 'OK 14b : la sortie voulue est toujours au nom de qui l''écrit';
end $$;
-- présence : seulement un membre d'une sortie terminée
set local session_replication_role = replica;
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values ('e0000000-0000-0000-0000-000000000002','velo','a0000000-0000-0000-0000-000000000005','namur',current_date-1,'09:00',2,28,10);
insert into public.ride_members(ride_id,user_id) values ('e0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000005'),('e0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000006');
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  begin
    insert into public.ride_presence(ride_id,target,present) values ('e0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000005',false);
    raise exception 'FAILLE 14c : présence déclarée par quelqu''un hors de la sortie';
  exception when check_violation then null; end;
  raise notice 'OK 14c : présence réservée aux membres de la sortie';
  begin perform public.sg_admin_kpis('velo', 4); raise exception 'FAILLE 14d : indicateurs ouverts à un membre';
  exception when insufficient_privilege then raise notice 'OK 14d : indicateurs réservés à l''équipe'; end;
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
insert into public.ride_presence(ride_id,target,present) values ('e0000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare k jsonb; begin
  k := public.sg_admin_kpis('velo', 2);
  if jsonb_array_length(k->'weeks') <> 2 or not exists (select 1 from jsonb_array_elements(k->'weeks') e where (e->>'departed')::int >= 1) then
    raise exception 'FAILLE 14e : indicateurs faux pour l''équipe %', k; end if;
  raise notice 'OK 14e : l''équipe voit les indicateurs (groupe parti compté)';
end $$;
reset role;
-- 15. Avis des testeurs : écrits par soi-même, lus par soi-même et l'équipe ; moyennes réservées à l'équipe
delete from public.feature_ratings;  -- base de test partagée avec les scénarios Playwright (annulé à la fin)
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
insert into public.feature_ratings(user_id,cercle,feature,stage,score,comment) values ('a0000000-0000-0000-0000-000000000003','velo','accueil','decouverte',5,'  bien  ');
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  if exists (select 1 from public.feature_ratings) then raise exception 'FAILLE 15 : avis d''un autre membre lisible (ou écrit à son nom)'; end if;
  raise notice 'OK 15 : un avis est toujours au nom de qui l''écrit et invisible des autres membres';
  begin
    insert into public.feature_ratings(cercle,feature,stage,score) values ('velo','accueil','decouverte',9);
    raise exception 'FAILLE 15b : note hors de 1 à 5';
  exception when check_violation then null; end;
  raise notice 'OK 15b : note limitée de 1 à 5';
  begin perform public.sg_admin_ratings('velo'); raise exception 'FAILLE 15c : moyennes ouvertes à un membre';
  exception when insufficient_privilege then raise notice 'OK 15c : moyennes réservées à l''équipe'; end;
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ begin
  if not exists (select 1 from public.sg_admin_ratings('velo') where feature = 'accueil' and answers = 1 and average = 5 and comments = array['bien']) then
    raise exception 'FAILLE 15d : moyennes fausses pour l''équipe'; end if;
  raise notice 'OK 15d : l''équipe voit la moyenne et le mot, sans nom';
end $$;
reset role;
-- 16. Padel : parties de 4 formées par la base (niveau ± 1, même créneau, 15 km, sans évités), jamais d'inscription à la place d'un autre
delete from public.rides where sport = 'padel'; delete from public.dispos where sport = 'padel';  -- base partagée avec les scénarios Playwright (annulé à la fin)
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('f0000000-0000-0000-0000-000000000001','pa@t.be','{"prenom":"PA","levels":{"padel":3}}', now()),
 ('f0000000-0000-0000-0000-000000000002','pb@t.be','{"prenom":"PB","levels":{"padel":2}}', now()),
 ('f0000000-0000-0000-0000-000000000003','pc@t.be','{"prenom":"PC","levels":{"padel":3}}', now()),
 ('f0000000-0000-0000-0000-000000000004','pd@t.be','{"prenom":"PD","levels":{"padel":4}}', now()),
 ('f0000000-0000-0000-0000-000000000005','pe@t.be','{"prenom":"PE","levels":{"padel":5}}', now()),
 ('f0000000-0000-0000-0000-000000000006','pf@t.be','{"prenom":"PF","levels":{"padel":3}}', now());
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng)
 select id,'padel',current_date+5,0,'tournai',50.6056,3.3889 from auth.users where email in ('pa@t.be','pb@t.be','pc@t.be','pe@t.be','pf@t.be');
insert into public.lists(owner,target,kind) values ('f0000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000006','block');
set local role authenticated;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"f0000000-0000-0000-0000-000000000001","aal":"aal1"}',true);
do $$ declare r jsonb; begin
  r := public.sg_padel_match(current_date+5, 0::smallint);
  if r->>'status' <> 'attente' or (r->>'candidats')::int <> 0 then raise exception 'FAILLE 16 : partie ouverte à 3 loin du créneau, ou nombre révélé %', r; end if;
  raise notice 'OK 16 : 2 joueurs compatibles seulement (PE trop fort, PF évité) : on attend, sans révéler de nombre';
end $$;
reset role;
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng) values ('f0000000-0000-0000-0000-000000000004','padel',current_date+5,0,'tournai',50.61,3.39);
set local role authenticated;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"f0000000-0000-0000-0000-000000000001","aal":"aal1"}',true);
do $$ declare r jsonb; begin
  r := public.sg_padel_match(current_date+5, 0::smallint);
  if r->>'status' <> 'ouverte' or (select count(*) from public.ride_members where ride_id = (r->>'ride')::uuid) <> 1
     or (select max from public.rides where id = (r->>'ride')::uuid) <> 4 then raise exception 'FAILLE 16b : partie mal ouverte %', r; end if;
  raise notice 'OK 16b : 3 joueurs compatibles : partie de 4 ouverte, seul le demandeur y est inscrit';
end $$;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"f0000000-0000-0000-0000-000000000002","aal":"aal1"}',true);
do $$ declare r jsonb; begin
  r := public.sg_padel_match(current_date+5, 0::smallint);
  if r->>'status' <> 'rejoint' then raise exception 'FAILLE 16c : PB (niveau 2) ne rejoint pas la partie de PA (3) %', r; end if;
  raise notice 'OK 16c : niveau proche : PB rejoint la partie';
end $$;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000005',true);
select set_config('request.jwt.claims','{"sub":"f0000000-0000-0000-0000-000000000005","aal":"aal1"}',true);
do $$ declare r jsonb; begin
  r := public.sg_padel_match(current_date+5, 0::smallint);
  if r->>'status' in ('rejoint','deja') then raise exception 'FAILLE 16d : PE (niveau 5) placé avec des niveaux 2 et 3 %', r; end if;
  raise notice 'OK 16d : niveau trop éloigné : PE n''est pas placé dans cette partie';
end $$;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000006',true);
select set_config('request.jwt.claims','{"sub":"f0000000-0000-0000-0000-000000000006","aal":"aal1"}',true);
do $$ declare r jsonb; begin
  r := public.sg_padel_match(current_date+5, 0::smallint);
  if r->>'status' in ('rejoint','deja') then raise exception 'FAILLE 16e : PF placé avec PA qui l''évite %', r; end if;
  raise notice 'OK 16e : PF n''est jamais placé avec quelqu''un qui l''évite';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  begin perform public.sg_padel_match(current_date+5, 0::smallint); raise exception 'FAILLE 16f : partie demandée sans disponibilité';
  exception when check_violation then raise notice 'OK 16f : il faut avoir indiqué sa disponibilité'; end;
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.sg_padel_match(current_date+5, 0::smallint); raise exception 'FAILLE 16g : partie demandée sans compte';
  exception when insufficient_privilege then raise notice 'OK 16g : rien sans compte'; end;
end $$;
reset role;
-- 17. Liste des membres avec nom et e-mail (02/12/2026) : équipe seulement, jamais un membre ni un visiteur
update public.private_profiles set nom = 'Zed' where id = 'a0000000-0000-0000-0000-000000000003';
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  begin perform public.sg_admin_members(); raise exception 'FAILLE 17 : liste des noms et e-mails ouverte à un membre';
  exception when insufficient_privilege then raise notice 'OK 17 : un membre ne voit pas la liste des membres'; end;
  if exists (select 1 from public.private_profiles where id <> 'a0000000-0000-0000-0000-000000000003') then
    raise exception 'FAILLE 17b : nom complet d''un autre membre lisible'; end if;
  raise notice 'OK 17b : le nom complet des autres reste privé';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare r record; begin
  select * into r from public.sg_admin_members() m where m.id = 'a0000000-0000-0000-0000-000000000003';
  if r.email is distinct from 'autre@t.be' or r.nom is distinct from 'Zed' or r.historique is null then
    raise exception 'FAILLE 17c : l''équipe ne voit pas le nom et l''e-mail %', r; end if;
  raise notice 'OK 17c : l''équipe voit nom, e-mail et historique';
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.sg_admin_members(); raise exception 'FAILLE 17d : liste des membres ouverte sans compte';
  exception when insufficient_privilege then raise notice 'OK 17d : rien sans compte'; end;
end $$;
reset role;
-- 19. Regrouper sans chef de file et appel aux chefs de file (02/12/2026) : leviers éteints par défaut, colonnes tenues
--     par le serveur, évités jamais regroupés, appel réservé à qui a déjà mené une sortie et n'a pas dit « Ne plus me proposer ».
-- (inscrits il y a 2 h : ils ne comptent pas dans la « vague d'inscriptions » de l'heure, testée au point 18)
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at,created_at) values
 ('a0000000-0000-0000-0000-000000000021','rg1@t.be','{"prenom":"Rg1"}', now(), now() - interval '2 hours'),
 ('a0000000-0000-0000-0000-000000000022','rg2@t.be','{"prenom":"Rg2"}', now(), now() - interval '2 hours'),
 ('a0000000-0000-0000-0000-000000000023','rg3@t.be','{"prenom":"Rg3"}', now(), now() - interval '2 hours'),
 ('a0000000-0000-0000-0000-000000000024','rg4@t.be','{"prenom":"Rg4"}', now(), now() - interval '2 hours'),
 ('a0000000-0000-0000-0000-000000000025','rg5@t.be','{"prenom":"Rg5"}', now(), now() - interval '2 hours');
insert into public.profiles(id,prenom) select id, raw_user_meta_data->>'prenom' from auth.users where email like 'rg%@t.be' on conflict do nothing;
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values
 ('a0000000-0000-0000-0000-000000000021','velo',current_date+9,0,'tournai',50.60,3.39,27),
 ('a0000000-0000-0000-0000-000000000022','velo',current_date+9,0,'tournai',50.61,3.40,28),
 ('a0000000-0000-0000-0000-000000000023','velo',current_date+9,0,'tournai',50.58,3.41,26),
 ('a0000000-0000-0000-0000-000000000024','velo',current_date+9,0,'tournai',50.60,3.38,27);
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000021',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000021","aal":"aal1"}',true);
do $$ begin
  if public.sg_form_open('velo', current_date+9, 0::smallint)->>'status' <> 'off' then raise exception 'FAILLE 19 : groupe formé alors que le levier est éteint'; end if;
  if exists (select 1 from public.sg_lead_calls('velo')) then raise exception 'FAILLE 19a : appel aux chefs de file alors que le levier est éteint'; end if;
  raise notice 'OK 19 : les deux leviers sont éteints par défaut';
  begin update public.app_settings set value = '{"auto_groups":true,"leader_calls":true}' where key = 'matching';
    if found then raise exception 'FAILLE 19b : un membre allume un levier'; end if;
  exception when insufficient_privilege then null; end;
  raise notice 'OK 19b : seul l''admin allume les leviers';
end $$;
reset role;
update public.app_settings set value = value || '{"auto_groups":true,"leader_calls":true}'::jsonb where key = 'matching';
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000025',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000025","aal":"aal1"}',true);
do $$ begin
  begin perform public.sg_form_open('velo', current_date+9, 0::smallint); raise exception 'FAILLE 19c : groupe formé sans avoir coché le créneau';
  exception when check_violation then raise notice 'OK 19c : il faut avoir coché ce créneau dans Ma semaine'; end;
end $$;
-- 24 évite 21 : ils ne seront jamais dans le même groupe
reset role;
insert into public.lists(owner,target,kind) values ('a0000000-0000-0000-0000-000000000024','a0000000-0000-0000-0000-000000000021','block');
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000021',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000021","aal":"aal1"}',true);
do $$ declare v jsonb; r public.rides; n int; begin
  v := public.sg_form_open('velo', current_date+9, 0::smallint);
  if v->>'status' <> 'opened' then raise exception 'FAILLE 19d : groupe non formé avec 3 cyclos compatibles (%)', v; end if;
  select * into r from public.rides where id = (v->>'ride')::uuid;
  select count(*) into n from public.ride_members where ride_id = r.id;
  if not r.open_start or r.orphan_since is null or n <> 1 or r.slot <> 0 or r.heure <> '09:00' then
    raise exception 'FAILLE 19d2 : groupe mal formé % (% membre)', r, n; end if;
  raise notice 'OK 19d : groupe formé sans chef de file, seul le demandeur inscrit';
  begin update public.rides set open_start = false where id = r.id; exception when check_violation then null; end;
  if (select open_start from public.rides where id = r.id) is not true then raise exception 'FAILLE 19e : un membre change open_start'; end if;
  raise notice 'OK 19e : open_start est tenu par le serveur';
end $$;
do $$ declare i uuid; r public.rides; begin
  insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,open_start,orphan_since)
  values ('velo','a0000000-0000-0000-0000-000000000021','tournai',current_date+10,'09:00',2,27,8,true,now()) returning id into i;
  select * into r from public.rides where id = i;
  if r.open_start or r.orphan_since is not null then raise exception 'FAILLE 19f : un membre crée un groupe « sans chef de file » à la main'; end if;
  raise notice 'OK 19f : impossible de créer soi-même un groupe sans chef de file';
  delete from public.rides where id = i;
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000024',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000024","aal":"aal1"}',true);
do $$ declare v jsonb; begin
  v := public.sg_form_open('velo', current_date+9, 0::smallint);
  if v->>'status' = 'joined' or exists (select 1 from public.ride_members where ride_id = (v->>'ride')::uuid and user_id = 'a0000000-0000-0000-0000-000000000021') then
    raise exception 'FAILLE 19g : regroupé avec quelqu''un qu''on évite (%)', v; end if;
  raise notice 'OK 19g : jamais dans le groupe d''une personne évitée (un autre groupe se forme avec les cyclos restants)';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000022',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000022","aal":"aal1"}',true);
do $$ declare v jsonb; i uuid; begin
  v := public.sg_form_open('velo', current_date+9, 0::smallint);
  i := (v->>'ride')::uuid;
  if v->>'status' <> 'joined' or not exists (select 1 from public.rides r where r.id = i and r.open_start) then raise exception 'FAILLE 19h : le 2e cyclo n''a pas rejoint le groupe formé (%)', v; end if;
  if not public.sg_take_lead(i) then raise exception 'FAILLE 19h2 : « Je veux être chef de file » refusé'; end if;
  if (select leader from public.rides where id = i) <> 'a0000000-0000-0000-0000-000000000022' or (select orphan_since from public.rides where id = i) is not null then
    raise exception 'FAILLE 19h3 : rôle de chef de file mal repris'; end if;
  if public.sg_take_lead(i) then raise exception 'FAILLE 19h4 : rôle repris deux fois'; end if;
  raise notice 'OK 19h : le 2e cyclo rejoint, devient chef de file, une seule fois';
end $$;
-- Appel aux chefs de file : 23 n'a jamais mené ; 22 a mené une sortie passée
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000023',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000023","aal":"aal1"}',true);
reset role;
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values
 ('a0000000-0000-0000-0000-000000000022','velo',current_date+3,2,'tournai',50.61,3.40,28),
 ('a0000000-0000-0000-0000-000000000023','velo',current_date+3,2,'tournai',50.58,3.41,26),
 ('a0000000-0000-0000-0000-000000000025','velo',current_date+3,2,'tournai',50.60,3.40,27);
set local session_replication_role = replica;
insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo','a0000000-0000-0000-0000-000000000022','tournai',current_date-5,'09:00',2,27,8);
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000023',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000023","aal":"aal1"}',true);
do $$ begin
  if exists (select 1 from public.sg_lead_calls('velo')) then raise exception 'FAILLE 19i : appel envoyé à quelqu''un qui n''a jamais mené'; end if;
  raise notice 'OK 19i : pas d''appel sans sortie déjà menée';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000022',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000022","aal":"aal1"}',true);
do $$ declare r record; begin
  select * into r from public.sg_lead_calls('velo') limit 1;
  if r.jour is distinct from current_date+3 or r.slot <> 2 or r.n <> 3 or r.groupes <> 0 then raise exception 'FAILLE 19j : appel attendu (3 dispos, 0 groupe) %', r; end if;
  raise notice 'OK 19j : l''ancien chef de file voit « 3 cyclos dispos sans groupe »';
  update public.private_profiles set settings = settings || '{"leadCall":false}'::jsonb where id = 'a0000000-0000-0000-0000-000000000022';
  if exists (select 1 from public.sg_lead_calls('velo')) then raise exception 'FAILLE 19k : appel malgré « Ne plus me proposer »'; end if;
  raise notice 'OK 19k : « Ne plus me proposer » est respecté';
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.sg_lead_calls('velo'); raise exception 'FAILLE 19l : appel lisible sans compte';
  exception when insufficient_privilege then null; end;
  begin perform public.sg_form_open('velo', current_date+9, 0::smallint); raise exception 'FAILLE 19l2 : groupe formé sans compte';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 19l : rien sans compte';
end $$;
reset role;

-- ---------- 18. Anti-robots et faux profils (02/12/2026) ----------
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
do $$ declare i int; begin   -- 5 sorties ouvertes d'un autre membre (créées par l'éditeur SQL)
  for i in 1..5 loop
    insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values
      (('ab000000-0000-0000-0000-00000000000' || i)::uuid,'velo','a0000000-0000-0000-0000-000000000003','namur',current_date+i,'10:00',2,28,10);
  end loop;
end $$;
update public.app_settings set value = '{"hour_max":20,"review_all":false,"new_led":2,"new_joined":4,"open_led":8,"open_joined":12,"day_led":4,"ghost_rides":2}' where key = 'anti_bot';
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('a0000000-0000-0000-0000-0000000000b1','robot@t.be','{"prenom":"Robot"}', null),
 ('a0000000-0000-0000-0000-0000000000b2','neuf@t.be','{"prenom":"Neuf"}', now());
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000b1',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-0000000000b1","aal":"aal1"}',true);
do $$ begin
  begin
    insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',auth.uid(),'namur',current_date+2,'09:00',2,28,10);
    raise exception 'FAILLE 18 : un compte à l''e-mail non confirmé publie une sortie';
  exception when check_violation then if sqlerrm not like 'SG_MAIL%' then raise; end if; raise notice 'OK 18 : e-mail non confirmé : pas de publication';
  end;
  begin
    insert into public.ride_members(ride_id,user_id) values ('ab000000-0000-0000-0000-000000000005', auth.uid());
    raise exception 'FAILLE 18b : un compte à l''e-mail non confirmé rejoint un groupe';
  exception when check_violation then if sqlerrm not like 'SG_MAIL%' then raise; end if; raise notice 'OK 18b : e-mail non confirmé : ne rejoint pas';
  end;
  begin
    insert into public.dispos(sport,jour,slot,lieu) values ('velo',current_date+1,0,'namur');
    raise exception 'FAILLE 18c : un compte à l''e-mail non confirmé gonfle les dispos';
  exception when check_violation then raise notice 'OK 18c : e-mail non confirmé : pas de dispos';
  end;
  begin
    insert into public.account_holds(user_id,reason) values (auth.uid(),'admin');
    raise exception 'FAILLE 18d : un membre écrit dans les pauses';
  exception when insufficient_privilege then raise notice 'OK 18d : les pauses ne s''écrivent que par la base';
  end;
end $$;
-- Rodage : 2 groupes à venir au plus, 4 groupes rejoints
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000b2',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-0000000000b2","aal":"aal1"}',true);
insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values
 ('velo',auth.uid(),'namur',current_date+2,'09:00',2,28,10), ('velo',auth.uid(),'namur',current_date+3,'09:00',2,28,10);
do $$ begin
  begin
    insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',auth.uid(),'namur',current_date+4,'09:00',2,28,10);
    raise exception 'FAILLE 18e : un compte neuf publie un 3e groupe';
  exception when check_violation then if sqlerrm not like 'SG_LIMIT_NEW%' then raise; end if; raise notice 'OK 18e : compte neuf : 2 groupes à venir au plus';
  end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000b2',true);
insert into public.ride_members(ride_id,user_id) select ('ab000000-0000-0000-0000-00000000000' || i)::uuid, auth.uid() from generate_series(1,4) i;
do $$ begin
  begin
    insert into public.ride_members(ride_id,user_id) values ('ab000000-0000-0000-0000-000000000005', auth.uid());
    raise exception 'FAILLE 18f : un compte neuf rejoint un 5e groupe';
  exception when check_violation then if sqlerrm not like 'SG_LIMIT_NEWJ%' then raise; end if; raise notice 'OK 18f : compte neuf : 4 groupes rejoints au plus';
  end;
end $$;
-- Absences répétées : noté absent par les 2 autres membres sur 2 sorties → pause, puis plus rien
reset role;
insert into auth.users(id,email,raw_user_meta_data) values
 ('a0000000-0000-0000-0000-0000000000b3','fantome@t.be','{"prenom":"Fantôme"}'),
 ('a0000000-0000-0000-0000-0000000000b4','p1@t.be','{"prenom":"P1"}'),
 ('a0000000-0000-0000-0000-0000000000b5','p2@t.be','{"prenom":"P2"}');
do $$ declare i int; begin
  for i in 1..2 loop
    perform set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000b3',true);
    insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values
      (('ac000000-0000-0000-0000-00000000000' || i)::uuid,'velo','a0000000-0000-0000-0000-0000000000b3','namur',current_date+1,'09:00',2,28,10);
    insert into public.ride_members(ride_id,user_id) values (('ac000000-0000-0000-0000-00000000000' || i)::uuid,'a0000000-0000-0000-0000-0000000000b4'),
                                                            (('ac000000-0000-0000-0000-00000000000' || i)::uuid,'a0000000-0000-0000-0000-0000000000b5');
    perform set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
    perform set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
    update public.rides set jour = current_date - 2 where id = ('ac000000-0000-0000-0000-00000000000' || i)::uuid;
  end loop;
end $$;
set local role authenticated;
do $$ declare i int; r text; begin
  for i in 1..2 loop
    foreach r in array array['a0000000-0000-0000-0000-0000000000b4','a0000000-0000-0000-0000-0000000000b5'] loop
      perform set_config('request.jwt.claim.sub', r, true);
      perform set_config('request.jwt.claims', '{"sub":"' || r || '","aal":"aal1"}', true);
      insert into public.ride_presence(ride_id,target,present) values (('ac000000-0000-0000-0000-00000000000' || i)::uuid,'a0000000-0000-0000-0000-0000000000b3',false);
    end loop;
    if i = 1 and exists (select 1 from public.account_holds where user_id = 'a0000000-0000-0000-0000-0000000000b3') then
      raise exception 'FAILLE 18g : pause dès la première absence (la membre la voit)'; end if;
  end loop;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-0000000000b3', true);
  perform set_config('request.jwt.claims', '{"sub":"a0000000-0000-0000-0000-0000000000b3","aal":"aal1"}', true);
  if (select reason from public.account_holds where user_id = auth.uid()) is distinct from 'ghost' then
    raise exception 'FAILLE 18g : absent sur 2 sorties sans pause'; end if;
  raise notice 'OK 18g : absent 2 fois : pause, visible par le membre lui-même';
  begin
    insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',auth.uid(),'namur',current_date+2,'09:00',2,28,10);
    raise exception 'FAILLE 18h : un compte en pause publie';
  exception when check_violation then if sqlerrm not like 'SG_HOLD%' then raise; end if; raise notice 'OK 18h : compte en pause : pas de publication';
  end;
  begin perform public.sg_admin_hold(auth.uid(), false); raise exception 'FAILLE 18i : un membre lève sa propre pause';
  exception when insufficient_privilege then raise notice 'OK 18i : seule l''équipe lève une pause'; end;
  perform set_config('request.jwt.claim.sub', 'a0000000-0000-0000-0000-000000000003', true);
  if exists (select 1 from public.account_holds) then raise exception 'FAILLE 18j : un membre voit la pause d''un autre'; end if;
  raise notice 'OK 18j : la pause d''un membre reste privée';
end $$;
-- L'équipe : voit la pause et l'e-mail non confirmé, lève la pause, suspend avec annulation des groupes
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare r record; n int; begin
  select * into r from public.sg_admin_members() m where m.id = 'a0000000-0000-0000-0000-0000000000b3';
  if r.pause is distinct from 'ghost' then raise exception 'FAILLE 18k : l''équipe ne voit pas la pause %', r; end if;
  select * into r from public.sg_admin_members() m where m.id = 'a0000000-0000-0000-0000-0000000000b1';
  if r.email_ok then raise exception 'FAILLE 18k : e-mail non confirmé montré comme confirmé'; end if;
  perform public.sg_admin_hold('a0000000-0000-0000-0000-0000000000b3', false);
  if exists (select 1 from public.account_holds where user_id = 'a0000000-0000-0000-0000-0000000000b3') then raise exception 'FAILLE 18k : pause non levée'; end if;
  n := public.sg_admin_hold('a0000000-0000-0000-0000-0000000000b2', true, 'Faux profil', true);
  if n <> 2 or exists (select 1 from public.rides where leader = 'a0000000-0000-0000-0000-0000000000b2' and not cancelled)
     or exists (select 1 from public.ride_members m join public.rides x on x.id = m.ride_id where m.user_id = 'a0000000-0000-0000-0000-0000000000b2' and x.leader <> m.user_id) then
    raise exception 'FAILLE 18l : groupes du compte suspendu encore ouverts (n=%)', n; end if;
  raise notice 'OK 18k-l : l''équipe voit, lève, suspend et annule les groupes à venir';
end $$;
-- Vague d'inscriptions : au-delà de hour_max comptes en 1 h, les suivants attendent l'équipe ; « valider chaque compte » aussi
reset role;
update public.app_settings set value = value || '{"hour_max":1}' where key = 'anti_bot';
insert into auth.users(id,email,raw_user_meta_data) values ('a0000000-0000-0000-0000-0000000000b6','vague@t.be','{"prenom":"Vague"}');
update public.app_settings set value = value || '{"hour_max":999,"review_all":true}' where key = 'anti_bot';
insert into auth.users(id,email,raw_user_meta_data) values ('a0000000-0000-0000-0000-0000000000b7','valide@t.be','{"prenom":"Valide"}');
do $$ begin
  if (select reason from public.account_holds where user_id = 'a0000000-0000-0000-0000-0000000000b6') is distinct from 'wave'
     or (select reason from public.account_holds where user_id = 'a0000000-0000-0000-0000-0000000000b7') is distinct from 'review' then
    raise exception 'FAILLE 18m : vague d''inscriptions ou validation par l''équipe sans effet'; end if;
  raise notice 'OK 18m : vague d''inscriptions et « valider chaque compte » mettent en attente';
end $$;

-- ---------- 20. Fiche membre ouverte et recherche d'amis (08/12/2026) ----------
reset role;
select set_config('request.jwt.claims','',true);
insert into auth.users(id,email,raw_user_meta_data) values
 ('a0000000-0000-0000-0000-0000000000c1','chantal@t.be','{"prenom":"Chantal"}'),
 ('a0000000-0000-0000-0000-0000000000c2','charles@t.be','{"prenom":"Charles"}');
update public.private_profiles set settings = settings || '{"findable":false}' where id = 'a0000000-0000-0000-0000-0000000000c1';
delete from public.account_holds where user_id in ('a0000000-0000-0000-0000-0000000000c1','a0000000-0000-0000-0000-0000000000c2');
insert into public.lists(owner,target,kind) values ('a0000000-0000-0000-0000-0000000000c2','a0000000-0000-0000-0000-000000000003','block');
-- sorties passées (posées sans les contrôles de publication) : une avec un autre membre, une seule, une annulée
set local session_replication_role = replica;
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max,cancelled) values
 ('b0000000-0000-0000-0000-0000000000c1','velo','a0000000-0000-0000-0000-000000000001','namur',current_date-3,'09:00',2,28,10,false),
 ('b0000000-0000-0000-0000-0000000000c2','velo','a0000000-0000-0000-0000-000000000001','namur',current_date-4,'09:00',2,28,10,false),
 ('b0000000-0000-0000-0000-0000000000c3','velo','a0000000-0000-0000-0000-000000000001','namur',current_date-5,'09:00',2,28,10,true);
insert into public.ride_members(ride_id,user_id) values
 ('b0000000-0000-0000-0000-0000000000c1','a0000000-0000-0000-0000-000000000001'),('b0000000-0000-0000-0000-0000000000c1','a0000000-0000-0000-0000-000000000002'),
 ('b0000000-0000-0000-0000-0000000000c2','a0000000-0000-0000-0000-000000000001'),
 ('b0000000-0000-0000-0000-0000000000c3','a0000000-0000-0000-0000-000000000001'),('b0000000-0000-0000-0000-0000000000c3','a0000000-0000-0000-0000-000000000003');
set local session_replication_role = origin;
set local role anon;
do $$ begin
  begin perform public.sg_find_members('ch'); raise exception 'FAILLE 20a : un visiteur cherche dans les membres';
  exception when insufficient_privilege then null; end;
  begin perform public.sg_member_counts('a0000000-0000-0000-0000-000000000001'); raise exception 'FAILLE 20a : un visiteur lit les chiffres d''une fiche';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 20a : recherche et chiffres des fiches refusés aux visiteurs';
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
do $$ declare ids uuid[]; r record; begin
  select array_agg(id) into ids from public.sg_find_members('ch');
  if not ('a0000000-0000-0000-0000-000000000001' = any(ids)) then raise exception 'FAILLE 20b : la recherche ne trouve pas un membre visible (%)', ids; end if;
  if 'a0000000-0000-0000-0000-0000000000c1' = any(ids) then raise exception 'FAILLE 20c : un membre qui refuse la recherche apparaît'; end if;
  if 'a0000000-0000-0000-0000-0000000000c2' = any(ids) then raise exception 'FAILLE 20d : un membre qui m''évite apparaît dans ma recherche'; end if;
  if exists (select 1 from public.sg_find_members('autre')) then raise exception 'FAILLE 20e : la recherche me renvoie moi-même'; end if;
  if exists (select 1 from public.sg_find_members('c')) or exists (select 1 from public.sg_find_members(repeat('a', 41))) then raise exception 'FAILLE 20f : recherche d''un seul caractère ou trop longue acceptée'; end if;
  if exists (select 1 from public.sg_find_members('%') f join public.account_holds h on h.user_id = f.id) then raise exception 'FAILLE 20g : un compte en pause apparaît'; end if;
  if (select count(*) from public.sg_find_members('a')) > 0 then raise exception 'FAILLE 20f : 1 caractère'; end if;
  select * into r from public.sg_member_counts('a0000000-0000-0000-0000-000000000001');
  if r.led <> 1 or r.joined <> 0 or r.partners <> 1 then raise exception 'FAILLE 20h : chiffres du chef faux (créés %, rejoints %, partenaires %)', r.led, r.joined, r.partners; end if;
  select * into r from public.sg_member_counts('a0000000-0000-0000-0000-000000000002');
  if r.led <> 0 or r.joined <> 1 or r.partners <> 1 then raise exception 'FAILLE 20h : chiffres de l''invité faux (%)', r; end if;
  select * into r from public.sg_member_counts(auth.uid());
  if r.joined <> 0 then raise exception 'FAILLE 20i : une sortie annulée est comptée'; end if;
  raise notice 'OK 20b-i : recherche (2 à 40 caractères, sans soi, sans refus, sans évitement, sans pause) et chiffres sûrs (sorties terminées avec d''autres)';
end $$;
reset role;

-- ---------- 22. Padel : amis déjà partants, « ajouté par », créneaux, fixer le créneau (08/12/2026) ----------
-- Comptes neufs (sans 2FA ni pause) : Chef (…e1) et Ami (…e2) sont amis (favoris réciproques) ; Autre (…e3) n'est favori que du chef.
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('a0000000-0000-0000-0000-0000000000e1','pchef@t.be','{"prenom":"PChef"}', now()),('a0000000-0000-0000-0000-0000000000e2','pami@t.be','{"prenom":"PAmi"}', now()),
 ('a0000000-0000-0000-0000-0000000000e3','pautre@t.be','{"prenom":"PAutre"}', now()),('a0000000-0000-0000-0000-0000000000e4','pqui@t.be','{"prenom":"PQui"}', now());
insert into public.profiles(id,prenom) select id, raw_user_meta_data->>'prenom' from auth.users where email like 'p%@t.be' on conflict do nothing;
select set_config('request.jwt.claims','{"aal":"aal1"}',true);
update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99,"review_all":false}' where key = 'anti_bot';
delete from public.lists where owner in ('a0000000-0000-0000-0000-0000000000e1','a0000000-0000-0000-0000-0000000000e2','a0000000-0000-0000-0000-0000000000e3');
delete from public.account_holds where user_id in ('a0000000-0000-0000-0000-0000000000e1','a0000000-0000-0000-0000-0000000000e2','a0000000-0000-0000-0000-0000000000e3');
insert into public.lists(owner,target,kind) values
 ('a0000000-0000-0000-0000-0000000000e1','a0000000-0000-0000-0000-0000000000e2','fav'),('a0000000-0000-0000-0000-0000000000e2','a0000000-0000-0000-0000-0000000000e1','fav'),
 ('a0000000-0000-0000-0000-0000000000e1','a0000000-0000-0000-0000-0000000000e3','fav');
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000e1',true);
insert into public.rides(id,sport,leader,lieu,rdv,jour,heure,duree,allure,max,creneaux) values
 ('b0000000-0000-0000-0000-0000000000d1','padel','a0000000-0000-0000-0000-0000000000e1','tournai','Vautour Tennis & Padel Club',current_date+3,'10:00',1.5,25,4,array['18:00']::time[]);
do $$ begin
  begin
    insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,creneaux) values ('padel',auth.uid(),'tournai',current_date+3,'10:00',1.5,25,4,array['10:15']::time[]);
    raise exception 'FAILLE 22a : créneau hors de la liste accepté';
  exception when check_violation then null; end;
  begin
    insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,creneaux) values ('padel',auth.uid(),'tournai',current_date+3,'10:00',1.5,25,4,array['08:30']::time[]);
    raise exception 'FAILLE 22a : ancien créneau 08:30 accepté (le premier créneau est 09:00 depuis le 09/12/2026)';
  exception when check_violation then null; end;
  begin
    insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,creneaux) values ('velo',auth.uid(),'tournai',current_date+3,'10:00',2,25,8,array['18:00']::time[]);
    raise exception 'FAILLE 22a : créneaux sur une sortie vélo';
  exception when check_violation then null; end;
  raise notice 'OK 22a : créneaux possibles seulement au padel, et seulement des débuts de créneau';
  begin perform public.sg_padel_add_friends('b0000000-0000-0000-0000-0000000000d1', array['a0000000-0000-0000-0000-0000000000e3']::uuid[]);
    raise exception 'FAILLE 22b : le chef ajoute quelqu''un qui ne l''a pas mis en favori';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 22b : seulement des amis réciproques';
  begin perform public.sg_padel_add_friends('b0000000-0000-0000-0000-0000000000d1', array['a0000000-0000-0000-0000-0000000000e2','a0000000-0000-0000-0000-0000000000e3','a0000000-0000-0000-0000-0000000000e4']::uuid[]);
    raise exception 'FAILLE 22c : la partie est remplie sans place à trouver';
  exception when check_violation then null; end;
  raise notice 'OK 22c : au moins une place reste à trouver';
  if public.sg_padel_add_friends('b0000000-0000-0000-0000-0000000000d1', array['a0000000-0000-0000-0000-0000000000e2']::uuid[]) <> 1 then raise exception 'FAILLE 22d : ami non ajouté'; end if;
  if (select added_by from public.ride_members where ride_id = 'b0000000-0000-0000-0000-0000000000d1' and user_id = 'a0000000-0000-0000-0000-0000000000e2') <> auth.uid() then
    raise exception 'FAILLE 22d : « ajouté par » absent'; end if;
  raise notice 'OK 22d : l''ami est inscrit, « ajouté par » le chef';
end $$;
-- l'ami se retire en un clic
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000e2',true);
delete from public.ride_members where ride_id = 'b0000000-0000-0000-0000-0000000000d1' and user_id = auth.uid();
do $$ begin
  if exists (select 1 from public.ride_members where ride_id = 'b0000000-0000-0000-0000-0000000000d1' and user_id = 'a0000000-0000-0000-0000-0000000000e2') then raise exception 'FAILLE 22e : l''ami ne peut pas se retirer'; end if;
  raise notice 'OK 22e : l''ami ajouté se retire lui-même';
  -- un membre qui rejoint ne peut pas prétendre avoir été ajouté par quelqu'un
  insert into public.ride_members(ride_id,user_id,added_by) values ('b0000000-0000-0000-0000-0000000000d1', auth.uid(), 'a0000000-0000-0000-0000-0000000000e1');
  if (select added_by from public.ride_members where ride_id = 'b0000000-0000-0000-0000-0000000000d1' and user_id = auth.uid()) is not null then raise exception 'FAILLE 22f : « ajouté par » inventé par le membre'; end if;
  update public.ride_members set added_by = 'a0000000-0000-0000-0000-0000000000e1' where ride_id = 'b0000000-0000-0000-0000-0000000000d1' and user_id = auth.uid();
  if (select added_by from public.ride_members where ride_id = 'b0000000-0000-0000-0000-0000000000d1' and user_id = auth.uid()) is not null then raise exception 'FAILLE 22f : « ajouté par » modifié'; end if;
  raise notice 'OK 22f : « ajouté par » posé seulement par le serveur';
  begin perform public.sg_padel_add_friends('b0000000-0000-0000-0000-0000000000d1', array['a0000000-0000-0000-0000-0000000000e1']::uuid[]);
    raise exception 'FAILLE 22g : un membre qui n''est pas chef ajoute des joueurs';
  exception when insufficient_privilege then null; end;
  begin perform public.sg_padel_fix_slot('b0000000-0000-0000-0000-0000000000d1', '18:00');
    raise exception 'FAILLE 22g : un membre qui n''est pas chef fixe le créneau';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 22g : seul le chef de file ajoute des amis et fixe le créneau';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-0000000000e1',true);
do $$ begin
  begin perform public.sg_padel_fix_slot('b0000000-0000-0000-0000-0000000000d1', '13:30');
    raise exception 'FAILLE 22h : créneau qui ne faisait pas partie de la partie';
  exception when check_violation then null; end;
  perform public.sg_padel_fix_slot('b0000000-0000-0000-0000-0000000000d1', '18:00');
  if not exists (select 1 from public.rides where id = 'b0000000-0000-0000-0000-0000000000d1' and heure = '18:00' and creneaux is null and 'heure' = any(edit_fields)) then
    raise exception 'FAILLE 22h : créneau non fixé ou membres non prévenus'; end if;
  raise notice 'OK 22h : le chef fixe un des créneaux annoncés ; les membres voient « modifié : heure »';
end $$;
reset role;

-- ---------- 21. Modération : signalements précis, fiche, décisions motivées, recours, journal, 2FA obligatoire des admins (08/12/2026) ----------
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('a0000000-0000-0000-0000-000000000041','dylan@t.be','{"prenom":"Dylan"}', now()),
 ('a0000000-0000-0000-0000-000000000042','temoin@t.be','{"prenom":"Témoin"}', now()),
 ('a0000000-0000-0000-0000-000000000043','admin2@t.be','{"prenom":"Admin2"}', now());
insert into public.profiles(id,prenom) select id, raw_user_meta_data->>'prenom' from auth.users where email in ('dylan@t.be','temoin@t.be','admin2@t.be') on conflict do nothing;
insert into public.private_profiles(id) select id from auth.users where email in ('dylan@t.be','temoin@t.be','admin2@t.be') on conflict do nothing;
set local session_replication_role = replica;
update public.profiles set is_admin = true where id = 'a0000000-0000-0000-0000-000000000043';
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000041","aal":"aal1"}',true);
update public.private_profiles set settings = settings || '{"look":"j''ai un gros zizi"}' where id = auth.uid();
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000042","aal":"aal1"}',true);
do $$ declare r public.reports; begin
  insert into public.reports(reporter,target,item,motif,reason,status) values (auth.uid(),'a0000000-0000-0000-0000-000000000041','look','obscene','propos obscène','done') returning * into r;
  if r.status <> 'open' then raise exception 'FAILLE 21a : le membre qui signale choisit le statut'; end if;
  begin update public.reports set reporter_seen = true where id = r.id; raise exception 'FAILLE 21a2 : accusé de lecture modifié directement';
  exception when insufficient_privilege then null; end;
  begin insert into public.reports(reporter,target,item,motif) values (auth.uid(),'a0000000-0000-0000-0000-000000000041','look','nimporte'); raise exception 'FAILLE 21a3 : motif libre accepté';
  exception when check_violation then null; end;
  raise notice 'OK 21a : signalement précis (élément + motif), statut et accusé fixés par la base';
  begin perform public.sg_mod_queue(); raise exception 'FAILLE 21b : file de modération ouverte à un membre'; exception when insufficient_privilege then null; end;
  begin perform public.sg_mod_member('a0000000-0000-0000-0000-000000000041'); raise exception 'FAILLE 21b2 : fiche de modération ouverte à un membre'; exception when insufficient_privilege then null; end;
  begin perform public.sg_mod_act('a0000000-0000-0000-0000-000000000041','warn','compte','obscene','Propos obscène'); raise exception 'FAILLE 21b3 : un membre avertit un autre membre'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.moderation_log; raise exception 'FAILLE 21b4 : journal lisible par un membre'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.moderation_decisions; raise exception 'FAILLE 21b5 : décisions lisibles directement'; exception when insufficient_privilege then null; end;
  begin insert into public.field_locks(user_id,field,until) values (auth.uid(),'look',now()); raise exception 'FAILLE 21b6 : verrou écrit par un membre'; exception when insufficient_privilege then null; end;
  raise notice 'OK 21b : file, fiche, décisions, journal et verrous fermés aux membres';
end $$;
-- un admin sans code (aal1) n'a aucun droit quand la 2FA des admins est obligatoire (réglage de production)
select set_config('sg.admin_2fa','on',true);
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000043","aal":"aal1"}',true);
do $$ begin
  if public.is_admin() then raise exception 'FAILLE 21c : admin sans double authentification'; end if;
  begin perform public.sg_mod_queue(); raise exception 'FAILLE 21c2 : modération sans le code'; exception when insufficient_privilege then null; end;
  raise notice 'OK 21c : la 2FA est obligatoire pour les droits d''admin (mot de passe seul : aucun droit)';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare q jsonb; m jsonb; v jsonb; begin
  if not public.is_admin() then raise exception 'FAILLE 21d : admin avec code refusé'; end if;
  q := public.sg_mod_queue();
  if not exists (select 1 from jsonb_array_elements(q->'reports') x where x->>'id' = 'a0000000-0000-0000-0000-000000000041' and (x->>'n')::int = 1) then raise exception 'FAILLE 21d2 : signalement absent de la file'; end if;
  m := public.sg_mod_member('a0000000-0000-0000-0000-000000000041');
  if m->>'look' not like '%zizi%' then raise exception 'FAILLE 21d3 : « Comment me reconnaître » invisible sur la fiche'; end if;
  begin perform public.sg_mod_act(auth.uid(),'warn','compte','autre','Sur moi-même'); raise exception 'FAILLE 21d4 : admin qui se sanctionne lui-même';
  exception when check_violation then null; end;
  begin perform public.sg_mod_act('a0000000-0000-0000-0000-000000000041','warn','compte','obscene',''); raise exception 'FAILLE 21d5 : avertissement sans raison';
  exception when check_violation then null; end;
  v := public.sg_mod_act('a0000000-0000-0000-0000-000000000041','erase','look','obscene','Propos obscène dans « Comment me reconnaître ».');
  if (v->>'reports')::int <> 1 then raise exception 'FAILLE 21d6 : signalement non clos'; end if;
  perform public.sg_mod_act('a0000000-0000-0000-0000-000000000041','lock','look','obscene','Champ bloqué 30 jours.', '', 30);
  raise notice 'OK 21d : l''admin (avec code) voit le signalement et la fiche, efface le champ, le verrouille ; pas sur son propre compte, jamais sans raison';
end $$;
reset role;
do $$ begin
  if exists (select 1 from public.private_profiles where id = 'a0000000-0000-0000-0000-000000000041' and settings ? 'look') then raise exception 'FAILLE 21e : champ non effacé'; end if;
  if not exists (select 1 from public.moderation_log where target = 'a0000000-0000-0000-0000-000000000041' and action = 'erase' and removed->>'look' like '%zizi%') then raise exception 'FAILLE 21e2 : journal sans copie du texte retiré'; end if;
  begin update public.moderation_log set note = 'réécrit' where target = 'a0000000-0000-0000-0000-000000000041'; raise exception 'FAILLE 21e3 : journal réécrit';
  exception when insufficient_privilege then null; end;
  begin delete from public.moderation_log where target = 'a0000000-0000-0000-0000-000000000041'; raise exception 'FAILLE 21e4 : journal effacé avant 12 mois';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 21e : contenu effacé, copie au journal ; journal ni réécrit ni effacé avant 12 mois (même par l''éditeur SQL)';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000041","aal":"aal1"}',true);
do $$ declare b jsonb; d bigint; begin
  begin update public.private_profiles set settings = settings || '{"look":"encore"}' where id = auth.uid(); raise exception 'FAILLE 21f : champ verrouillé réécrit';
  exception when check_violation then if sqlerrm not like 'SG_LOCK_LOOK%' then raise; end if; end;
  update public.private_profiles set settings = settings || '{"findable":"false"}' where id = auth.uid();   -- le reste du profil reste libre
  b := public.sg_mod_inbox();
  if jsonb_array_length(b->'decisions') <> 2 then raise exception 'FAILLE 21f2 : décisions non montrées au membre (%)', b; end if;
  if b::text like '%zizi%' or b::text like '%removed%' then raise exception 'FAILLE 21f3 : copie du texte retiré montrée au membre'; end if;
  select (x->>'id')::bigint into d from jsonb_array_elements(b->'decisions') x where x->>'action' = 'erase';
  perform public.sg_mod_contest(d, 'C''était une blague, je corrige.');
  begin perform public.sg_mod_contest(d, 'Deuxième fois'); raise exception 'FAILLE 21f4 : contestation répétée';
  exception when check_violation then null; end;
  raise notice 'OK 21f : verrou appliqué par la base, décision motivée montrée sans la copie, une contestation par décision';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000042","aal":"aal1"}',true);
do $$ declare b jsonb; begin
  b := public.sg_mod_inbox();
  if jsonb_array_length(b->'reports') <> 1 or b->'reports'->0->>'status' <> 'done' then raise exception 'FAILLE 21g : le membre qui a signalé n''est pas informé'; end if;
  if b::text like '%obsc%' or b::text like '%Dylan%' then raise exception 'FAILLE 21g2 : détail de la sanction donné au témoin'; end if;
  perform public.sg_mod_seen('report', (b->'reports'->0->>'id')::bigint);
  if jsonb_array_length(public.sg_mod_inbox()->'reports') <> 0 then raise exception 'FAILLE 21g3 : accusé de lecture sans effet'; end if;
  begin perform public.sg_mod_contest((select max(id) from public.reports), 'pas à moi'); raise exception 'FAILLE 21g4 : contestation de la décision d''un autre';
  exception when check_violation then null; end;
  raise notice 'OK 21g : le témoin apprend que son signalement a été traité, sans détail ; il ne conteste pas la décision d''un autre';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare q jsonb; d bigint; begin
  q := public.sg_mod_queue();
  if jsonb_array_length(q->'appeals') <> 1 then raise exception 'FAILLE 21h : contestation absente de la file'; end if;
  d := (q->'appeals'->0->>'id')::bigint;
  begin perform public.sg_mod_appeal(d, true, ''); raise exception 'FAILLE 21h2 : réponse sans motif'; exception when check_violation then null; end;
  perform public.sg_mod_appeal(d, true, 'Annulé : contexte de blague entre amis, le texte revient.');
  perform public.sg_mod_act('a0000000-0000-0000-0000-000000000041','suspend','compte','harcelement','Suspension de 7 jours.', '', 7);
  raise notice 'OK 21h : contestation traitée et motivée, décision annulée ; suspension datée';
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.private_profiles where id = 'a0000000-0000-0000-0000-000000000041' and settings->>'look' like '%zizi%') then raise exception 'FAILLE 21i : annulation sans retour du texte'; end if;
  if not exists (select 1 from public.account_holds where user_id = 'a0000000-0000-0000-0000-000000000041' and until between now() + interval '6 days' and now() + interval '8 days') then raise exception 'FAILLE 21i2 : suspension sans date de fin'; end if;
  if (select count(*) from public.moderation_log where target = 'a0000000-0000-0000-0000-000000000041') < 5 then raise exception 'FAILLE 21i3 : geste absent du journal'; end if;
  raise notice 'OK 21i : texte rendu après annulation, suspension de 7 jours, chaque geste au journal';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000041","aal":"aal1"}',true);
do $$ begin
  begin insert into public.rdv_spots(sport,ville,spot,wd,h) values ('velo','Namur','Parking',1,'09:00'); raise exception 'FAILLE 21j : compte suspendu qui publie';
  exception when check_violation then null; end;
  raise notice 'OK 21j : compte suspendu bloqué par la base';
end $$;
reset role;
update public.account_holds set until = now() - interval '1 minute' where user_id = 'a0000000-0000-0000-0000-000000000041';
insert into public.moderation_decisions(user_id,action,item,motif,created_at) values ('a0000000-0000-0000-0000-000000000041','warn','compte','autre', now() - interval '13 months');
insert into public.moderation_log(target,action,created_at) values ('a0000000-0000-0000-0000-000000000041','warn', now() - interval '13 months');
do $$ begin
  perform public.sg_purge();
  if exists (select 1 from public.moderation_decisions where created_at < now() - interval '12 months')
     or exists (select 1 from public.moderation_log where created_at < now() - interval '12 months') then raise exception 'FAILLE 21k : modération gardée plus de 12 mois'; end if;
  if exists (select 1 from public.account_holds where user_id = 'a0000000-0000-0000-0000-000000000041') then raise exception 'FAILLE 21k2 : suspension échue non levée'; end if;
  if not exists (select 1 from public.moderation_log where target = 'a0000000-0000-0000-0000-000000000041') then raise exception 'FAILLE 21k3 : journal récent effacé par la purge'; end if;
  delete from auth.users where id = 'a0000000-0000-0000-0000-000000000041';   -- suppression du compte : le journal garde la ligne, sans lien
  raise notice 'OK 21k : purge à 12 mois (décisions, journal), suspension échue levée, compte supprimable';
end $$;

-- ---------- 23. Liste noire de mots (09/12/2026) ----------
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('a0000000-0000-0000-0000-000000000051','ecrit@t.be','{"prenom":"Ecrit"}', now());
insert into public.profiles(id,prenom) values ('a0000000-0000-0000-0000-000000000051','Ecrit') on conflict do nothing;
insert into public.private_profiles(id) values ('a0000000-0000-0000-0000-000000000051') on conflict do nothing;
delete from public.account_holds where user_id = 'a0000000-0000-0000-0000-000000000051';   -- validation des comptes allumée plus haut (18)
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000051',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000051","aal":"aal1"}',true);
do $$ begin
  begin perform 1 from public.banned_words; raise exception 'FAILLE 23a : liste noire lisible par un membre'; exception when insufficient_privilege then null; end;
  begin perform public.sg_words(); raise exception 'FAILLE 23a2 : liste noire lue par la fonction'; exception when insufficient_privilege then null; end;
  begin perform public.sg_word_set('test', 'block', false); raise exception 'FAILLE 23a3 : un membre modifie la liste'; exception when insufficient_privilege then null; end;
  begin perform public.sg_words_import('abc'); raise exception 'FAILLE 23a4 : un membre importe une liste'; exception when insufficient_privilege then null; end;
  begin perform public.sg_word_hit('abc'); raise exception 'FAILLE 23a5 : test d''un mot ouvert à un membre'; exception when insufficient_privilege then null; end;
  raise notice 'OK 23a : liste noire ni lisible ni modifiable par un membre (ni testable mot par mot)';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare n int; begin
  n := public.sg_words_import(E'# test\n[bloquer]\nzizi\ngros zizi\nconnard\n[surveiller]\nbite\nnazi*\n');
  if n <> 5 or (select count(*) from public.sg_words()) <> 5 then raise exception 'FAILLE 23b : import incomplet (%)', n; end if;
  if (public.sg_words_test('Contre-la-montre à Montcuq, je dispute la con-tre')->>'level') is not null then raise exception 'FAILLE 23b2 : faux positif sur un mot entier'; end if;
  if (public.sg_words_test('j''ai un gros Z.I.Z.I')->>'level') <> 'block' or (public.sg_words_test('CONNNNARD')->>'level') <> 'block'
     or (public.sg_words_test('c0nn4rd !')->>'level') <> 'block' or (public.sg_words_test('les néonazis')->>'level') <> 'watch' then raise exception 'FAILLE 23b3 : contournement courant non reconnu'; end if;
  raise notice 'OK 23b : import, mots entiers sans faux positif (contre, Montcuq, dispute), contournements reconnus (points, répétitions, chiffres, « aussi dans un mot »)';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000051',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000051","aal":"aal1"}',true);
do $$ begin
  begin update public.private_profiles set settings = settings || '{"look":"j''ai un gros z.i.z.i"}' where id = auth.uid(); raise exception 'FAILLE 23c : mot bloqué accepté dans « Comment me reconnaître »';
  exception when check_violation then if sqlerrm not like 'SG_WORD%' or sqlerrm like '%zizi%' then raise; end if; end;
  begin update public.profiles set prenom = 'Connard' where id = auth.uid(); raise exception 'FAILLE 23c2 : prénom bloqué accepté';
  exception when check_violation then null; end;
  update public.private_profiles set settings = settings || '{"look":"maillot rouge, vélo de contre-la-montre"}' where id = auth.uid();
  insert into public.rdv_spots(sport,ville,spot,wd,h) values ('velo','Namur','Parking de la bite à Jules',1,'09:00');
  if exists (select 1 from public.reports where target = auth.uid()) then raise exception 'FAILLE 23c3 : signalement automatique lisible par le membre'; end if;
  raise notice 'OK 23c : mot bloqué refusé sans être cité, texte normal accepté, mot surveillé accepté sans que le membre voie le signalement';
end $$;
reset role;
select set_config('request.jwt.claim.sub','',true), set_config('request.jwt.claims','',true);   -- inscription : pas encore de session
insert into auth.users(id,email,raw_user_meta_data) values ('a0000000-0000-0000-0000-000000000052','inscrit@t.be','{"prenom":"Zizi","sports":["velo"]}');
do $$ begin
  if not exists (select 1 from public.reports where target = 'a0000000-0000-0000-0000-000000000051' and reporter = target and status = 'open' and reason like '%bite%') then raise exception 'FAILLE 23d : mot surveillé sans signalement automatique'; end if;
  if not exists (select 1 from public.reports where target = 'a0000000-0000-0000-0000-000000000052' and item = 'prenom') then raise exception 'FAILLE 23d2 : inscription avec un mot bloqué non signalée'; end if;
  raise notice 'OK 23d : signalements automatiques (mot surveillé, inscription), inscription jamais bloquée';
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ begin
  if not exists (select 1 from public.sg_words_scan() x where x.user_id = 'a0000000-0000-0000-0000-000000000052') then raise exception 'FAILLE 23e : recherche dans l''existant sans résultat'; end if;
  if not exists (select 1 from jsonb_array_elements(public.sg_mod_queue()->'reports') x where x->>'id' = 'a0000000-0000-0000-0000-000000000051') then raise exception 'FAILLE 23e2 : signalement automatique absent de la file'; end if;
  perform public.sg_word_del((select id from public.sg_words() where term = 'bite'));
  if exists (select 1 from public.sg_words() where term = 'bite') then raise exception 'FAILLE 23e3 : retrait sans effet'; end if;
  raise notice 'OK 23e : recherche dans l''existant, file « À modérer », retrait de la liste';
end $$;
reset role;
do $$ begin
  if (select count(*) from public.moderation_log where action = 'words') < 2 then raise exception 'FAILLE 23f : changements de la liste absents du journal'; end if;
  raise notice 'OK 23f : import et retrait inscrits au journal de modération';
end $$;
-- ---------- 24. Modération depuis le signalement (09/12/2026) ----------
-- Un signalement ne se ferme plus sans décision (fin du bouton « Traité ») ; la suite donnée reste sur le signalement ;
-- l'équipe voit le contenu en cause dans la file et l'efface (et le bloque) depuis le signalement ; historique ; réouverture.
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('a0000000-0000-0000-0000-000000000061','dylan2@t.be','{"prenom":"Dylan2"}', now()) on conflict do nothing;
insert into public.profiles(id,prenom) values ('a0000000-0000-0000-0000-000000000061','Dylan2') on conflict do nothing;
insert into public.private_profiles(id, settings) values ('a0000000-0000-0000-0000-000000000061','{"look":"j''ai un gros truc"}') on conflict (id) do update set settings = excluded.settings;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000042","aal":"aal1"}',true);
do $$ declare r public.reports; begin
  insert into public.reports(target,item,motif,reason,status,outcome,decision_id) values ('a0000000-0000-0000-0000-000000000061','look','obscene','vu sur la sortie','done','action',null) returning * into r;
  if r.status <> 'open' or r.outcome is not null then raise exception 'FAILLE 24a : le membre qui signale choisit la suite donnée'; end if;
  insert into public.reports(target,item,motif,reason) values ('a0000000-0000-0000-0000-000000000061','photo','image','');
  begin perform public.sg_mod_reports('open'); raise exception 'FAILLE 24a2 : file des signalements ouverte à un membre'; exception when insufficient_privilege then null; end;
  begin perform public.sg_mod_reopen(r.id); raise exception 'FAILLE 24a3 : un membre rouvre un signalement'; exception when insufficient_privilege then null; end;
  raise notice 'OK 24a : suite donnée fixée par la base ; file, historique et réouverture fermés aux membres';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare q jsonb; v jsonb; rl bigint; rp bigint; n int; begin
  select id into rl from public.reports where target = 'a0000000-0000-0000-0000-000000000061' and item = 'look';
  select id into rp from public.reports where target = 'a0000000-0000-0000-0000-000000000061' and item = 'photo';
  -- l'ancien bouton « Traité » (mise à jour directe) ne marche plus, même pour l'équipe
  update public.reports set status = 'done' where id = rl;
  get diagnostics n = row_count;
  if n > 0 then raise exception 'FAILLE 24b : signalement clos sans décision (mise à jour directe)'; end if;
exception when insufficient_privilege then
  raise notice 'OK 24b : un signalement ne se ferme plus par une simple mise à jour (bouton « Traité » supprimé)';
end $$;
do $$ declare q jsonb; v jsonb; rl bigint; rp bigint; x jsonb; begin
  select id into rl from public.reports where target = 'a0000000-0000-0000-0000-000000000061' and item = 'look';
  select id into rp from public.reports where target = 'a0000000-0000-0000-0000-000000000061' and item = 'photo';
  if (select status from public.reports where id = rl) <> 'open' then raise exception 'FAILLE 24b2 : signalement fermé par mise à jour directe'; end if;
  q := public.sg_mod_reports('open');
  select e into x from jsonb_array_elements(q) e where (e->>'id')::bigint = rl;
  if x is null or x->'now'->>'look' not like '%gros truc%' then raise exception 'FAILLE 24c : contenu signalé absent de la file'; end if;
  begin perform public.sg_mod_act('a0000000-0000-0000-0000-000000000061','erase','look','obscene','', '', 0, false, array[(select max(id) from public.reports where target <> 'a0000000-0000-0000-0000-000000000061')]);
    raise exception 'FAILLE 24c2 : décision qui clôt le signalement d''un autre membre'; exception when check_violation then null; end;
  v := public.sg_mod_act('a0000000-0000-0000-0000-000000000061','erase','look','obscene','', '', 0, false, array[rl], 30);
  if (v->>'reports')::int <> 1 or v->>'lock' is null then raise exception 'FAILLE 24d : effacer et bloquer depuis le signalement'; end if;
  if exists (select 1 from public.private_profiles where id = 'a0000000-0000-0000-0000-000000000061' and settings ? 'look') then raise exception 'FAILLE 24d2 : texte non effacé'; end if;
  if not exists (select 1 from jsonb_array_elements(public.sg_mod_member('a0000000-0000-0000-0000-000000000061')->'locks') l where l->>'field' = 'look' and (l->>'until')::timestamptz > now() + interval '29 days') then raise exception 'FAILLE 24d3 : champ non bloqué'; end if;
  if not exists (select 1 from public.reports where id = rl and status = 'done' and outcome = 'action' and decision_id = (v->>'decision')::bigint and decided_by = auth.uid()) then raise exception 'FAILLE 24d4 : suite donnée non gardée sur le signalement'; end if;
  if (select status from public.reports where id = rp) <> 'open' then raise exception 'FAILLE 24d5 : un autre signalement fermé sans avoir été traité'; end if;
  begin perform public.sg_mod_act('a0000000-0000-0000-0000-000000000061','dismiss','compte','autre','', '', 0, false, array[rl]); raise exception 'FAILLE 24e : classement d''un signalement déjà clos';
  exception when check_violation then null; end;
  perform public.sg_mod_act('a0000000-0000-0000-0000-000000000061','gone','photo','image','', '', 0, false, array[rp]);
  if not exists (select 1 from public.reports where id = rp and status = 'dismissed' and outcome = 'gone') then raise exception 'FAILLE 24e2 : « contenu déjà retiré » non enregistré'; end if;
  q := public.sg_mod_reports('all');
  if not exists (select 1 from jsonb_array_elements(q) e where (e->>'id')::bigint = rl and e->'decision'->>'action' = 'erase' and e->>'decided_by' is not null) then raise exception 'FAILLE 24f : historique sans la décision'; end if;
  perform public.sg_mod_reopen(rp);
  if (select status from public.reports where id = rp) <> 'open' or (select outcome from public.reports where id = rp) is not null then raise exception 'FAILLE 24g : réouverture sans effet'; end if;
  begin perform public.sg_mod_reopen(rp); raise exception 'FAILLE 24g2 : réouverture d''un signalement ouvert'; exception when check_violation then null; end;
  raise notice 'OK 24c-g : contenu visible dans la file, effacé et bloqué depuis le signalement, suite gardée, « déjà retiré », historique, réouverture';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000042","aal":"aal1"}',true);
do $$ declare b jsonb; begin
  b := public.sg_mod_inbox();
  if not exists (select 1 from jsonb_array_elements(b->'reports') e where e->>'outcome' = 'action') then raise exception 'FAILLE 24h : le membre qui a signalé ne connaît pas la suite exacte'; end if;
  raise notice 'OK 24h : le membre qui a signalé apprend la suite exacte (mesure prise)';
end $$;
reset role;
do $$ begin
  if not exists (select 1 from public.moderation_log where action = 'reopen') or not exists (select 1 from public.moderation_log where action = 'gone') then raise exception 'FAILLE 24i : réouverture ou « déjà retiré » absents du journal'; end if;
  raise notice 'OK 24i : réouverture et « déjà retiré » inscrits au journal';
end $$;
-- ---------- 25. Notifications sur le téléphone (09/12/2026) : appareils privés, envoi réservé au serveur ----------
reset role;
select set_config('request.jwt.claims','',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
do $$ begin
  begin
    insert into public.push_subs(user_id,endpoint,p256dh,auth) values ('a0000000-0000-0000-0000-000000000003','https://fcm.googleapis.com/fcm/send/x', repeat('B',87), repeat('a',22));
    raise exception 'FAILLE 25a : appareil ajouté directement (pour un autre membre)';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_push_subscribe('https://pirate.example/collect', repeat('B',87), repeat('a',22), 'velo');
    raise exception 'FAILLE 25b : adresse d''envoi arbitraire acceptée (la fonction d''envoi l''appellerait)';
  exception when check_violation then null; end;
  perform public.sg_push_subscribe('https://fcm.googleapis.com/fcm/send/invite', repeat('B',87), repeat('a',22), 'velo');
  if (select count(*) from public.push_subs) <> 1 then raise exception 'FAILLE 25c : le membre ne voit pas son appareil'; end if;
  begin
    perform endpoint from public.push_subs;
    raise exception 'FAILLE 25d : adresse d''envoi lisible depuis le site';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_push_due();
    raise exception 'FAILLE 25e : un membre lit ce qui est à envoyer à tous';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_push_done('{}', (select array_agg(id) from public.push_subs), '{}');
    raise exception 'FAILLE 25f : un membre fait supprimer des appareils';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_push_admin();
    raise exception 'FAILLE 25g : chiffres de l''équipe lus par un membre';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 25a : appareils ajoutés seulement par sg_push_subscribe, vers un service d''envoi connu ; envoi et chiffres réservés';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
do $$ begin
  if exists (select 1 from public.push_subs) then raise exception 'FAILLE 25h : appareil d''un autre membre visible'; end if;
  if public.sg_push_unsubscribe('https://fcm.googleapis.com/fcm/send/invite') or public.sg_push_test('https://fcm.googleapis.com/fcm/send/invite') then
    raise exception 'FAILLE 25i : un membre coupe ou teste l''appareil d''un autre'; end if;
  -- même appareil repris par un autre compte (changement de compte sur le téléphone) : il quitte l'ancien
  perform public.sg_push_subscribe('https://fcm.googleapis.com/fcm/send/invite', repeat('C',87), repeat('b',22), 'padel');
  if (select count(*) from public.push_subs) <> 1 then raise exception 'FAILLE 25j : appareil repris non rattaché'; end if;
  raise notice 'OK 25b : appareils des autres invisibles et intouchables ; appareil repris par un autre compte rattaché au nouveau seulement';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
do $$ begin
  if exists (select 1 from public.push_subs) then raise exception 'FAILLE 25k : l''ancien compte garde l''appareil repris'; end if;
  raise notice 'OK 25c : l''ancien compte ne reçoit plus rien sur cet appareil';
end $$;
reset role;
set local role anon;
do $$ begin
  begin
    perform public.sg_push_subscribe('https://fcm.googleapis.com/fcm/send/anon', repeat('B',87), repeat('a',22), 'velo');
    raise exception 'FAILLE 25l : visiteur anonyme abonné';
  exception when insufficient_privilege then raise notice 'OK 25d : visiteur anonyme refusé'; end;
end $$;
reset role;
-- ---------- 26. Relance par e-mail des comptes endormis (16/12/2026) : jeton secret, envoi réservé au serveur ----------
reset role;
select set_config('request.jwt.claims','',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
do $$ begin
  perform public.sg_seen();
  if (select count(*) from public.member_activity) <> 1 then raise exception 'FAILLE 26a : le membre ne voit pas sa visite'; end if;
  begin
    perform stop_token from public.member_activity;
    raise exception 'FAILLE 26b : jeton de désinscription lisible depuis le site';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.member_activity(user_id,last_visit) values ('a0000000-0000-0000-0000-000000000003', public.sg_today() - 30);
    raise exception 'FAILLE 26c : visite écrite directement (pour un autre membre)';
  exception when insufficient_privilege then null; end;
  begin
    update public.member_activity set last_visit = public.sg_today() - 30, mail1_at = null;
    raise exception 'FAILLE 26d : visite ou relance réécrite par le membre';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_mail_due();
    raise exception 'FAILLE 26e : un membre lit les adresses à relancer';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_mail_done(array['a0000000-0000-0000-0000-000000000003'::uuid], array[1]);
    raise exception 'FAILLE 26f : un membre marque des relances';
  exception when insufficient_privilege then null; end;
  begin
    perform public.sg_last_activity('a0000000-0000-0000-0000-000000000003');
    raise exception 'FAILLE 26h : activité d''un autre membre lisible';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 26a : visite notée par sg_seen seulement, jeton illisible, envoi réservé au serveur';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
do $$ begin
  if exists (select 1 from public.member_activity where user_id <> 'a0000000-0000-0000-0000-000000000003') then raise exception 'FAILLE 26i : visite d''un autre membre visible'; end if;
  raise notice 'OK 26b : visites des autres invisibles';
end $$;
reset role;
set local role anon;
do $$ begin
  begin
    perform public.sg_seen();
    raise exception 'FAILLE 26j : visite notée sans compte';
  exception when insufficient_privilege then null; end;
  if public.sg_mail_stop(repeat('a', 64)) then raise exception 'FAILLE 26k : jeton inventé accepté'; end if;
  begin
    perform 1 from public.member_activity;
    raise exception 'FAILLE 26l : table lisible sans compte';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 26c : visiteur anonyme : ni visite, ni lecture, ni jeton inventé';
end $$;
reset role;
-- ---------- 27. Lien d'invitation à un groupe (16/12/2026) : lien réservé aux participants, table illisible, aperçu anonyme sans noms ----------
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('e7000000-0000-0000-0000-000000000001','r27-chef@t.be','{"prenom":"Chef"}', now()),
 ('e7000000-0000-0000-0000-000000000002','r27-autre@t.be','{"prenom":"Autre"}', now());
select set_config('request.jwt.claim.sub','e7000000-0000-0000-0000-000000000001',true);
insert into public.rides(id,sport,leader,nom,lieu,rdv,jour,heure,duree,allure,max,vis) values
 ('e7100000-0000-0000-0000-000000000001','velo','e7000000-0000-0000-0000-000000000001','Boucle 27','tournai','Grand-Place',public.sg_today()+2,'09:00',2,26,6,0);
select set_config('request.jwt.claim.sub','',true);
create temp table t27 (t text);
grant select, insert on t27 to anon, authenticated;
set local role authenticated;
select set_config('request.jwt.claim.sub','e7000000-0000-0000-0000-000000000002',true);
do $$ begin
  begin
    perform public.sg_ride_link('e7100000-0000-0000-0000-000000000001');
    raise exception 'FAILLE 27a : lien créé par quelqu''un qui n''est pas dans le groupe';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.ride_links(token,ride_id,inviter) values (md5('x'),'e7100000-0000-0000-0000-000000000001','e7000000-0000-0000-0000-000000000001');
    raise exception 'FAILLE 27b : lien fabriqué au nom d''un autre';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 27a : pas de lien sans être dans le groupe, ni au nom d''un autre';
end $$;
select set_config('request.jwt.claim.sub','e7000000-0000-0000-0000-000000000001',true);
do $$ begin
  insert into t27 values (public.sg_ride_link('e7100000-0000-0000-0000-000000000001'));
  begin
    perform token from public.ride_links;
    raise exception 'FAILLE 27c : liens lisibles directement';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 27b : le participant obtient son lien ; table des liens illisible';
end $$;
reset role;
set local role anon;
do $$
declare j jsonb := public.sg_ride_link_info((select t from t27));
begin
  if j->>'state' <> 'open' or j::text ~* 'Grand-Place|membres|r27-' then raise exception 'FAILLE 27d : aperçu anonyme qui dévoile le lieu exact, des participants ou une adresse : %', j; end if;
  if public.sg_ride_link_info(md5('invente')) is not null then raise exception 'FAILLE 27e : lien inventé accepté'; end if;
  begin
    perform public.sg_ride_link_join((select t from t27));
    raise exception 'FAILLE 27f : ajout au groupe sans compte';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 27c : visiteur anonyme : aperçu sans lieu exact ni noms, pas d''ajout sans compte';
end $$;
reset role;

-- ---------- 28. Visiteur sans compte (19/12/2026) : sorties visibles, mais ni chef de file, ni RDV exact, ni coordonnées, ni parcours ----------
set local role anon;
do $$
declare n int; c text;
begin
  select count(*) into n from public.rides where id = 'e7100000-0000-0000-0000-000000000001' and lieu = 'tournai';
  if n <> 1 then raise exception 'FAILLE 28a : la sortie publique n''est plus visible sans compte'; end if;
  foreach c in array array['leader','rdv','adr','lat','lng','route','cancelled_at','supply_ratio'] loop
    begin
      execute format('select %I from public.rides limit 1', c);
      raise exception 'FAILLE 28b : colonne % lisible sans compte', c;
    exception when insufficient_privilege then null; end;
  end loop;
  begin
    perform * from public.rides limit 1;
    raise exception 'FAILLE 28c : select * sur les sorties sans compte';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.ride_members limit 1; raise exception 'FAILLE 28d : participants lisibles sans compte';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.profiles limit 1; raise exception 'FAILLE 28e : profils lisibles sans compte';
  exception when insufficient_privilege then null; end;
  begin perform 1 from public.messages limit 1; raise exception 'FAILLE 28f : messages lisibles sans compte';
  exception when insufficient_privilege then null; end;
  begin insert into public.ride_members(ride_id, user_id) values ('e7100000-0000-0000-0000-000000000001', 'e7000000-0000-0000-0000-000000000002');
    raise exception 'FAILLE 28g : rejoindre un groupe sans compte';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 28 : visiteur : sorties visibles (commune, jour, heure), sans chef de file, RDV exact, coordonnées, parcours, participants, profils ni messages ; rien à écrire';
end $$;
reset role;
-- 28h. Groupe choisi avant l'inscription (settings.want) : gardé tant qu'il est récent, effacé par la purge après 30 jours
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('e8000000-0000-0000-0000-000000000001','r28-neuf@t.be','{"settings":{"quick":true,"want":"e7100000-0000-0000-0000-000000000001"}}', now()),
 ('e8000000-0000-0000-0000-000000000002','r28-vieux@t.be','{"settings":{"quick":true,"want":"e7100000-0000-0000-0000-000000000001"}}', now());
set local session_replication_role = replica;   -- date d'inscription protégée par un déclencheur
update public.profiles set created_at = now() - interval '31 days' where id = 'e8000000-0000-0000-0000-000000000002';
set local session_replication_role = origin;
do $$ begin
  perform public.sg_purge();
  if not exists (select 1 from public.private_profiles where id = 'e8000000-0000-0000-0000-000000000001' and settings ? 'want') then raise exception 'FAILLE 28h : choix récent effacé trop tôt'; end if;
  if exists (select 1 from public.private_profiles where id = 'e8000000-0000-0000-0000-000000000002' and settings ? 'want') then raise exception 'FAILLE 28i : choix gardé plus de 30 jours'; end if;
  raise notice 'OK 28b : groupe choisi avant l''inscription effacé par la purge après 30 jours';
end $$;
-- 29. Suppression d'un compte par l'équipe (20/12/2026) : équipe + 2FA, e-mail retapé, jamais soi-même ni l'équipe
insert into auth.users(id,email,raw_user_meta_data,email_confirmed_at) values
 ('e9000000-0000-0000-0000-000000000001','r29-perdu@t.be','{"prenom":"Perdu"}', null),
 ('e9000000-0000-0000-0000-000000000002','r29-admin2@t.be','{"prenom":"Admin2"}', now());
set local session_replication_role = replica;
update public.profiles set is_admin = true where id = 'e9000000-0000-0000-0000-000000000002';
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal2"}',true);
do $$ begin
  begin perform public.sg_admin_delete('e9000000-0000-0000-0000-000000000001', 'r29-perdu@t.be'); raise exception 'FAILLE 29a : un membre supprime le compte d''un autre';
  exception when insufficient_privilege then null; end;
  begin delete from auth.users where id = 'e9000000-0000-0000-0000-000000000001'; raise exception 'FAILLE 29b : table des comptes modifiable par un membre';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 29 : un membre ne peut supprimer le compte de personne';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
do $$ begin
  begin perform public.sg_admin_delete('e9000000-0000-0000-0000-000000000001', 'autre@t.be'); raise exception 'FAILLE 29c : suppression avec un e-mail qui ne correspond pas';
  exception when check_violation then null; end;
  begin perform public.sg_admin_delete('a0000000-0000-0000-0000-000000000001', 'chef@t.be'); raise exception 'FAILLE 29d : l''admin supprime son propre compte par ce bouton';
  exception when check_violation then null; end;
  begin perform public.sg_admin_delete('e9000000-0000-0000-0000-000000000002', 'r29-admin2@t.be'); raise exception 'FAILLE 29e : un admin supprime un autre admin';
  exception when check_violation then null; end;
  raise notice 'OK 29b : e-mail retapé exigé, jamais son propre compte ni un autre admin';
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal1"}',true);
do $$ begin
  begin perform public.sg_admin_delete('e9000000-0000-0000-0000-000000000001', 'r29-perdu@t.be'); raise exception 'FAILLE 29f : suppression sans le code 2FA';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 29c : rien sans le code 2FA';
end $$;
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ begin
  perform public.sg_admin_delete('e9000000-0000-0000-0000-000000000001', '  R29-Perdu@t.be ');
  raise notice 'OK 29d : l''équipe supprime un compte non confirmé';
end $$;
reset role;
do $$ begin
  if exists (select 1 from auth.users where id = 'e9000000-0000-0000-0000-000000000001') or exists (select 1 from public.profiles where id = 'e9000000-0000-0000-0000-000000000001')
     or exists (select 1 from public.private_profiles where id = 'e9000000-0000-0000-0000-000000000001') then
    raise exception 'FAILLE 29g : des données restent après la suppression'; end if;
  insert into auth.users(id,email,raw_user_meta_data) values ('e9000000-0000-0000-0000-000000000003','r29-perdu@t.be','{"prenom":"Perdu"}');
  raise notice 'OK 29e : compte et profil effacés ; la même adresse peut se réinscrire';
end $$;
-- 30. Photo d'étiquette d'un groupe et discussion reprise d'une sortie refaite (20/12/2026)
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
insert into storage.objects(bucket_id,name,owner) values ('tags','a0000000-0000-0000-0000-000000000001/tag-chef1.jpg','a0000000-0000-0000-0000-000000000001');
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max,vis,tag_path) values
 ('ea000000-0000-0000-0000-000000000001','velo','a0000000-0000-0000-0000-000000000001','namur',current_date+4,'09:00',2,28,10,1,'a0000000-0000-0000-0000-000000000001/tag-chef1.jpg');
insert into public.ride_invites(ride_id,user_id) values ('ea000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002');
insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max,vis,tag_path,prev_ride) values
 ('ea000000-0000-0000-0000-000000000002','velo','a0000000-0000-0000-0000-000000000001','namur',current_date+11,'09:00',2,28,10,0,'a0000000-0000-0000-0000-000000000001/tag-chef1.jpg','ea000000-0000-0000-0000-000000000001');
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000002',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000002","aal":"aal1"}',true);
insert into public.ride_members(ride_id,user_id) values ('ea000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002'), ('ea000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000002');
insert into public.messages(ride_id,user_id,body) values ('ea000000-0000-0000-0000-000000000001','a0000000-0000-0000-0000-000000000002','Café après ?');
do $$ begin
  if (select count(*) from public.sg_ride_chain('ea000000-0000-0000-0000-000000000002')) <> 1 then raise exception 'FAILLE 30a : la discussion précédente manque à celui qui y était'; end if;
  if (select count(*) from storage.objects where bucket_id = 'tags') <> 1 then raise exception 'FAILLE 30b : photo d''étiquette invisible pour un invité'; end if;
  raise notice 'OK 30 : discussion reprise et photo d''étiquette visibles des participants';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
insert into public.ride_members(ride_id,user_id) values ('ea000000-0000-0000-0000-000000000002','a0000000-0000-0000-0000-000000000003');
do $$ declare n int; begin
  if exists (select 1 from public.sg_ride_chain('ea000000-0000-0000-0000-000000000002')) then raise exception 'FAILLE 30c : un nouveau venu lit la discussion d''une sortie où il n''était pas'; end if;
  if exists (select 1 from public.messages where ride_id = 'ea000000-0000-0000-0000-000000000001') then raise exception 'FAILLE 30d : messages d''une sortie précédente lus sans y avoir participé'; end if;
  begin perform public.sg_chain_up('ea000000-0000-0000-0000-000000000002'); raise exception 'FAILLE 30e : fonction interne de la suite ouverte aux membres';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 30b : un nouveau venu ne lit pas la discussion d''avant lui';
  begin insert into storage.objects(bucket_id,name,owner) values ('tags','a0000000-0000-0000-0000-000000000001/tag-pirate.jpg','a0000000-0000-0000-0000-000000000003');
    raise exception 'FAILLE 30f : photo déposée dans le dossier d''un autre membre';
  exception when insufficient_privilege then null; end;
  begin insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,tag_path) values ('velo','a0000000-0000-0000-0000-000000000003','namur',current_date+5,'10:00',2,25,8,'a0000000-0000-0000-0000-000000000001/tag-chef1.jpg');
    raise exception 'FAILLE 30g : un membre met sur son groupe la photo d''un autre';
  exception when check_violation then null; end;
  insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max,prev_ride) values
   ('ea000000-0000-0000-0000-000000000003','velo','a0000000-0000-0000-0000-000000000003','namur',current_date+12,'10:00',2,25,8,'ea000000-0000-0000-0000-000000000002');
  if (select prev_ride from public.rides where id = 'ea000000-0000-0000-0000-000000000003') is not null then raise exception 'FAILLE 30h : sortie rattachée à la discussion du groupe d''un autre'; end if;
  begin update public.rides set tag_path = 'a0000000-0000-0000-0000-000000000003/x.png' where id = 'ea000000-0000-0000-0000-000000000003';
    raise exception 'FAILLE 30i : chemin de photo libre';
  exception when check_violation then null; end;
  raise notice 'OK 30c : photo et discussion d''un autre membre impossibles à détourner';
end $$;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ begin
  update public.rides set prev_ride = null where id = 'ea000000-0000-0000-0000-000000000002';
  if (select prev_ride from public.rides where id = 'ea000000-0000-0000-0000-000000000002') is null then raise exception 'FAILLE 30j : lien de la suite modifiable après publication'; end if;
  raise notice 'OK 30d : la suite est fixée à la publication';
end $$;
reset role;
do $$ begin
  begin set local role anon; perform tag_path from public.rides limit 1; raise exception 'FAILLE 30k : photo d''étiquette donnée aux visiteurs';
  exception when insufficient_privilege then null; end;
  reset role;
  raise notice 'OK 30e : les visiteurs sans compte ne reçoivent pas la photo d''étiquette';
end $$;
reset role;
-- verrou « photo » posé par l'équipe : pas de nouvelle photo d'étiquette ; effacement par l'équipe
insert into public.field_locks(user_id, field, until) values ('a0000000-0000-0000-0000-000000000003', 'photo', now() + interval '7 days');
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000003',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000003","aal":"aal1"}',true);
do $$ begin
  begin update public.rides set tag_path = 'a0000000-0000-0000-0000-000000000003/tag-x1.jpg' where id = 'ea000000-0000-0000-0000-000000000003';
    raise exception 'FAILLE 30l : photo d''étiquette malgré le verrou de l''équipe';
  exception when check_violation then null; end;
  raise notice 'OK 30f : verrou « photo » appliqué à la photo d''étiquette';
end $$;
reset role;
delete from public.field_locks where user_id = 'a0000000-0000-0000-0000-000000000003';
update public.rides set tag_path = 'a0000000-0000-0000-0000-000000000003/tag-x1.jpg' where id = 'ea000000-0000-0000-0000-000000000003';
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare r jsonb; begin
  r := public.sg_mod_act('a0000000-0000-0000-0000-000000000003', 'erase', 'etiquette', 'image', '', 'ea000000-0000-0000-0000-000000000003');
  if r->>'tag' <> 'a0000000-0000-0000-0000-000000000003/tag-x1.jpg' or exists (select 1 from public.rides where id = 'ea000000-0000-0000-0000-000000000003' and tag_path is not null) then
    raise exception 'FAILLE 30m : effacement de la photo d''étiquette par l''équipe'; end if;
  raise notice 'OK 30g : l''équipe efface une photo d''étiquette (décision notée, fichier à effacer renvoyé)';
end $$;
reset role;
-- purge : photo retirée 90 jours après la sortie ; messages d'une suite gardés tant que la suite vit, 12 mois au plus
set local session_replication_role = replica;
update public.rides set jour = current_date - 100 where id = 'ea000000-0000-0000-0000-000000000001';
update public.messages set created_at = now() - interval '100 days' where ride_id = 'ea000000-0000-0000-0000-000000000001';
set local session_replication_role = origin;
do $$ begin
  perform public.sg_purge();
  if (select tag_path from public.rides where id = 'ea000000-0000-0000-0000-000000000001') is not null then raise exception 'FAILLE 30n : photo d''étiquette gardée plus de 90 jours'; end if;
  if (select tag_path from public.rides where id = 'ea000000-0000-0000-0000-000000000002') is null then raise exception 'FAILLE 30o : photo reprise par une sortie récente effacée'; end if;
  if not exists (select 1 from public.messages where ride_id = 'ea000000-0000-0000-0000-000000000001') then raise exception 'FAILLE 30p : discussion d''un groupe habituel effacée alors que la suite continue'; end if;
  raise notice 'OK 30h : purge de la photo à 90 jours, discussion gardée tant que la suite continue';
end $$;
set local session_replication_role = replica;
update public.rides set jour = current_date - 40 where id = 'ea000000-0000-0000-0000-000000000002';
set local session_replication_role = origin;
do $$ begin
  perform public.sg_purge();
  if exists (select 1 from public.messages where ride_id = 'ea000000-0000-0000-0000-000000000001') then raise exception 'FAILLE 30q : discussion gardée plus de 30 jours après la dernière sortie de la suite'; end if;
  raise notice 'OK 30i : discussion effacée 30 jours après la dernière sortie de la suite';
end $$;

-- ---------- 31. Lieux du monde entier (28/12/2026) : clé piégée, fuseau forgé, coordonnées cachées aux visiteurs ----------
set local role authenticated;
select set_config('request.jwt.claim.sub','a0000000-0000-0000-0000-000000000001',true);
select set_config('request.jwt.claims','{"sub":"a0000000-0000-0000-0000-000000000001","aal":"aal2"}',true);
do $$ declare k text; begin
  foreach k in array array['FR~50.63~3.06~Europe/Paris~<img src=x onerror=alert(1)>', 'FR~50.63~3.06~Europe/Paris~Li"lle', 'FR~50.63~3.06~Europe/Paris~Li''lle',
      'FR~50.63~3.06~Pas/UnFuseau~Lille', 'FR~95~3.06~Europe/Paris~Lille', 'FR~50.63~200~Europe/Paris~Lille', 'fr~50.63~3.06~Europe/Paris~Lille',
      'FR~50.6312~3.0634~Europe/Paris~Lille', 'FR~50.63~3.06~Europe/Paris~' || repeat('x', 61), 'FR~50.63~Lille'] loop
    begin
      insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',auth.uid(),k,current_date+2,'09:00',2,28,10);
      raise exception 'FAILLE 31a : lieu piégé accepté (%)', k;
    exception when check_violation then null; end;
    begin update public.profiles set region = k where id = auth.uid(); raise exception 'FAILLE 31b : ville de profil piégée acceptée (%)', k;
    exception when check_violation then null; end;
    begin insert into public.dispos(sport,jour,slot,lieu) values ('velo',current_date+2,0,k); raise exception 'FAILLE 31c : disponibilité avec un lieu piégé (%)', k;
    exception when check_violation then null; end;
  end loop;
  raise notice 'OK 31a : lieux piégés refusés (balises, guillemets, faux fuseau, coordonnées impossibles ou trop précises)';
end $$;
do $$ declare x public.rides; begin
  insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,tz,pays,ville)
    values ('velo',auth.uid(),'FR~50.63~3.06~Europe/Paris~Lille',current_date+2,'09:00',2,28,10,'Pacific/Auckland','NZ','<b>x</b>') returning * into x;
  if (x.tz, x.pays, x.ville) is distinct from ('Europe/Paris', 'FR', 'Lille') then raise exception 'FAILLE 31d : fuseau, pays ou ville forgés'; end if;
  if x.lat is distinct from 50.63 then raise exception 'FAILLE 31e : pas de position par défaut'; end if;
  update public.rides set tz = 'Pacific/Auckland' where id = x.id returning * into x;
  if x.tz <> 'Europe/Paris' then raise exception 'FAILLE 31f : fuseau modifiable'; end if;
  begin insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max,starts_at) values ('velo',auth.uid(),'tournai',current_date+2,'09:00',2,28,10,now());
    raise exception 'FAILLE 31g : instant de départ forgé';
  exception when others then if sqlerrm like 'FAILLE%' then raise; end if; end;
  raise notice 'OK 31b : fuseau, pays, ville et instant de départ tenus par le serveur';
end $$;
reset role;
do $$ begin
  set local role anon;
  perform tz, pays, ville, starts_at from public.rides limit 1;
  begin perform lat from public.rides limit 1; raise exception 'FAILLE 31h : coordonnées exactes données aux visiteurs';
  exception when insufficient_privilege then null; end;
  reset role;
  raise notice 'OK 31c : le visiteur a la ville et le fuseau, jamais le point exact';
end $$;
reset role;
rollback;
