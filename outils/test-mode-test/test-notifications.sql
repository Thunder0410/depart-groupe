-- Notifications sur le téléphone (09/12/2026) : ce que sg_push_due() décide d'envoyer, et quand.
-- psql -v ON_ERROR_STOP=1 -f test-notifications.sql  →  chaque ligne « OK … » doit s'afficher ; une erreur arrête
-- le script sur « ERREUR … ». Tout est annulé à la fin (rollback). Les heures sont celles de Bruxelles.
begin;
set local sg.push_test = 'on';
update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot';
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('c0000000-0000-0000-0000-000000000001','n-chef@t.be','{"prenom":"Chef","lang":"fr"}', now()),
 ('c0000000-0000-0000-0000-000000000002','n-membre@t.be','{"prenom":"Membre","lang":"nl"}', now()),
 ('c0000000-0000-0000-0000-000000000003','n-fan@t.be','{"prenom":"Fan","lang":"en","sports":["velo"]}', now()),
 ('c0000000-0000-0000-0000-000000000004','n-calme@t.be','{"prenom":"Calme","lang":"de"}', now()),
 ('c0000000-0000-0000-0000-000000000005','n-actif@t.be','{"prenom":"Actif","lang":"fr"}', now());
-- un appareil chacun (le membre 2 a activé le vélo et le padel sur son téléphone ; le membre 4 le padel)
insert into public.push_subs(user_id,endpoint,p256dh,auth,sport) select id, 'https://fcm.googleapis.com/fcm/send/' || right(id::text, 2),
  repeat('B', 87), repeat('a', 22), case when id::text like '%4' then 'padel' else 'velo' end from auth.users where email like 'n-%@t.be';
insert into public.push_subs(user_id,endpoint,p256dh,auth,sport) values
 ('c0000000-0000-0000-0000-000000000002','https://updates.push.services.mozilla.com/wpush/v2/padel2', repeat('B', 87), repeat('a', 22), 'padel');
create temp table t_out (tag text, uid uuid, sport text, p jsonb);
create function pg_temp.due(p_at timestamptz) returns int language plpgsql as $$
declare n int;
begin
  delete from t_out;
  insert into t_out select d.payload->>'tag', s.user_id, s.sport, d.payload from public.sg_push_due(p_at) d join public.push_subs s on s.id = d.sub_id;
  get diagnostics n = row_count; return n;
end $$;
-- T = demain 20 h 30 (hors de la fenêtre de la relance du jeudi) ; la sortie a lieu après-demain à 9 h (donc « demain » vu de T)
create temp table t_at as select ((public.sg_today() + 1) + time '20:30') at time zone 'Europe/Brussels' as t;
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000001',true);
insert into public.rides(id,sport,leader,nom,lieu,rdv,jour,heure,duree,allure,max) values
 ('d0000000-0000-0000-0000-000000000001','velo','c0000000-0000-0000-0000-000000000001','Boucle de Meuse','namur','Gare de Namur',public.sg_today()+2,'09:00',2,28,10);
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000002',true);
insert into public.ride_members(ride_id,user_id) values ('d0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000002');
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000003',true);
insert into public.lists(owner,target,kind) values ('c0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000001','fav');
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000001',true);
insert into public.messages(ride_id,user_id,body) values ('d0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','On se retrouve   devant la gare, côté parking');
select set_config('request.jwt.claim.sub','',true);
-- remettre les dates dans le « passé » de T
set local session_replication_role = replica;   -- les déclencheurs gardent la date de création : on la recule sans eux
update public.rides set created_at = (select t from t_at) - interval '1 hour' where id = 'd0000000-0000-0000-0000-000000000001';
set local session_replication_role = origin;
update public.ride_members set created_at = (select t from t_at) - interval '50 minutes' where ride_id = 'd0000000-0000-0000-0000-000000000001';
update public.messages set created_at = (select t from t_at) - interval '5 minutes' where ride_id = 'd0000000-0000-0000-0000-000000000001';

do $$ declare T timestamptz := (select t from t_at); n int; begin
  -- 1. un membre ne peut pas appeler la fonction d'envoi
  begin
    perform set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000002',true);
    perform public.sg_push_due(T);
    raise exception 'ERREUR 1 : un membre a lu ce qui est à envoyer';
  exception when insufficient_privilege then raise notice 'OK 1 : sg_push_due réservé au serveur';
  end;
  perform set_config('request.jwt.claim.sub','',true);

  -- 2. veille 19 h 30 : message, rappel, favori, dans la langue de chacun, au bon site
  n := pg_temp.due(T);
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000002' and tag = 'm:d0000000-0000-0000-0000-000000000001'
                  and p->>'t' = '💬 Boucle de Meuse' and p->>'b' = 'Chef: On se retrouve devant la gare, côté parking' and sport = 'velo'
                  and p->>'u' = '/#groupe-d0000000-0000-0000-0000-000000000001') then raise exception 'ERREUR 2a : message absent ou mal écrit %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000002' and sport = 'padel') then raise exception 'ERREUR 2b : sortie vélo envoyée au site padel'; end if;
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000002' and tag = 'r:d0000000-0000-0000-0000-000000000001'
                  and p->>'t' = '⏰ Morgen: Boucle de Meuse' and p->>'b' like '9.00 u · Gare de Namur.%') then raise exception 'ERREUR 2c : rappel de la veille absent %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000001' and tag like 'm:%') then raise exception 'ERREUR 2d : le chef reçoit son propre message'; end if;
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000001' and tag like 'r:%' and p->>'t' = '⏰ Demain : Boucle de Meuse' and p->>'b' like '9 h 00 · Gare%') then raise exception 'ERREUR 2e : rappel du chef absent'; end if;
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000003' and tag like 'f:%' and p->>'t' = '★ Chef posted: Boucle de Meuse' and p->>'b' like 'tomorrow, 9:00 · Gare de Namur') then raise exception 'ERREUR 2f : favori absent %', (select json_agg(t_out) from t_out); end if;
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000001' and tag = 'j:d0000000-0000-0000-0000-000000000001'
                  and p->>'t' = '👋 Membre rejoint ton groupe' and p->>'b' = 'demain, 9 h 00 · 2/10 inscrits.') then raise exception 'ERREUR 2h : « quelqu''un rejoint ton groupe » absent %', (select json_agg(t_out) from t_out); end if;
  if n <> 5 then raise exception 'ERREUR 2g : % envois au lieu de 5 : %', n, (select json_agg(t_out) from t_out); end if;
  raise notice 'OK 2 : message, rappel de la veille, favori, nouveau membre pour le chef ; langue du membre ; seulement le site du bon sport';

  -- 3. jamais deux fois
  if pg_temp.due(T + interval '1 minute') <> 0 then raise exception 'ERREUR 3 : envoyé deux fois'; end if;
  raise notice 'OK 3 : rien n''est envoyé deux fois';

  -- 4. nouveau message : attendu 20 minutes après le précédent
  insert into public.messages(ride_id,user_id,body,created_at) values ('d0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','Prévoir une chambre à air', T + interval '10 minutes');
  if pg_temp.due(T + interval '15 minutes') <> 0 then raise exception 'ERREUR 4a : message envoyé avant 20 minutes'; end if;
  n := pg_temp.due(T + interval '25 minutes');
  if n <> 1 or not exists (select 1 from t_out where p->>'b' like '%chambre à air') then raise exception 'ERREUR 4b : second message pas envoyé %', (select json_agg(t_out) from t_out); end if;
  raise notice 'OK 4 : au plus un message toutes les 20 minutes par groupe';

  -- 5. la nuit : rien ; le lendemain matin : le message de la nuit arrive
  insert into public.messages(ride_id,user_id,body,created_at) values ('d0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','Départ maintenu malgré la pluie', T + interval '3 hours');
  if pg_temp.due(T + interval '3 hours 5 minutes') <> 0 then raise exception 'ERREUR 5a : envoi la nuit'; end if;
  n := pg_temp.due(T + interval '12 hours 5 minutes');
  if n <> 1 or not exists (select 1 from t_out where p->>'b' like '%pluie') then raise exception 'ERREUR 5b : message de la nuit perdu %', (select json_agg(t_out) from t_out); end if;
  raise notice 'OK 5 : silence entre 22 h et 7 h 30, rattrapé le matin';

  -- 6. messages coupés par le membre
  update public.private_profiles set settings = settings || '{"notifMsg":false}' where id = 'c0000000-0000-0000-0000-000000000002';
  insert into public.messages(ride_id,user_id,body,created_at) values ('d0000000-0000-0000-0000-000000000001','c0000000-0000-0000-0000-000000000001','Café après ?', T + interval '13 hours');
  if pg_temp.due(T + interval '13 hours 30 minutes') <> 0 then raise exception 'ERREUR 6 : message envoyé malgré le réglage'; end if;
  raise notice 'OK 6 : réglage « messages » respecté';

  -- 7. essai demandé : envoyé même la nuit, une seule fois
  update public.push_subs set test_at = now() where user_id = 'c0000000-0000-0000-0000-000000000004';
  n := pg_temp.due(T + interval '4 hours');
  if n <> 1 or not exists (select 1 from t_out where tag = 'test' and p->>'t' = '✅ Benachrichtigungen sind aktiv' and p->>'u' = '/padel/') then raise exception 'ERREUR 7a : essai absent'; end if;
  if pg_temp.due(T + interval '4 hours 5 minutes') <> 0 then raise exception 'ERREUR 7b : essai envoyé deux fois'; end if;
  raise notice 'OK 7 : essai envoyé une fois, dans la langue et vers le site du membre';
end $$;

-- 8. relance du jeudi : jeudi de la semaine prochaine ; « Actif » y a une sortie, « Calme » rien
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000005',true);
create temp table t_th as select public.sg_today() + (11 - extract(isodow from public.sg_today())::int) as d;
insert into public.rides(sport,leader,lieu,rdv,jour,heure,duree,allure,max) select 'velo','c0000000-0000-0000-0000-000000000005','namur','Citadelle', d + 2, '10:00', 2, 25, 8 from t_th;
select set_config('request.jwt.claim.sub','',true);
do $$ declare n int; Th timestamptz := ((select d from t_th) + time '18:30') at time zone 'Europe/Brussels'; begin
  perform pg_temp.due(Th - interval '1 day');
  if exists (select 1 from t_out where tag = 'n') then raise exception 'ERREUR 8a : relance un mercredi'; end if;
  perform pg_temp.due(Th);
  if not exists (select 1 from t_out where tag = 'n' and uid = 'c0000000-0000-0000-0000-000000000004' and p->>'t' = '🎾 Diese Woche eine Runde Padel?'
                  and p->>'stop' = 'Keine Anstupser mehr' and p->>'u' = '/padel/#semaine') then raise exception 'ERREUR 8b : relance absente %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where tag = 'n' and uid = 'c0000000-0000-0000-0000-000000000005') then raise exception 'ERREUR 8c : relance alors qu''une sortie est prévue cette semaine'; end if;
  perform pg_temp.due(Th + interval '10 minutes');
  if exists (select 1 from t_out where tag = 'n') then raise exception 'ERREUR 8d : deux relances le même jour'; end if;
  -- toutes les deux semaines : rien la semaine suivante ; jamais : rien
  update public.private_profiles set settings = settings || '{"notifNudge":2}' where id = 'c0000000-0000-0000-0000-000000000004';
  perform pg_temp.due(Th + interval '7 days');
  if exists (select 1 from t_out where tag = 'n' and uid = 'c0000000-0000-0000-0000-000000000004') then raise exception 'ERREUR 8e : relance « toutes les deux semaines » envoyée après 7 jours'; end if;
  perform pg_temp.due(Th + interval '14 days');
  if not exists (select 1 from t_out where tag = 'n' and uid = 'c0000000-0000-0000-0000-000000000004') then raise exception 'ERREUR 8f : relance « toutes les deux semaines » absente après 14 jours'; end if;
  update public.private_profiles set settings = settings || '{"notifNudge":0}' where id = 'c0000000-0000-0000-0000-000000000004';
  perform pg_temp.due(Th + interval '28 days');
  if exists (select 1 from t_out where tag = 'n' and uid = 'c0000000-0000-0000-0000-000000000004') then raise exception 'ERREUR 8g : relance malgré « jamais »'; end if;
  raise notice 'OK 8 : relance du jeudi seulement sans rendez-vous dans la semaine, une fois, fréquence choisie respectée';
end $$;

-- 9. rappel 2 h avant pour une inscription tardive, jamais à un membre sans appareil
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000001',true);
insert into public.rides(id,sport,leader,lieu,rdv,jour,heure,duree,allure,max) values
 ('d0000000-0000-0000-0000-000000000002','padel','c0000000-0000-0000-0000-000000000001','namur','Club du Lac',public.sg_today()+3,'19:30',1.5,20,4);
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000002',true);
insert into public.ride_members(ride_id,user_id) values ('d0000000-0000-0000-0000-000000000002','c0000000-0000-0000-0000-000000000002');
select set_config('request.jwt.claim.sub','',true);
update public.ride_members set created_at = ((public.sg_today()+3) + time '12:00') at time zone 'Europe/Brussels' where ride_id = 'd0000000-0000-0000-0000-000000000002';
delete from public.push_subs where user_id = 'c0000000-0000-0000-0000-000000000001';
do $$ declare D date := public.sg_today() + 3; begin
  perform pg_temp.due((D + time '17:35') at time zone 'Europe/Brussels');
  if not exists (select 1 from t_out where tag = 'r:d0000000-0000-0000-0000-000000000002' and uid = 'c0000000-0000-0000-0000-000000000002'
                  and sport = 'padel' and p->>'t' = '⏰ Over 2 uur: Padelmatch' and p->>'b' like '19.30 u · Club du Lac.%') then
    raise exception 'ERREUR 9a : rappel 2 h avant absent %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000001') then raise exception 'ERREUR 9b : envoi à un membre sans appareil'; end if;
  raise notice 'OK 9 : rappel 2 h avant (inscription le jour même), vers le site padel ; rien sans appareil';
end $$;

-- 10. compte rendu : appareil disparu retiré, 5 échecs de suite = retiré
do $$ declare a bigint; b bigint; begin
  select id into a from public.push_subs where endpoint like '%padel2';
  select id into b from public.push_subs where user_id = 'c0000000-0000-0000-0000-000000000003';
  perform public.sg_push_done('{}', array[a], array[b]);
  if exists (select 1 from public.push_subs where id = a) then raise exception 'ERREUR 10a : appareil disparu gardé'; end if;
  perform public.sg_push_done('{}', '{}', array[b]); perform public.sg_push_done('{}', '{}', array[b]); perform public.sg_push_done('{}', '{}', array[b]);
  if not exists (select 1 from public.push_subs where id = b) then raise exception 'ERREUR 10b : retiré trop tôt'; end if;
  perform public.sg_push_done('{}', '{}', array[b]);
  if exists (select 1 from public.push_subs where id = b) then raise exception 'ERREUR 10c : appareil en échec gardé'; end if;
  raise notice 'OK 10 : appareils disparus ou en échec retirés';
end $$;

-- 11. purge : journal 60 jours, appareil inutilisé 6 mois
update public.push_subs set last_seen = now() - interval '7 months' where user_id = 'c0000000-0000-0000-0000-000000000004';
update public.push_sent set at = now() - interval '61 days' where user_id = 'c0000000-0000-0000-0000-000000000002';
select public.sg_purge();
do $$ begin
  if exists (select 1 from public.push_subs where user_id = 'c0000000-0000-0000-0000-000000000004') then raise exception 'ERREUR 11a : appareil inutilisé gardé'; end if;
  if exists (select 1 from public.push_sent where user_id = 'c0000000-0000-0000-0000-000000000002') then raise exception 'ERREUR 11b : journal des envois gardé'; end if;
  raise notice 'OK 11 : purge des appareils inutilisés (6 mois) et du journal (60 jours)';
end $$;
-- 12. Nouvelles notifications (16/12/2026) : groupe compatible avec mes dispos, nouveau membre, changement, chef qui se retire,
--     annulation, groupe encore seul la veille ; réglages « notifMatch » et « notifLead »
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('c0000000-0000-0000-0000-000000000006','n-chef2@t.be','{"prenom":"Lea","lang":"fr"}', now()),
 ('c0000000-0000-0000-0000-000000000007','n-memb2@t.be','{"prenom":"Tom","lang":"fr"}', now()),
 ('c0000000-0000-0000-0000-000000000008','n-dispo@t.be','{"prenom":"Ann","lang":"en"}', now()),
 ('c0000000-0000-0000-0000-000000000009','n-loin@t.be','{"prenom":"Loin","lang":"fr"}', now());
insert into public.push_subs(user_id,endpoint,p256dh,auth,sport) select id, 'https://fcm.googleapis.com/fcm/send/x' || right(id::text, 2),
  repeat('B', 87), repeat('a', 22), 'velo' from auth.users where email in ('n-chef2@t.be','n-memb2@t.be','n-dispo@t.be','n-loin@t.be');
create temp table t2 as select ((public.sg_today() + 1) + time '10:00') at time zone 'Europe/Brussels' as t;
-- Ann (près de Tournai, 28 km/h) et Loin (Liège) ont coché le matin de J+3
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) values
 ('c0000000-0000-0000-0000-000000000008','velo',public.sg_today()+3,0,'tournai',50.62,3.40,28),
 ('c0000000-0000-0000-0000-000000000009','velo',public.sg_today()+3,0,'liege',50.63,5.57,28);
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000006',true);
insert into public.rides(id,sport,leader,nom,lieu,rdv,lat,lng,jour,heure,duree,allure,max) values
 ('d0000000-0000-0000-0000-000000000003','velo','c0000000-0000-0000-0000-000000000006','','tournai','Gare de Tournai',50.613,3.398,public.sg_today()+3,'09:00',2.5,27,8),
 ('d0000000-0000-0000-0000-000000000004','velo','c0000000-0000-0000-0000-000000000006','Boucle du soir','tournai','Grand-Place',50.606,3.388,public.sg_today()+4,'18:30',2,25,8),
 ('d0000000-0000-0000-0000-000000000005','velo','c0000000-0000-0000-0000-000000000006','Seule','tournai','Beffroi',50.606,3.388,public.sg_today()+2,'09:00',2,25,8);
select set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000007',true);
insert into public.ride_members(ride_id,user_id) values ('d0000000-0000-0000-0000-000000000003','c0000000-0000-0000-0000-000000000007'),
                                                      ('d0000000-0000-0000-0000-000000000004','c0000000-0000-0000-0000-000000000007');
select set_config('request.jwt.claim.sub','',true);
set local session_replication_role = replica;
update public.rides set created_at = (select t from t2) - interval '3 hours' where id in ('d0000000-0000-0000-0000-000000000003','d0000000-0000-0000-0000-000000000004','d0000000-0000-0000-0000-000000000005');
set local session_replication_role = origin;
update public.ride_members set created_at = (select t from t2) - interval '20 minutes' where user_id = 'c0000000-0000-0000-0000-000000000007';
update public.ride_members set created_at = (select t from t2) - interval '3 hours' where user_id = 'c0000000-0000-0000-0000-000000000006';
do $$ declare T timestamptz := (select t from t2); n int; begin
  -- 12a. groupe compatible avec les dispos d'Ann ; pas pour Loin (trop loin) ; Tom rejoint : Lea est prévenue
  perform pg_temp.due(T);
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000008' and tag = 'd:d0000000-0000-0000-0000-000000000003'
                  and p->>'t' = '🤝 A group is forming in your time slot' and p->>'b' like 'Bike ride · % 9:00 · Gare de Tournai') then
    raise exception 'ERREUR 12a : groupe compatible pas annoncé %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000009') then raise exception 'ERREUR 12b : groupe annoncé à 140 km'; end if;
  if (select count(*) from t_out where uid = 'c0000000-0000-0000-0000-000000000006' and tag like 'j:%' and p->>'t' = '👋 Tom rejoint ton groupe') <> 2 then
    raise exception 'ERREUR 12c : chef de file pas prévenu des arrivées %', (select json_agg(t_out) from t_out); end if;
  if pg_temp.due(T + interval '5 minutes') <> 0 then raise exception 'ERREUR 12d : envoyé deux fois'; end if;
  raise notice 'OK 12a : groupe compatible annoncé aux dispos proches seulement ; chef de file prévenu des arrivées';

  -- 12b. changement d'heure après l'inscription de Tom : Tom est prévenu, pas Lea
  perform set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000006',true);
  update public.rides set heure = '10:00' where id = 'd0000000-0000-0000-0000-000000000003';
  perform set_config('request.jwt.claim.sub','',true);
  if not (select edit_fields && array['heure'] from public.rides where id = 'd0000000-0000-0000-0000-000000000003') then raise exception 'ERREUR 12e : changement non noté'; end if;
  set local session_replication_role = replica;
  update public.rides set edited_at = T + interval '10 minutes' where id = 'd0000000-0000-0000-0000-000000000003';
  set local session_replication_role = origin;
  perform pg_temp.due(T + interval '15 minutes');
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000007' and tag like 'e:d0000000-0000-0000-0000-000000000003:%'
                  and p->>'t' = '✏️ Changement : Sortie vélo' and p->>'b' like 'Nouveau rendez-vous : %10 h 00 · Gare de Tournai.') then
    raise exception 'ERREUR 12f : changement pas annoncé %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000006' and tag like 'e:%') then raise exception 'ERREUR 12g : le chef reçoit son propre changement'; end if;
  raise notice 'OK 12b : changement d''heure annoncé aux inscrits, pas au chef de file';

  -- 12c. Lea se retire : Tom est prévenu qu'il n'y a plus de chef de file
  perform set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000006',true);
  perform public.sg_leader_leave('d0000000-0000-0000-0000-000000000003');
  perform set_config('request.jwt.claim.sub','',true);
  update public.rides set orphan_since = T + interval '20 minutes' where id = 'd0000000-0000-0000-0000-000000000003';
  perform pg_temp.due(T + interval '25 minutes');
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000007' and tag like 'o:d0000000-0000-0000-0000-000000000003:%'
                  and p->>'t' = '⚠️ Plus de chef de file : Sortie vélo') then raise exception 'ERREUR 12h : retrait du chef pas annoncé %', (select json_agg(t_out) from t_out); end if;
  raise notice 'OK 12c : retrait du chef de file annoncé aux membres';

  -- 12d. sortie annulée par l'équipe : Tom est prévenu, pas Lea
  update public.rides set cancelled = true where id = 'd0000000-0000-0000-0000-000000000004';
  if (select cancelled_at from public.rides where id = 'd0000000-0000-0000-0000-000000000004') is null then raise exception 'ERREUR 12i : heure d''annulation absente'; end if;
  -- l'heure d'annulation est placée sur l'horloge du test (le déclencheur garde sinon l'heure réelle)
  set local session_replication_role = replica;
  update public.rides set cancelled_at = T + interval '30 minutes' where id = 'd0000000-0000-0000-0000-000000000004';
  set local session_replication_role = origin;
  perform pg_temp.due(T + interval '35 minutes');
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000007' and tag = 'x:d0000000-0000-0000-0000-000000000004'
                  and p->>'t' = '❌ Annulation : Boucle du soir' and p->>'u' = '/#accueil') then raise exception 'ERREUR 12j : annulation pas annoncée %', (select json_agg(t_out) from t_out); end if;
  if exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000006' and tag like 'x:%') then raise exception 'ERREUR 12k : annulation envoyée au chef'; end if;
  raise notice 'OK 12d : annulation annoncée aux inscrits';

  -- 12e. la veille entre 17 h et 19 h : la sortie de Lea est encore seule
  perform pg_temp.due(T + interval '7 hours 30 minutes');
  if not exists (select 1 from t_out where uid = 'c0000000-0000-0000-0000-000000000006' and tag = 'a:d0000000-0000-0000-0000-000000000005'
                  and p->>'t' = '🙋 Personne n''a encore rejoint Seule' and p->>'b' like 'Demain, 9 h 00.%') then raise exception 'ERREUR 12l : groupe seul pas signalé %', (select json_agg(t_out) from t_out); end if;
  raise notice 'OK 12e : chef de file prévenu la veille que son groupe est encore seul';

  -- 12f. réglages : Ann ne veut plus « un groupe se forme », Lea ne veut plus les nouvelles de chef de file
  update public.private_profiles set settings = settings || '{"notifMatch":false}' where id = 'c0000000-0000-0000-0000-000000000008';
  update public.private_profiles set settings = settings || '{"notifLead":false}' where id = 'c0000000-0000-0000-0000-000000000006';
  perform set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000006',true);
  insert into public.rides(id,sport,leader,lieu,rdv,lat,lng,jour,heure,duree,allure,max) values
   ('d0000000-0000-0000-0000-000000000006','velo','c0000000-0000-0000-0000-000000000006','tournai','Gare',50.613,3.398,public.sg_today()+3,'09:30',2,27,8);
  perform set_config('request.jwt.claim.sub','c0000000-0000-0000-0000-000000000007',true);
  delete from public.ride_members where ride_id = 'd0000000-0000-0000-0000-000000000003' and user_id = 'c0000000-0000-0000-0000-000000000007';
  insert into public.ride_members(ride_id,user_id) values ('d0000000-0000-0000-0000-000000000006','c0000000-0000-0000-0000-000000000007');
  perform set_config('request.jwt.claim.sub','',true);
  set local session_replication_role = replica;
  update public.rides set created_at = T + interval '40 minutes' where id = 'd0000000-0000-0000-0000-000000000006';
  set local session_replication_role = origin;
  update public.ride_members set created_at = T + interval '45 minutes' where ride_id = 'd0000000-0000-0000-0000-000000000006';
  perform pg_temp.due(T + interval '50 minutes');
  if exists (select 1 from t_out where tag like 'd:%' or tag like 'j:%' or tag like 'a:%') then raise exception 'ERREUR 12m : réglage ignoré %', (select json_agg(t_out) from t_out); end if;
  raise notice 'OK 12f : réglages « un groupe se forme » et « nouvelles de chef de file » respectés';
end $$;
rollback;
